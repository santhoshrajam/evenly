import { useNavigate } from 'react-router-dom';
import { Pin, PinOff } from 'lucide-react';
import { inr } from '../utils/money';
import { cardLg, cx, textMain, textMuted } from '../utils/ui';
import { useSettings } from '../context/SettingsContext';
import Avatar from './Avatar';
import { GroupBanner } from './Art';

function BalanceText({ paise, onImage, noBills }) {
  const { t } = useSettings();
  if (paise === 0) {
    return <span className={cx('px-2.5 py-1 rounded-full font-label text-label-sm font-bold shrink-0', onImage ? 'bg-white/90 text-light-on-surface' : 'bg-light-surface-container-low dark:bg-dark-surface-container-low', !onImage && textMuted)}>{noBills ? t('No bills yet') : `${t('Settled')} ✓`}</span>;
  }
  const pos = paise > 0;
  return (
    <div className="text-right shrink-0">
      <p className={cx('font-headline text-title-lg tabular-nums', pos ? 'text-success' : 'text-light-error dark:text-dark-error')}>{inr(paise, { sign: true })}</p>
      <p className={cx('font-body text-body-sm', textMuted)}>{t(pos ? 'owed to you' : 'you owe')}</p>
    </div>
  );
}

/** Overlapping member faces (from the API's memberPreview) */
function Faces({ group }) {
  const list = group.memberPreview || [];
  if (!list.length) return null;
  const extra = Math.max(0, (group.memberCount || 0) - list.length);
  return (
    <div className="flex items-center -space-x-1.5">
      {list.map((m) => <Avatar key={m.id} user={m} size="w-7 h-7" />)}
      {extra > 0 && <span className="w-7 h-7 rounded-full ring-2 ring-white dark:ring-dark-surface-container-lowest bg-light-primary-container text-light-on-primary-container dark:bg-dark-primary-container dark:text-dark-on-primary-container font-label text-[11px] font-bold flex items-center justify-center">+{extra}</span>}
    </div>
  );
}

/** Group card – "cover" (first card on Home, big picture) or "row"/"list" (picture thumbnail). Pin button is Feature 6. */
export default function GroupCard({ group, variant = 'row', onTogglePin }) {
  const navigate = useNavigate();
  const open = () => navigate(`/groups/${group.id}`);
  const meta = variant === 'list' ? `Spent ${inr(group.totalSpentPaise)} · ${group.memberCount} members` : `${group.memberCount} members · ${group.expenseCount} expenses`;

  const pin = onTogglePin && (
    <button
      type="button"
      onClick={(e) => { e.stopPropagation(); onTogglePin(group); }}
      aria-pressed={group.pinned}
      aria-label={group.pinned ? `Unpin ${group.name}` : `Pin ${group.name}`}
      title={group.pinned ? 'Unpin' : 'Pin to top'}
      className={cx('press w-9 h-9 rounded-full flex items-center justify-center shrink-0', group.pinned ? 'bg-brand text-white' : 'bg-white/90 text-light-on-surface-variant shadow-soft')}
    >
      {group.pinned ? <Pin size={16} className="fill-current" aria-hidden="true" /> : <PinOff size={16} aria-hidden="true" />}
    </button>
  );

  const picture = group.coverImageUrl
    ? <img src={group.coverImageUrl} alt="" className="w-full h-full object-cover" />
    : <GroupBanner type={group.type} className="w-full h-full" />;

  if (variant === 'cover') {
    return (
      <div role="button" tabIndex={0} onClick={open} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), open())} className={cx(cardLg, 'press text-left overflow-hidden cursor-pointer hover:-translate-y-0.5 md:col-span-2', group.pinned && 'ring-2 ring-light-primary/40 dark:ring-dark-primary/50')}>
        <div className="relative h-28">
          {picture}
          <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-black/0 to-black/0" />
          <div className="absolute top-2.5 left-2.5 flex items-center gap-2">
            {pin}
            <span className="px-2.5 py-1 rounded-full bg-white/90 text-light-on-surface font-label text-label-sm font-bold">{group.type || 'Group'}</span>
          </div>
          <h3 className="absolute bottom-2.5 left-4 right-4 font-headline text-headline-md text-white truncate drop-shadow">{group.name}</h3>
        </div>
        <div className="p-4 flex items-center justify-between gap-3">
          <div className="min-w-0 flex flex-col gap-1.5">
            <Faces group={group} />
            <p className={cx('font-body text-body-sm truncate', textMuted)}>{meta}</p>
          </div>
          <BalanceText paise={group.myNetPaise} noBills={group.expenseCount === 0} />
        </div>
      </div>
    );
  }

  return (
    <div role="button" tabIndex={0} onClick={open} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), open())} className={cx(cardLg, 'press text-left cursor-pointer hover:-translate-y-0.5', group.pinned && 'ring-2 ring-light-primary/40 dark:ring-dark-primary/50')}>
      <div className="min-h-[44px] p-3 flex flex-col gap-2.5">
        <div className="flex items-center gap-3">
          <div className="relative w-14 h-14 rounded-2xl overflow-hidden shrink-0 shadow-soft">{picture}</div>
          <div className="min-w-0 flex-1 flex flex-col gap-0.5">
            <h3 className={cx('font-title text-title-md line-clamp-2 break-words', textMain)}>{group.name}</h3>
            <p className={cx('font-body text-body-sm', textMuted)}>{meta}</p>
          </div>
          {pin}
        </div>
        <div className="flex items-center justify-between gap-3">
          <Faces group={group} />
          <BalanceText paise={group.myNetPaise} noBills={group.expenseCount === 0} />
        </div>
      </div>
    </div>
  );
}
