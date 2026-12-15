import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Prefs, tokenStore } from '../services/api';
import { loadLanguageData, translate } from '../utils/i18n';
import { setAmountsHidden } from '../utils/money';

const SettingsContext = createContext(null);

const read = (k, d) => {
  try { return localStorage.getItem(k) || d; } catch (e) { return d; }
};
const write = (k, v) => {
  try { localStorage.setItem(k, v); } catch (e) { /* ignore */ }
};

/** Theme (light/dark) and language (en/ta/hi). Cached locally for first paint, synced to the user's preferences in MongoDB. */
export function SettingsProvider({ children }) {
  const [theme, setTheme] = useState(() => read('evenly-theme-v2', 'light'));
  const [lang, setLangState] = useState(() => {
    const l = read('evenly-lang', 'en');
    if (l !== 'en') loadLanguageData(); // start downloading the strings before the first screen renders
    return ['en', 'ta', 'hi'].includes(l) ? l : 'en';
  });
  const [, setDataTick] = useState(0);
  useEffect(() => {
    if (lang !== 'en') loadLanguageData().then(() => setDataTick((n) => n + 1)); // re-render t() calls once strings arrive
  }, [lang]);
  // Hide amounts (eye button). Stays on this device only, so it is remembered the next time the app opens.
  const [hideAmounts, setHideAmounts] = useState(() => read('evenly-hide-amounts', '0') === '1');
  setAmountsHidden(hideAmounts); // before children render, so no amount flashes on screen
  const toggleAmounts = useCallback((force) => {
    setHideAmounts((cur) => {
      const next = typeof force === 'boolean' ? force : !cur;
      write('evenly-hide-amounts', next ? '1' : '0');
      return next;
    });
  }, []);
  const themeRef = useRef(theme);
  themeRef.current = theme;

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#1A1C1F' : '#FFFFFF');
    write('evenly-theme-v2', theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = ['ta', 'hi'].includes(lang) ? lang : 'en';
    write('evenly-lang', lang);
  }, [lang]);

  const persist = (body) => {
    if (tokenStore.get()) Prefs.update(body).catch(() => {});
  };

  const toggleTheme = useCallback((force) => {
    setTheme((cur) => {
      const next = typeof force === 'boolean' ? (force ? 'dark' : 'light') : cur === 'dark' ? 'light' : 'dark';
      persist({ theme: next });
      return next;
    });
  }, []);

  const setLang = useCallback((l) => {
    setLangState(l);
    persist({ language: l });
  }, []);

  /** Apply preferences loaded from the server.
   *  keepLocalTheme (used right after sign-in / sign-up): the light/dark mode the person picked on the
   *  sign-in screen wins, and is saved to their account instead of being replaced by the stored one. */
  const applyServerPrefs = useCallback((p, { keepLocalTheme = false } = {}) => {
    if (keepLocalTheme) {
      if (!p || p.theme !== themeRef.current) persist({ theme: themeRef.current });
    } else if (p && p.theme) {
      setTheme(p.theme);
    }
    if (p && ['en', 'ta', 'hi'].includes(p.language)) setLangState(p.language);
  }, []);

  const t = useCallback((key) => translate(lang, key), [lang]);

  const value = useMemo(() => ({ theme, isDark: theme === 'dark', toggleTheme, hideAmounts, toggleAmounts, lang, setLang, t, applyServerPrefs }), [theme, toggleTheme, hideAmounts, toggleAmounts, lang, setLang, t, applyServerPrefs]);
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export const useSettings = () => useContext(SettingsContext);
