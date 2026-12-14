/**
 * Keeps an Indian mobile number to 10 digits while typing.
 * Drops anything that isn't a digit, and a pasted +91 / 0 prefix, then stops at 10 digits.
 */
export function phone10(value) {
  let d = String(value || '').replace(/\D/g, '');
  if (d.length > 10 && d.startsWith('91')) d = d.slice(2);
  if (d.length > 10 && d.startsWith('0')) d = d.slice(1);
  return d.slice(0, 10);
}
