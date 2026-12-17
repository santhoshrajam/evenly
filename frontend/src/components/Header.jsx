import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Bell, Eye, EyeOff, Moon, Sun } from 'lucide-react';
import { useSettings } from '../context/SettingsContext';
import { useAuth } from '../context/AuthContext';
import { useRealtime } from '../context/RealtimeContext';
import { cx, iconBtn, textMain, textMuted } from '../utils/ui';
import Avatar from './Avatar';
import { LogoMark } from './Logo';

const headerCls = 'sticky top-0 z-20 bg-white dark:bg-dark-surface-container-lowest border-b border-light-outline-variant dark:border-dark-outline-variant px-3.5 sm:px-page-margin py-1.5 sm:py-2.5 flex items-center justify-between gap-3';

export function ThemeToggle({ small }) {
  const { isDark, toggleTheme } = useSettings();
  const Icon = isDark ? Sun : Moon;
  return (
    <button type="button" onClick={() => toggleTheme()} aria-label="Toggle dark mode" title="Toggle dark mode" className={iconBtn}>
      <Icon size={small ? 18 : 20} aria-hidden="true" />
    </button>
  );
}

/** Eye button: hide every amount on screen, e.g. on a bus or when someone is looking */
export function HideAmountsToggle({ onCard }) {
  const { hideAmounts, toggleAmounts, t } = useSettings();
  const Icon = hideAmounts ? EyeOff : Eye;
  const text = hideAmounts ? t('Show amounts') : t('Hide amounts');
  return (
    <button type="button" onClick={() => toggleAmounts()} aria-pressed={hideAmounts} aria-label={text} title={text} className={onCard ? 'press w-11 h-11 sm:w-14 sm:h-14 rounded-full bg-white/10 hover:bg-white/20 ring-1 ring-white/20 text-white flex items-center justify-center shrink-0' : iconBtn}>
      <Icon size={onCard ? 22 : 20} aria-hidden="true" />
    </button>
  );
}

/** Shared top app header (main tabs) */
export function MainHeader({ title, sub }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { unread } = useRealtime() || {};
  const { pathname } = useLocation();
  return (
    <header className={headerCls}>
      <div className="flex items-center gap-3 min-w-0">
        <Link to="/" aria-label="Evenly home" title="Home" className="lg:hidden shrink-0 rounded-xl"><LogoMark size={34} /></Link>
        <div className="min-w-0">
          <h1 className={cx('font-headline text-[16px] leading-5 sm:text-title-lg font-bold truncate', textMain)}>{title}</h1>
          <p className={cx('font-body text-body-sm truncate', textMuted)}>{sub}</p>
        </div>
      </div>
      <div className="flex items-center gap-1">
        {/* On Home the eye sits on the balance card itself */}
        {pathname !== '/' && <HideAmountsToggle />}
        <button type="button" data-tour="notifications" onClick={() => navigate('/notifications')} aria-label={`Notifications and reminders${unread ? `, ${unread} unread` : ''}`} title="Notifications and reminders" className={cx(iconBtn, 'relative')}>
          <Bell size={20} aria-hidden="true" />
          {unread > 0 && <span className="absolute top-2 right-2.5 inline-block w-3 h-3 rounded-full bg-light-error dark:bg-dark-error border-2 border-light-surface-container-lowest dark:border-dark-surface-container-lowest" />}
        </button>
        <button type="button" onClick={() => navigate('/profile')} aria-label={`${user ? user.name : ''} profile`} title="Profile" className="press w-10 h-10 rounded-full shrink-0 flex items-center justify-center">
          <Avatar user={user} size="w-9 h-9 sm:w-10 sm:h-10" />
        </button>
      </div>
    </header>
  );
}

/** Task-flow contextual header with back button */
export function TaskHeader({ title, sub, badge = 'INR ₹' }) {
  const navigate = useNavigate();
  const goBack = () => {
    if (window.history.state && window.history.state.idx > 0) navigate(-1);
    else navigate('/');
  };
  return (
    <header className={headerCls}>
      <div className="flex items-center gap-3 min-w-0">
        <button type="button" onClick={goBack} aria-label="Back" title="Go back" className={iconBtn}>
          <ArrowLeft size={20} aria-hidden="true" />
        </button>
        <div className="min-w-0">
          <h1 className={cx('font-headline text-title-lg truncate', textMain)}>{title || 'EVENLY'}</h1>
          {sub && <p className={cx('font-body text-body-sm truncate', textMuted)}>{sub}</p>}
        </div>
      </div>
      <div className="flex items-center gap-2">
        <HideAmountsToggle />
        <ThemeToggle small />
        {badge && <span className={cx('font-mono text-mono-md hidden min-[400px]:inline', textMuted)}>{badge}</span>}
      </div>
    </header>
  );
}
