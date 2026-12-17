import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';
import { StoryArt } from './Friends';
import { btnPrimary, btnSoft, cx, textMain, textMuted } from '../utils/ui';

const STEPS = [
  { title: 'You pay. Add the bill.', body: 'It takes 30 seconds, right at the table.' },
  { title: 'Each friend sees only their share.', body: 'They pay you on any UPI app.' },
  { title: 'We remind them. You relax.', body: 'Reminders are private. You just confirm the money.' },
];

/** Feature 10: first-run walkthrough. Completion/skip is saved on the user record in MongoDB. */
export default function Onboarding() {
  const { finishOnboarding } = useAuth();
  const { t, lang } = useSettings();
  const [i, setI] = useState(0);
  const step = STEPS[i];
  const last = i === STEPS.length - 1;
  const body = step.title === 'Earn Rewards' && lang === 'ta' ? '₹1,000-க்கு மேற்பட்ட தகுதியான பரிவர்த்தனைகளுக்கு 2 நாணயங்கள் பெறுங்கள்.' : t(step.body);

  return (
    <div className="fixed inset-0 z-50 bg-light-surface dark:bg-dark-surface flex flex-col" role="dialog" aria-modal="true" aria-labelledby="onb-title">
      <div className="w-full max-w-md lg:max-w-5xl mx-auto flex-1 flex flex-col px-page-margin py-6 lg:py-10 gap-6">
        <div className="flex justify-between items-center">
          <span className={cx('font-mono text-mono-md', textMuted)}>{i + 1} / {STEPS.length}</span>
          {!last && (
            <button type="button" onClick={finishOnboarding} className={cx('min-h-[44px] px-3 font-label text-label-md', 'text-light-primary dark:text-dark-primary')}>
              {t('Skip')}
            </button>
          )}
        </div>
        <div className="flex-1 flex flex-col lg:flex-row items-center justify-center text-center lg:text-left gap-7 lg:gap-14">
          <StoryArt step={i} t={t} className="w-full max-w-[360px] lg:max-w-[520px] lg:flex-1 h-auto" />
          <div className="flex flex-col gap-2 lg:gap-4 lg:flex-1">
            <h1 id="onb-title" className={cx('font-display text-display-lg-mobile lg:text-[44px] lg:leading-[1.15] text-balance', textMain)}>{t(step.title)}</h1>
            <p className={cx('font-body text-body-lg lg:text-[20px] text-pretty', textMuted)}>{body}</p>
          </div>
        </div>
        <div className="flex justify-center gap-2" aria-label={`Step ${i + 1} of ${STEPS.length}`}>
          {STEPS.map((s, k) => (
            <span key={s.title} className={cx('h-2 rounded-full transition-all duration-surface-enter', k === i ? 'w-6 bg-light-primary dark:bg-dark-primary' : 'w-2 bg-light-outline-variant dark:bg-dark-outline-variant')} />
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3 w-full max-w-md mx-auto">
          <button type="button" disabled={i === 0} onClick={() => setI(i - 1)} className={cx(btnSoft, 'py-3 text-label-lg')}>
            {t('Back')}
          </button>
          {last ? (
            <button type="button" onClick={finishOnboarding} className={cx(btnPrimary, 'py-3 text-label-lg')}>{t('Get Started')}</button>
          ) : (
            <button type="button" onClick={() => setI(i + 1)} className={cx(btnPrimary, 'py-3 text-label-lg')}>{t('Next')}</button>
          )}
        </div>
      </div>
    </div>
  );
}
