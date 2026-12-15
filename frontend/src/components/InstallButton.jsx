import { useEffect, useState } from 'react';
import { Download, MoreVertical, Share, SquarePlus } from 'lucide-react';
import { useSettings } from '../context/SettingsContext';
import { canPrompt, isIOS, isStandalone, promptInstall, subscribe } from '../utils/install';
import { btnPrimary, cx, textMain, textMuted } from '../utils/ui';
import Modal from './Modal';

/**
 * "Install Evenly": installs the web app on the phone's home screen or the laptop's app list.
 * Uses the browser's own install dialog where there is one (Chrome / Edge, Android / Windows / Mac);
 * otherwise (iPhone Safari, Firefox, or before the browser is ready) shows the 2 steps to do it by hand.
 * Hidden once Evenly is opened as an installed app.
 */
export default function InstallButton({ variant = 'card' }) {
  const { t } = useSettings();
  const [, force] = useState(0);
  const [help, setHelp] = useState(false);
  useEffect(() => subscribe(() => force((n) => n + 1)), []);
  if (isStandalone()) return null;

  const onClick = async () => {
    if (canPrompt()) {
      const r = await promptInstall();
      if (r !== 'unavailable') return;
    }
    setHelp(true);
  };

  const label = t('Install Evenly');
  const button =
    variant === 'side' ? (
      <button type="button" onClick={onClick} className="min-h-[44px] w-full rounded-xl px-3 flex items-center gap-3 font-label text-label-lg text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
        <Download size={18} aria-hidden="true" /> {label}
      </button>
    ) : variant === 'row' ? (
      <button type="button" onClick={onClick} className={cx('press min-h-[52px] w-full flex items-center gap-3 px-4 text-left font-label text-label-lg hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container', textMain)}>
        <Download size={20} className="text-light-primary dark:text-dark-primary" aria-hidden="true" />
        <span className="flex-1">{label}</span>
        <span className={cx('font-body text-body-sm', textMuted)}>{t('Works offline, opens like an app')}</span>
      </button>
    ) : (
      <button type="button" onClick={onClick} className="press w-full min-h-[56px] rounded-2xl glass-card px-4 flex items-center gap-3 text-left hover:border-light-outline dark:hover:border-dark-outline">
        <span className="w-10 h-10 rounded-xl bg-brand-soft text-light-primary dark:text-dark-primary flex items-center justify-center shrink-0"><Download size={19} aria-hidden="true" /></span>
        <span className="min-w-0 flex-1">
          <span className={cx('block font-title text-title-md font-bold', textMain)}>{label}</span>
          <span className={cx('block font-body text-body-sm', textMuted)}>{t('Add it to your home screen – opens like an app.')}</span>
        </span>
      </button>
    );

  const ios = isIOS();
  return (
    <>
      {button}
      {help && (
        <Modal open onClose={() => setHelp(false)} labelledBy="installTitle">
          <h2 id="installTitle" className={cx('font-headline text-title-lg font-bold', textMain)}>{label}</h2>
          <ol className={cx('flex flex-col gap-3 font-body text-body-md', textMain)}>
            {ios ? (
              <>
                <li className="flex items-start gap-3"><Share size={20} className="shrink-0 text-light-primary dark:text-dark-primary" aria-hidden="true" />{t('In Safari, tap the Share button.')}</li>
                <li className="flex items-start gap-3"><SquarePlus size={20} className="shrink-0 text-light-primary dark:text-dark-primary" aria-hidden="true" />{t('Choose “Add to Home Screen”, then tap Add.')}</li>
              </>
            ) : (
              <>
                <li className="flex items-start gap-3"><MoreVertical size={20} className="shrink-0 text-light-primary dark:text-dark-primary" aria-hidden="true" />{t('Open the browser menu (⋮ at the top right).')}</li>
                <li className="flex items-start gap-3"><Download size={20} className="shrink-0 text-light-primary dark:text-dark-primary" aria-hidden="true" />{t('Tap “Install app” or “Add to Home screen”.')}</li>
              </>
            )}
          </ol>
          <p className={cx('font-body text-body-sm', textMuted)}>{t('Installing needs a secure (https) link or localhost.')}</p>
          <button type="button" onClick={() => setHelp(false)} className={cx(btnPrimary, 'w-full py-2.5')}>{t('Got it')}</button>
        </Modal>
      )}
    </>
  );
}
