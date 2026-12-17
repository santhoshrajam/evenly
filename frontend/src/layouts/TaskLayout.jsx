import { Suspense } from 'react';
import { Outlet } from 'react-router-dom';
import { TaskHeader } from '../components/Header';
import BottomNav, { SideNav } from '../components/BottomNav';
import { PageLoader } from '../components/StateViews';
import { PageProvider, usePageContext } from '../context/PageContext';

function Header() {
  const { meta } = usePageContext();
  return <TaskHeader title={meta.title} sub={meta.sub} badge={meta.badge} />;
}

/** Task flows (Add Expense, Group Detail, Settle, …): contextual back header + sidebar/bottom nav */
export default function TaskLayout() {
  return (
    <PageProvider>
      <div className="flex-1 flex w-full">
        <SideNav />
        <div className="flex-1 min-w-0 flex flex-col">
          <Header />
          <div className="w-full max-w-2xl lg:max-w-4xl mx-auto flex-1 flex flex-col">
            <Suspense fallback={<PageLoader />}>
              <Outlet />
            </Suspense>
          </div>
          <BottomNav />
        </div>
      </div>
    </PageProvider>
  );
}
