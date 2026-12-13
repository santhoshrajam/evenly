import { inr } from '../utils/money';
import { cx, textMuted } from '../utils/ui';
import { useSettings } from '../context/SettingsContext';

/** "You owe / Owed to you" pair of tiles (Home + Balances) */
export default function BalanceCard({ owePaise, owedPaise, onClick, variant = 'tiles' }) {
  const { t } = useSettings();
  const Tile = onClick ? 'button' : 'div';
  if (variant === 'hero') {
    const heroTile = 'press min-h-[44px] text-left rounded-2xl bg-white/15 hover:bg-white/20 border border-white/20 p-3 glass';
    return (
      <div className="grid grid-cols-2 gap-3">
        <Tile type={onClick ? 'button' : undefined} onClick={onClick} className={heroTile}>
          <p className="font-body text-body-sm text-white/80 inline-flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-[#FFB4C2]" />{t('You owe')}</p>
          <p className="font-headline text-headline-md text-white tabular-nums mt-0.5">{inr(owePaise)}</p>
        </Tile>
        <Tile type={onClick ? 'button' : undefined} onClick={onClick} className={heroTile}>
          <p className="font-body text-body-sm text-white/80 inline-flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-[#7CF2C2]" />{t('Owed to you')}</p>
          <p className="font-headline text-headline-md text-white tabular-nums mt-0.5">{inr(owedPaise)}</p>
        </Tile>
      </div>
    );
  }
  const tileCls =
    variant === 'tiles'
      ? 'press min-h-[44px] text-left rounded-2xl bg-light-surface-container-low dark:bg-dark-surface-container-low p-3 hover:bg-light-surface-container dark:hover:bg-dark-surface-container'
      : 'text-left rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant/70 dark:border-dark-outline-variant shadow-card p-4';
  return (
    <div className={cx('grid grid-cols-2 gap-3', variant === 'tiles' && 'pt-3 border-t border-light-outline-variant dark:border-dark-outline-variant')}>
      <Tile type={onClick ? 'button' : undefined} onClick={onClick} className={tileCls}>
        <p className={cx('font-body text-body-sm', textMuted)}>{t('You owe')}</p>
        <p className="font-headline text-headline-md text-light-error dark:text-dark-error tabular-nums mt-0.5">{inr(owePaise)}</p>
      </Tile>
      <Tile type={onClick ? 'button' : undefined} onClick={onClick} className={tileCls}>
        <p className={cx('font-body text-body-sm', textMuted)}>{t(variant === 'tiles' ? 'Owed to you' : 'You are owed')}</p>
        <p className="font-headline text-headline-md text-success tabular-nums mt-0.5">{inr(owedPaise)}</p>
      </Tile>
    </div>
  );
}
