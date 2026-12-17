import { Bell, Clock, Repeat, RefreshCw, Users, Wallet } from 'lucide-react';
import { Insights } from '../services/api';
import { useAsync } from '../hooks/useAsync';
import { useSettings } from '../context/SettingsContext';
import { usePageMeta } from '../context/PageContext';
import { ErrorState, Skeleton } from '../components/StateViews';
import { card, cx, iconBtn, pageMain, textMain, textMuted } from '../utils/ui';

/** Live totals from the database. Nothing here is typed in by hand. */
export default function Scoreboard() {
  const { t } = useSettings();
  const { data, loading, error, reload } = useAsync(() => Insights.scoreboard(), [], { cacheKey: 'scoreboard' });
  usePageMeta(t('Scoreboard'), t('How Evenly is doing, live'));
  if (error) return <main className={pageMain}><ErrorState message={error} onRetry={reload} /></main>;
  if (loading && !data) return <main className={pageMain}><Skeleton rows={4} /></main>;

  const main = [
    { icon: Users, value: data.signedUp, label: t('Users onboarded'), how: `${t('Signed up in Evenly')} · ${data.onboarded} ${t('are part of a bill')}` },
    { icon: Repeat, value: `${data.repeatGroups} / ${data.groupsWithBills}`, label: t('Repeat groups'), how: t('Added bills on 2 or more days') },
    { icon: Wallet, value: data.settled7Pct === null ? '–' : `${data.settled7Pct}%`, label: t('Settled in 7 days'), how: data.settled7Pct === null ? t('Shows when a bill is 7 days old') : t('Money paid back and confirmed') },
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
    { icon: Wallet, label: t('Money paid back so far'), value: data.settledSoFarPct === null ? '–' : `${data.settledSoFarPct}%` },
    { icon: Clock, label: t('Usual time to pay back'), value: data.medianDays === null ? '–' : data.medianDays < 1 ? t('Same day') : `${data.medianDays.toFixed(1)} ${t('days')}` },
    { icon: Bell, label: t('Reminders opened'), value: `${data.remindersOpened} / ${data.remindersSent}` },
  ];
  return (
    <main className={pageMain}>
      <section className="rounded-2xl bg-hero text-white p-4 sm:p-5 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <p className="font-label text-label-md uppercase tracking-wider text-white/80 inline-flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-[#7FD1C4]" aria-hidden="true" />{t('Live scoreboard')}</p>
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
      <p className={cx('font-body text-body-sm', textMuted)}>{t('These are real totals from the live app. No names or amounts are shown. The maker’s own accounts are not counted.')}</p>
    </main>
  );
}
