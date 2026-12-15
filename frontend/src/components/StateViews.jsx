import { CloudOff, Loader2 } from 'lucide-react';
import { btnPrimary, card, cx, textMain, textMuted } from '../utils/ui';
import { useSettings } from '../context/SettingsContext';
import { AllSettledArt, EmptyExpensesArt, EmptyGroupsArt, NotFoundArt } from './Art';
import { LogoMark } from './Logo';

const ARTS = { groups: EmptyGroupsArt, expenses: EmptyExpensesArt, settled: AllSettledArt, lost: NotFoundArt };

/** Loading skeleton cards (prototype's animate-pulse placeholders) */
export function Skeleton({ rows = 2 }) {
  return (
    <div className="flex flex-col gap-3" aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant/70 dark:border-dark-outline-variant shadow-card p-4 animate-pulse flex flex-col gap-2">
          <div className="h-4 w-36 rounded bg-light-surface-container dark:bg-dark-surface-container" />
          <div className="h-3 w-48 rounded bg-light-surface-container-low dark:bg-dark-surface-container-low" />
        </div>
      ))}
    </div>
  );
}

export function ErrorState({ title = "Couldn't load this", message, onRetry }) {
  const { t } = useSettings();
  return (
    <div role="alert" className="rounded-xl bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container p-5 text-center flex flex-col items-center gap-3">
      <CloudOff size={28} aria-hidden="true" />
      <p className="font-title text-title-md">{title}</p>
      {message && <p className="font-body text-body-sm">{message}</p>}
      {onRetry && (
        <button type="button" onClick={onRetry} className={cx(btnPrimary, 'px-5 py-2.5 text-label-md')}>
          {t('Retry')}
        </button>
      )}
    </div>
  );
}

export function EmptyState({ icon: Icon, art, title, body, children }) {
  const Art = art && ARTS[art];
  return (
    <div className={cx(card, 'p-6 pt-5 text-center flex flex-col items-center gap-2.5 animate-pop-in')}>
      {Art ? (
        <Art className="w-full max-w-[240px] h-auto" />
      ) : Icon && (
        <div className="w-14 h-14 rounded-2xl bg-brand text-white flex items-center justify-center">
          <Icon size={26} aria-hidden="true" />
        </div>
      )}
      <h2 className={cx('font-headline text-headline-md', textMain)}>{title}</h2>
      {body && <p className={cx('font-body text-body-md max-w-xs', textMuted)}>{body}</p>}
      {children && <div className="pt-1">{children}</div>}
    </div>
  );
}

export function Spinner({ size = 16 }) {
  return <Loader2 size={size} className="animate-spin" aria-hidden="true" />;
}

/** Full-screen launch view (same as the one in index.html), used while the session is checked */
export function SplashLoader() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4" role="status" aria-label="Evenly is loading">
      <LogoMark size={76} />
      <span className="font-headline text-[28px] font-extrabold tracking-tight text-light-on-surface dark:text-dark-on-surface" data-no-translate>evenly</span>
    </div>
  );
}

export function PageLoader() {
  return (
    <div className="flex-1 flex items-center justify-center py-16 text-light-on-surface-variant dark:text-dark-on-surface-variant">
      <Spinner size={24} />
    </div>
  );
}
