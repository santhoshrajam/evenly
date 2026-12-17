import { Link, NavLink } from 'react-router-dom';
import { Home, ReceiptText, User, Users, Wallet } from 'lucide-react';
import { useSettings } from '../context/SettingsContext';
import InstallButton from './InstallButton';
import Logo from './Logo';

export const TABS = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/groups', label: 'Groups', icon: Users },
  { to: '/activity', label: 'Activity', icon: ReceiptText },
  { to: '/balances', label: 'Balances', icon: Wallet },
  { to: '/profile', label: 'Profile', icon: User },
];

/** Phones and tablets: flat bar fixed to the bottom of the screen (hidden on laptops, which get SideNav) */
export default function BottomNav() {
  const { t } = useSettings();
  return (
    <nav aria-label="Primary navigation" className="lg:hidden sticky bottom-0 w-full z-30 bg-white dark:bg-dark-surface-container-lowest border-t border-light-outline-variant dark:border-dark-outline-variant pb-[env(safe-area-inset-bottom)]">
      <ul className="grid grid-cols-5 items-stretch max-w-2xl mx-auto">
        {TABS.map(({ to, label, icon: Icon, end }) => (
          <li key={to}>
            <NavLink
              data-tour={`nav-${label.toLowerCase()}`}
              to={to}
              end={end}
              className={({ isActive }) =>
                `relative min-h-[52px] sm:min-h-[58px] w-full flex flex-col items-center justify-center gap-0.5 sm:gap-1 px-0.5 ${isActive ? 'text-light-primary dark:text-dark-primary' : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'}`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && <span aria-hidden="true" className="absolute top-0 left-1/2 -translate-x-1/2 h-[3px] w-8 rounded-b-full bg-light-primary dark:bg-dark-primary" />}
                  <Icon size={21} strokeWidth={isActive ? 2.4 : 2} aria-hidden="true" />
                  <span className={`font-label text-[11px] leading-tight text-center line-clamp-1 ${isActive ? 'font-bold' : 'font-semibold'}`}>{t(label)}</span>
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Laptops and desktops: navigation as a left sidebar */
export function SideNav() {
  const { t } = useSettings();
  return (
    <aside className="hidden lg:flex sticky top-0 h-screen w-60 shrink-0 flex-col gap-1 border-r border-light-outline-variant dark:border-dark-outline-variant bg-white dark:bg-dark-surface-container-lowest px-3 py-5">
      <Link to="/" aria-label="Evenly home" title="Home" className="mx-3 mb-6 self-start rounded-xl">
        <Logo size={34} />
      </Link>
      <nav aria-label="Primary navigation">
        <ul className="flex flex-col gap-1">
          {TABS.map(({ to, label, icon: Icon, end }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={end}
                className={({ isActive }) =>
                  `min-h-[44px] w-full rounded-xl px-3 flex items-center gap-3 font-label text-label-lg ${isActive ? 'bg-light-primary-container text-light-on-primary-container dark:bg-dark-primary-container dark:text-dark-on-primary-container font-bold' : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container'}`
                }
              >
                <Icon size={20} aria-hidden="true" />
                {t(label)}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <div className="mt-auto px-1">
        <InstallButton variant="side" />
      </div>
    </aside>
  );
}
