import { useId } from 'react';

/**
 * EVENLY illustration kit – every picture is an inline SVG (no downloads, works offline, crisp at any size).
 * - FaceAvatar: a friendly illustrated face generated from a seed (user id/name), so every user gets their own.
 * - HeroArt, EmptyGroupsArt, EmptyExpensesArt, AllSettledArt, NotFoundArt: scene illustrations.
 * - GroupBanner: a cover picture for each group type (Trip, Home, Dining, Office).
 */

export const SKIN = ['#FBD9C4', '#F3C39B', '#E2AA76', '#C98A55', '#A9693F', '#8A512C', '#64391F'];
const HAIR = ['#24160F', '#3F2416', '#6B3D20', '#A0582A', '#D9A441', '#2A1F4D', '#151515', '#7A2E4A'];
const SHIRT = ['#6D3BFF', '#FF4F7B', '#FF8A3D', '#0E9F6E', '#1E9BF0', '#F5B800', '#B03BFF', '#13B5A8'];
const BG = [
  ['#EEE8FF', '#D9CCFF'],
  ['#FFE3EB', '#FFC7D6'],
  ['#FFEEDD', '#FFD2B0'],
  ['#D9F8EA', '#B6EDD4'],
  ['#DDF1FF', '#B9E0FF'],
  ['#FFF5CC', '#FFE68A'],
];

export function hashSeed(seed = '') {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

/** Picks deterministic traits from a seed */
export function faceTraits(seed) {
  const h = hashSeed(String(seed || '?'));
  const pick = (arr, shift) => arr[(h >>> shift) % arr.length];
  return {
    skin: pick(SKIN, 0),
    hair: pick(HAIR, 3),
    shirt: pick(SHIRT, 6),
    bg: pick(BG, 9),
    style: (h >>> 12) % 6,
    glasses: (h >>> 16) % 5 === 0,
    blush: (h >>> 18) % 2 === 0,
  };
}

/** Hair drawn behind the head (long hair) */
function HairBack({ style, color }) {
  if (style === 1) return <path d="M17 30 C17 16 24 10 32 10 C41 10 47 16 47 30 L48 50 C44 53 20 53 16 50 Z" fill={color} />;
  if (style === 2) return <circle cx="32" cy="9.5" r="6" fill={color} />;
  return null;
}

/** Hair drawn on top of the head */
function HairFront({ style, color }) {
  switch (style) {
    case 0: // short
      return <path d="M19.5 27 C19 15.5 25.5 11.5 32.5 11.5 C40.5 11.5 46 16.5 45 27 C43 21.5 38 18.5 32 19.5 C26.5 18.5 21.5 21.5 19.5 27 Z" fill={color} />;
    case 1: // long with fringe
      return <path d="M19 28 C19 16 25 12 32 12 C40 12 46 17 45.5 28 C41 22 36 20 31 22 C27 20.5 22 23 19 28 Z" fill={color} />;
    case 2: // bun
      return <path d="M19.5 26 C19.5 16 25 12.5 32 12.5 C39.5 12.5 45 16.5 44.5 26 C41 20 36 18.5 32 18.5 C27.5 18.5 22.5 20.5 19.5 26 Z" fill={color} />;
    case 3: // curly
      return (
        <g fill={color}>
          <circle cx="22" cy="21" r="5" />
          <circle cx="27" cy="16" r="5.5" />
          <circle cx="33" cy="14.5" r="5.5" />
          <circle cx="39" cy="16.5" r="5.5" />
          <circle cx="43" cy="22" r="4.6" />
          <circle cx="20" cy="27" r="3.4" />
          <circle cx="44.5" cy="27.5" r="3.2" />
        </g>
      );
    case 4: // cap
      return (
        <g>
          <path d="M19 25 C19 15 25 11 32 11 C39 11 45 15 45 25 Z" fill={color} />
          <path d="M30 23 L52 23 C52 26 49 27 45 27 L30 27 Z" fill={color} opacity="0.85" />
          <circle cx="32" cy="11.5" r="1.6" fill="#fff" opacity="0.7" />
        </g>
      );
    default: // side swoop
      return <path d="M19 28 C18 14 27 10 34 11 C42 12 47 18 45 27 C43 22 40 20 36 19.5 C31 22 25 23 19 28 Z" fill={color} />;
  }
}

/** One illustrated person (head + shoulders) in a 64×64 box */
export function FaceGlyph({ seed, traits }) {
  const t = traits || faceTraits(seed);
  return (
    <g>
      <HairBack style={t.style} color={t.hair} />
      <path d="M9 64 C10 50 20 43.5 32 43.5 C44 43.5 54 50 55 64 Z" fill={t.shirt} />
      <path d="M26 43.8 C28.5 47 35.5 47 38 43.8" stroke="#fff" strokeOpacity="0.55" strokeWidth="1.6" fill="none" strokeLinecap="round" />
      <rect x="28.5" y="36" width="7" height="8" rx="3" fill={t.skin} />
      <circle cx="32" cy="28" r="13" fill={t.skin} />
      <circle cx="19.4" cy="29" r="2.4" fill={t.skin} />
      <circle cx="44.6" cy="29" r="2.4" fill={t.skin} />
      <HairFront style={t.style} color={t.hair} />
      <circle cx="27.2" cy="29.4" r="1.6" fill="#1B1430" />
      <circle cx="36.8" cy="29.4" r="1.6" fill="#1B1430" />
      {t.glasses && (
        <g stroke="#1B1430" strokeWidth="1.3" fill="none">
          <circle cx="27.2" cy="29.4" r="3.6" />
          <circle cx="36.8" cy="29.4" r="3.6" />
          <path d="M30.8 29.2 L33.2 29.2" />
        </g>
      )}
      {t.blush && (
        <g fill="#FF6B8B" opacity="0.28">
          <circle cx="24.5" cy="33.4" r="2.2" />
          <circle cx="39.5" cy="33.4" r="2.2" />
        </g>
      )}
      <path d="M28.6 34.2 Q32 37.6 35.4 34.2" stroke="#1B1430" strokeWidth="1.5" fill="none" strokeLinecap="round" />
    </g>
  );
}

/** Round illustrated avatar for a user without a photo */
export function FaceAvatar({ seed, className = '', title }) {
  const gid = useId().replace(/:/g, '');
  const t = faceTraits(seed);
  return (
    <svg viewBox="0 0 64 64" className={className} role={title ? 'img' : undefined} aria-hidden={title ? undefined : 'true'} aria-label={title}>
      <defs>
        <linearGradient id={`fa${gid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={t.bg[0]} />
          <stop offset="1" stopColor={t.bg[1]} />
        </linearGradient>
        <clipPath id={`fc${gid}`}>
          <circle cx="32" cy="32" r="32" />
        </clipPath>
      </defs>
      <g clipPath={`url(#fc${gid})`}>
        <rect width="64" height="64" fill={`url(#fa${gid})`} />
        <circle cx="52" cy="10" r="9" fill="#fff" opacity="0.35" />
        <g transform="translate(0 3)">
          <FaceGlyph traits={t} />
        </g>
      </g>
    </svg>
  );
}

function Coin({ x, y, r = 11, rot = 0 }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      <circle r={r} fill="#F5B800" />
      <circle r={r - 2.4} fill="#FFD43B" />
      <text y={r * 0.38} textAnchor="middle" fontSize={r * 1.05} fontWeight="800" fill="#B07A00" fontFamily="Plus Jakarta Sans, sans-serif">₹</text>
    </g>
  );
}

function Sparkle({ x, y, s = 1, fill = '#fff' }) {
  return <path transform={`translate(${x} ${y}) scale(${s})`} d="M0 -8 C1 -2 2 -1 8 0 C2 1 1 2 0 8 C-1 2 -2 1 -8 0 C-2 -1 -1 -2 0 -8 Z" fill={fill} />;
}

/** Sign-in hero: three friends splitting a bill, with coins, a receipt and a "Paid" bubble */
export function HeroArt({ className = '' }) {
  const id = useId().replace(/:/g, '');
  const friends = [
    { x: 70, y: 70, s: 1.25, seed: 'kavya-hero', tr: { skin: SKIN[3], hair: HAIR[0], shirt: '#FF4F7B', bg: BG[1], style: 1, glasses: false, blush: true } },
    { x: 140, y: 52, s: 1.45, seed: 'arjun-hero', tr: { skin: SKIN[1], hair: HAIR[1], shirt: '#6D3BFF', bg: BG[0], style: 0, glasses: true, blush: false } },
    { x: 222, y: 70, s: 1.25, seed: 'meera-hero', tr: { skin: SKIN[5], hair: HAIR[6], shirt: '#FF8A3D', bg: BG[2], style: 3, glasses: false, blush: true } },
  ];
  return (
    <svg viewBox="0 0 360 230" className={className} role="img" aria-label="Friends splitting a bill on EVENLY">
      <defs>
        <linearGradient id={`hb${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#6D3BFF" />
          <stop offset="0.55" stopColor="#B03BFF" />
          <stop offset="1" stopColor="#FF4F7B" />
        </linearGradient>
        <linearGradient id={`ht${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#F1ECFF" />
        </linearGradient>
      </defs>
      <path d="M40 120 C30 50 110 10 190 22 C280 34 345 70 330 140 C318 198 240 222 160 214 C80 206 48 176 40 120 Z" fill={`url(#hb${id})`} />
      <circle cx="300" cy="40" r="22" fill="#FFB27A" opacity="0.9" />
      <Sparkle x={60} y={48} s={1.1} />
      <Sparkle x={312} y={110} s={0.8} />
      <Sparkle x={182} y={30} s={0.6} />
      {friends.map((f) => (
        <g key={f.seed} transform={`translate(${f.x} ${f.y}) scale(${f.s})`}>
          <FaceGlyph traits={f.tr} />
        </g>
      ))}
      {/* table */}
      <rect x="44" y="150" width="272" height="20" rx="10" fill="#FFFFFF" opacity="0.95" />
      <rect x="60" y="168" width="240" height="8" rx="4" fill="#000" opacity="0.08" />
      {/* receipt */}
      <g transform="translate(150 112) rotate(-6)">
        <path d="M0 0 H62 V64 L55 59 L48 64 L41 59 L34 64 L27 59 L20 64 L13 59 L6 64 L0 59 Z" fill={`url(#ht${id})`} />
        <rect x="8" y="9" width="30" height="5" rx="2.5" fill="#6D3BFF" />
        <rect x="8" y="20" width="44" height="3.5" rx="1.75" fill="#D8D2EC" />
        <rect x="8" y="28" width="38" height="3.5" rx="1.75" fill="#D8D2EC" />
        <rect x="8" y="36" width="44" height="3.5" rx="1.75" fill="#D8D2EC" />
        <rect x="8" y="46" width="22" height="5" rx="2.5" fill="#FF4F7B" />
      </g>
      <Coin x={110} y={138} r={12} rot={-12} />
      <Coin x={246} y={136} r={10} rot={10} />
      <Coin x={262} y={150} r={8} rot={-6} />
      {/* paid bubble */}
      <g transform="translate(250 30)">
        <rect width="80" height="34" rx="17" fill="#FFFFFF" />
        <path d="M18 32 L12 42 L28 33 Z" fill="#FFFFFF" />
        <circle cx="18" cy="17" r="9" fill="#0E9F6E" />
        <path d="M13.5 17 L17 20.5 L23 13.5" stroke="#fff" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <text x="33" y="22" fontSize="13" fontWeight="800" fill="#17132B" fontFamily="Plus Jakarta Sans, sans-serif">Paid</text>
      </g>
      {/* split chip */}
      <g transform="translate(26 92)">
        <rect width="74" height="30" rx="15" fill="#FFFFFF" />
        <text x="37" y="20" textAnchor="middle" fontSize="12" fontWeight="800" fill="#6D3BFF" fontFamily="Plus Jakarta Sans, sans-serif">÷ 3 ways</text>
      </g>
    </svg>
  );
}

/** Empty "no groups" scene: a little crowd waiting to be grouped */
export function EmptyGroupsArt({ className = '' }) {
  const id = useId().replace(/:/g, '');
  const people = [
    { x: 30, y: 46, tr: faceTraits('empty-a') },
    { x: 92, y: 30, tr: faceTraits('empty-b') },
    { x: 154, y: 46, tr: faceTraits('empty-c3') },
  ];
  return (
    <svg viewBox="0 0 250 150" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`eg${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#EEE8FF" />
          <stop offset="1" stopColor="#FFE3EB" />
        </linearGradient>
      </defs>
      <ellipse cx="125" cy="96" rx="118" ry="52" fill={`url(#eg${id})`} />
      {people.map((p, i) => (
        <g key={i} transform={`translate(${p.x} ${p.y}) scale(1.05)`}>
          <FaceGlyph traits={p.tr} />
        </g>
      ))}
      <g transform="translate(206 30)">
        <circle r="18" fill="#6D3BFF" />
        <path d="M-7 0 H7 M0 -7 V7" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" />
      </g>
      <Sparkle x={26} y={28} s={0.9} fill="#FF8A3D" />
      <Sparkle x={232} y={84} s={0.7} fill="#FF4F7B" />
    </svg>
  );
}

/** Empty "no expenses" scene: a receipt waiting for its first line */
export function EmptyExpensesArt({ className = '' }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 250 150" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`ee${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFEEDD" />
          <stop offset="1" stopColor="#EEE8FF" />
        </linearGradient>
      </defs>
      <ellipse cx="125" cy="92" rx="112" ry="54" fill={`url(#ee${id})`} />
      <g transform="translate(88 20) rotate(-4)">
        <path d="M0 0 H76 V96 L67 90 L58 96 L49 90 L40 96 L31 90 L22 96 L13 90 L4 96 L0 92 Z" fill="#FFFFFF" />
        <rect x="10" y="12" width="36" height="7" rx="3.5" fill="#6D3BFF" />
        <rect x="10" y="28" width="56" height="4.5" rx="2.25" fill="#E7E2F5" />
        <rect x="10" y="38" width="44" height="4.5" rx="2.25" fill="#E7E2F5" />
        <rect x="10" y="48" width="52" height="4.5" rx="2.25" fill="#E7E2F5" />
        <rect x="10" y="64" width="28" height="7" rx="3.5" fill="#FF4F7B" />
        <rect x="46" y="64" width="20" height="7" rx="3.5" fill="#E7E2F5" />
      </g>
      <Coin x={60} y={100} r={14} rot={-10} />
      <Coin x={188} y={56} r={11} rot={12} />
      <Sparkle x={196} y={104} s={1} fill="#6D3BFF" />
      <Sparkle x={52} y={44} s={0.8} fill="#FF8A3D" />
    </svg>
  );
}

/** Everyone is settled – a celebratory trophy-ish badge */
export function AllSettledArt({ className = '' }) {
  return (
    <svg viewBox="0 0 250 150" className={className} aria-hidden="true">
      <ellipse cx="125" cy="92" rx="112" ry="52" fill="#D9F8EA" />
      <circle cx="125" cy="70" r="40" fill="#0E9F6E" />
      <circle cx="125" cy="70" r="31" fill="#13C08A" />
      <path d="M108 70 L120 82 L143 57" stroke="#fff" strokeWidth="8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <Sparkle x={66} y={40} s={1.1} fill="#F5B800" />
      <Sparkle x={190} y={36} s={0.9} fill="#FF4F7B" />
      <Sparkle x={196} y={108} s={0.7} fill="#6D3BFF" />
      <Coin x={60} y={104} r={12} rot={-8} />
    </svg>
  );
}

/** 404 / lost */
export function NotFoundArt({ className = '' }) {
  return (
    <svg viewBox="0 0 250 150" className={className} aria-hidden="true">
      <ellipse cx="125" cy="96" rx="112" ry="50" fill="#EEE8FF" />
      <path d="M125 24 C104 24 90 39 90 58 C90 84 125 116 125 116 C125 116 160 84 160 58 C160 39 146 24 125 24 Z" fill="#FF4F7B" />
      <circle cx="125" cy="58" r="15" fill="#fff" />
      <text x="125" y="64" textAnchor="middle" fontSize="18" fontWeight="800" fill="#FF4F7B" fontFamily="Plus Jakarta Sans, sans-serif">?</text>
      <Sparkle x={70} y={46} s={0.9} fill="#6D3BFF" />
      <Sparkle x={184} y={44} s={0.8} fill="#FF8A3D" />
    </svg>
  );
}

const BANNERS = {
  Trip: ['#FF8A3D', '#FF4F7B', '#7A2BD6'],
  Home: ['#13B5A8', '#1E9BF0', '#3D2BB8'],
  Dining: ['#F5B800', '#FF8A3D', '#E5374F'],
  Office: ['#1E9BF0', '#6D3BFF', '#2A1680'],
};

/** Cover picture for a group, chosen by group type */
export function GroupBanner({ type = 'Trip', className = '' }) {
  const id = useId().replace(/:/g, '');
  const c = BANNERS[type] || BANNERS.Trip;
  return (
    <svg viewBox="0 0 400 120" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`gb${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={c[0]} />
          <stop offset="0.6" stopColor={c[1]} />
          <stop offset="1" stopColor={c[2]} />
        </linearGradient>
      </defs>
      <rect width="400" height="120" fill={`url(#gb${id})`} />
      {type === 'Home' && (
        <g>
          <circle cx="340" cy="30" r="16" fill="#fff" opacity="0.85" />
          <rect x="0" y="100" width="400" height="20" fill="#000" opacity="0.12" />
          <g transform="translate(120 38)">
            <path d="M0 30 L40 0 L80 30 Z" fill="#FF4F7B" />
            <rect x="8" y="28" width="64" height="38" fill="#FFF5E8" />
            <rect x="30" y="42" width="18" height="24" rx="2" fill="#6D3BFF" />
            <rect x="14" y="36" width="12" height="11" rx="2" fill="#7FD6FF" />
            <rect x="54" y="36" width="12" height="11" rx="2" fill="#7FD6FF" />
          </g>
          <g transform="translate(222 52)">
            <path d="M0 20 L28 0 L56 20 Z" fill="#F5B800" />
            <rect x="6" y="19" width="44" height="29" fill="#FFFFFF" />
            <rect x="20" y="30" width="14" height="18" rx="2" fill="#13B5A8" />
          </g>
          <circle cx="72" cy="78" r="18" fill="#0E9F6E" />
          <rect x="69" y="88" width="6" height="16" fill="#6B3D20" />
          <circle cx="300" cy="84" r="13" fill="#0E9F6E" opacity="0.9" />
        </g>
      )}
      {type === 'Dining' && (
        <g>
          <circle cx="200" cy="62" r="46" fill="#fff" opacity="0.95" />
          <circle cx="200" cy="62" r="36" fill="#FFF3E0" />
          <path d="M200 62 L176 34 A36 36 0 0 1 228 36 Z" fill="#F5B800" />
          <circle cx="198" cy="44" r="4" fill="#E5374F" />
          <circle cx="210" cy="40" r="3.4" fill="#E5374F" />
          <circle cx="188" cy="40" r="3" fill="#0E9F6E" />
          <rect x="132" y="22" width="5" height="82" rx="2.5" fill="#fff" opacity="0.9" />
          <rect x="263" y="22" width="5" height="82" rx="2.5" fill="#fff" opacity="0.9" />
          <g transform="translate(300 54)">
            <rect width="34" height="40" rx="6" fill="#fff" />
            <path d="M34 10 C46 10 46 30 34 30" stroke="#fff" strokeWidth="5" fill="none" />
            <rect x="4" y="6" width="26" height="10" rx="3" fill="#6B3D20" opacity="0.8" />
          </g>
          <Sparkle x={70} y={36} s={1.2} />
          <Sparkle x={96} y={88} s={0.7} />
        </g>
      )}
      {type === 'Office' && (
        <g>
          {[[40, 40, 46], [94, 20, 40], [142, 50, 36], [186, 28, 50], [244, 46, 40], [292, 16, 44], [344, 44, 40]].map(([x, y, w], i) => (
            <g key={i}>
              <rect x={x} y={y} width={w} height={120 - y} fill="#fff" opacity={0.18 + (i % 3) * 0.08} />
              {Array.from({ length: Math.floor((120 - y) / 16) }).map((_, r) => (
                <g key={r}>
                  <rect x={x + 7} y={y + 8 + r * 16} width="8" height="7" rx="1.5" fill="#FFE68A" opacity={(r + i) % 3 ? 0.85 : 0.3} />
                  <rect x={x + w - 15} y={y + 8 + r * 16} width="8" height="7" rx="1.5" fill="#FFE68A" opacity={(r + i) % 2 ? 0.8 : 0.3} />
                </g>
              ))}
            </g>
          ))}
          <circle cx="360" cy="22" r="10" fill="#fff" opacity="0.8" />
        </g>
      )}
      {(type === 'Trip' || !BANNERS[type]) && (
        <g>
          <circle cx="300" cy="44" r="22" fill="#FFE68A" />
          <path d="M0 120 L0 82 L60 40 L110 78 L170 30 L240 88 L290 60 L340 92 L400 58 L400 120 Z" fill="#fff" opacity="0.25" />
          <path d="M0 120 L0 96 L70 66 L130 96 L200 60 L270 100 L330 78 L400 100 L400 120 Z" fill="#2A0F7A" opacity="0.45" />
          <path d="M170 30 L182 40 L176 42 L168 36 L160 42 Z" fill="#fff" opacity="0.9" />
          <path d="M190 120 C196 104 208 96 230 90" stroke="#fff" strokeWidth="4" strokeDasharray="8 8" fill="none" opacity="0.8" />
          <g transform="translate(70 24) rotate(-8)" fill="#fff">
            <path d="M0 6 L26 2 L30 6 L26 10 Z" />
            <path d="M10 5 L4 -4 L8 -4 L18 4 Z" />
            <path d="M10 7 L4 16 L8 16 L18 8 Z" />
          </g>
        </g>
      )}
    </svg>
  );
}

/** Glossy 3D-style wallet for the Home balance card */
export function WalletArt({ className = '' }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 140 120" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`wb${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#F3D9FF" />
          <stop offset="0.45" stopColor="#D79BFF" />
          <stop offset="1" stopColor="#A35BFF" />
        </linearGradient>
        <linearGradient id={`wf${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F8E6FF" />
          <stop offset="1" stopColor="#C77DFF" />
        </linearGradient>
        <linearGradient id={`ws${id}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#EBC4FF" />
          <stop offset="1" stopColor="#B26BFF" />
        </linearGradient>
        <filter id={`wsh${id}`} x="-20%" y="-20%" width="140%" height="150%">
          <feDropShadow dx="0" dy="8" stdDeviation="7" floodColor="#2A0A6B" floodOpacity="0.35" />
        </filter>
      </defs>
      <g filter={`url(#wsh${id})`} transform="rotate(8 70 60)">
        <rect x="22" y="14" width="92" height="30" rx="12" fill="#E9C2FF" opacity="0.9" />
        <rect x="16" y="24" width="104" height="80" rx="20" fill={`url(#wb${id})`} />
        <rect x="16" y="24" width="104" height="26" rx="20" fill={`url(#wf${id})`} opacity="0.75" />
        <path d="M24 34 C40 28 90 28 110 34" stroke="#fff" strokeOpacity="0.7" strokeWidth="3" fill="none" strokeLinecap="round" />
        <rect x="80" y="52" width="46" height="32" rx="14" fill={`url(#ws${id})`} />
        <circle cx="100" cy="68" r="6.5" fill="#fff" opacity="0.95" />
        <circle cx="100" cy="68" r="3" fill="#B26BFF" />
      </g>
    </svg>
  );
}
