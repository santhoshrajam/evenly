/**
 * Class strings lifted from the prototype so every screen keeps the exact same look.
 */
export const cx = (...a) => a.filter(Boolean).join(' ');

export const textMain = 'text-light-on-surface dark:text-dark-on-surface';
export const textMuted = 'text-light-on-surface-variant dark:text-dark-on-surface-variant';
export const textError = 'text-light-error dark:text-dark-error';
export const textPrimary = 'text-light-primary dark:text-dark-primary';

export const card = 'rounded-2xl glass-card';
export const cardLg = 'rounded-2xl glass-card';
export const cardVariant = 'rounded-2xl bg-brand-soft glass-soft';
export const tileLow = 'rounded-xl glass-soft';

const btn = 'press min-h-[44px] rounded-full font-label font-bold disabled:opacity-40 disabled:cursor-not-allowed';
export const btnPrimary = `${btn} bg-brand text-white hover:brightness-95`;
export const btnSecondary = `${btn} bg-light-primary-container text-light-on-primary-container dark:bg-dark-primary-container dark:text-dark-on-primary-container hover:brightness-95`;
export const btnOutline = `${btn} glass-card ${textMain} hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container`;
export const btnSoft = `${btn} glass-soft ${textMain}`;
export const btnDanger = `${btn} bg-light-error-container text-light-on-error-container dark:bg-dark-error-container dark:text-dark-on-error-container`;
export const btnSuccess = `${btn} bg-success-container text-on-success-container`;
export const iconBtn = `press inline-flex items-center justify-center w-10 h-10 rounded-full ${textMain} hover:bg-light-surface-container dark:hover:bg-dark-surface-container shrink-0`;

export const input = `w-full min-h-[44px] rounded-xl bg-white dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant px-3.5 py-2.5 font-body text-body-md ${textMain} placeholder:text-light-outline dark:placeholder:text-dark-outline focus:border-light-primary focus:ring-light-primary dark:focus:border-dark-primary dark:focus:ring-dark-primary`;
export const label = `font-label text-label-md ${textMuted}`;

export const chipActive = 'press min-h-[40px] px-3.5 py-2 rounded-full bg-light-on-surface text-white dark:bg-dark-on-surface dark:text-dark-surface font-label text-label-md font-bold';
export const chipIdle = `press min-h-[40px] px-3.5 py-2 rounded-full glass-card ${textMain} font-label text-label-md`;

export const segActive = 'min-h-[44px] py-2 rounded-full bg-light-surface-container-lowest text-light-on-surface shadow-soft dark:bg-dark-surface-container-high dark:text-dark-on-surface font-label text-label-sm font-bold';
export const segIdle = `min-h-[44px] py-2 rounded-full font-label text-label-sm ${textMuted}`;

export const badge = {
  pending: 'px-2.5 py-1 rounded-full bg-pending-container text-on-pending-container font-label text-label-sm shrink-0',
  success: 'px-2.5 py-1 rounded-full bg-success-container text-on-success-container font-label text-label-sm shrink-0',
  error: 'px-2.5 py-1 rounded-full bg-light-error-container text-light-on-error-container dark:bg-dark-error-container dark:text-dark-on-error-container font-label text-label-sm shrink-0',
  neutral: 'px-2.5 py-1 rounded-full bg-light-secondary-container text-light-on-secondary-container dark:bg-dark-secondary-container dark:text-dark-on-secondary-container font-label text-label-sm shrink-0',
};

export const pageMain = 'flex-1 px-page-margin pt-4 pb-6 flex flex-col gap-4';
