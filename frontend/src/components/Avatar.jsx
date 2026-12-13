import { assetUrl } from '../services/api';
import { cx } from '../utils/ui';

export const initials = (name = '') =>
  name
    .replace(/\(.*?\)/g, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase() || '?';

/** Neutral colour pairs (background, text). Each person always gets the same one, picked from their id. */
const PALETTE = [
  ['#EDE7FF', '#5B2FE0'], ['#FFE4EC', '#C2185B'], ['#FFEBD9', '#C25100'], ['#DFF5EA', '#1B7A4B'],
  ['#E0F0FF', '#1565C0'], ['#FFF4CC', '#8A6100'], ['#E6F7F7', '#00796B'], ['#F3E5F5', '#7B1FA2'],
];

const pick = (seed = '') => {
  let h = 0;
  for (const ch of String(seed)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return PALETTE.at(h % PALETTE.length);
};

/** Photo if the user uploaded one, otherwise a circle with their initials in their own colour. */
export default function Avatar({ user, size = 'w-11 h-11', className = '' }) {
  if (!user) return null;
  const ring = 'rounded-full shrink-0 ring-2 ring-white dark:ring-dark-surface-container-lowest shadow-soft';
  if (user.avatarUrl) {
    return <img src={assetUrl(user.avatarUrl)} alt={user.name} className={cx(size, ring, 'object-cover', className)} />;
  }
  const text = initials(user.name);
  const [bg, fg] = pick(user.id || user.phone || user.name);
  return (
    <svg viewBox="0 0 40 40" role="img" aria-label={user.name || 'Member'} className={cx(size, ring, 'block', className)}>
      <circle cx="20" cy="20" r="20" fill={bg} />
      <text x="20" y="20" textAnchor="middle" dominantBaseline="central" fontFamily="'Plus Jakarta Sans', system-ui, sans-serif" fontWeight="700" fontSize={text.length > 1 ? 15 : 17} fill={fg}>{text}</text>
    </svg>
  );
}
