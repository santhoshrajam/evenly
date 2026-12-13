import { NavLink } from 'react-router-dom';
import { Home, ReceiptText, User, Users, Wallet } from 'lucide-react';
import { useSettings } from '../context/SettingsContext';

const TABS = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/groups', label: 'Groups', icon: Users },
  { to: '/activity', label: 'Activity', icon: ReceiptText },
  { to: '/balances', label: 'Balances', icon: Wallet },
  { to: '/profile', label: 'Profile', icon: User },
];

/** Shared bottom navigation bar (visible on all authenticated screens) – floating glass pill */
export default function BottomNav() {
  const { t } = useSettings();
  return (
    <nav aria-label="Primary navigation" className="sticky bottom-0 w-full z-30 px-3 pt-2 pb-[max(0.6rem,env(safe-area-inset-bottom))]">
      <ul className="grid grid-cols-5 items-center gap-1 rounded-full glass bg-light-surface-container-lowest/90 dark:bg-dark-surface-container-low/90 border border-light-outline-variant/70 dark:border-dark-outline-variant shadow-soft p-1.5">
        {TABS.map(({ to, label, icon: Icon, end }) => (
          <li key={to}>
            <NavLink
              data-tour={`nav-${label.toLowerCase()}`}
              to={to}
              end={end}
              className={({ isActive }) =>
                `press min-h-[48px] w-full rounded-full flex flex-col items-center justify-center gap-0.5 py-1 ${isActive ? 'bg-brand text-white shadow-glow' : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container'}`
              }
            >
              <Icon size={20} aria-hidden="true" />
              <span className="font-label text-[11px] leading-none font-bold">{t(label)}</span>
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
