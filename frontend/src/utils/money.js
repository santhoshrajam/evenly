/** All amounts from the API are integer paise. These helpers never use float maths for money. */

export function parseScaled(value, scale = 2) {
  if (value === null || value === undefined || value === '') throw new Error('Value is required');
  const s = typeof value === 'number' ? value.toFixed(scale) : String(value).trim().replace(/,/g, '');
  const re = new RegExp(`^\\d+(\\.\\d{1,${scale}})?$`);
  if (!re.test(s)) throw new Error(`Invalid amount (max ${scale} decimals)`);
  const [i, f = ''] = s.split('.');
  return Number(i) * 10 ** scale + Number((f + '0'.repeat(scale)).slice(0, scale) || 0);
}

export const toPaise = (rupees) => parseScaled(rupees, 2);

export function tryPaise(rupees) {
  try {
    return toPaise(rupees);
  } catch (e) {
    return null;
  }
}

/** 160000 → "₹1,600"  (decimals only when non-zero, unless forced) */
export function inrShow(paise, { decimals = 'auto', sign = false } = {}) {
  const neg = paise < 0;
  const abs = Math.abs(paise || 0);
  const rupees = Math.floor(abs / 100).toLocaleString('en-IN');
  const p = abs % 100;
  const showDec = decimals === true || (decimals === 'auto' && p !== 0);
  const s = `₹${rupees}${showDec ? `.${String(p).padStart(2, '0')}` : ''}`;
  if (neg) return `-${s}`;
  return sign && paise > 0 ? `+${s}` : s;
}

/* "Hide amounts": one switch for the whole app (SettingsContext keeps it in step with the eye button). */
let hidden = false;
export const MASK = '₹••••';
export const setAmountsHidden = (v) => { hidden = !!v; };
/** Amount for reading. Shows ₹•••• while amounts are hidden. Use inrShow where money is being entered or sent. */
export const inr = (paise, opts) => (hidden ? MASK : inrShow(paise, opts));
/** Same for ready-made sentences from the server, e.g. notifications */
export const maskText = (text) => (hidden && text ? String(text).replace(/₹\s?[\d,]+(\.\d+)?/g, MASK) : text);

/** 160000 → "1600.00" (for form fields) */
export function paiseToInput(paise) {
  return `${Math.floor(paise / 100)}.${String(Math.abs(paise) % 100).padStart(2, '0')}`;
}
