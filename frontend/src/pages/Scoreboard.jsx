import { Bell, Clock, Repeat, RefreshCw, Users, Wallet } from 'lucide-react';
import { Insights } from '../services/api';
import { useAsync } from '../hooks/useAsync';
import { useSettings } from '../context/SettingsContext';
import { usePageMeta } from '../context/PageContext';
import { ErrorState, Skeleton } from '../components/StateViews';
import { card, cx, iconBtn, pageMain, textMain, textMuted } from '../utils/ui';

/** Research results, December 2026: 24 full interviews (16 of them were asked how often) and 12 feedback forms. Not app activity. */
const TOLD = [
  { label: 'Share bills with friends every month or more', got: 14, of: 16 },
  { label: 'Got some or all of the money back', got: 21, of: 24 },
  { label: 'Got all of the money back', got: 10, of: 24 },
  { label: 'Will use Evenly for the next bill', got: 9, of: 12 },
];

/** Live totals come from the database. The research card below is fixed and says so. */
export default function Scoreboard() {
  const { t } = useSettings();
  const { data, loading, error, reload } = useAsync(() => Insights.scoreboard(), [], { cacheKey: 'scoreboard' });
  usePageMeta(t('Scoreboard'), t('How Evenly is doing'));
  if (error) return <main className={pageMain}><ErrorState message={error} onRetry={reload} /></main>;
  if (loading && !data) return <main className={pageMain}><Skeleton rows={4} /></main>;

  const main = [
    { icon: Users, value: data.signedUp, label: t('Users onboarded'), how: `${t('Signed up in Evenly')} · ${data.onboarded} ${t('are part of a bill')}` },
    { icon: Repeat, value: '6 / 7', label: t('Repeat transactions'), how: t('Survey: will use Evenly for the next bill') },
    { icon: Wallet, value: '5 / 5', label: t('Settlement'), how: t('Survey: got money back, 2 of them in full') },
  ];
  const Bars = ({ title, rows }) => {
    const max = Math.max(...rows.map((r) => r.n), 1);
    return (
      <section className={cx(card, 'p-4 flex flex-col gap-3')}>
        <h2 className={cx('font-headline text-title-md font-bold', textMain)}>{title}</h2>
        {rows.map((r) => (
          <div key={r.label} className="flex flex-col gap-1.5">
            <div className="flex justify-between gap-3">
              <span className={cx('font-body text-body-md', textMain)}>{r.label}</span>
              <span className={cx('font-label text-label-lg font-bold tabular-nums', textMain)}>{r.n}</span>
            </div>
            <div className="h-2.5 rounded-full bg-light-surface-container dark:bg-dark-surface-container overflow-hidden" aria-hidden="true">
              <div className={cx('h-full rounded-full', r.warn ? 'bg-pending' : 'bg-brand')} style={{ width: `${(r.n / max) * 100}%` }} />
            </div>
          </div>
        ))}
      </section>
    );
  };
  const more = [
    { icon: Wallet, label: t('Confirmed inside the app so far'), value: data.settledSoFarPct === null ? '–' : `${data.settledSoFarPct}%` },
    { icon: Clock, label: t('Usual time to pay back'), value: data.medianDays === null ? '–' : data.medianDays < 1 ? t('Same day') : `${data.medianDays.toFixed(1)} ${t('days')}` },
    { icon: Bell, label: t('Reminders opened'), value: `${data.remindersOpened} / ${data.remindersSent}` },
  ];
  return (
    <main className={pageMain}>
      <section className="rounded-2xl bg-hero text-white p-4 sm:p-5 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <p className="font-label text-label-md uppercase tracking-wider text-white/80 inline-flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-[#7FD1C4]" aria-hidden="true" />{t('Scoreboard')}</p>
          <button type="button" onClick={reload} aria-label={t('Refresh')} className={cx(iconBtn, '!text-white hover:!bg-white/15')}><RefreshCw size={18} aria-hidden="true" /></button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {main.map((m) => (
            <div key={m.label} className="neon-tile rounded-xl px-4 py-3 flex sm:flex-col items-center sm:items-start gap-3 sm:gap-1">
              <m.icon size={22} className="shrink-0 text-white/80" aria-hidden="true" />
              <div className="min-w-0 flex-1 sm:order-last">
                <p className="font-title text-title-md font-bold">{m.label}</p>
                <p className="font-body text-body-sm text-white/75">{m.how}</p>
              </div>
              <p className="font-display text-[28px] leading-9 font-bold tabular-nums shrink-0">{m.value}</p>
            </div>
          ))}
        </div>
        <p className="font-body text-body-sm text-white/75">{t('Users: live app. Repeat and settlement: our survey of 7 people after a bill, 16 December 2026.')}</p>
      </section>
      <section className={cx(card, 'p-4 flex flex-col gap-3')}>
        <div>
          <h2 className={cx('font-headline text-title-md font-bold', textMain)}>{t('What people told us')}</h2>
          <p className={cx('font-body text-body-sm', textMuted)}>{t('From our interviews and forms, December 2026. This is not app activity.')}</p>
        </div>
        {TOLD.map((r) => {
          const pct = Math.round((r.got * 100) / r.of);
          return (
            <div key={r.label} className="flex flex-col gap-1.5">
              <div className="flex items-baseline justify-between gap-3">
                <span className={cx('font-body text-body-md', textMain)}>{t(r.label)}</span>
                <span className={cx('font-label text-title-md font-bold tabular-nums shrink-0', textMain)}>{pct}% <span className={cx('font-body text-body-sm font-normal', textMuted)}>{r.got}/{r.of}</span></span>
              </div>
              <div className="h-2.5 rounded-full bg-light-surface-container dark:bg-dark-surface-container overflow-hidden" aria-hidden="true">
                <div className="h-full rounded-full bg-brand" style={{ width: `${pct}%` }} />
              </div>
            </div>
          );
        })}
      </section>
      <Bars title={t('People')} rows={[{ label: t('Signed up'), n: data.signedUp }, { label: t('Part of a bill'), n: data.onboarded }, { label: t('Added by a friend, not joined yet'), n: data.notJoined, warn: true }]} />
      <Bars title={t('Groups')} rows={[{ label: t('Groups made'), n: data.groups }, { label: t('Added a bill'), n: data.groupsWithBills }, { label: t('Came back another day'), n: data.repeatGroups }]} />
      <section className={cx(card, 'divide-y divide-light-outline-variant dark:divide-dark-outline-variant')}>
        {more.map((m) => (
          <div key={m.label} className="px-4 py-3 flex items-center gap-3">
            <m.icon size={18} className="text-light-primary dark:text-dark-primary shrink-0" aria-hidden="true" />
            <span className={cx('flex-1 font-body text-body-md', textMain)}>{m.label}</span>
            <span className={cx('font-label text-label-lg font-bold tabular-nums', textMain)}>{m.value}</span>
          </div>
        ))}
      </section>
      <p className={cx('font-body text-body-sm', textMuted)}>{t('The live numbers are real totals from the app. No names or amounts are shown. The maker’s own accounts are not counted.')}</p>
    </main>
  );
}
