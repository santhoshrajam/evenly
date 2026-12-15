import { ChevronDown, Languages } from 'lucide-react';
import { useSettings } from '../context/SettingsContext';
import { LANGUAGES } from '../utils/i18n';
import { cx, textMain } from '../utils/ui';

/** English / தமிழ் / हिंदी. Each label is written in its own language, so it is never translated. */
export default function LanguagePicker({ compact = false, onChange }) {
  const { lang, setLang } = useSettings();
  const pick = (code) => { setLang(code); if (onChange) onChange(code); };
  if (compact) {
    return (
      <label className={cx('relative inline-flex items-center gap-1.5 h-10 pl-2.5 pr-2 rounded-full border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container', textMain)} data-no-translate>
        <Languages size={17} aria-hidden="true" />
        <span className="sr-only">Language</span>
        <select value={lang} onChange={(e) => pick(e.target.value)} aria-label="Language" className="appearance-none bg-none bg-transparent border-0 py-0 pl-0 pr-5 focus:ring-0 font-label text-label-md font-semibold cursor-pointer">
          {LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.native}</option>)}
        </select>
        <ChevronDown size={14} className="absolute right-2.5 pointer-events-none opacity-70" aria-hidden="true" />
      </label>
    );
  }
  return (
    <div role="radiogroup" aria-label="Language" className="grid grid-cols-3 gap-1 p-1 rounded-full bg-light-surface-container dark:bg-dark-surface-container" data-no-translate>
      {LANGUAGES.map((l) => (
        <button
          key={l.code}
          type="button"
          role="radio"
          aria-checked={lang === l.code}
          onClick={() => pick(l.code)}
          className={cx('min-h-[40px] rounded-full font-label text-label-md', lang === l.code ? 'bg-white text-light-on-surface shadow-soft font-bold dark:bg-dark-surface-container-high dark:text-dark-on-surface' : 'text-light-on-surface-variant dark:text-dark-on-surface-variant')}
        >
          {l.native}
        </button>
      ))}
    </div>
  );
}
