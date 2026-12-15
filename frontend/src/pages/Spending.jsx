import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, PieChart } from 'lucide-react';
import { Insights } from '../services/api';
import { useAsync } from '../hooks/useAsync';
import { useSettings } from '../context/SettingsContext';
import { usePageMeta } from '../context/PageContext';
import { EmptyState, ErrorState, Skeleton } from '../components/StateViews';
import { inr } from '../utils/money';
import { fmtShort } from '../utils/date';
import { card, cx, iconBtn, pageMain, textMain, textMuted } from '../utils/ui';

/** Each category keeps one colour; the name and % are always written too, so colour is never the only clue */
const COLOR = {
  'Food & Dining': '#0F766E', 'Travel & Fuel': '#2F6FB5', Shopping: '#C2701A', Stay: '#7B5EA7', Utilities: '#A58A12', Entertainment: '#C0473F', Other: '#7A828C',
};
const LOCALE = { en: 'en-GB', ta: 'ta-IN', hi: 'hi-IN' };
const asDate = (m) => new Date(`${m}-15T00:00:00`);
const shift = (m, by) => {
  const [y, n] = m.split('-').map(Number);
  const d = new Date(y, n - 1 + by, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

/** My spending, month by month: my share of shared bills, by category and by group */
export default function Spending() {
  const navigate = useNavigate();
  const { t, lang } = useSettings();
  const [month, setMonth] = useState(null); // null = this month, in India time (the server decides)
  const { data, loading, error, reload } = useAsync(() => Insights.spending(month), [month], { cacheKey: 'spending' });
  usePageMeta(t('My spending'), t('Your share of shared bills'));

  if (error) return <main className={pageMain}><ErrorState message={error} onRetry={reload} /></main>;
  if (loading && !data) return <main className={pageMain}><Skeleton rows={4} /></main>;

  const name = (m, o = { month: 'long', year: 'numeric' }) => asDate(m).toLocaleDateString(LOCALE[lang] || 'en-GB', o);
  const diff = data.totalPaise - data.previousPaise;
  const compare = !data.previousPaise ? null : diff === 0 ? t('Same as last month') : `${inr(Math.abs(diff))} ${diff > 0 ? t('more than last month') : t('less than last month')}`;
  const max = Math.max(...data.trend.map((x) => x.paise), 1);

  return (
    <main className={pageMain}>
      <div className="flex items-center justify-between">
        <button type="button" onClick={() => setMonth(shift(data.month, -1))} aria-label={t('Previous month')} className={iconBtn}><ChevronLeft size={20} aria-hidden="true" /></button>
        <h2 className={cx('font-headline text-title-lg font-bold', textMain)} aria-live="polite">{name(data.month)}</h2>
        <button type="button" disabled={data.isCurrentMonth} onClick={() => setMonth(shift(data.month, 1))} aria-label={t('Next month')} className={cx(iconBtn, 'disabled:opacity-30')}><ChevronRight size={20} aria-hidden="true" /></button>
      </div>

      <section className={cx(card, 'p-4 flex flex-col gap-1')}>
        <p className={cx('font-body text-body-sm', textMuted)}>{t('You spent')}</p>
        <p className={cx('font-display text-display-lg-mobile tabular-nums', textMain)}>{inr(data.totalPaise)}</p>
        {compare && <p className={cx('font-body text-body-sm tabular-nums', textMuted)}>{compare}</p>}
        {data.paidUpfrontPaise > 0 && <p className={cx('font-body text-body-sm tabular-nums', textMuted)}>{t('You paid upfront for the group')}: {inr(data.paidUpfrontPaise)}</p>}
      </section>

      {data.totalPaise === 0 ? (
        <EmptyState icon={PieChart} title={t('No spending this month')} body={t('When you share a bill, your part of it shows up here.')} />
      ) : (
        <>
          <section className={cx(card, 'p-4 flex flex-col gap-3')}>
            <h3 className={cx('font-title text-title-md', textMain)}>{t('Where it went')}</h3>
            <div className="flex h-3 w-full gap-[2px] overflow-hidden rounded-full" aria-hidden="true">
              {data.categories.map((c) => <span key={c.category} style={{ flexGrow: c.paise, flexBasis: 0, minWidth: 3, background: COLOR[c.category] || COLOR.Other }} />)}
            </div>
            <ul className="flex flex-col gap-2.5">
              {data.categories.map((c) => (
                <li key={c.category} className="flex items-center gap-2.5">
                  <span className="w-3 h-3 rounded-sm shrink-0" style={{ background: COLOR[c.category] || COLOR.Other }} aria-hidden="true" />
                  <span className={cx('font-body text-body-md flex-1 min-w-0 truncate', textMain)}>{t(c.category)}</span>
                  <span className={cx('font-body text-body-md tabular-nums', textMuted)}>{inr(c.paise)}</span>
                  <span className={cx('font-label text-label-lg font-bold tabular-nums w-12 text-right', textMain)}>{c.percent}%</span>
                </li>
              ))}
            </ul>
          </section>

          <section className={cx(card, 'p-4 flex flex-col gap-2.5')}>
            <h3 className={cx('font-title text-title-md', textMain)}>{t('By group')}</h3>
            {data.groups.map((g) => (
              <button key={g.id} type="button" onClick={() => navigate(`/groups/${g.id}`)} className="min-h-[44px] flex items-center gap-2.5 text-left">
                <span className={cx('font-body text-body-md flex-1 min-w-0 truncate', textMain)}>{g.name}</span>
                <span className={cx('font-body text-body-md tabular-nums', textMuted)}>{inr(g.paise)}</span>
                <span className={cx('font-label text-label-lg font-bold tabular-nums w-12 text-right', textMain)}>{g.percent}%</span>
              </button>
            ))}
          </section>
        </>
      )}

      <section className={cx(card, 'p-4 flex flex-col gap-3')}>
        <h3 className={cx('font-title text-title-md', textMain)}>{t('Last 6 months')}</h3>
        <div className="grid grid-cols-6 gap-2">
          {data.trend.map((m) => {
            const on = m.month === data.month;
            return (
              <button key={m.month} type="button" onClick={() => setMonth(m.month)} aria-label={`${name(m.month)}: ${inr(m.paise)}`} aria-pressed={on} className="flex flex-col items-center gap-1.5">
                <span className="h-24 w-full flex items-end justify-center">
                  <span className={cx('w-7 rounded-t-md', on ? 'bg-light-primary dark:bg-dark-primary' : 'bg-light-outline-variant dark:bg-dark-outline-variant')} style={{ height: m.paise ? `${Math.max(5, (m.paise / max) * 100)}%` : '2px' }} />
                </span>
                <span className={cx('font-label text-[11px]', on ? cx('font-bold', textMain) : textMuted)}>{name(m.month, { month: 'short' })}</span>
              </button>
            );
          })}
        </div>
      </section>

      {data.items.length > 0 && (
        <section className={cx(card, 'p-4 flex flex-col gap-1')}>
          <h3 className={cx('font-title text-title-md pb-1', textMain)}>{t('Bills this month')}</h3>
          {data.items.map((it) => (
            <button key={it.id} type="button" onClick={() => navigate(`/expenses/${it.id}`)} className="min-h-[52px] flex items-center justify-between gap-3 text-left border-t border-light-outline-variant dark:border-dark-outline-variant first-of-type:border-t-0 py-2">
              <span className="min-w-0">
                <span className={cx('block font-body text-body-md truncate', textMain)}>{it.title}</span>
                <span className={cx('block font-body text-body-sm truncate', textMuted)}>{fmtShort(it.date)} · {it.groupName}</span>
              </span>
              <span className="text-right shrink-0">
                <span className={cx('block font-label text-label-lg font-bold tabular-nums', textMain)}>{inr(it.mySharePaise)}</span>
                <span className={cx('block font-body text-body-sm tabular-nums', textMuted)}>{t('of')} {inr(it.billPaise)}</span>
              </span>
            </button>
          ))}
        </section>
      )}
      <p className={cx('font-body text-body-sm text-center', textMuted)}>{t('Only shared bills are counted. Only you can see this.')}</p>
    </main>
  );
}
