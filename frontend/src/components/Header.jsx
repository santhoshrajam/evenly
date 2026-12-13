import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Bell, Moon, Sun, Wallet } from 'lucide-react';
import { useSettings } from '../context/SettingsContext';
import { useAuth } from '../context/AuthContext';
import { useRealtime } from '../context/RealtimeContext';
import { cx, iconBtn, textMain, textMuted } from '../utils/ui';
import Avatar from './Avatar';

const headerCls = 'sticky top-0 z-20 glass bg-light-surface/80 dark:bg-dark-surface/80 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60 px-page-margin py-3 flex items-center justify-between gap-3';

export function ThemeToggle({ small }) {
  const { isDark, toggleTheme } = useSettings();
  const Icon = isDark ? Sun : Moon;
  return (
    <button type="button" onClick={() => toggleTheme()} aria-label="Toggle dark mode" title="Toggle dark mode" className={iconBtn}>
      <Icon size={small ? 18 : 20} aria-hidden="true" />
    </button>
  );
}

/** Shared top app header (main tabs) */
export function MainHeader({ title, sub }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { unread } = useRealtime() || {};
  return (
    <header className={headerCls}>
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-11 h-11 rounded-2xl bg-brand text-white shadow-glow flex items-center justify-center shrink-0 -rotate-6">
          <Wallet size={20} aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <h1 className={cx('font-headline text-headline-md truncate', textMain)}>{title}</h1>
          <p className={cx('font-body text-body-sm truncate', textMuted)}>{sub}</p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <button type="button" data-tour="notifications" onClick={() => navigate('/notifications')} aria-label={`Notifications and reminders${unread ? `, ${unread} unread` : ''}`} title="Notifications and reminders" className={cx(iconBtn, 'relative')}>
          <Bell size={20} aria-hidden="true" />
          {unread > 0 && <span className="absolute top-2 right-2.5 inline-block w-3 h-3 rounded-full bg-light-error dark:bg-dark-error border-2 border-light-surface-container-lowest dark:border-dark-surface-container-lowest" />}
        </button>
        <button type="button" onClick={() => navigate('/profile')} aria-label={`${user ? user.name : ''} profile`} title="Profile" className="press w-11 h-11 rounded-full shrink-0">
          <Avatar user={user} size="w-11 h-11" />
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
        <ThemeToggle small />
        {badge && <span className={cx('font-mono text-mono-md hidden min-[400px]:inline', textMuted)}>{badge}</span>}
      </div>
    </header>
  );
}
