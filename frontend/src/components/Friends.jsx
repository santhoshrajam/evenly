/**
 * Evenly's own drawings. The idea: the bars of the logo become the story – one bill, split between friends.
 * Every person is drawn from the same few shapes, so new faces are one line of data.
 */
const FACES = {
  arjun: { skin: '#C98E63', shade: '#B0754B', hair: '#221A18', style: 'quiff', top: '#E9A25F', trim: '#CF8440', beard: true },
  meera: { skin: '#E3B088', shade: '#CF9468', hair: '#33201A', style: 'long', top: '#1B9A8A', trim: '#117567', bindi: true },
  nila: { skin: '#B9794F', shade: '#9F623B', hair: '#1D1615', style: 'bun', top: '#F7F3EA', trim: '#DCD3BF', earring: true },
  ravi: { skin: '#8C5A3B', shade: '#74472C', hair: '#171212', style: 'curly', top: '#2F5D8A', trim: '#234A70', glasses: true },
};

/** A bust in a 120 × 130 box, centred on x = 60, standing on y = 130 */
export function Person({ who = 'arjun', calm = false }) {
  const f = FACES[who];
  return (
    <g>
      {f.style === 'long' && <path d="M27 56C23 22 42 8 60 8s37 14 33 48c-1 18 4 32 7 42H20c3-10 8-24 7-42Z" fill={f.hair} />}
      {f.style === 'bun' && <circle cx="60" cy="11" r="11.5" fill={f.hair} />}
      <path d="M8 130c0-25 18-36 38-39h28c20 3 38 14 38 39Z" fill={f.top} />
      <path d="M45 91c2 9 8 14 15 14s13-5 15-14l-6-2H51Z" fill={f.trim} />
      <path d="M50 74h20v18c0 6-4.5 10-10 10s-10-4-10-10Z" fill={f.shade} />
      <ellipse cx="32.5" cy="55" rx="5" ry="6.5" fill={f.shade} /><ellipse cx="87.5" cy="55" rx="5" ry="6.5" fill={f.shade} />
      <path d="M34 46c0-18 11-28 26-28s26 10 26 28v8c0 17-12 29-26 29S34 71 34 54Z" fill={f.skin} />
      {f.beard && <path d="M34.5 57c3 5 6 5 9 4 5-2 11-3 16.5-3s11.5 1 16.5 3c3 1 6 1 9-4-1 16-12 27-25.5 27S35.5 73 34.5 57Z" fill={f.hair} opacity="0.92" />}
      {f.style === 'quiff' && <path d="M32 47c-4-22 6-34 22-35 4-5 22-6 29 4 8 5 8 19 5 31-3-4-4-9-5-14-9 3-24 3-35-2-7 3-13 8-16 16Z" fill={f.hair} />}
      {f.style === 'long' && <path d="M33 50c-2-22 10-33 27-33s29 11 27 33c-8-3-17-10-22-20-6 10-20 17-32 20Z" fill={f.hair} />}
      {f.style === 'bun' && <path d="M33 48c-3-21 9-32 27-32s30 11 27 32c-3-9-8-16-14-19-9 4-20 5-27 3-6 4-10 9-13 16Z" fill={f.hair} />}
      {f.style === 'curly' && <g fill={f.hair}><circle cx="36" cy="37" r="10" /><circle cx="43" cy="23" r="11" /><circle cx="58" cy="17" r="12" /><circle cx="74" cy="21" r="11" /><circle cx="84" cy="35" r="10" /><circle cx="60" cy="27" r="11" /></g>}
      <g fill="none" stroke={f.hair} strokeWidth="2.6" strokeLinecap="round"><path d="M43 46.5c3-2.5 7-2.5 10-.5" /><path d="M67 46c3-2 7-2 10 .5" /></g>
      {calm
        ? <g fill="none" stroke="#1D1615" strokeWidth="2.6" strokeLinecap="round"><path d="M44 55c2 3 6.5 3 8.5 0" /><path d="M67.5 55c2 3 6.5 3 8.5 0" /></g>
        : <g fill="#1D1615"><ellipse cx="48.5" cy="55" rx="2.9" ry="3.4" /><ellipse cx="71.5" cy="55" rx="2.9" ry="3.4" /><g fill="#fff"><circle cx="49.6" cy="53.7" r="1" /><circle cx="72.6" cy="53.7" r="1" /></g></g>}
      <path d="M59.5 57c-1.5 3-2 5 1 5.5" fill="none" stroke={f.shade} strokeWidth="2.2" strokeLinecap="round" />
      <path d="M51 68.5c5 6.5 13 6.5 18 0Z" fill="#fff" stroke={f.beard ? '#E9D5C6' : '#8A4232'} strokeWidth="1.8" strokeLinejoin="round" />
      {!f.beard && <g fill="#E0705A" opacity="0.28"><ellipse cx="42" cy="64" rx="4.5" ry="3" /><ellipse cx="78" cy="64" rx="4.5" ry="3" /></g>}
      {f.bindi && <circle cx="60" cy="40" r="2" fill="#B5312F" />}
      {f.earring && <g fill="#F2B880"><circle cx="32" cy="64.5" r="3" /><circle cx="88" cy="64.5" r="3" /></g>}
      {f.glasses && <g fill="rgba(255,255,255,0.18)" stroke="#F4EFE6" strokeWidth="2.4"><rect x="39" y="47.5" width="18" height="15" rx="6" /><rect x="63" y="47.5" width="18" height="15" rx="6" /><path d="M57 53.5h6" fill="none" /></g>}
    </g>
  );
}

const INK = '#12312E';
const font = { fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif' };

/** One bar of the logo with a friend standing in it; the head rises above the bar */
function Bar({ id, x, y, w, h, fill, who, px, delay, children }) {
  const s = (h + 34) / 130;
  return (
    <g className="friend-in" style={{ animationDelay: `${delay}ms` }}>
      <defs><clipPath id={id}><rect x={x} y={y} width={w} height={h} rx={h / 2} /><rect x={x} y={y - 60} width={w} height={60 + h / 2} /></clipPath></defs>
      <rect x={x} y={y} width={w} height={h} rx={h / 2} fill={fill} />
      <g clipPath={`url(#${id})`}><g transform={`translate(${px - 60 * s} ${y + h - 130 * s}) scale(${s})`}><Person who={who} /></g></g>
      {children}
    </g>
  );
}

/** The logo, large: Arjun paid, two shares in the middle (yours is the warm one), and the money comes back. */
export function FriendsHero({ t = (x) => x, className = '' }) {
  return (
    <svg preserveAspectRatio="xMinYMid meet" viewBox="0 0 520 470" className={className} role="img" aria-label="Four friends inside the Evenly logo: one paid the dinner bill, each has a share, and the money is paid back" style={font}>
      <Bar id="fh1" x={10} y={44} w={500} h={112} fill="#FFFFFF" who="arjun" px={78} delay={0}>
        <text x="152" y="94" fontSize="20" fontWeight="600" fill="#4D6B67">{t('Arjun paid for dinner')}</text>
        <text x="152" y="130" fontSize="34" fontWeight="800" fill={INK}>₹2,400</text>
      </Bar>
      <Bar id="fh2" x={10} y={200} w={238} h={112} fill="#FFFFFF" who="meera" px={74} delay={120}>
        <text x="138" y="250" fontSize="18" fontWeight="600" fill="#4D6B67">Meera</text>
        <text x="138" y="282" fontSize="28" fontWeight="800" fill={INK}>₹600</text>
      </Bar>
      <Bar id="fh3" x={272} y={200} w={238} h={112} fill="#F2B880" who="nila" px={336} delay={240}>
        <text x="400" y="250" fontSize="18" fontWeight="600" fill="#6A4218">{t('You')}</text>
        <text x="400" y="282" fontSize="28" fontWeight="800" fill="#3B2209">₹600</text>
      </Bar>
      <Bar id="fh4" x={10} y={356} w={500} h={112} fill="#FFFFFF" who="ravi" px={442} delay={360}>
        <g transform="translate(64 412)"><circle r="22" fill="#0F766E" /><path d="M-9 0l6 7L10-7" fill="none" stroke="#fff" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" /></g>
        <text x="100" y="406" fontSize="23" fontWeight="800" fill={INK}>{t('Paid back on UPI')}</text>
        <text x="100" y="434" fontSize="18" fontWeight="600" fill="#4D6B67">{t('Nobody had to ask')}</text>
      </Bar>
    </svg>
  );
}

/** Four friends side by side, for phones and small spaces */
export function FriendsRow({ className = '' }) {
  return (
    <svg viewBox="0 0 360 104" className={className} aria-hidden="true">
      {['arjun', 'meera', 'nila', 'ravi'].map((w, i) => {
        const x = i * 91;
        return (
          <g key={w} className="friend-in" style={{ animationDelay: `${i * 90}ms` }}>
            <defs><clipPath id={`fr${i}`}><rect x={x} y="26" width="87" height="78" rx="26" /><rect x={x} y="0" width="87" height="66" /></clipPath></defs>
            <rect x={x} y="26" width="87" height="78" rx="26" fill={['#CFE6E1', '#A9D5CB', '#F6D3AC', '#CFE6E1'][i]} />
            <g clipPath={`url(#fr${i})`}><g transform={`translate(${x + 43.5 - 46} 4.5) scale(0.77)`}><Person who={w} /></g></g>
          </g>
        );
      })}
    </svg>
  );
}

function Receipt({ x, y, r = 0 }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${r})`}>
      <path d="M0 8a8 8 0 0 1 8-8h80a8 8 0 0 1 8 8v112l-12-8-12 8-12-8-12 8-12-8-12 8-12-8-12 8Z" fill="#fff" />
      <g fill="#D3E4E0"><rect x="14" y="18" width="44" height="7" rx="3.5" /><rect x="14" y="34" width="68" height="7" rx="3.5" /><rect x="14" y="50" width="56" height="7" rx="3.5" /></g>
      <text x="14" y="88" fontSize="20" fontWeight="800" fill="#0F766E">₹2,400</text>
    </g>
  );
}

/** Pictures for the first-run cards */
export function StoryArt({ step, t = (x) => x, className = '' }) {
  return (
    <svg key={step} viewBox="0 0 400 300" className={className} aria-hidden="true" style={font}>
      <rect width="400" height="300" rx="36" fill="#CFE6E1" />
      {step === 0 && (
        <g>
          <circle cx="150" cy="176" r="112" fill="#A9D5CB" />
          <g className="friend-in" transform="translate(28 35) scale(2.04)"><Person who="arjun" /></g>
          <g className="friend-in" style={{ animationDelay: '160ms' }}><Receipt x={262} y={62} r={6} /></g>
          <g className="friend-in" style={{ animationDelay: '300ms' }}><rect x="222" y="222" width="158" height="48" rx="24" fill="#0F766E" /><text x="301" y="252" textAnchor="middle" fontSize="18" fontWeight="800" fill="#fff">{t('Bill added')} ✓</text></g>
        </g>
      )}
      {step === 1 && ['meera', 'nila', 'ravi'].map((w, i) => {
        const y = 30 + i * 86; const mine = i === 1;
        return (
          <g key={w} className="friend-in" style={{ animationDelay: `${i * 120}ms` }}>
            <defs><clipPath id={`st${i}`}><rect x="44" y={y} width="312" height="72" rx="36" /><rect x="44" y={y - 16} width="120" height="50" /></clipPath></defs>
            <rect x="44" y={y} width="312" height="72" rx="36" fill={mine ? '#F2B880' : '#FFFFFF'} />
            <g clipPath={`url(#st${i})`}><g transform={`translate(52 ${y + 72 - 130 * 0.64}) scale(0.64)`}><Person who={w} /></g></g>
            {mine ? <><text x="146" y={y + 31} fontSize="16" fontWeight="600" fill="#6A4218">{t('You')}</text><text x="146" y={y + 56} fontSize="24" fontWeight="800" fill="#3B2209">₹600</text></>
              : <><g fill="#BCD3CE"><circle cx="154" cy={y + 36} r="6" /><circle cx="174" cy={y + 36} r="6" /><circle cx="194" cy={y + 36} r="6" /></g><g transform={`translate(306 ${y + 22})`} fill="none" stroke="#5F7D78" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="12" width="24" height="17" rx="5" /><path d="M7 12V8a7 7 0 0 1 14 0v4" /></g></>}
          </g>
        );
      })}
      {step === 2 && (
        <g>
          <g className="friend-in" transform="translate(32 34)"><rect width="76" height="76" rx="19" fill="#0F766E" /><g transform="scale(1.1875)" fill="#fff"><rect x="17" y="16" width="30" height="8.5" rx="4.25" /><rect x="17" y="27.75" width="13.5" height="8.5" rx="4.25" /><rect x="33.5" y="27.75" width="13.5" height="8.5" rx="4.25" fill="#F2B880" /><rect x="17" y="39.5" width="30" height="8.5" rx="4.25" /></g></g>
          <g className="friend-in" style={{ animationDelay: '160ms' }}><path d="M142 36h206a22 22 0 0 1 22 22v30a22 22 0 0 1-22 22H156l-28 8 8-24V58a22 22 0 0 1 6-22Z" fill="#fff" /><text x="156" y="67" fontSize="17" fontWeight="600" fill="#4D6B67">{t('Friendly reminder')}</text><text x="156" y="94" fontSize="21" fontWeight="800" fill={INK}>₹600 · {t('Dinner')}</text></g>
          <path d="M0 250h400v14a36 36 0 0 1-36 36H36a36 36 0 0 1-36-36Z" fill="#8FC3B8" />
          <g className="friend-in" style={{ animationDelay: '280ms' }} transform="translate(28 120) scale(1)"><Person who="arjun" calm /></g>
          <g className="friend-in" style={{ animationDelay: '280ms' }}><path d="M150 220h34v16a14 14 0 0 1-14 14h-6a14 14 0 0 1-14-14Z" fill="#fff" /><path d="M184 225h5a7 7 0 0 1 0 14h-5" fill="none" stroke="#fff" strokeWidth="4" /><path d="M160 212c-4-6 4-8 0-15M172 212c-4-6 4-8 0-15" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" /></g>
          <g className="friend-in" style={{ animationDelay: '380ms' }} transform="translate(252 120) scale(1)"><Person who="nila" /></g>
        </g>
      )}
    </svg>
  );
}
