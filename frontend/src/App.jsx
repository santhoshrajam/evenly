import { Suspense, lazy } from 'react';
import { Route, Routes } from 'react-router-dom';
import WakingNotice from './components/WakingNotice';
import { PageLoader } from './components/StateViews';
import MainLayout from './layouts/MainLayout';
import TaskLayout from './layouts/TaskLayout';
import RequireAuth, { PublicOnly } from './layouts/RequireAuth';
import SignIn from './pages/SignIn';
import Home from './pages/Home';

const CompleteProfile = lazy(() => import('./pages/CompleteProfile'));
const Groups = lazy(() => import('./pages/Groups'));
const Activity = lazy(() => import('./pages/Activity'));
const Balances = lazy(() => import('./pages/Balances'));
const Profile = lazy(() => import('./pages/Profile'));
const AddExpense = lazy(() => import('./pages/AddExpense'));
const ExpenseDetail = lazy(() => import('./pages/ExpenseDetail'));
const CreateGroup = lazy(() => import('./pages/CreateGroup'));
const GroupDetail = lazy(() => import('./pages/GroupDetail'));
const JoinGroup = lazy(() => import('./pages/JoinGroup'));
const Settle = lazy(() => import('./pages/Settle'));
const Reminders = lazy(() => import('./pages/Reminders'));
const SettlementSummary = lazy(() => import('./pages/SettlementSummary'));
const PaymentTracker = lazy(() => import('./pages/PaymentTracker'));
const Help = lazy(() => import('./pages/Help'));
const Rewards = lazy(() => import('./pages/Rewards'));
const Scoreboard = lazy(() => import('./pages/Scoreboard'));
const Spending = lazy(() => import('./pages/Spending'));
const Notifications = lazy(() => import('./pages/Notifications'));
const Chats = lazy(() => import('./pages/Chats'));
const ChatRoom = lazy(() => import('./pages/ChatRoom'));
const NotFound = lazy(() => import('./pages/NotFound'));

export default function App() {
  return (
    <div className="min-h-screen w-full bg-light-surface dark:bg-dark-surface flex flex-col">
      <WakingNotice />
      <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route path="/sign-in" element={<PublicOnly><SignIn /></PublicOnly>} />
        <Route path="/sign-up" element={<PublicOnly><SignIn /></PublicOnly>} />
        <Route path="/log-in" element={<PublicOnly><SignIn /></PublicOnly>} />
        <Route element={<RequireAuth />}>
          <Route path="/complete-profile" element={<div className="w-full max-w-md mx-auto flex-1 flex flex-col"><CompleteProfile /></div>} />
          <Route element={<MainLayout />}>
            <Route index element={<Home />} />
            <Route path="groups" element={<Groups />} />
            <Route path="activity" element={<Activity />} />
            <Route path="balances" element={<Balances />} />
            <Route path="profile" element={<Profile />} />
          </Route>
          <Route element={<TaskLayout />}>
            <Route path="expenses/new" element={<AddExpense />} />
            <Route path="expenses/:id" element={<ExpenseDetail />} />
            <Route path="expenses/:id/edit" element={<AddExpense />} />
            <Route path="groups/new" element={<CreateGroup />} />
            <Route path="groups/:id" element={<GroupDetail />} />
            <Route path="join/:code" element={<JoinGroup />} />
            <Route path="settle" element={<Settle />} />
            <Route path="reminders" element={<Reminders />} />
            <Route path="settlement-summary" element={<SettlementSummary />} />
            <Route path="tracker" element={<PaymentTracker />} />
            <Route path="help" element={<Help />} />
            <Route path="scoreboard" element={<Scoreboard />} />
            <Route path="spending" element={<Spending />} />
            <Route path="rewards" element={<Rewards />} />
            <Route path="notifications" element={<Notifications />} />
            <Route path="chats" element={<Chats />} />
            <Route path="chats/:id" element={<ChatRoom />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Route>
      </Routes>
      </Suspense>
    </div>
  );
}
