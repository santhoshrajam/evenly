import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeftRight, BedDouble, Car, ChevronRight, Clapperboard, ListChecks, Lock, MessageCircle, Pin, PinOff, Plus, ReceiptText,
  Scale, Send, ShoppingBag, UserPlus, UtensilsCrossed, Zap,
} from 'lucide-react';
import { Activity as ActivityApi, Chats, Groups, errMsg } from '../services/api';
import { useAsync } from '../hooks/useAsync';
import { useAuth } from '../context/AuthContext';
import { useRealtime } from '../context/RealtimeContext';
import { useSettings } from '../context/SettingsContext';
import { useToast } from '../context/ToastContext';
import { usePageMeta } from '../context/PageContext';
import Avatar from '../components/Avatar';
import AutoReminderCard from '../components/group/AutoReminderSheet';
import TripPackCard from '../components/group/TripPackCard';
import InviteCard from '../components/InviteCard';
import { GroupBanner } from '../components/Art';
import Modal, { ConfirmDialog } from '../components/Modal';
import { Field, Input } from '../components/Form';
import { EmptyState, ErrorState, PageLoader } from '../components/StateViews';
import { inr } from '../utils/money';
import { dayLabel, fmtShort, fmtTime, toISODate } from '../utils/date';
import { badge, btnOutline, btnPrimary, btnSecondary, btnSoft, card, cx, input, pageMain, textMain, textMuted } from '../utils/ui';
import { phone10 } from '../utils/phone';

/** First name for labels; members invited without a name come back as "+91 98765 43210", so show "Invited" instead of "+91" */
const firstName = (u) => {
  const n = (u && u.name) || '';
  return n.startsWith('+') ? 'Invited' : n.split(' ')[0] || 'Member';
};

const CATEGORY_ICON = {
  'Food & Dining': { icon: UtensilsCrossed, tone: 'bg-[#F8E8E4] text-[#C0473F]' },
  'Travel & Fuel': { icon: Car, tone: 'bg-[#E3F2EF] text-[#0F766E]' },
  Shopping: { icon: ShoppingBag, tone: 'bg-[#F8EEE2] text-[#E06A12]' },
  Stay: { icon: BedDouble, tone: 'bg-[#E6EEF6] text-[#1E7FD0]' },
  Utilities: { icon: Zap, tone: 'bg-[#F7F1DC] text-[#B07A00]' },
  Entertainment: { icon: Clapperboard, tone: 'bg-[#F1ECF5] text-[#6B5383]' },
};
const OTHER = { icon: ReceiptText, tone: 'bg-[#ECEEF1] text-[#5F6368]' };

/** Expense shown inside the chat timeline, like a GPay bill card */
function ExpenseBubble({ e, mine, onOpen, onPay, payPaise }) {
  const look = CATEGORY_ICON[e.category] || OTHER;
  const Icon = look.icon;
  return (
    <div className={cx('w-[82%] max-w-sm flex flex-col gap-1', mine ? 'self-end items-end' : 'self-start items-start')}>
      {!mine && <span className={cx('font-label text-label-sm px-1', textMuted)}>{firstName(e.paidBy)} added a bill</span>}
      <div className={cx(card, 'w-full overflow-hidden', mine ? 'rounded-br-md' : 'rounded-bl-md')}>
        <button type="button" onClick={onOpen} className="w-full p-3.5 flex items-center gap-3 text-left">
          <span className={cx('w-11 h-11 rounded-full flex items-center justify-center shrink-0', look.tone)}><Icon size={20} aria-hidden="true" /></span>
          <span className="min-w-0 flex-1">
            <span className={cx('block font-title text-title-md line-clamp-2 break-words', textMain)}>{e.title}{e.isPrivate && <Lock size={12} className="inline ml-1 -mt-0.5" aria-label="Private" />}</span>
            <span className={cx('block font-body text-body-sm', textMuted)}>Paid by {mine ? 'you' : firstName(e.paidBy)}</span>
            <span className={cx('block font-headline text-headline-md tabular-nums mt-0.5', textMain)}>{inr(e.amountPaise)}</span>
          </span>
        </button>
        <div className="px-3.5 py-2.5 border-t border-light-outline-variant/70 dark:border-dark-outline-variant flex items-center justify-between gap-2 bg-light-surface-container-low/60 dark:bg-dark-surface-container-low">
          <span className={cx('font-body text-body-sm', textMuted)}>{e.mySharePaise ? `Your share ${inr(e.mySharePaise)}` : 'Not in your split'}</span>
          {payPaise > 0 ? (
            <button type="button" onClick={onPay} className="press min-h-[36px] px-3.5 rounded-full bg-brand text-white font-label text-label-md font-bold">Pay {inr(payPaise)}</button>
          ) : (
            <button type="button" onClick={onOpen} className="min-h-[36px] px-1 font-label text-label-md font-bold text-light-primary dark:text-dark-primary inline-flex items-center gap-0.5">View <ChevronRight size={14} aria-hidden="true" /></button>
          )}
        </div>
      </div>
      <span className={cx('font-mono text-[11px] px-1', textMuted)}>{fmtTime(e.createdAt || e.date)}</span>
    </div>
  );
}

/** Payment shown inside the chat timeline */
function PaymentBubble({ p }) {
  const out = p.direction === 'out';
  const label = out ? `You paid ${firstName(p.to)}` : `${firstName(p.from)} paid you`;
  const done = p.bucket === 'settled';
  return (
    <div className={cx('w-[72%] max-w-xs flex flex-col gap-1', out ? 'self-end items-end' : 'self-start items-start')}>
      <div className={cx('w-full rounded-2xl p-3.5 flex flex-col gap-1.5 shadow-card', out ? 'bg-hero text-white rounded-br-md' : 'bg-success-container text-on-success-container rounded-bl-md')}>
        <span className="font-label text-label-md opacity-90 inline-flex items-center gap-1.5"><ArrowLeftRight size={14} aria-hidden="true" /> {label}</span>
        <span className="font-headline text-display-lg-mobile tabular-nums leading-none">{inr(p.amountPaise)}</span>
        {p.title && <span className="font-body text-body-sm opacity-90 truncate">“{p.title}”</span>}
        <span className={cx('self-start px-2.5 py-0.5 rounded-full font-label text-label-sm font-bold', out ? 'bg-white/20' : 'bg-white/70')}>{done ? 'Confirmed ✓' : p.statusLabel || 'Pending'}</span>
      </div>
      <span className={cx('font-mono text-[11px] px-1', textMuted)}>{fmtTime(p.date)}</span>
    </div>
  );
}

/** GPay-style group conversation: chat messages, bills and payments in one timeline */
function GroupChat({ data }) {
  const g = data.group;
  const navigate = useNavigate();
  const { socket, version } = useRealtime();
  const { user } = useAuth();
  const toast = useToast();
  const [messages, setMessages] = useState([]);
  const [payments, setPayments] = useState([]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [loadErr, setLoadErr] = useState('');
  const endRef = useRef(null);

  const loadMessages = () => {
    if (!g.chatId) return;
    Chats.messages(g.chatId).then((r) => setMessages(r.messages)).catch((e) => setLoadErr(errMsg(e)));
  };
  useEffect(() => { loadMessages(); }, [g.chatId]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    ActivityApi.list().then((r) => setPayments(r.items.filter((it) => it.kind === 'payment' && it.groupId === g.id))).catch(() => {});
  }, [g.id, version]);

  // live messages (falls back to polling when the socket is down)
  useEffect(() => {
    if (!g.chatId) return undefined;
    if (!socket) {
      const t = setInterval(loadMessages, 8000);
      return () => clearInterval(t);
    }
    socket.emit('chat:join', g.chatId);
    const onMsg = (m) => {
      if (m.chatId !== g.chatId) return;
      setMessages((list) => (list.some((x) => x.id === m.id) ? list : [...list, { ...m, mine: m.sender && m.sender.id === user.id }]));
    };
    socket.on('chat:message', onMsg);
    return () => {
      socket.off('chat:message', onMsg);
      socket.emit('chat:leave', g.chatId);
    };
  }, [socket, g.chatId]); // eslint-disable-line react-hooks/exhaustive-deps

  // what I still owe each payer, so a bill card can show "Pay ₹x"
  const owe = useMemo(() => {
    const m = new Map();
    data.balances.forEach((b) => { if (b.direction === 'you_owe') m.set(b.user.id, b.amountPaise); });
    return m;
  }, [data.balances]);

  const timeline = useMemo(() => {
    const items = [
      ...messages.map((m) => ({ kind: 'msg', id: `m${m.id}`, at: m.createdAt, m })),
      ...data.expenses.map((e) => ({ kind: 'exp', id: `e${e.id}`, at: e.createdAt || e.date, e })),
      ...payments.map((p) => ({ kind: 'pay', id: `p${p.id}`, at: p.date, p })),
    ].sort((a, b) => new Date(a.at) - new Date(b.at));
    const out = [];
    let day = '';
    items.forEach((it) => {
      const k = toISODate(it.at);
      if (k !== day) { day = k; out.push({ kind: 'day', id: `d${k}`, label: dayLabel(it.at) }); }
      out.push(it);
    });
    return out;
  }, [messages, data.expenses, payments]);

  useEffect(() => { if (endRef.current) endRef.current.scrollIntoView({ block: 'end' }); }, [timeline.length]);

  const send = async (e) => {
    e.preventDefault();
    if (!text.trim() || !g.chatId) return;
    setSending(true);
    try {
      const r = await Chats.send(g.chatId, text.trim());
      setMessages((list) => (list.some((x) => x.id === r.message.id) ? list.map((x) => (x.id === r.message.id ? { ...x, mine: true } : x)) : [...list, r.message]));
      setText('');
    } catch (err) {
      toast(errMsg(err));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex flex-col gap-3 flex-1">
      <div className="flex flex-col gap-3 flex-1 pb-2">
        {loadErr && <p className={cx('text-center font-body text-body-sm', textMuted)}>Chat couldn't load: {loadErr}</p>}
        {timeline.length === 0 && (
          <EmptyState art="expenses" title="Say hi to the group" body="Add the first bill or send a message. Bills, payments and chat all show up here, in order." />
        )}
        {timeline.map((it) => {
          if (it.kind === 'day') return <div key={it.id} className="self-center px-3 py-1 rounded-full bg-light-surface-container dark:bg-dark-surface-container font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">{it.label}</div>;
          if (it.kind === 'exp') {
            const mine = it.e.paidBy && it.e.paidBy.id === user.id;
            const payPaise = !mine && it.e.mySharePaise ? Math.min(owe.get(it.e.paidBy.id) || 0, it.e.mySharePaise) : 0;
            return <ExpenseBubble key={it.id} e={it.e} mine={mine} payPaise={payPaise} onOpen={() => navigate(`/expenses/${it.e.id}`)} onPay={() => navigate(`/settle?group=${g.id}&to=${it.e.paidBy.id}&amount=${payPaise}`)} />;
          }
          if (it.kind === 'pay') return <PaymentBubble key={it.id} p={it.p} />;
          const { m } = it;
          const mine = m.mine || (m.sender && m.sender.id === user.id);
          return (
            <div key={it.id} className={cx('max-w-[80%] flex gap-2 items-end', mine ? 'self-end flex-row-reverse' : 'self-start')}>
              {!mine && <Avatar user={m.sender} size="w-7 h-7" />}
              <div className={cx('flex flex-col', mine ? 'items-end' : 'items-start')}>
                {!mine && <span className={cx('font-label text-label-sm px-1', textMuted)}>{firstName(m.sender)}</span>}
                <p className={cx('px-3.5 py-2 rounded-2xl font-body text-body-md whitespace-pre-wrap break-words', mine ? 'bg-light-primary text-white dark:bg-dark-primary dark:text-dark-on-primary rounded-br-md' : 'bg-light-surface-container-lowest dark:bg-dark-surface-container-low border border-light-outline-variant/70 dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface rounded-bl-md')}>{m.text}</p>
                <span className={cx('font-mono text-[11px] px-1', textMuted)}>{fmtTime(m.createdAt)}</span>
              </div>
            </div>
          );
        })}
        <div ref={endRef} />
      </div>

      {/* Composer – like GPay: split a bill, settle, or just chat */}
      <div className="sticky bottom-[62px] lg:bottom-0 z-10 -mx-1 lg:pb-4 flex flex-col gap-2 rounded-2xl bg-light-surface dark:bg-dark-surface p-1.5">
        <div className="flex gap-2">
          <button type="button" onClick={() => navigate(`/expenses/new?group=${g.id}`)} className={cx(btnPrimary, 'flex-1 py-2.5 text-label-lg inline-flex items-center justify-center gap-1.5')}><Plus size={18} aria-hidden="true" /> Split a bill</button>
          <button type="button" onClick={() => navigate(`/settle?group=${g.id}`)} className={cx(btnSecondary, 'flex-1 py-2.5 text-label-lg inline-flex items-center justify-center gap-1.5')}><ArrowLeftRight size={18} aria-hidden="true" /> Settle up</button>
        </div>
        {g.chatId && (
          <form onSubmit={send} className="flex gap-2">
            <label htmlFor="groupChatInput" className="sr-only">Message</label>
            <input id="groupChatInput" value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} placeholder={`Message ${g.name}…`} className={cx(input, '!rounded-full flex-1')} autoComplete="off" />
            <button type="submit" disabled={sending || !text.trim()} aria-label="Send message" className={cx(btnPrimary, 'w-11 h-11 !p-0 inline-flex items-center justify-center shrink-0')}><Send size={18} aria-hidden="true" /></button>
          </form>
        )}
      </div>
    </div>
  );
}

/** TASK VIEW 8: Group – a GPay-style conversation (bills, payments, chat) plus a Details tab */
export default function GroupDetail() {
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const { t } = useSettings();
  const toast = useToast();
  const { data, loading, error, reload, refresh } = useAsync(() => Groups.get(id), [id], { cacheKey: 'group' });
  const [addOpen, setAddOpen] = useState(false);
  const [showAll, setShowAll] = useState(false); // long groups: people with nothing open are folded away
  const [mName, setMName] = useState('');
  const [mPhone, setMPhone] = useState('');
  const [addErr, setAddErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState(null); // member to remove, or 'self' to leave
  const [removeBusy, setRemoveBusy] = useState(false);
  const tab = ['details', 'balances'].includes(params.get('tab')) ? 'details' : 'chat';
  const g = data && data.group;
  usePageMeta(g ? g.name : t('Group'), g ? `${g.type} · ${data.members.length} members${g.isHost ? ' · You are host' : ''}` : '');

  if (error) return <main className={pageMain}><ErrorState title="Couldn't open this group" message={error} onRetry={reload} /></main>;
  if (loading && !data) return <PageLoader />;

  const togglePin = async () => {
    try {
      await Groups.pin(g.id, !g.pinned);
      toast(g.pinned ? 'Unpinned' : 'Pinned to the top of your groups');
      refresh();
    } catch (e) {
      toast(errMsg(e));
    }
  };

  const addMember = async () => {
    setAddErr('');
    const digits = mPhone.replace(/\D/g, '').replace(/^(?:91|0)(?=\d{10}$)/, '');
    if (!/^[6-9]\d{9}$/.test(digits)) return setAddErr('Enter a valid 10-digit mobile number');
    setBusy(true);
    try {
      const r = await Groups.addMember(g.id, { name: mName.trim() || undefined, phone: digits });
      toast(`Added ${r.member.name}`);
      setAddOpen(false);
      setMName('');
      setMPhone('');
      refresh();
    } catch (e) {
      setAddErr(errMsg(e));
    } finally {
      setBusy(false);
    }
    return undefined;
  };

  const me = data.members.find((m) => m.isYou);
  const doRemove = async () => {
    const leaving = removing === 'self';
    setRemoveBusy(true);
    try {
      await Groups.removeMember(g.id, leaving ? me.id : removing.id);
      if (leaving) {
        toast(`You left ${g.name}`);
        navigate('/groups', { replace: true });
      } else {
        toast(`Removed ${removing.name}`);
        refresh();
      }
      setRemoving(null);
    } catch (e) {
      toast(errMsg(e));
    } finally {
      setRemoveBusy(false);
    }
  };

  const net = data.myNetPaise;
  const linkRow = 'press min-h-[44px] rounded-2xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant/70 dark:border-dark-outline-variant shadow-card p-3.5 flex items-center justify-between text-left';
  const tabCls = (on) => cx('press min-h-[42px] rounded-full font-label text-label-lg font-bold inline-flex items-center justify-center gap-1.5', on ? 'bg-light-surface-container-lowest dark:bg-dark-surface-container-high shadow-card text-light-on-surface dark:text-dark-on-surface' : textMuted);

  return (
    <main className={cx(pageMain, 'gap-3')}>
      {/* Compact group header: picture strip, my balance, pin */}
      <div className={cx(card, 'overflow-hidden')}>
        <div className="relative h-16">
          {g.coverImageUrl ? <img src={g.coverImageUrl} alt="" className="w-full h-full object-cover" /> : <GroupBanner type={g.type} className="w-full h-full" />}
          <div className="absolute inset-0 bg-gradient-to-r from-black/40 to-transparent" />
          <div className="absolute inset-y-0 left-4 flex items-center gap-2">
            <div className="flex -space-x-1.5">{data.members.slice(0, 4).map((m) => <Avatar key={m.id} user={m} size="w-8 h-8" />)}</div>
            <span className="font-label text-label-md font-bold text-white drop-shadow">{data.members.length} members</span>
          </div>
          <button type="button" onClick={togglePin} aria-pressed={g.pinned} aria-label={g.pinned ? 'Unpin group' : 'Pin group'} className={cx('press absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full flex items-center justify-center', g.pinned ? 'bg-brand text-white' : 'bg-white/90 text-light-on-surface')}>
            {g.pinned ? <Pin size={16} className="fill-current" aria-hidden="true" /> : <PinOff size={16} aria-hidden="true" />}
          </button>
        </div>
        <div className="px-4 py-3 flex items-center justify-between gap-3">
          <div>
            <p className={cx('font-body text-body-sm', textMuted)}>{t('Total group spending')}</p>
            <p className={cx('font-headline text-title-lg tabular-nums', textMain)}>{inr(data.totalSpentPaise)}</p>
          </div>
          <div className="text-right">
            <p className={cx('font-headline text-title-lg tabular-nums', net > 0 ? 'text-success' : net < 0 ? 'text-light-error dark:text-dark-error' : textMuted)}>{net === 0 ? `${t('Settled')} ✓` : inr(net, { sign: true })}</p>
            {net !== 0 && <p className={cx('font-body text-body-sm', textMuted)}>{net > 0 ? t('owed to you') : t('you owe')}</p>}
          </div>
        </div>
      </div>

      <div role="tablist" aria-label="Group sections" className="grid grid-cols-2 gap-1 p-1 rounded-full bg-light-surface-container dark:bg-dark-surface-container">
        <button type="button" role="tab" aria-selected={tab === 'chat'} onClick={() => setParams({}, { replace: true })} className={tabCls(tab === 'chat')}><MessageCircle size={16} aria-hidden="true" /> Chat</button>
        <button type="button" role="tab" aria-selected={tab === 'details'} onClick={() => setParams({ tab: 'details' }, { replace: true })} className={tabCls(tab === 'details')}><Scale size={16} aria-hidden="true" /> Details</button>
      </div>

      {tab === 'chat' ? (
        <GroupChat data={data} />
      ) : (
        <>
          <div className={cx(card, 'p-4 flex flex-col gap-3')}>
            <div className="flex items-center justify-between">
              <h2 className={cx('font-title text-title-md', textMain)}>{t('Members')} ({data.members.length})</h2>
              <button type="button" onClick={() => setAddOpen(true)} className={cx(btnSoft, 'px-3 py-1.5 text-label-sm inline-flex items-center gap-1')}><UserPlus size={14} aria-hidden="true" /> Add</button>
            </div>
            <div className="flex items-center gap-3 overflow-x-auto pb-1">
              {data.members.map((m) => (
                <div key={m.id} className="flex flex-col items-center gap-1 shrink-0 w-14">
                  <Avatar user={m} size="w-12 h-12" />
                  <span className={cx('font-label text-label-sm truncate max-w-full', textMain)}>{m.isYou ? 'You' : firstName(m)}</span>
                  {m.role === 'host' && <span className={cx('font-mono text-[10px] leading-none', textMuted)}>HOST</span>}
                  {m.status === 'invited' && <span className={cx('font-mono text-[10px] leading-none', textMuted)}>INVITED</span>}
                  {g.isHost && !m.isYou && m.role !== 'host' && (
                    <button type="button" onClick={() => setRemoving(m)} aria-label={`Remove ${m.name}`} className="min-h-[28px] px-1 font-label text-[11px] font-bold text-light-error dark:text-dark-error">{t('Remove')}</button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className={cx(card, 'p-4 flex flex-col gap-2.5')}>
            <h2 className={cx('font-title text-title-md', textMain)}>{t('Per-Person Balances')}</h2>
            {data.balances.length === 0 && <p className={cx('font-body text-body-sm', textMuted)}>Add members to start splitting.</p>}
            {[...data.balances].sort((a, b) => (a.direction === 'settled') - (b.direction === 'settled')).filter((b, i) => showAll || b.direction !== 'settled' || (data.balances.length <= 6)).map((b, i) => (
              <div key={b.user.id} className={cx('flex items-center justify-between py-1 gap-2', i && 'border-t border-light-outline-variant dark:border-dark-outline-variant pt-2.5')}>
                <span className={cx('font-body text-body-md inline-flex items-center gap-2', textMain)}><Avatar user={b.user} size="w-8 h-8" />{b.user.name}</span>
                {b.direction === 'owes_you' && <span className="font-label text-label-md font-bold text-success tabular-nums">owes you {inr(b.amountPaise, { decimals: true })}</span>}
                {b.direction === 'you_owe' && (
                  <button type="button" onClick={() => navigate(`/settle?group=${g.id}&to=${b.user.id}&amount=${b.amountPaise}`)} className="press min-h-[36px] px-3 rounded-full bg-light-error-container text-light-on-error-container font-label text-label-md font-bold tabular-nums">Pay {inr(b.amountPaise, { decimals: true })}</button>
                )}
                {b.direction === 'settled' && <span className={cx('font-label text-label-md tabular-nums', textMuted)}>Settled ✓</span>}
              </div>
            ))}
            {data.balances.length > 6 && data.balances.some((b) => b.direction === 'settled') && (
              <button type="button" onClick={() => setShowAll(!showAll)} aria-expanded={showAll} className="min-h-[44px] self-start font-label text-label-md font-bold text-light-primary dark:text-dark-primary">
                {showAll ? t('Show less') : `${data.balances.filter((b) => b.direction === 'settled').length} ${t('others: nothing open')}`}
              </button>
            )}
          </div>

          {data.members.length > 1 && <AutoReminderCard groupId={g.id} />}

          {data.expenses.length > 0 && (
            <div className={cx(card, 'p-4 flex flex-col gap-2.5')}>
              <h2 className={cx('font-title text-title-md', textMain)}>{t('Group Expenses')}</h2>
              {data.expenses.map((e, i) => (
                <button key={e.id} type="button" onClick={() => navigate(`/expenses/${e.id}`)} className={cx('min-h-[44px] flex items-center justify-between py-1 gap-2 text-left', i && 'border-t border-light-outline-variant dark:border-dark-outline-variant pt-2.5')}>
                  <div className="min-w-0">
                    <p className={cx('font-body text-body-md flex items-center gap-1.5', textMain)}><span className="truncate">{e.title}</span>{e.isPrivate && <Lock size={13} aria-label="Private" />}</p>
                    <p className={cx('font-body text-body-sm', textMuted)}>Paid by {firstName(e.paidBy)} · {fmtShort(e.date)}{e.mySharePaise ? ` · your share ${inr(e.mySharePaise)}` : ''}</p>
                  </div>
                  <span className={cx('font-label text-label-lg font-bold tabular-nums shrink-0', textMain)}>{inr(e.amountPaise, { decimals: true })}</span>
                </button>
              ))}
              {data.hiddenPrivateCount > 0 && (
                <p className={cx('font-body text-body-sm pt-2 border-t border-light-outline-variant dark:border-dark-outline-variant inline-flex items-center gap-1.5', textMuted)}>
                  <Lock size={13} aria-hidden="true" /> {data.hiddenPrivateCount} private expense{data.hiddenPrivateCount > 1 ? 's' : ''} between other members {data.hiddenPrivateCount > 1 ? 'are' : 'is'} included in the totals but hidden from you.
                </p>
              )}
            </div>
          )}

          <div className="grid gap-2 md:grid-cols-2">
            <button type="button" onClick={() => navigate(`/tracker?group=${g.id}`)} className={linkRow}>
              <span className={cx('font-title text-title-md inline-flex items-center gap-2', textMain)}><ListChecks size={18} aria-hidden="true" /> Pending Payment Tracker</span><ChevronRight size={18} aria-hidden="true" />
            </button>
            <button type="button" onClick={() => navigate(`/settlement-summary?group=${g.id}`)} className={linkRow}>
              <span className={cx('font-title text-title-md inline-flex items-center gap-2', textMain)}><Scale size={18} aria-hidden="true" /> {t('Settlement Summary')}</span><ChevronRight size={18} aria-hidden="true" />
            </button>
          </div>

          {g.isHost && data.members.length > 1 && <TripPackCard groupId={g.id} />}
          <InviteCard group={g} />
          {g.isHost && <p className={cx('font-body text-body-sm text-center', textMuted)}><span className={badge.neutral}>Host</span> You can edit and delete expenses in this group.</p>}
          <button type="button" onClick={() => navigate(`/expenses/new?group=${g.id}`)} className={cx(btnOutline, 'py-3 text-label-md')}>{t('Add Expense')}</button>
          {!g.isHost && me && (
            <button type="button" onClick={() => setRemoving('self')} className="min-h-[44px] self-center px-3 font-label text-label-md font-bold text-light-error dark:text-dark-error">{t('Leave group')}</button>
          )}
        </>
      )}

      <ConfirmDialog
        open={!!removing}
        danger
        title={removing === 'self' ? t('Leave this group?') : `Remove ${removing && removing.name}?`}
        body={t('Only possible when the balance is settled. Past expenses stay in the group history.')}
        confirmLabel={removing === 'self' ? t('Leave group') : t('Remove')}
        busy={removeBusy}
        onCancel={() => setRemoving(null)}
        onConfirm={doRemove}
      />

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add member">
        <Field label="Name" htmlFor="amName"><Input id="amName" value={mName} onChange={(e) => setMName(e.target.value)} placeholder="e.g., Kavya Nair" /></Field>
        <Field label="Mobile number *" htmlFor="amPhone" error={addErr}><Input id="amPhone" type="tel" inputMode="numeric" maxLength={10} value={mPhone} onChange={(e) => setMPhone(phone10(e.target.value))} placeholder="98765 43210" className="font-mono" invalid={!!addErr} /></Field>
        <p className={cx('font-body text-body-sm', textMuted)}>If they're not on EVENLY yet, they'll see this group as soon as they sign in with this number.</p>
        <div className="flex gap-2">
          <button type="button" onClick={() => setAddOpen(false)} className={cx(btnSoft, 'flex-1 text-label-md')}>Cancel</button>
          <button type="button" disabled={busy} onClick={addMember} className={cx(btnSecondary, 'flex-1 text-label-md')}>Add</button>
        </div>
      </Modal>
    </main>
  );
}
