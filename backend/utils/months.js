const IST = 5.5 * 60 * 60 * 1000;
const pad = (n) => String(n).padStart(2, '0');

/** Date → 'YYYY-MM' in India time */
const istMonth = (d) => {
  const x = new Date(new Date(d).getTime() + IST);
  return `${x.getUTCFullYear()}-${pad(x.getUTCMonth() + 1)}`;
};
const shiftMonth = (month, by) => {
  const [y, m] = month.split('-').map(Number);
  const x = new Date(Date.UTC(y, m - 1 + by, 1));
  return `${x.getUTCFullYear()}-${pad(x.getUTCMonth() + 1)}`;
};
/** [first moment of the month, first moment of the next month) in India time */
const monthRange = (month) => [month, shiftMonth(month, 1)].map((m) => new Date(Date.parse(`${m}-01T00:00:00.000Z`) - IST));

/** Whole percentages that always add up to exactly 100 (largest remainder) */
function percentages(values) {
  const total = values.reduce((a, b) => a + b, 0);
  if (total <= 0) return values.map(() => 0);
  const exact = values.map((v) => (v * 100) / total);
  const out = exact.map(Math.floor);
  let left = 100 - out.reduce((a, b) => a + b, 0);
  exact.map((v, i) => [v - out[i], i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).forEach(([, i]) => { if (left > 0) { out[i] += 1; left -= 1; } });
  return out;
}
module.exports = { istMonth, shiftMonth, monthRange, percentages };
