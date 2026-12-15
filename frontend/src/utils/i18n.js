
/**
 * English / Tamil / Hindi. Keys are the English text exactly as shown on screen, so any string
 * without an entry simply stays in English. Strings live in i18n_data.js.
 */
export const LANGUAGES = [
  { code: 'en', native: 'English', english: 'English' },
  { code: 'ta', native: 'தமிழ்', english: 'Tamil' },
  { code: 'hi', native: 'हिंदी', english: 'Hindi' },
];

const dicts = { en: {} };
let COMPILED = [];
let loading = null;

/** Tamil/Hindi strings are loaded only when one of those languages is chosen, so English users don't download them. */
export function loadLanguageData() {
  if (!loading) {
    loading = import('./i18n_data.js').then(({ TA, HI, PATTERNS }) => {
      dicts.ta = TA;
      dicts.hi = HI;
      COMPILED = PATTERNS.map(([src, ta, hi]) => [new RegExp(src), { ta, hi }]);
    });
  }
  return loading;
}
export const languageDataReady = () => !!dicts.ta;

/** Translate one piece of on-screen text, keeping its leading/trailing spaces. Returns the input when no translation exists. */
export function translateText(text, lang = 'ta') {
  const dict = dicts[lang];
  if (!dict || lang === 'en') return text;
  const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(text);
  const core = m[2];
  if (!core) return text;
  let out = dict[core];
  if (!out) {
    for (const [re, reps] of COMPILED) {
      if (re.test(core)) {
        // Parts captured from the sentence (names, amounts) may themselves be translatable words, e.g. "Settled"
        out = core.replace(re, (...args) => {
          const groups = args.slice(1, -2);
          return reps[lang].replace(/\$(\d)/g, (_, i) => {
            const g = groups[Number(i) - 1] || '';
            return dict[g] || g;
          });
        });
        break;
      }
    }
  }
  return out ? m[1] + out + m[3] : text;
}

export function translate(lang, key) {
  return (dicts[lang] && dicts[lang][key]) || key;
}
