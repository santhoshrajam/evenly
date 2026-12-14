import { useNavigate, useOutletContext } from 'react-router-dom';
import {
  ArrowDown, ArrowLeftRight, ArrowRight, ArrowUp, Banknote, BedDouble, Car, ChevronRight, Clapperboard, Coins, History,
  BellRing, Link2, Pin, PinOff, Plus, ReceiptText, ShoppingBag, Sparkles, UserPlus, UtensilsCrossed, Zap,
} from 'lucide-react';
import { useSettings } from '../context/SettingsContext';
import { useToast } from '../context/ToastContext';
import { Activity as ActivityApi, Groups, errMsg } from '../services/api';
import { useAsync } from '../hooks/useAsync';
import { inr } from '../utils/money';
import { cardLg, cx, textMain, textMuted } from '../utils/ui';
import Avatar from '../components/Avatar';
import { GroupBanner, WalletArt } from '../components/Art';
import { ErrorState, Skeleton } from '../components/StateViews';

const CATEGORY_ICON = {
  'Food & Dining': { icon: UtensilsCrossed, tone: 'bg-[#FFE3EB] text-[#E5374F]' },
  'Travel & Fuel': { icon: Car, tone: 'bg-[#EEE8FF] text-[#6D3BFF]' },
  Shopping: { icon: ShoppingBag, tone: 'bg-[#FFEEDD] text-[#E06A12]' },
  Stay: { icon: BedDouble, tone: 'bg-[#DDF1FF] text-[#1E7FD0]' },
  Utilities: { icon: Zap, tone: 'bg-[#FFF5CC] text-[#B07A00]' },
  Entertainment: { icon: Clapperboard, tone: 'bg-[#F3E3FF] text-[#9A2BD6]' },
};
const OTHER = { icon: ReceiptText, tone: 'bg-[#E9E6F5] text-[#5B5675]' };
const PAYMENT = { icon: ArrowLeftRight, tone: 'bg-[#D9F8EA] text-[#0E9F6E]' };

/** One group shown as a big picture card */
function GroupCover({ group, onTogglePin }) {
  const navigate = useNavigate();
  const { t } = useSettings();
  const net = group.myNetPaise;
  const open = () => navigate(`/groups/${group.id}`);
  const status = net < 0 ? <span className="text-light-error dark:text-dark-error">{t('You owe')} {inr(-net)}</span>
    : net > 0 ? <span className="text-success">{t('You get')} {inr(net)}</span>
    : <span className={textMuted}>{t('Settled')} ✓</span>;
  const faces = group.memberPreview || [];
  return (
    <div role="button" tabIndex={0} onClick={open} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), open())} className={cx(cardLg, 'press overflow-hidden cursor-pointer hover:-translate-y-0.5')}>
      <div className="relative h-32">
        {group.coverImageUrl ? <img src={group.coverImageUrl} alt="" className="w-full h-full object-cover" /> : <GroupBanner type={group.type} className="w-full h-full" />}
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />
        <div className="absolute top-3 left-3 flex items-center rounded-full bg-white/90 shadow-soft pr-3.5">
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onTogglePin(group); }}
            aria-pressed={group.pinned}
            aria-label={group.pinned ? `Unpin ${group.name}` : `Pin ${group.name}`}
            className={cx('press w-9 h-9 rounded-full flex items-center justify-center', group.pinned ? 'bg-brand text-white' : 'text-light-on-surface-variant')}
          >
            {group.pinned ? <Pin size={16} className="fill-current" aria-hidden="true" /> : <PinOff size={16} aria-hidden="true" />}
          </button>
          <span className="font-label text-label-md font-bold text-light-on-surface pl-1">{group.type || 'Group'}</span>
        </div>
        <h3 className="absolute bottom-3 left-4 right-4 font-headline text-headline-lg text-white truncate drop-shadow">{group.name}</h3>
      </div>
      <div className="px-4 py-3 flex items-center justify-between gap-3">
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
    <button type="button" onClick={go} className={cx(cardLg, 'press w-full min-h-[44px] p-3.5 flex items-center gap-3 text-left hover:-translate-y-0.5')}>
      <span className={cx('w-12 h-12 rounded-full flex items-center justify-center shrink-0', look.tone)}><Icon size={22} aria-hidden="true" /></span>
      <span className="min-w-0 flex-1">
        <span className={cx('block font-title text-title-md truncate', textMain)}>{title}</span>
        <span className={cx('block font-body text-body-sm truncate', textMuted)}>{sub}</span>
      </span>
      <span className="text-right shrink-0">
        <span className={cx('block font-headline text-title-lg tabular-nums', textMain)}>{inr(item.amountPaise)}</span>
        {isExpense && item.mySharePaise > 0 && <span className={cx('block font-body text-body-sm tabular-nums', textMuted)}>your share {inr(item.mySharePaise)}</span>}
      </span>
      <ChevronRight size={18} className={cx('shrink-0', textMuted)} aria-hidden="true" />
    </button>
  );
}

const TIPS = [
  'Pay once. EVENLY collects it back for you.',
  'No more “bro, send my money” messages.',
  'Friends see only their share – no awkward group chat.',
  'Scan the bill, split in seconds, settle on UPI.',
];

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

function SectionHead({ title, onSeeAll }) {
  const { t } = useSettings();
  return (
    <div className="flex items-center justify-between">
      <h2 className={cx('font-headline text-headline-md', textMain)}>{title}</h2>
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
  const tip = TIPS[new Date().getDate() % TIPS.length];
  const activity = useAsync(() => ActivityApi.list(), []);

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
  const headline = net < 0 ? `${t('You owe')} ${inr(-net)}` : net > 0 ? `${t("You're owed")} ${inr(net)}` : t('All settled up');
  const recent = activity.data ? activity.data.items.slice(0, 4) : [];

  return (
    <main className="flex-1 px-page-margin pt-4 pb-6 flex flex-col gap-4">
      {/* Greeting */}
      <section className="flex flex-col gap-1 animate-pop-in">
        <p className={cx('font-body text-body-md', textMuted)}>{t(greeting())} 👋</p>
        <h2 className="font-display text-[26px] leading-tight font-extrabold text-brand">{t('Split bills. We remind your friends, not you.')}</h2>
      </section>

      {/* Net Balance – gradient hero */}
      <section data-tour="balance" className="sheen neon-hero relative overflow-hidden rounded-3xl bg-hero p-5 flex flex-col gap-4 animate-pop-in">
        <div aria-hidden="true" className="absolute -left-10 -bottom-16 w-56 h-56 rounded-full bg-[#ff8a3d]/25 blur-2xl" />
        <div aria-hidden="true" className="absolute -right-8 -top-10 w-48 h-48 rounded-full bg-white/10" />
        <WalletArt className="absolute right-2 top-3 w-28 h-auto sm:w-32 animate-float pointer-events-none" />
        <div className="relative pr-24 flex flex-col gap-2 items-start">
          <p className="font-label text-label-lg text-white/85">{t('Your net balance')}</p>
          {loading && !data ? (
            <div className="h-10 w-44 rounded-lg bg-white/20 animate-pulse" />
          ) : (
            <p className="font-display text-display-lg-mobile text-white tabular-nums">{headline}</p>
          )}
          {data && (
            <button type="button" data-tour="pending" onClick={() => navigate('/balances')} className="press min-h-[36px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/20 hover:bg-white/25 border border-white/25 glass text-white font-label text-label-md font-bold">
              {pending} {t(pending === 1 ? 'pending settlement' : 'pending settlements')} <ArrowRight size={15} aria-hidden="true" />
            </button>
          )}
        </div>
        <div className="relative grid grid-cols-2 gap-3">
          <button type="button" onClick={() => navigate('/balances')} className="press neon-tile neon-tile-owe min-h-[44px] rounded-2xl p-3 sm:p-4 flex items-center gap-3 text-left">
            <span className="w-11 h-11 rounded-full bg-white/90 text-[#D81E3F] flex items-center justify-center shrink-0 shadow-soft"><ArrowUp size={20} aria-hidden="true" /></span>
            <span className="min-w-0">
              <span className="block font-body text-body-sm text-white/80">{t('You owe')}</span>
              <span className="block font-headline text-headline-md text-white tabular-nums truncate">{inr(owe)}</span>
            </span>
          </button>
          <button type="button" onClick={() => navigate('/balances')} className="press neon-tile neon-tile-owed min-h-[44px] rounded-2xl p-3 sm:p-4 flex items-center gap-3 text-left">
            <span className="w-11 h-11 rounded-full bg-white/90 text-[#0B8A5C] flex items-center justify-center shrink-0 shadow-soft"><ArrowDown size={20} aria-hidden="true" /></span>
            <span className="min-w-0">
              <span className="block font-body text-body-sm text-white/80">{t('Owed to you')}</span>
              <span className="block font-headline text-headline-md text-white tabular-nums truncate">{inr(owed)}</span>
            </span>
          </button>
        </div>
        <button type="button" onClick={() => navigate(owe > 0 ? '/settle' : '/balances')} className="relative press min-h-[50px] w-full rounded-2xl bg-white/90 text-light-primary font-label text-title-md font-extrabold shadow-[0_8px_24px_-8px_rgba(255,79,123,0.6)] ring-1 ring-white/60 hover:bg-white">
          {owe > 0 ? `${t('Settle')} ${inr(owe)} ${t('now')}` : owed > 0 ? t('Remind friends to pay') : t('View balances')}
        </button>
      </section>

      {/* Daily tip */}
      <section className={cx(cardLg, 'px-4 py-3 flex items-center gap-3')}>
        <span className="w-9 h-9 rounded-xl bg-brand text-white flex items-center justify-center shrink-0 shadow-glow"><Sparkles size={17} aria-hidden="true" /></span>
        <p className={cx('font-body text-body-md', textMain)}>{t(tip)}</p>
      </section>

      {/* First-time guide: shown until the user has a group */}
      {data && data.groups.length === 0 && (
        <section className={cx(cardLg, 'p-4 flex flex-col gap-3 animate-pop-in')} aria-labelledby="howItWorks">
          <h2 id="howItWorks" className={cx('font-headline text-headline-md', textMain)}>How EVENLY works</h2>
          <ol className="flex flex-col gap-2.5">
            {[
              { icon: ReceiptText, tone: 'bg-[#EEE8FF] text-[#6D3BFF]', head: 'You pay, then log the bill', sub: 'Takes 30 seconds, right at the table.' },
              { icon: Link2, tone: 'bg-[#FFE3EB] text-[#E5374F]', head: 'Each friend sees only their share', sub: 'They pay you back through any UPI app.' },
              { icon: BellRing, tone: 'bg-[#D9F8EA] text-[#0E9F6E]', head: 'EVENLY reminds them, not you', sub: 'Private nudges, never in the group chat.' },
            ].map((s, i) => (
              <li key={s.head} className="flex items-center gap-3">
                <span className={cx('w-10 h-10 rounded-full flex items-center justify-center shrink-0', s.tone)}><s.icon size={19} aria-hidden="true" /></span>
                <span className="min-w-0">
                  <span className={cx('block font-title text-title-md', textMain)}>{i + 1}. {s.head}</span>
                  <span className={cx('block font-body text-body-sm', textMuted)}>{s.sub}</span>
                </span>
              </li>
            ))}
          </ol>
          <button type="button" onClick={() => navigate('/groups/new')} className="press min-h-[48px] w-full rounded-2xl bg-brand text-white font-label text-title-md font-extrabold shadow-glow">
            Start: create your first group
          </button>
        </section>
      )}

      {/* Quick Actions – colourful tiles */}
      <section className="grid grid-cols-4 gap-2.5">
        {[
          { tour: 'add-expense', to: '/expenses/new', icon: ReceiptText, label: t('Add Expense'), tone: 'bg-[#6D3BFF]' },
          { tour: 'settle', to: '/balances', icon: Banknote, label: t('Settle Up'), tone: 'bg-[#0E9F6E]' },
          { tour: 'create-group', to: '/groups/new', icon: UserPlus, label: t('Create Group'), tone: 'bg-[#FF4F7B]' },
          { tour: undefined, to: '/activity', icon: History, label: t('View Activity'), tone: 'bg-[#FF8A3D]' },
        ].map((a) => (
          <button key={a.label} type="button" data-tour={a.tour} onClick={() => navigate(a.to)} className={cx(cardLg, 'press min-h-[44px] px-1.5 py-3.5 flex flex-col items-center gap-2 text-center hover:-translate-y-0.5')}>
            <span className={cx('w-12 h-12 rounded-2xl text-white flex items-center justify-center shadow-soft', a.tone)}><a.icon size={22} aria-hidden="true" /></span>
            <span className={cx('font-label text-[12.5px] leading-tight font-bold', textMain)}>{a.label}</span>
          </button>
        ))}
      </section>

      {/* Evenly Smart + Rewards */}
      <section className="grid grid-cols-1 min-[420px]:grid-cols-2 gap-2.5">
        <button type="button" data-tour="smart" onClick={() => navigate('/expenses/new?scan=1')} className="press min-h-[44px] rounded-2xl glass-card p-3.5 flex items-center gap-3 text-left">
          <span className="w-12 h-12 rounded-2xl bg-brand text-white shadow-glow flex items-center justify-center shrink-0"><Sparkles size={22} aria-hidden="true" /></span>
          <span className="min-w-0 flex-1">
            <span className={cx('block font-title text-title-md', textMain)}>{t('Evenly Smart')}</span>
            <span className={cx('block font-body text-body-sm truncate', textMuted)}>{t('Scan bill to auto-fill & split.')}</span>
          </span>
          <ChevronRight size={18} className={textMuted} aria-hidden="true" />
        </button>
        <button type="button" data-tour="rewards" onClick={() => navigate('/rewards')} className="press min-h-[44px] rounded-2xl glass-card p-3.5 flex items-center gap-3 text-left">
          <span className="w-12 h-12 rounded-2xl bg-[#FFE89A] text-[#9A6A00] flex items-center justify-center shrink-0"><Coins size={22} aria-hidden="true" /></span>
          <span className="min-w-0 flex-1">
            <span className={cx('block font-title text-title-md', textMain)}>{t('Rewards')}</span>
            <span className={cx('block font-body text-body-sm tabular-nums', textMuted)}>{data ? data.coins : 0} coins</span>
          </span>
          <ChevronRight size={18} className={textMuted} aria-hidden="true" />
        </button>
      </section>

      {/* Your Groups */}
      <section data-tour="groups" className="flex flex-col gap-3">
        <SectionHead title={t('Your Groups')} onSeeAll={() => navigate('/groups')} />
        {loading && !data && <Skeleton rows={2} />}
        {data && data.groups.slice(0, 2).map((g) => <GroupCover key={g.id} group={g} onTogglePin={togglePin} />)}
        <button type="button" onClick={() => navigate('/groups/new')} className="press min-h-[64px] w-full rounded-2xl border-2 border-dashed border-light-primary/40 dark:border-dark-primary/50 glass-soft flex items-center justify-center gap-3 font-label text-title-md font-bold text-light-primary dark:text-dark-primary hover:bg-light-primary-container/70">
          <span className="w-10 h-10 rounded-full bg-light-primary text-white dark:bg-dark-primary dark:text-dark-on-primary flex items-center justify-center shadow-glow"><Plus size={22} aria-hidden="true" /></span>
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
    </main>
  );
}
