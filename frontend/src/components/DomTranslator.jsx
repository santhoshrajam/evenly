import { useEffect } from 'react';
import { useSettings } from '../context/SettingsContext';
import { translateText } from '../utils/i18n';

/**
 * Switches every piece of on-screen text to Tamil when the language is Tamil, including text that
 * pages write directly (not only strings wrapped in t()). It remembers the English original of each
 * text so switching back to English restores it. Mark an element with data-no-translate to skip it
 * (for example chat messages or names typed by people).
 */
const ATTRS = ['placeholder', 'aria-label', 'title'];
const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'CODE', 'NOSCRIPT']);
const textMemo = new WeakMap(); // Text node -> { en, ta }
const attrMemo = new WeakMap(); // Element -> { [attr]: { en, ta } }

function skipped(el) {
  return !el || (el.closest && el.closest('[data-no-translate],[contenteditable="true"]'));
}

function doText(node, toTamil) {
  const v = node.nodeValue;
  if (!v || !v.trim()) return;
  const memo = textMemo.get(node);
  if (toTamil) {
    if (memo && memo.ta === v) return;
    if (skipped(node.parentElement) || SKIP.has(node.parentElement && node.parentElement.tagName)) return;
    const ta = translateText(v);
    if (ta !== v) {
      textMemo.set(node, { en: v, ta });
      node.nodeValue = ta;
    }
  } else if (memo && memo.ta === v) {
    node.nodeValue = memo.en;
    textMemo.delete(node);
  }
}

function doAttrs(el, toTamil) {
  if (skipped(el)) return;
  let memo = attrMemo.get(el);
  for (const a of ATTRS) {
    const v = el.getAttribute(a);
    if (!v) continue;
    const m = memo && memo[a];
    if (toTamil) {
      if (m && m.ta === v) continue;
      const ta = translateText(v);
      if (ta !== v) {
        memo = memo || {};
        memo[a] = { en: v, ta };
        attrMemo.set(el, memo);
        el.setAttribute(a, ta);
      }
    } else if (m && m.ta === v) {
      el.setAttribute(a, m.en);
      delete memo[a];
    }
  }
}

function walk(root, toTamil) {
  if (!root) return;
  if (root.nodeType === Node.TEXT_NODE) {
    doText(root, toTamil);
    return;
  }
  if (root.nodeType !== Node.ELEMENT_NODE) return;
  doAttrs(root, toTamil);
  const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  let n = tw.nextNode();
  while (n) {
    if (n.nodeType === Node.TEXT_NODE) doText(n, toTamil);
    else doAttrs(n, toTamil);
    n = tw.nextNode();
  }
}

export default function DomTranslator() {
  const { lang } = useSettings();
  useEffect(() => {
    const toTamil = lang === 'ta';
    walk(document.body, toTamil);
    if (!toTamil) return undefined;
    const mo = new MutationObserver((muts) => {
      for (const m of muts) {
        if (m.type === 'characterData') doText(m.target, true);
        else if (m.type === 'attributes') doAttrs(m.target, true);
        else m.addedNodes.forEach((n) => walk(n, true));
      }
    });
    mo.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    return () => mo.disconnect();
  }, [lang]);
  return null;
}
