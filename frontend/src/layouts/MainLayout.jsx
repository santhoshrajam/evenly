import { Suspense } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { MainHeader } from '../components/Header';
import BottomNav, { SideNav } from '../components/BottomNav';
import AppTour from '../components/AppTour';
import { PageLoader } from '../components/StateViews';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';
import { useAsync } from '../hooks/useAsync';
import { Users } from '../services/api';

const TITLES = { '/': null, '/groups': 'Groups', '/activity': 'Activity', '/balances': 'Balances', '/profile': 'Profile' };

/** Main tabs: sidebar (laptop) or bottom bar (phone) + shared header. Dashboard data is loaded once and shared with Home. */
export default function MainLayout() {
  const { pathname } = useLocation();
  const { user, showTour } = useAuth();
  const { t } = useSettings();
  const dashboard = useAsync(() => Users.dashboard(), [], { cacheKey: 'dashboard' });
  const first = user && user.name ? user.name.split(' ')[0] : '';
  const title = TITLES[pathname] ? t(TITLES[pathname]) : `Hey, ${first}!`;
  const count = dashboard.data ? dashboard.data.activeGroupCount : null;
  const sub = pathname === '/' ? 'Evenly' : `Evenly · ${count === null ? '…' : `${count} active group${count === 1 ? '' : 's'}`}`;
  return (
    <div className="flex-1 flex w-full">
      <SideNav />
      <div className="flex-1 min-w-0 flex flex-col">
        <MainHeader title={title} sub={sub} />
        <div className={`w-full max-w-2xl ${pathname === '/' ? 'lg:max-w-6xl' : 'lg:max-w-4xl'} mx-auto flex-1 flex flex-col`}>
          <Suspense fallback={<PageLoader />}>
            <Outlet context={{ dashboard }} />
          </Suspense>
        </div>
        <BottomNav />
      </div>
      {showTour && pathname === '/' && dashboard.data && <AppTour />}
    </div>
  );
}
