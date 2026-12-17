import { useNavigate } from 'react-router-dom';
import { RefreshCw, UserPlus, Users as UsersIcon } from 'lucide-react';
import { Groups as GroupsApi, errMsg } from '../services/api';
import { useAsync } from '../hooks/useAsync';
import { useSettings } from '../context/SettingsContext';
import { useToast } from '../context/ToastContext';
import GroupCard from '../components/GroupCard';
import { StoryArt } from '../components/Friends';
import { EmptyState, ErrorState, Skeleton } from '../components/StateViews';
import { btnOutline, btnPrimary, btnSoft, cardLg, cx, pageMain, textMain, textMuted } from '../utils/ui';

const HOW = [
  { title: 'You pay. Add the bill.', body: 'It takes 30 seconds, right at the table.' },
  { title: 'Each friend sees only their share.', body: 'They pay you on any UPI app.' },
  { title: 'We remind them. You relax.', body: 'Reminders are private. You just confirm the money.' },
];

/** Shown while there are only one or two groups, so the page is useful instead of empty */
function HowItWorks({ t }) {
  return (
    <section aria-label={t('How it works')} className="flex flex-col gap-3 pt-2">
      <h2 className={cx('font-headline text-title-lg', textMain)}>{t('How it works')}</h2>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 lg:gap-4">
        {HOW.map((s, i) => (
          <div key={s.title} className={cx(cardLg, 'overflow-hidden p-3 flex lg:flex-col items-center lg:items-stretch gap-4')}>
            <StoryArt step={i} t={t} className="w-28 lg:w-[82%] lg:mx-auto h-auto shrink-0" />
            <div className="min-w-0 lg:px-2 lg:pb-2 flex flex-col gap-1">
              <h3 className={cx('font-title text-title-md lg:text-[18px] text-balance', textMain)}>{t(s.title)}</h3>
              <p className={cx('font-body text-body-md', textMuted)}>{t(s.body)}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/** VIEW 2: Groups – real loading / empty / error states; pinned groups first (Feature 6) */
export default function Groups() {
  const navigate = useNavigate();
  const { t, hideAmounts } = useSettings();
  const toast = useToast();
  const { data, loading, error, reload, refresh, setData } = useAsync(() => GroupsApi.list(), [], { cacheKey: 'groups' });

  const togglePin = async (g) => {
    // optimistic: move it immediately, then re-sync with the server's order
    setData({ groups: data.groups.map((x) => (x.id === g.id ? { ...x, pinned: !g.pinned } : x)).sort((a, b) => Number(b.pinned) - Number(a.pinned)) });
    try {
      await GroupsApi.pin(g.id, !g.pinned);
      toast(g.pinned ? `Unpinned ${g.name}` : `Pinned ${g.name} to the top`);
    } catch (e) {
      toast(errMsg(e));
    }
    refresh();
  };

  return (
    <main className={pageMain}>
      <div className="flex items-center gap-2">
        <button type="button" onClick={() => navigate('/groups/new')} className={cx(btnPrimary, 'flex-1 inline-flex items-center justify-center gap-2 py-3 text-label-lg')}>
          <UserPlus size={18} aria-hidden="true" /> {t('Create Group')}
        </button>
        <button type="button" onClick={reload} aria-label="Refresh groups" title="Refresh" className={cx(btnOutline, 'px-3 py-2 inline-flex items-center gap-1.5 text-label-sm')}>
          <RefreshCw size={16} aria-hidden="true" className={loading ? 'animate-spin' : ''} /> Refresh
        </button>
      </div>

      {loading && !data && <Skeleton rows={3} />}
      {error && <ErrorState title="Couldn't load your groups" message="Check your internet connection and try again." onRetry={reload} />}
      {data && data.groups.length === 0 && (
        <EmptyState art="groups" icon={UsersIcon} title="No groups yet" body="Create a group for your trip, flatmates, or dinner club.">
          <div className="flex gap-2">
            <button type="button" onClick={() => navigate('/groups/new')} className={cx(btnPrimary, 'px-5 py-2.5 text-label-md')}>{t('Create Group')}</button>
            <button type="button" onClick={() => navigate('/help')} className={cx(btnSoft, 'px-4 py-2.5 text-label-md')}>How it works</button>
          </div>
        </EmptyState>
      )}
      {data && data.groups.length > 0 && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {data.groups.map((g) => <GroupCard key={g.id} group={g} variant={data.groups.length === 1 ? 'cover' : 'list'} onTogglePin={togglePin} />)}
        </div>
      )}
      {data && data.groups.length > 0 && data.groups.length < 3 && !hideAmounts && <HowItWorks t={t} />}
    </main>
  );
}
