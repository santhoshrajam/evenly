import { cx } from '../utils/ui';

/**
 * Evenly mark: an "E" whose middle bar is split into two equal halves – one bill, split evenly.
 * The warm half is "your share".
 */
export function LogoMark({ size = 40, className = '', light = false }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className={cx('shrink-0', className)} aria-hidden="true">
      <rect width="64" height="64" rx="15" fill={light ? 'rgba(255,255,255,0.14)' : '#0F766E'} />
      <g fill="#fff">
        <rect x="17" y="16" width="30" height="8.5" rx="4.25" />
        <rect x="17" y="27.75" width="13.5" height="8.5" rx="4.25" />
        <rect x="33.5" y="27.75" width="13.5" height="8.5" rx="4.25" fill="#F2B880" />
        <rect x="17" y="39.5" width="30" height="8.5" rx="4.25" />
      </g>
    </svg>
  );
}

/** Mark + "evenly" wordmark */
export default function Logo({ size = 36, light = false, className = '' }) {
  return (
    <span className={cx('inline-flex items-center gap-2.5', className)} data-no-translate>
      <LogoMark size={size} light={light} />
      <span className={cx('font-headline font-extrabold tracking-tight leading-none', light ? 'text-white' : 'text-light-on-surface dark:text-dark-on-surface')} style={{ fontSize: Math.round(size * 0.58) }}>
        evenly
      </span>
    </span>
  );
}
