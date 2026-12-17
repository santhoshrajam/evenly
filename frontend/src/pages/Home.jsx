import { greeting } from '../utils/greeting';
import { useNavigate, useOutletContext } from 'react-router-dom';
import {
  ArrowDown, ArrowLeftRight, ArrowRight, ArrowUp, Banknote, BedDouble, Car, ChevronRight, Clapperboard, Coins, History,
  BellRing, Link2, Pin, PieChart, PinOff, Plus, ReceiptText, ShoppingBag, Sparkles, UserPlus, UtensilsCrossed, Zap,
} from 'lucide-react';
import { useSettings } from '../context/SettingsContext';
import { useToast } from '../context/ToastContext';
import { Activity as ActivityApi, Groups, Insights, errMsg } from '../services/api';
import { useAsync } from '../hooks/useAsync';
import { inr } from '../utils/money';
import { card, cardLg, cx, textMain, textMuted } from '../utils/ui';
import Avatar from '../components/Avatar';
import { HideAmountsToggle } from '../components/Header';
import { FriendsRow } from '../components/Friends';
import { GroupBanner } from '../components/Art';
import { ErrorState, Skeleton } from '../components/StateViews';

const CATEGORY_ICON = {
  'Food & Dining': { icon: UtensilsCrossed, tone: 'bg-[#FCEDEA] text-[#B5473A] dark:bg-[#3a2420] dark:text-[#f0a596]' },
  'Travel & Fuel': { icon: Car, tone: 'bg-[#E8F0FA] text-[#35618F] dark:bg-[#1e2a38] dark:text-[#9cbde0]' },
  Shopping: { icon: ShoppingBag, tone: 'bg-[#FDF1E1] text-[#A15C12] dark:bg-[#3a2a14] dark:text-[#f0b46a]' },
  Stay: { icon: BedDouble, tone: 'bg-[#E9F3F2] text-[#2F6F69] dark:bg-[#1c3330] dark:text-[#8fd0c7]' },
  Utilities: { icon: Zap, tone: 'bg-[#F7F2DE] text-[#8A6D12] dark:bg-[#34301a] dark:text-[#e0c56a]' },
  Entertainment: { icon: Clapperboard, tone: 'bg-[#F1ECF5] text-[#6B5383] dark:bg-[#2c2533] dark:text-[#c2acd8]' },
};
const OTHER = { icon: ReceiptText, tone: 'bg-light-surface-container text-light-on-surface-variant dark:bg-dark-surface-container dark:text-dark-on-surface-variant' };
const PAYMENT = { icon: ArrowLeftRight, tone: 'bg-success-container text-success dark:bg-[#18301f] dark:text-[#7fd39a]' };

/** One group shown as a big picture card */
function GroupCover({ group, onTogglePin }) {
  const navigate = useNavigate();
  const { t } = useSettings();
  const net = group.myNetPaise;
  const open = () => navigate(`/groups/${group.id}`);
  const status = net < 0 ? <span className="text-light-error dark:text-dark-error">{t('You owe')} {inr(-net)}</span>
    : net > 0 ? <span className="text-success">{t('You get')} {inr(net)}</span>
    : <span className={textMuted}>{group.expenseCount === 0 ? t('No bills yet') : `${t('Settled')} ✓`}</span>;
  const faces = group.memberPreview || [];
  return (
    <div role="button" tabIndex={0} onClick={open} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), open())} className={cx(cardLg, 'press overflow-hidden cursor-pointer hover:border-light-outline dark:hover:border-dark-outline')}>
      <div className="relative h-24 sm:h-28">
        {group.coverImageUrl ? <img src={group.coverImageUrl} alt="" className="w-full h-full object-cover" /> : <GroupBanner type={group.type} className="w-full h-full" />}
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />
        <div className="absolute top-3 left-3 flex items-center rounded-full bg-white/90 shadow-soft pr-3.5">
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onTogglePin(group); }}
            aria-pressed={group.pinned}
            aria-label={group.pinned ? `Unpin ${group.name}` : `Pin ${group.name}`}
            className={cx('press w-9 h-9 rounded-full flex items-center justify-center', group.pinned ? 'text-light-primary' : 'text-light-on-surface-variant')}
          >
            {group.pinned ? <Pin size={16} className="fill-current" aria-hidden="true" /> : <PinOff size={16} aria-hidden="true" />}
          </button>
          <span className="font-label text-label-md font-bold text-light-on-surface pl-1">{group.type || 'Group'}</span>
        </div>
        <h3 className="absolute bottom-3 left-4 right-4 font-headline text-title-lg font-bold text-white truncate drop-shadow">{group.name}</h3>
      </div>
      <div className="px-3.5 sm:px-4 py-2 sm:py-3 flex items-center justify-between gap-3">
        <div className="min-w-0 flex items-center gap-2.5">
          {faces.length > 0 && <div className="flex -space-x-1.5 shrink-0">{faces.map((m) => <Avatar key={m.id} user={m} size="w-8 h-8" />)}</div>}
          <p className={cx('font-body text-body-md truncate', textMuted)}>{group.memberCount} members · {group.expenseCount} expense{group.expenseCount === 1 ? '' : 's'}</p>
        </div>
        <p className="font-label text-label-lg font-bold tabular-nums shrink-0 inline-flex items-center gap-1">{status}<ChevronRight size={18} className={textMuted} aria-hidden="true" /></p>
      </div>
    </div>
  );
}

/** Recent activity row (expense or payment) */
function ActivityRow({ item }) {
  const navigate = useNavigate();
  const isExpense = item.kind === 'expense';
  const look = isExpense ? CATEGORY_ICON[item.category] || OTHER : PAYMENT;
  const Icon = look.icon;
  const title = isExpense ? item.title : item.direction === 'out' ? `You paid ${item.to ? item.to.name : ''}` : `${item.from ? item.from.name : ''} paid you`;
  const sub = isExpense ? `Paid by ${item.paidByYou ? 'you' : (item.paidBy && item.paidBy.name) || 'someone'} · ${item.groupName}` : `Settlement · ${item.groupName}`;
  const go = () => (isExpense ? navigate(`/expenses/${item.id}`) : navigate('/balances'));
  return (
    <button type="button" onClick={go} className={cx(card, 'press cv-auto w-full min-h-[44px] px-3 py-2.5 sm:p-3.5 flex items-center gap-3 text-left hover:border-light-outline dark:hover:border-dark-outline')}>
      <span className={cx('w-9 h-9 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center shrink-0', look.tone)}><Icon size={20} aria-hidden="true" /></span>
      <span className="min-w-0 flex-1">
        <span className={cx('block font-title text-[14px] leading-5 font-semibold sm:text-title-md truncate', textMain)}>{title}</span>
        <span className={cx('block font-body text-body-sm truncate', textMuted)}>{sub}</span>
      </span>
      <span className="text-right shrink-0">
        <span className={cx('block font-headline text-[15px] leading-5 font-semibold sm:text-title-lg tabular-nums', textMain)}>{inr(item.amountPaise)}</span>
        {isExpense && item.mySharePaise > 0 && <span className={cx('block font-body text-body-sm tabular-nums', textMuted)}>your share {inr(item.mySharePaise)}</span>}
      </span>
      <ChevronRight size={18} className={cx('shrink-0', textMuted)} aria-hidden="true" />
    </button>
  );
}

function SectionHead({ title, onSeeAll }) {
  const { t } = useSettings();
  return (
    <div className="flex items-center justify-between">
      <h2 className={cx('font-headline text-[16px] leading-6 sm:text-title-lg font-bold', textMain)}>{title}</h2>
      <button type="button" onClick={onSeeAll} className="min-h-[44px] px-1 inline-flex items-center gap-1 font-label text-label-lg font-bold text-light-primary dark:text-dark-primary hover:underline">
        {t('See all')} <ArrowRight size={16} aria-hidden="true" />
      </button>
    </div>
  );
}

/** VIEW 1: Home dashboard – every number comes from /users/me/dashboard (computed from MongoDB) */
export default function Home() {
  const { dashboard } = useOutletContext();
  const { t } = useSettings();
  const toast = useToast();
  const navigate = useNavigate();
  const { data, loading, error, reload, refresh } = dashboard;
  const spending = useAsync(() => Insights.spending(), [], { cacheKey: 'spending-home' });
  const activity = useAsync(() => ActivityApi.list(), [], { cacheKey: 'activity' });

  const togglePin = async (g) => {
    try {
      await Groups.pin(g.id, !g.pinned);
      toast(g.pinned ? `Unpinned ${g.name}` : `Pinned ${g.name}`);
      refresh();
    } catch (e) {
      toast(errMsg(e));
    }
  };

  if (error) return <main className="flex-1 px-page-margin pt-4 pb-6"><ErrorState title="Couldn't load your dashboard" message={error} onRetry={reload} /></main>;

  const net = data ? data.netPaise : 0;
  const owe = data ? data.owePaise : 0;
  const owed = data ? data.owedPaise : 0;
  const pending = data ? data.pendingCount : 0;
  const headline = net < 0 ? `You owe ${inr(-net)}` : net > 0 ? `You're owed ${inr(net)}` : t('All settled up');
  const recent = activity.data ? activity.data.items.slice(0, 4) : [];

  return (
    <main className="flex-1 px-3.5 sm:px-page-margin pt-3 sm:pt-4 pb-5 sm:pb-6 flex flex-col gap-3 sm:gap-5">
      {/* Greeting */}
      <section className="relative overflow-hidden rounded-2xl bg-brand-soft px-3.5 sm:px-4 lg:px-7 pt-2.5 sm:pt-4 flex items-end justify-between gap-x-3 sm:gap-x-6">
        <div className="min-w-0 flex flex-col gap-0.5 pb-3 sm:pb-5 lg:pb-7">
          <p className="font-label text-[13px] leading-5 sm:text-title-md font-bold text-light-primary dark:text-dark-primary">{t(greeting().text)} {greeting().emoji}</p>
          <h2 className={cx('font-headline text-[15.5px] min-[400px]:text-[17px] sm:text-[21px] lg:text-[28px] leading-snug font-bold text-balance', textMain)}>{t('Split bills. We remind your friends, not you.')}</h2>
        </div>
        <FriendsRow className="w-[124px] min-[400px]:w-[148px] sm:w-[270px] lg:w-[360px] h-auto shrink-0 -mb-1 sm:-mb-2" />
      </section>

      <div className="flex flex-col gap-3 sm:gap-5 lg:grid lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-start">
      <div className="min-w-0 flex flex-col gap-3 sm:gap-5">

      {/* Net balance */}
      <section data-tour="balance" className="relative overflow-hidden rounded-2xl bg-hero p-4 sm:p-5 flex flex-col gap-3 sm:gap-4 text-white">
        <div className="relative flex items-center justify-between gap-3">
          <div className="min-w-0 flex flex-col gap-0.5 sm:gap-1.5 items-start">
            <p className="font-label text-[11px] sm:text-label-md uppercase tracking-wider text-white/70">{t('Your net balance')}</p>
            {loading && !data ? (
              <div className="h-9 w-44 rounded-lg bg-white/15 animate-pulse" />
            ) : (
              <p className="font-display text-[25px] leading-8 font-bold tracking-tight sm:text-display-lg-mobile tabular-nums">{headline}</p>
            )}
            {data && (
              <button type="button" data-tour="pending" onClick={() => navigate('/balances')} className="press mt-1 min-h-[28px] sm:min-h-[32px] inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 text-white/90 font-label text-label-md">
                {`${pending} ${pending === 1 ? 'pending settlement' : 'pending settlements'}`} <ArrowRight size={14} aria-hidden="true" />
              </button>
            )}
          </div>
          <HideAmountsToggle onCard />
        </div>
        <div className="relative grid grid-cols-2 gap-2.5">
          <button type="button" onClick={() => navigate('/balances')} className="press neon-tile min-h-[44px] rounded-xl px-3 py-2 sm:p-3 flex items-center gap-3 text-left">
            <span className="w-9 h-9 rounded-full bg-white text-light-error hidden min-[400px]:flex items-center justify-center shrink-0"><ArrowUp size={18} aria-hidden="true" /></span>
            <span className="min-w-0">
              <span className="block font-body text-body-sm text-white/75 whitespace-nowrap">{t('You owe')}</span>
              <span className="block font-title text-[15px] min-[390px]:text-[16px] font-bold tabular-nums whitespace-nowrap tracking-tight">{inr(owe)}</span>
            </span>
          </button>
          <button type="button" onClick={() => navigate('/balances')} className="press neon-tile min-h-[44px] rounded-xl px-3 py-2 sm:p-3 flex items-center gap-3 text-left">
            <span className="w-9 h-9 rounded-full bg-white text-success hidden min-[400px]:flex items-center justify-center shrink-0"><ArrowDown size={18} aria-hidden="true" /></span>
            <span className="min-w-0">
              <span className="block font-body text-body-sm text-white/75 whitespace-nowrap">{t('Owed to you')}</span>
              <span className="block font-title text-[15px] min-[390px]:text-[16px] font-bold tabular-nums whitespace-nowrap tracking-tight">{inr(owed)}</span>
            </span>
          </button>
        </div>
        <button type="button" onClick={() => navigate(owe > 0 ? '/settle' : '/balances')} className="relative press min-h-[44px] sm:min-h-[46px] w-full rounded-xl bg-white text-[#0d5f58] font-label text-[15px] sm:text-title-md font-bold hover:bg-white/95">
          {owe > 0 ? `Settle ${inr(owe)} now` : owed > 0 ? t('Remind friends to pay') : t('View balances')}
        </button>
      </section>

      {/* This month: my share of shared bills, with the biggest category */}
      {data && data.groups.length > 0 && (
        <button type="button" onClick={() => navigate('/spending')} className={cx(cardLg, 'press min-h-[44px] px-3.5 sm:px-4 py-2.5 sm:py-3.5 flex items-center gap-3 text-left')}>
          <span className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-brand-soft text-light-primary dark:text-dark-primary flex items-center justify-center shrink-0"><PieChart size={20} aria-hidden="true" /></span>
          <span className="min-w-0 flex-1">
            <span className={cx('block font-body text-body-sm', textMuted)}>{t('You spent this month')}</span>
            <span className={cx('block font-headline text-title-lg font-bold tabular-nums', textMain)}>{spending.data ? inr(spending.data.totalPaise) : '…'}</span>
          </span>
          {spending.data && spending.data.categories[0] && (
            <span className={cx('text-right shrink-0 font-body text-body-sm', textMuted)}><span className={cx('block font-label text-label-lg font-bold tabular-nums', textMain)}>{spending.data.categories[0].percent}%</span>{t(spending.data.categories[0].category)}</span>
          )}
          <ChevronRight size={18} className={cx('shrink-0', textMuted)} aria-hidden="true" />
        </button>
      )}

      {/* First-time guide: shown until the user has a group */}
      {data && data.groups.length === 0 && (
        <section className={cx(cardLg, 'p-3.5 sm:p-4 flex flex-col gap-2.5 sm:gap-3 animate-pop-in')} aria-labelledby="howItWorks">
          <h2 id="howItWorks" className={cx('font-headline text-[17px] leading-6 font-semibold sm:text-headline-md', textMain)}>How EVENLY works</h2>
          <ol className="flex flex-col gap-2 sm:gap-2.5">
            {[
              { icon: ReceiptText, tone: 'bg-light-primary-container text-light-primary dark:bg-dark-primary-container dark:text-dark-primary', head: 'You pay, then log the bill', sub: 'Takes 30 seconds, right at the table.' },
              { icon: Link2, tone: 'bg-light-primary-container text-light-primary dark:bg-dark-primary-container dark:text-dark-primary', head: 'Each friend sees only their share', sub: 'They pay you back through any UPI app.' },
              { icon: BellRing, tone: 'bg-light-primary-container text-light-primary dark:bg-dark-primary-container dark:text-dark-primary', head: 'EVENLY reminds them, not you', sub: 'Private nudges, never in the group chat.' },
            ].map((s, i) => (
              <li key={s.head} className="flex items-center gap-3">
                <span className={cx('w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center shrink-0', s.tone)}><s.icon size={19} aria-hidden="true" /></span>
                <span className="min-w-0">
                  <span className={cx('block font-title text-[14px] leading-5 font-semibold sm:text-title-md', textMain)}>{i + 1}. {s.head}</span>
                  <span className={cx('block font-body text-body-sm', textMuted)}>{s.sub}</span>
                </span>
              </li>
            ))}
          </ol>
          <button type="button" onClick={() => navigate('/groups/new')} className="press min-h-[44px] sm:min-h-[48px] w-full rounded-xl bg-brand text-white font-label text-[15px] sm:text-title-md font-bold">
            Start: create your first group
          </button>
        </section>
      )}

      {/* Quick Actions – colourful tiles */}
      <section className="grid grid-cols-4 gap-2">
        {[
          { tour: 'add-expense', to: '/expenses/new', icon: ReceiptText, label: t('Add Expense') },
          { tour: 'settle', to: '/balances', icon: Banknote, label: t('Settle Up') },
          { tour: 'create-group', to: '/groups/new', icon: UserPlus, label: t('Create Group') },
          { tour: undefined, to: '/activity', icon: History, label: t('View Activity') },
        ].map((a) => (
          <button key={a.label} type="button" data-tour={a.tour} onClick={() => navigate(a.to)} className="press min-h-[44px] px-1 py-1 flex flex-col items-center gap-1.5 sm:gap-2 text-center group">
            <span className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl glass-card text-light-primary dark:text-dark-primary flex items-center justify-center group-hover:bg-light-primary-container dark:group-hover:bg-dark-primary-container"><a.icon size={22} aria-hidden="true" /></span>
            <span className={cx('font-label text-[12px] sm:text-[12.5px] leading-tight font-semibold', textMain)}>{a.label}</span>
          </button>
        ))}
      </section>

      {/* Evenly Smart + Rewards */}
      <section className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-2 sm:gap-2.5">
        <button type="button" data-tour="smart" onClick={() => navigate('/expenses/new?scan=1')} className="press min-h-[44px] rounded-2xl glass-card px-3.5 py-2.5 sm:p-3.5 flex items-center gap-3 text-left">
          <span className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-brand-soft text-light-primary dark:text-dark-primary flex items-center justify-center shrink-0"><Sparkles size={20} aria-hidden="true" /></span>
          <span className="min-w-0 flex-1">
            <span className={cx('block font-title text-[14px] leading-5 font-semibold sm:text-title-md', textMain)}>{t('Evenly Smart')}</span>
            <span className={cx('block font-body text-body-sm truncate', textMuted)}>{t('Scan bill to auto-fill & split.')}</span>
          </span>
          <ChevronRight size={18} className={textMuted} aria-hidden="true" />
        </button>
        <button type="button" data-tour="rewards" onClick={() => navigate('/rewards')} className="press min-h-[44px] rounded-2xl glass-card px-3.5 py-2.5 sm:p-3.5 flex items-center gap-3 text-left">
          <span className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-[#FDF1E1] text-[#B45309] dark:bg-[#3a2a14] dark:text-[#f0b46a] flex items-center justify-center shrink-0"><Coins size={20} aria-hidden="true" /></span>
          <span className="min-w-0 flex-1">
            <span className={cx('block font-title text-[14px] leading-5 font-semibold sm:text-title-md', textMain)}>{t('Rewards')}</span>
            <span className={cx('block font-body text-body-sm tabular-nums', textMuted)}>{data ? data.coins : 0} coins</span>
          </span>
          <ChevronRight size={18} className={textMuted} aria-hidden="true" />
        </button>
      </section>

      </div>
      <div className="min-w-0 flex flex-col gap-3 sm:gap-5">
      {/* Your Groups */}
      <section data-tour="groups" className="flex flex-col gap-2 sm:gap-3">
        <SectionHead title={t('Your Groups')} onSeeAll={() => navigate('/groups')} />
        {loading && !data && <Skeleton rows={2} />}
        {data && data.groups.slice(0, 2).map((g) => <GroupCover key={g.id} group={g} onTogglePin={togglePin} />)}
        <button type="button" onClick={() => navigate('/groups/new')} className="press min-h-[46px] sm:min-h-[56px] w-full rounded-2xl border border-dashed border-light-outline dark:border-dark-outline flex items-center justify-center gap-2 font-label text-[15px] sm:text-title-md font-semibold text-light-primary dark:text-dark-primary hover:bg-light-primary-container/60 dark:hover:bg-dark-primary-container/40">
          <Plus size={20} aria-hidden="true" />
          {t('Create new group')}
        </button>
      </section>

      {/* Recent activity */}
      <section className="flex flex-col gap-2.5">
        <SectionHead title={t('Recent activity')} onSeeAll={() => navigate('/activity')} />
        {activity.loading && !activity.data && <Skeleton rows={2} />}
        {activity.data && recent.length === 0 && (
          <p className={cx('font-body text-body-md text-center py-4', textMuted)}>No expenses yet. Add your first bill and it will show up here.</p>
        )}
        {recent.map((it) => <ActivityRow key={`${it.kind}-${it.id}`} item={it} />)}
      </section>
      </div>
      </div>
    </main>
  );
}
