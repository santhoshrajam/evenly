import { useEffect, useState } from 'react';
import { useSettings } from '../context/SettingsContext';
import { Spinner } from './StateViews';

/** Small note while the server wakes up, so the app never looks stuck */
export default function WakingNotice() {
  const { t } = useSettings();
  const [on, setOn] = useState(false);
  useEffect(() => {
    const f = (e) => setOn(e.detail);
    window.addEventListener('evenly-waking', f);
    return () => window.removeEventListener('evenly-waking', f);
  }, []);
  if (!on) return null;
  return (
    <div role="status" className="fixed bottom-24 inset-x-0 z-50 flex justify-center px-4 pointer-events-none">
      <p className="inline-flex items-center gap-2 rounded-full bg-light-on-surface text-white dark:bg-dark-surface-container-high dark:text-dark-on-surface px-4 py-2.5 font-label text-label-md shadow-xl"><Spinner /> {t('Getting things ready. This can take a minute.')}</p>
    </div>
  );
}
