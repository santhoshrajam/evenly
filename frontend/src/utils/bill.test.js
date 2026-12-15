import test from 'node:test';
import assert from 'node:assert/strict';
import { sharesFromBill } from './bill.js';
import { inr, inrShow, maskText, setAmountsHidden } from './money.js';

const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);

test('AI bill: named items go to those people, the rest is shared', () => {
  const s = sharesFromBill({ totalPaise: 160000, items: [{ amountPaise: 140000, userIds: [] }, { amountPaise: 20000, userIds: ['t'] }] }, ['r', 'j', 't', 'k']);
  assert.deepEqual(s, { r: 35000, j: 35000, t: 55000, k: 35000 });
});

test('AI bill: tax follows the food, and shares always equal the total', () => {
  const s = sharesFromBill({ totalPaise: 110000, items: [{ amountPaise: 75000, userIds: ['a'] }, { amountPaise: 25000, userIds: ['b'] }] }, ['a', 'b']);
  assert.deepEqual(s, { a: 82500, b: 27500 });
  for (let k = 0; k < 300; k += 1) {
    const people = ['a', 'b', 'c', 'd', 'e'].slice(0, 1 + (k % 5));
    const items = Array.from({ length: k % 6 }, () => ({ amountPaise: 1 + Math.floor(Math.random() * 99999), userIds: people.filter(() => Math.random() > 0.6) }));
    const totalPaise = 1 + Math.floor(Math.random() * 500000);
    assert.equal(sum(sharesFromBill({ items, totalPaise }, people)), totalPaise);
  }
});

test('AI bill: someone not at the table is ignored; nothing to split gives nothing', () => {
  assert.deepEqual(sharesFromBill({ totalPaise: 100, items: [{ amountPaise: 100, userIds: ['gone'] }] }, ['a', 'b']), { a: 50, b: 50 });
  assert.deepEqual(sharesFromBill({ totalPaise: 0, items: [] }, ['a']), {});
});

test('hide amounts: masked everywhere except where money is being sent', () => {
  setAmountsHidden(true);
  assert.equal(inr(160000), '₹••••');
  assert.equal(inr(-5), '₹••••');
  assert.equal(inr(100, { sign: true }), '₹••••');
  assert.equal(inrShow(160000), '₹1,600');
  assert.equal(maskText('Asha paid you ₹1,234.50 for tea'), 'Asha paid you ₹•••• for tea');
  setAmountsHidden(false);
  assert.equal(inr(160000), '₹1,600');
  assert.equal(maskText('₹5'), '₹5');
});
