process.env.GEMINI_API_KEY = 'test';
process.env.AI_RETRY_WAIT_MS = '5';
const test = require('node:test');
const assert = require('node:assert');
const { readBill } = require('../services/aiBillService');

const ok = { merchant: 'Cafe', total: 30, tax: 0, serviceCharge: 0, discount: 0, unsure: '', items: [{ name: 'Adrak Tea', amount: 30, people: [] }] };
const answer = (t) => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: t }] } }] }));
const run = async (replies) => {
  const asked = [];
  const real = global.fetch;
  global.fetch = async (url) => { asked.push(/models\/([^:]+)/.exec(url)[1]); return replies[asked.length - 1](); };
  try { return { asked, bill: await readBill({ photo: Buffer.from('x'), mime: 'image/jpeg', sentence: '', members: [{ id: 'a', name: 'A' }] }) }; } catch (e) { return { asked, e }; } finally { global.fetch = real; }
};
const busy = () => new Response('busy', { status: 503 });

test('a busy AI is tried again', async () => {
  const r = await run([busy, () => answer(JSON.stringify(ok))]);
  assert.equal(r.asked.length, 2); assert.equal(r.bill.totalPaise, 3000);
});
test('after two failures the backup model is asked', async () => {
  const r = await run([busy, () => answer('not json'), () => answer(JSON.stringify(ok))]);
  assert.equal(r.asked[2], 'gemini-flash-lite-latest'); assert.equal(r.bill.totalPaise, 3000);
});
test('if it stays busy the message says busy, not unreadable', async () => {
  const r = await run([busy, busy, () => new Response('', { status: 404 })]);
  assert.equal(r.asked.length, 3); assert.equal(r.e.code, 'AI_BUSY'); assert.match(r.e.message, /busy/);
});
test('a wrong key is not retried', async () => {
  const r = await run([() => new Response('', { status: 403 })]);
  assert.equal(r.asked.length, 1); assert.equal(r.e.code, 'AI_FAILED');
});
