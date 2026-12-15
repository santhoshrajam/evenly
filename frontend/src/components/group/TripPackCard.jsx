import { useEffect, useState } from 'react';
import { Luggage } from 'lucide-react';
import { Insights } from '../../services/api';
import { useSettings } from '../../context/SettingsContext';
import { btnSoft, card, cx, textMain, textMuted } from '../../utils/ui';

/** Price test, shown only to the group's organiser. Honest by design: it says it isn't ready and never takes money. */
export default function TripPackCard({ groupId }) {
  const { t } = useSettings();
  const [tapped, setTapped] = useState(false);
  useEffect(() => { Insights.tripPack(groupId, 'seen').then((r) => setTapped(r.tapped)).catch(() => {}); }, [groupId]);
  const tap = () => { setTapped(true); Insights.tripPack(groupId, 'tapped').catch(() => {}); };
  return (
    <section className={cx(card, 'p-4 flex items-center gap-3')}>
      <span className="w-11 h-11 rounded-xl bg-[#FDF1E1] text-[#B45309] dark:bg-[#3a2a14] dark:text-[#f0b46a] flex items-center justify-center shrink-0"><Luggage size={20} aria-hidden="true" /></span>
      <div className="min-w-0 flex-1" aria-live="polite">
        <h2 className={cx('font-title text-title-md', textMain)}>{t('Trip pack')} · ₹29</h2>
        <p className={cx('font-body text-body-sm', textMuted)}>{tapped ? t('Thanks! This isn’t ready yet, and no money was taken. We’ve noted that you want it.') : t('Pay once per trip: unlimited AI bill reading and a trip report to share.')}</p>
      </div>
      {!tapped && <button type="button" onClick={tap} className={cx(btnSoft, 'px-4 py-2 text-label-md shrink-0')}>{t('Get it')}</button>}
    </section>
  );
}
