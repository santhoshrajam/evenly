import { useState } from 'react';
import { HandCoins, PieChart, Wallet } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';
import { btnPrimary, btnSoft, cx, textMain, textMuted } from '../utils/ui';

const STEPS = [
  { icon: Wallet, title: 'Split bills. Never chase friends.', body: 'You pay, log the split in 30 seconds, and EVENLY takes care of getting your money back.' },
  { icon: PieChart, title: 'Everyone sees only their share', body: 'Split equally or unequally. Each friend sees just what they owe and pays you through any UPI app.' },
  { icon: HandCoins, title: 'EVENLY reminds, not you', body: 'Auto-reminders go privately to the friend who owes, never to the group chat. You just confirm when the money arrives.' },
];

/** Feature 10: first-run walkthrough. Completion/skip is saved on the user record in MongoDB. */
export default function Onboarding() {
  const { finishOnboarding } = useAuth();
  const { t, lang } = useSettings();
  const [i, setI] = useState(0);
  const step = STEPS[i];
  const Icon = step.icon;
  const last = i === STEPS.length - 1;
  const body = step.title === 'Earn Rewards' && lang === 'ta' ? '₹1,000-க்கு மேற்பட்ட தகுதியான பரிவர்த்தனைகளுக்கு 2 நாணயங்கள் பெறுங்கள்.' : t(step.body);

  return (
    <div className="fixed inset-0 z-50 bg-light-surface dark:bg-dark-surface flex flex-col" role="dialog" aria-modal="true" aria-labelledby="onb-title">
      <div className="w-full max-w-md mx-auto flex-1 flex flex-col px-page-margin py-8 gap-8">
        <div className="flex justify-between items-center">
          <span className={cx('font-mono text-mono-md', textMuted)}>{i + 1} / {STEPS.length}</span>
          {!last && (
            <button type="button" onClick={finishOnboarding} className={cx('min-h-[44px] px-3 font-label text-label-md', 'text-light-primary dark:text-dark-primary')}>
              {t('Skip')}
            </button>
          )}
        </div>
        <div className="flex-1 flex flex-col items-center justify-center text-center gap-6">
          <div className="w-24 h-24 rounded-xl bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary flex items-center justify-center">
            <Icon size={44} aria-hidden="true" />
          </div>
          <div className="flex flex-col gap-2">
            <h1 id="onb-title" className={cx('font-display text-display-lg-mobile text-balance', textMain)}>{t(step.title)}</h1>
            <p className={cx('font-body text-body-lg text-pretty', textMuted)}>{body}</p>
          </div>
        </div>
        <div className="flex justify-center gap-2" aria-label={`Step ${i + 1} of ${STEPS.length}`}>
          {STEPS.map((s, k) => (
            <span key={s.title} className={cx('h-2 rounded-full transition-all duration-surface-enter', k === i ? 'w-6 bg-light-primary dark:bg-dark-primary' : 'w-2 bg-light-outline-variant dark:bg-dark-outline-variant')} />
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3">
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
