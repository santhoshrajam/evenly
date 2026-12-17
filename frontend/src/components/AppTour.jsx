import { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';
import { fit } from '../utils/fit';
import { btnPrimary, btnSoft, cx, textMain, textMuted } from '../utils/ui';

/**
 * Interactive help tour: a spotlight walks a new user through the real controls on the Home
 * screen. Elements are found by their `data-tour` attribute, and a step whose element isn't on
 * screen (e.g. no groups yet) is skipped automatically. Skip is available on every step and with Esc.
 */
const STEPS = [
  { target: null, title: 'How EVENLY works', body: 'You pay, you log the split, and EVENLY reminds your friends privately, so you never have to ask. Four quick tips:' },
  { target: 'create-group', title: '1. Make a group', body: 'Create a group for your office lunch, trip or flat, and invite friends with a WhatsApp link.' },
  { target: 'add-expense', title: '2. Log the bill right after paying', body: 'Add the amount and who shared it. Equal, exact, percent or shares. Takes 30 seconds.' },
  { target: 'balance', title: '3. See who owes what', body: 'Each friend sees only their own share, and pays you through any UPI app.' },
  { target: null, title: '4. EVENLY does the reminding', body: 'Turn on auto-reminders in a group and EVENLY nudges friends privately, never in the group chat. Replay this tour any time from Help.' },
];

const PAD = 8;
const find = (key) => (key ? document.querySelector(`[data-tour="${key}"]`) : null);
const visible = (el) => {
  if (!el) return false;
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0;
};

export default function AppTour() {
  const { finishTour } = useAuth();
  const { t } = useSettings();
  const [i, setI] = useState(0);
  const [rect, setRect] = useState(null);
  const [vw, setVw] = useState(window.innerWidth / fit());
  const [vh, setVh] = useState(window.innerHeight / fit());
  const step = STEPS[i];
  const last = i === STEPS.length - 1;

  // Skip forward/back over steps whose element isn't rendered (e.g. no groups yet)
  const go = useCallback((dir) => {
    let n = i + dir;
    while (n > 0 && n < STEPS.length - 1 && STEPS[n].target && !visible(find(STEPS[n].target))) n += dir;
    setI(Math.max(0, Math.min(STEPS.length - 1, n)));
  }, [i]);

  const measure = useCallback(() => {
    setVw(window.innerWidth / fit());
    setVh(window.innerHeight / fit());
    const el = find(step.target);
    if (!visible(el)) return setRect(null);
    const z = fit();
    const r = el.getBoundingClientRect();
    return setRect({ top: r.top / z - PAD, left: r.left / z - PAD, width: r.width / z + PAD * 2, height: r.height / z + PAD * 2 });
  }, [step.target]);

  useLayoutEffect(() => {
    const el = find(step.target);
    if (visible(el)) {
      // elements inside the sticky header / bottom nav never need scrolling
      const sticky = el.closest('header, nav');
      if (!sticky) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
    measure();
    const id = setTimeout(measure, 350); // after the smooth scroll settles
    return () => clearTimeout(id);
  }, [i, step.target, measure]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') finishTour();
      if (e.key === 'ArrowRight') (last ? finishTour() : go(1));
      if (e.key === 'ArrowLeft' && i > 0) go(-1);
    };
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
      window.removeEventListener('keydown', onKey);
    };
  }, [measure, go, last, i, finishTour]);

  // Card position: below the highlight if there's room, otherwise above; centred when no target
  const cardW = Math.min(340, vw - 32);
  let cardStyle = { width: cardW, left: (vw - cardW) / 2, top: Math.max(16, vh / 2 - 120) };
  if (rect) {
    const left = Math.min(Math.max(16, rect.left + rect.width / 2 - cardW / 2), vw - cardW - 16);
    const below = rect.top + rect.height + 12;
    cardStyle = vh - below > 230 ? { width: cardW, left, top: below } : { width: cardW, left, bottom: vh - rect.top + 12 };
  }

  const progress = `${i + 1} / ${STEPS.length}`;
  return (
    <div className="fixed inset-0 z-[55]" role="dialog" aria-modal="true" aria-labelledby="tour-title" aria-describedby="tour-body">
      {/* click-blocker + dim (the spotlight's huge shadow does the dimming when there is a target) */}
      <div className={cx('absolute inset-0', !rect && 'bg-black/55')} />
      {rect && (
        <div
          aria-hidden="true"
          className="absolute rounded-xl ring-2 ring-white/90 pointer-events-none transition-all duration-surface-enter ease-surface-enter"
          style={{ ...rect, boxShadow: '0 0 0 9999px rgba(0,0,0,0.55)' }}
        />
      )}

      <div className="absolute rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant shadow-lg p-4 flex flex-col gap-3" style={cardStyle}>
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className={cx('font-mono text-label-sm', textMuted)}>{progress}</p>
            <h2 id="tour-title" className={cx('font-title text-title-lg', textMain)}>{step.title}</h2>
          </div>
          {!last && (
            <button type="button" onClick={finishTour} aria-label="Skip tour" title="Skip tour" className={cx('w-11 h-11 -mr-2 -mt-2 rounded-full flex items-center justify-center hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container', textMuted)}>
              <X size={18} aria-hidden="true" />
            </button>
          )}
        </div>
        <p id="tour-body" className={cx('font-body text-body-md', textMuted)}>{step.body}</p>

        <div className="h-1 rounded-full bg-light-outline-variant dark:bg-dark-outline-variant overflow-hidden" aria-hidden="true">
          <div className="h-full bg-light-primary dark:bg-dark-primary transition-all duration-surface-enter" style={{ width: `${((i + 1) / STEPS.length) * 100}%` }} />
        </div>

        <div className="flex items-center justify-between gap-2">
          {!last ? (
            <button type="button" onClick={finishTour} className={cx('min-h-[44px] px-2 font-label text-label-md', 'text-light-primary dark:text-dark-primary')}>{t('Skip')} tour</button>
          ) : <span />}
          <div className="flex gap-2">
            {i > 0 && <button type="button" onClick={() => go(-1)} className={cx(btnSoft, 'px-4 text-label-md')}>{t('Back')}</button>}
            {last ? (
              <button type="button" onClick={finishTour} className={cx(btnPrimary, 'px-5 text-label-md')}>{t('Get Started')}</button>
            ) : (
              <button type="button" onClick={() => go(1)} className={cx(btnPrimary, 'px-5 text-label-md')}>{i === 0 ? 'Start tour' : t('Next')}</button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
