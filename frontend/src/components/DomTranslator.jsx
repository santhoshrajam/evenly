import { useEffect, useState } from 'react';
import { useSettings } from '../context/SettingsContext';
import { languageDataReady, loadLanguageData, translateText } from '../utils/i18n';

/**
 * Switches every piece of on-screen text to the chosen language (Tamil or Hindi), including text that
 * pages write directly (not only strings wrapped in t()). It remembers the English original of each
 * text so switching back restores it. Mark an element with data-no-translate to skip it
 * (for example chat messages or names typed by people).
 *
 * In development, any English text left on screen is collected: run  __evenlyMissing()  in the browser console.
 */
const ATTRS = ['placeholder', 'aria-label', 'title'];
const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'CODE', 'NOSCRIPT', 'OPTION']);
const textMemo = new WeakMap(); // Text node -> { en, out, lang }
const attrMemo = new WeakMap(); // Element -> { [attr]: { en, out, lang } }
const missing = new Set();
if (import.meta.env.DEV && typeof window !== 'undefined') {
  window.__evenlyMissing = () => [...missing];
}
const LATIN_WORD = /[A-Za-z]{3,}/;
const IGNORE = /^(EVENLY|Evenly|UPI|OTP|INR ₹|CSV|JSON|WhatsApp|Google Pay|PhonePe|English|tamil|hindi|[\w.+-]+@[\w.-]+)$/;

function skipped(el) {
  return !el || (el.closest && el.closest('[data-no-translate],[contenteditable="true"]'));
}

function noteMissing(v) {
  if (!import.meta.env.DEV) return;
  const s = v.trim();
  if (s && LATIN_WORD.test(s) && !IGNORE.test(s) && s.length < 300) missing.add(s);
}

function doText(node, lang) {
  const v = node.nodeValue;
  if (!v || !v.trim()) return;
  const memo = textMemo.get(node);
  if (memo && memo.out === v) {
    if (memo.lang === lang) return;
    node.nodeValue = memo.en; // switching between Tamil and Hindi: start again from the English original
    textMemo.delete(node);
    if (lang === 'en') return;
    doText(node, lang);
    return;
  }
  if (lang === 'en') return;
  const parent = node.parentElement;
  if (skipped(parent) || SKIP.has(parent && parent.tagName)) return;
  const out = translateText(v, lang);
  if (out !== v) {
    textMemo.set(node, { en: v, out, lang });
    node.nodeValue = out;
  } else {
    noteMissing(v);
  }
}

function doAttrs(el, lang) {
  if (skipped(el)) return;
  let memo = attrMemo.get(el);
  for (const a of ATTRS) {
    const v = el.getAttribute(a);
    if (!v) continue;
    const m = memo && memo[a];
    let en = v;
    if (m && m.out === v) {
      if (m.lang === lang) continue;
      en = m.en;
      delete memo[a];
    }
    if (lang === 'en') {
      if (en !== v) el.setAttribute(a, en);
      continue;
    }
    const out = translateText(en, lang);
    if (out !== en) {
      memo = memo || {};
      memo[a] = { en, out, lang };
      attrMemo.set(el, memo);
      el.setAttribute(a, out);
    } else if (en !== v) {
      el.setAttribute(a, en);
    }
  }
}

function walk(root, lang) {
  if (!root) return;
  if (root.nodeType === Node.TEXT_NODE) {
    doText(root, lang);
    return;
  }
  if (root.nodeType !== Node.ELEMENT_NODE) return;
  doAttrs(root, lang);
  const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  let n = tw.nextNode();
  while (n) {
    if (n.nodeType === Node.TEXT_NODE) doText(n, lang);
    else doAttrs(n, lang);
    n = tw.nextNode();
  }
}

export default function DomTranslator() {
  const { lang } = useSettings();
  const [ready, setReady] = useState(languageDataReady);
  useEffect(() => {
    if (lang !== 'en' && !ready) loadLanguageData().then(() => setReady(true));
  }, [lang, ready]);
  useEffect(() => {
    if (lang !== 'en' && !ready) return undefined;
    walk(document.body, lang);
    if (lang === 'en') return undefined;
    // New text is translated in the same frame it appears, so English never flashes on screen
    const mo = new MutationObserver((muts) => {
      for (const m of muts) {
        if (m.type === 'characterData') doText(m.target, lang);
        else if (m.type === 'attributes') doAttrs(m.target, lang);
        else m.addedNodes.forEach((n) => walk(n, lang));
      }
    });
    mo.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    return () => mo.disconnect();
  }, [lang, ready]);
  return null;
}
