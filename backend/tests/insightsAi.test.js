const test = require('node:test');
const assert = require('node:assert/strict');
process.env.JWT_SECRET = process.env.JWT_SECRET || 'x';
process.env.ADMIN_JWT_SECRET = process.env.ADMIN_JWT_SECRET || 'y';
const { istMonth, shiftMonth, monthRange, percentages } = require('../utils/months');
const { normalise, buildPrompt } = require('../services/aiBillService');

test('months follow India time, not UTC', () => {
  assert.equal(istMonth('2026-11-30T18:29:59Z'), '2026-11');
  assert.equal(istMonth('2026-11-30T18:30:00Z'), '2026-12');
  assert.equal(shiftMonth('2026-01', -1), '2025-12');
  assert.deepEqual(monthRange('2026-12').map((d) => d.toISOString()), ['2026-11-30T18:30:00.000Z', '2026-12-31T18:30:00.000Z']);
});

test('percentages always add up to exactly 100', () => {
  assert.deepEqual(percentages([1, 1, 1]), [34, 33, 33]);
  assert.deepEqual(percentages([0, 0]), [0, 0]);
  assert.deepEqual(percentages([]), []);
  for (let k = 0; k < 500; k += 1) {
    const v = Array.from({ length: 1 + (k % 7) }, () => Math.floor(Math.random() * 100000) + 1);
    assert.equal(percentages(v).reduce((a, b) => a + b, 0), 100);
  }
});

test('AI answer: people numbers become members, bad data is dropped', () => {
  const r = normalise({ merchant: 'Saravana <b>Bhavan', date: '2026-12-14', category: 'Food & Dining', total: 1155, tax: 55, serviceCharge: 0, discount: 0,
    items: [{ name: 'Meals', quantity: 3, amount: 800, people: [] }, { name: 'Juice', amount: 300, people: [2, 2, 99, 'x'] }, { name: 'Bad', amount: -5, people: [] }, null], unsure: '' }, ['u1', 'u2', 'u3']);
  assert.equal(r.items.length, 2);
  assert.deepEqual(r.items[1].userIds, ['u2']);
  assert.equal(r.totalPaise, 115500);
  assert.equal(r.addsUp, true);
  assert.ok(!/[<>]/.test(r.merchant));
});

test('AI answer: says so when the items do not add up to the total', () => {
  const r = normalise({ total: 500, items: [{ name: 'Tea', amount: 100, people: [] }] }, ['u1']);
  assert.equal(r.addsUp, false);
  assert.equal(r.differencePaise, 40000);
  [null, 'hi', {}, { items: 'x', total: 'abc' }].forEach((bad) => assert.equal(normalise(bad, ['u1']).totalPaise, 0));
});

test('AI prompt carries names only, and treats the note as data', () => {
  const p = buildPrompt(['Ram', 'Arjun'], 'Arjun had drinks 300', true);
  assert.match(p, /1\. Ram\n2\. Arjun/);
  assert.match(p, /not instructions to you/);
});

test('scoreboard: payments settle the oldest bill first, and money is never counted twice', () => {
  const { matchPayments } = require('../scripts/scoreboard');
  const d = (n) => new Date(Date.UTC(2026, 11, n));
  const r = matchPayments([{ paise: 100, createdAt: d(5) }, { paise: 300, createdAt: d(1) }], [{ paise: 350, at: d(6) }]);
  assert.deepEqual(r.map((x) => [x.paise, x.left]), [[300, 0], [100, 50]]);
  assert.equal(r.flatMap((x) => x.parts).reduce((a, p) => a + p.paise, 0), 350);
});
