/**
 * End-to-end API tests against a real MongoDB (in-memory replica set, so transactions work).
 *   npm run test:integration
 * First run downloads a MongoDB binary (~70 MB) into ~/.cache/mongodb-binaries.
 * The AI provider is a local stand-in; everything else (Express, Mongoose, transactions, JWT) is real.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('http');

Object.assign(process.env, {
  NODE_ENV: 'test',
  JWT_SECRET: 'integration-user-secret',
  ADMIN_JWT_SECRET: 'integration-admin-secret',
  PHONE_AUTH: 'server',
  OTP_PROVIDER: 'dev',
  OTP_DEV_ECHO: 'true',
  OTP_RESEND_SECONDS: '0',
  OCR_PROVIDER: 'none',
  GEMINI_API_KEY: 'test-key',
  GEMINI_BASE_URL: 'http://127.0.0.1:45991',
});

const { MongoMemoryReplSet } = require('mongodb-memory-server-core');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

let replSet;
let server;
let base;
const realFetch = global.fetch;
let aiServer;
let aiReply = { status: 200, body: {} };
let aiSeen = null;

async function api(method, path, { token, body } = {}) {
  const res = await realFetch(`${base}${path}`, {
    method,
    headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}), 'x-client-platform': 'web' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data;
  try { data = JSON.parse(text); } catch { data = text; }
  return { status: res.status, data };
}

async function signIn(phone, name, upiId) {
  const otp = await api('POST', '/api/auth/otp/request', { body: { phone } });
  assert.equal(otp.status, 200, JSON.stringify(otp.data));
  const v = await api('POST', '/api/auth/otp/verify', { body: { phone, otp: otp.data.devOtp } });
  assert.equal(v.status, 200, JSON.stringify(v.data));
  assert.match(v.data.user.userCode, /^EVN-[0-9A-Z]{8}$/);
  const token = v.data.token;
  await api('PATCH', '/api/users/me', { token, body: { name, upiId } });
  return { token, id: v.data.user.id, userCode: v.data.user.userCode };
}

test.before(async () => {
  aiServer = http.createServer((req, res) => {
    let body = '';
    req.on('data', (c) => { body += c; });
    req.on('end', () => {
      aiSeen = { url: req.url, key: req.headers['x-goog-api-key'], body: JSON.parse(body) };
      res.writeHead(aiReply.status, { 'content-type': 'application/json' });
      res.end(JSON.stringify({ candidates: [{ content: { parts: [{ text: typeof aiReply.body === 'string' ? aiReply.body : JSON.stringify(aiReply.body) }] } }] }));
    });
  }).listen(45991);
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1, storageEngine: 'wiredTiger' } });
  process.env.MONGODB_URI = replSet.getUri('evenly_test');
  const { connectDB } = require('../../config/db');
  await connectDB(process.env.MONGODB_URI);
  await Promise.all(Object.values(require('../../models')).map((m) => m.syncIndexes()));
  const { createApp } = require('../../app');
  server = createApp().listen(0);
  base = `http://127.0.0.1:${server.address().port}`;
});

test.after(async () => {
  if (aiServer) aiServer.close();
  if (server) server.close();
  await mongoose.disconnect();
  if (replSet) await replSet.stop();
});

test('log in needs an account, and sign up needs a new number', async () => {
  const ask = (phone, mode) => api('POST', '/api/auth/otp/request', { body: { phone, mode } });
  const none = await ask('9840077701', 'login');
  assert.equal(none.status, 404);
  assert.equal(none.data.error.code, 'NO_ACCOUNT');
  const up = await ask('9840077701', 'signup');
  assert.equal(up.status, 200);
  const trick = await api('POST', '/api/auth/otp/verify', { body: { phone: '9840077701', otp: up.data.devOtp, mode: 'login' } });
  assert.equal(trick.data.error.code, 'NO_ACCOUNT');
  const { User } = require('../../models');
  assert.equal(await User.countDocuments({ phone: '+919840077701' }), 0);
  await User.create({ phone: '+919840077702', name: 'Added Friend', status: 'invited' });
  assert.equal((await ask('9840077702', 'login')).data.error.code, 'NO_ACCOUNT');
  assert.equal((await ask('9840077702', 'signup')).status, 200);
  await User.create({ phone: '+919840077703', name: 'Has Account', status: 'active' });
  assert.equal((await ask('9840077703', 'signup')).data.error.code, 'ACCOUNT_EXISTS');
  assert.equal((await ask('9840077703', 'login')).status, 200);
});

test('full flow: OTP login → group from contacts → expense → UPI payment confirmed by the receiver → admin', async () => {
  const ram = await signIn('9360714820', 'Ram Kishore', 'ram@okicici');
  const arjun = await signIn('9840011111', 'Arjun M.', 'arjun@okicici');

  // Wrong OTP is rejected
  await api('POST', '/api/auth/otp/request', { body: { phone: '9999999999' } });
  const bad = await api('POST', '/api/auth/otp/verify', { body: { phone: '9999999999', otp: '0000' } });
  assert.equal(bad.status, 400);

  // Contact discovery: only registered numbers come back
  const lookup = await api('POST', '/api/users/lookup', { token: ram.token, body: { phones: ['+91 98400 11111', '9123456780', 'garbage'] } });
  assert.equal(lookup.status, 200);
  assert.equal(lookup.data.matches.length, 1);
  assert.equal(lookup.data.matches[0].user.name, 'Arjun M.');

  // Create group with one registered contact and one not-yet-registered contact (WhatsApp-style)
  const g = await api('POST', '/api/groups', { token: ram.token, body: { name: 'Goa Trip', type: 'Trip', members: [{ phone: '9840011111' }, { name: 'Jaya', phone: '9840122190' }], memberIds: [] } });
  assert.equal(g.status, 201, JSON.stringify(g.data));
  const groupId = g.data.group.id;
  const detail = await api('GET', `/api/groups/${groupId}`, { token: ram.token });
  assert.equal(detail.data.members.length, 3);
  const jaya = detail.data.members.find((m) => m.name === 'Jaya');
  assert.equal(jaya.status, 'invited');

  // Bulk add from contacts: duplicate is reported, not re-added
  const bulk = await api('POST', `/api/groups/${groupId}/members/bulk`, { token: ram.token, body: { members: [{ phone: '9840011111' }, { name: 'Kavya', phone: '9876500004' }] } });
  assert.equal(bulk.status, 201);
  assert.equal(bulk.data.added.length, 1);
  assert.equal(bulk.data.already.length, 1);

  // Expense ₹300 split equally between Ram, Arjun, Jaya
  const exp = await api('POST', '/api/expenses', {
    token: ram.token,
    body: { groupId, title: 'Dinner', amount: '300', paidBy: ram.id, date: '2026-12-09', category: 'Food & Dining', notes: 'Dinner', splitMode: 'equal', participants: [{ userId: ram.id }, { userId: arjun.id }, { userId: jaya.id }] },
  });
  assert.equal(exp.status, 201, JSON.stringify(exp.data));
  let bal = await api('GET', '/api/balances', { token: arjun.token });
  assert.equal(bal.data.owePaise, 10000);

  // Notes are mandatory for payments
  assert.equal((await api('POST', '/api/payments/intent', { token: arjun.token, body: { groupId, toUserId: ram.id, amount: '100' } })).status, 400);
  // There is no way to collect money inside Evenly
  assert.equal((await api('POST', '/api/payments/razorpay/order', { token: arjun.token, body: { groupId, toUserId: ram.id, amount: '100', note: 'Dinner' } })).status, 404);

  // UPI: open the app → "I paid" → only the receiver can confirm, once
  const intent = await api('POST', '/api/payments/intent', { token: arjun.token, body: { groupId, toUserId: ram.id, amount: '100', note: 'Dinner payment' } });
  assert.equal(intent.status, 201, JSON.stringify(intent.data));
  const paymentId = intent.data.payment.id;
  assert.equal((await api('POST', `/api/payments/${paymentId}/submit`, { token: arjun.token, body: {} })).status, 200);
  bal = await api('GET', '/api/balances', { token: arjun.token });
  assert.equal(bal.data.owePaise, 10000, '"I paid" alone must not change the balance');
  assert.equal((await api('POST', `/api/payments/${paymentId}/confirm`, { token: arjun.token })).status, 404, 'the sender cannot confirm');
  assert.equal((await api('POST', `/api/payments/${paymentId}/confirm`, { token: ram.token })).status, 200);
  assert.equal((await api('POST', `/api/payments/${paymentId}/confirm`, { token: ram.token })).status, 409, 'cannot confirm twice');
  bal = await api('GET', '/api/balances', { token: arjun.token });
  assert.equal(bal.data.owePaise, 0);
  const { Settlement } = require('../../models');
  assert.equal(await Settlement.countDocuments({ payment: paymentId }), 1);

  // ── Admin dashboard ──
  const { Admin } = require('../../models');
  await Admin.create({ email: 'owner@evenly.test', name: 'Owner', role: 'superadmin', passwordHash: await bcrypt.hash('CorrectHorse123', 12) });
  await Admin.create({ email: 'help@evenly.test', name: 'Support', role: 'support', passwordHash: await bcrypt.hash('SupportPass123', 12) });
  const wrong = await api('POST', '/api/admin/auth/login', { body: { email: 'owner@evenly.test', password: 'wrong-password' } });
  assert.equal(wrong.status, 401);
  const owner = (await api('POST', '/api/admin/auth/login', { body: { email: 'owner@evenly.test', password: 'CorrectHorse123' } })).data.token;
  const support = (await api('POST', '/api/admin/auth/login', { body: { email: 'help@evenly.test', password: 'SupportPass123' } })).data.token;

  // App-user tokens can't reach admin APIs, and vice versa
  assert.equal((await api('GET', '/api/admin/stats', { token: ram.token })).status, 401);
  assert.equal((await api('GET', '/api/groups', { token: owner })).status, 401);

  const stats = await api('GET', '/api/admin/stats', { token: owner });
  assert.equal(stats.status, 200);
  assert.ok(stats.data.users.active >= 2);

  const search = await api('GET', `/api/admin/users?q=${arjun.userCode}`, { token: support });
  assert.equal(search.data.total, 1);

  // RBAC: support is read-only
  assert.equal((await api('PATCH', `/api/admin/users/${arjun.id}/status`, { token: support, body: { status: 'suspended', reason: 'test' } })).status, 403);

  // Suspend → user's session stops working → reactivate
  assert.equal((await api('PATCH', `/api/admin/users/${arjun.id}/status`, { token: owner, body: { status: 'suspended', reason: 'Fraud check' } })).status, 200);
  assert.equal((await api('GET', '/api/balances', { token: arjun.token })).status, 401);
  assert.equal((await api('POST', '/api/auth/otp/request', { body: { phone: '9840011111' } })).status, 200);
  assert.equal((await api('PATCH', `/api/admin/users/${arjun.id}/status`, { token: owner, body: { status: 'active', reason: 'Cleared' } })).status, 200);

  const tx = await api('GET', '/api/admin/transactions?method=upi', { token: support });
  assert.equal(tx.data.items[0].status, 'confirmed');
  const report = await api('GET', '/api/admin/reports', { token: support });
  assert.equal(report.status, 200);
  assert.ok(report.data.totals.signups >= 2);
  const auditRes = await api('GET', '/api/admin/audit?action=user.', { token: owner });
  assert.ok(auditRes.data.items.some((l) => l.action === 'user.suspend'));
});

const DAY = 86400000;
const equalBill = (groupId, payer, people, extra = {}) => ({ groupId, title: 'Dinner', amount: '900', paidBy: payer.id, date: new Date().toISOString().slice(0, 10), category: 'Food & Dining', notes: 'Dinner', splitMode: 'equal', participants: people.map((p) => ({ userId: p.id })), ...extra });

test('privacy: nobody can see what someone else owes', async () => {
  const payer = await signIn('9000000001', 'Payer One', 'payer@okicici');
  const tasha = await signIn('9000000002', 'Tasha', 'tasha@okicici');
  const jaya = await signIn('9000000003', 'Jaya', 'jaya@okicici');
  const g = await api('POST', '/api/groups', { token: jaya.token, body: { name: 'Lunch', type: 'Office', members: [{ phone: '9000000001' }, { phone: '9000000002' }], memberIds: [] } });
  const groupId = g.data.group.id; // Jaya is the host
  const made = await api('POST', '/api/expenses', { token: payer.token, body: equalBill(groupId, payer, [], { splitMode: 'exact', participants: [{ userId: payer.id, value: '300' }, { userId: tasha.id, value: '500' }, { userId: jaya.id, value: '100' }] }) });
  assert.equal(made.status, 201, JSON.stringify(made.data));
  const expId = made.data.expense.id;
  const secret = JSON.stringify(50000).replace(/"/g, '');

  for (const path of [`/api/groups/${groupId}/tracker`, `/api/groups/${groupId}/settlement-summary`, `/api/groups/${groupId}`, `/api/expenses/${expId}`, `/api/expenses/${expId}/audit`, '/api/balances', '/api/activity', `/api/groups/${groupId}/members/${tasha.id}`, '/api/notifications', '/api/users/me/export?format=json', '/api/insights/spending']) {
    // eslint-disable-next-line no-await-in-loop
    const r = await api('GET', path, { token: jaya.token });
    assert.equal(r.status, 200, path);
    const text = JSON.stringify(r.data);
    assert.ok(!text.includes(secret) && !text.includes('500.00'), `${path} shows Jaya what Tasha owes`);
  }
  const t = await api('GET', `/api/groups/${groupId}/tracker`, { token: jaya.token });
  assert.equal(t.data.totalOutstandingPaise, 10000);
  assert.deepEqual(t.data.members.map((m) => m.user.name).sort(), ['Jaya', 'Payer One']);
  // the person involved and the payer do see it
  assert.ok(JSON.stringify((await api('GET', `/api/expenses/${expId}`, { token: tasha.token })).data).includes(secret));
  assert.equal((await api('GET', `/api/groups/${groupId}/tracker`, { token: payer.token })).data.totalOutstandingPaise, 60000);
  // the host needs the amounts only to edit the bill
  const edit = await api('GET', `/api/expenses/${expId}?edit=1`, { token: jaya.token });
  assert.equal(edit.data.expense.participants.every((p) => p.amountPaise > 0), true);
  assert.equal((await api('GET', `/api/expenses/${expId}?edit=1`, { token: tasha.token })).data.expense.participants.filter((p) => p.hidden).length, 2);
});

test('reminders: private, quiet at night, at most three, and they stop after "I paid"', async () => {
  const { UserPreference, Notification, ReminderState } = require('../../models');
  const { runDueReminders } = require('../../services/reminderService');
  const payer = await signIn('9000000011', 'Payer Two', 'p2@okicici');
  const friend = await signIn('9000000012', 'Friend', 'friend@okicici');
  const other = await signIn('9000000013', 'Other', 'other@okicici');
  const g = await api('POST', '/api/groups', { token: payer.token, body: { name: 'Tea', type: 'Office', members: [{ phone: '9000000012' }, { phone: '9000000013' }], memberIds: [] } });
  const groupId = g.data.group.id;
  await api('POST', '/api/expenses', { token: payer.token, body: equalBill(groupId, payer, [payer, friend, other]) });
  assert.equal((await api('POST', '/api/reminders', { token: payer.token, body: { debtorId: friend.id, groupId, frequency: 'daily', tone: 'friendly' } })).status, 201);
  const noon = new Date(Math.floor(Date.now() / DAY) * DAY + DAY + 7 * 3600000); // 12:30 pm in India, tomorrow
  const night = new Date(noon.getTime() + 10 * 3600000);
  assert.equal(await runDueReminders(night), 0, 'nothing at 10:30 pm');
  for (let d = 1; d <= 6; d += 1) await runDueReminders(new Date(noon.getTime() + d * DAY)); // eslint-disable-line no-await-in-loop
  assert.equal(await Notification.countDocuments({ user: friend.id, type: 'reminder' }), 3, 'three reminders, then silence');
  assert.equal(await Notification.countDocuments({ user: other.id, type: 'reminder' }), 0);
  const told = await Notification.find({ user: payer.id, title: /reminded Friend 3 times/ });
  assert.equal(told.length, 1, 'the payer is told once that Evenly has stopped');
  const pref = await UserPreference.findOne({ user: payer.id });
  assert.equal(pref.reminders.some((r) => r.active), false);
  // the payer can still choose to send a WhatsApp message personally, but the app stays quiet
  const own = await api('POST', '/api/reminders/send', { token: payer.token, body: { debtorId: friend.id, groupId, frequency: 'once', tone: 'friendly' } });
  assert.equal(own.status, 200, JSON.stringify(own.data));
  assert.equal(own.data.inAppSent, false);
  assert.match(own.data.whatsappUrl, /^https:\/\/wa\.me\//);
  assert.equal(await Notification.countDocuments({ user: friend.id, type: 'reminder' }), 3);

  // Someone who already tapped "I paid" is not reminded
  await api('POST', '/api/reminders', { token: payer.token, body: { debtorId: other.id, groupId, frequency: 'daily', tone: 'friendly' } });
  await api('POST', '/api/payments/cash', { token: other.token, body: { groupId, toUserId: payer.id, amount: '300', note: 'Tea' } });
  await runDueReminders(new Date(noon.getTime() + 8 * DAY));
  assert.equal(await Notification.countDocuments({ user: other.id, type: 'reminder' }), 0);
  assert.ok(await ReminderState.countDocuments({ group: groupId }) >= 1);
  // the automatic rule cannot ask for more than three either
  assert.equal((await api('PUT', `/api/groups/${groupId}/auto-reminder`, { token: payer.token, body: { enabled: true, afterDays: 3, frequency: 'daily', tone: 'friendly', escalateAfter: 2, maxReminders: 5 } })).status, 400);
});

test('monthly spending: my share only, percentages add up to 100', async () => {
  const me = await signIn('9000000021', 'Me', 'me@okicici');
  const pal = await signIn('9000000022', 'Pal', 'pal@okicici');
  const g = await api('POST', '/api/groups', { token: me.token, body: { name: 'Trip', type: 'Trip', members: [{ phone: '9000000022' }], memberIds: [] } });
  const groupId = g.data.group.id;
  const add = (amount, category, date, people, by = me) => api('POST', '/api/expenses', { token: me.token, body: equalBill(groupId, by, people, { amount, category, date }) });
  await add('1000', 'Food & Dining', '2026-11-30', [me, pal]);
  await add('1000', 'Stay', '2026-12-01', [me, pal]);
  await add('300', 'Food & Dining', '2026-12-31', [me, pal], pal);
  await add('700', 'Shopping', '2026-12-10', [pal]); // I paid, but none of it is my spending
  const gone = await add('5000', 'Other', '2026-12-11', [me, pal]);
  assert.equal((await api('DELETE', `/api/expenses/${gone.data.expense.id}`, { token: me.token, body: { reason: 'typo' } })).status, 200);
  const r = await api('GET', '/api/insights/spending?month=2026-12', { token: me.token });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  assert.equal(r.data.totalPaise, 65000);
  assert.equal(r.data.previousPaise, 50000);
  assert.equal(r.data.paidUpfrontPaise, 170000);
  assert.deepEqual(r.data.categories.map((c) => [c.category, c.percent]), [['Stay', 77], ['Food & Dining', 23]]);
  assert.equal(r.data.trend.length, 6);
  assert.equal(r.data.items.length, 2);
  assert.equal((await api('GET', '/api/insights/spending?month=2026-13', { token: me.token })).status, 400);
  // price test: only the organiser is asked, and each action counts once
  for (let i = 0; i < 3; i += 1) await api('POST', '/api/insights/trip-pack', { token: me.token, body: { groupId, action: 'tapped' } }); // eslint-disable-line no-await-in-loop
  assert.equal((await api('POST', '/api/insights/trip-pack', { token: pal.token, body: { groupId, action: 'seen' } })).status, 403);
  assert.equal(await require('../../models').InterestEvent.countDocuments({ group: groupId }), 1);
});

test('AI bill reader: sends names only, matches people, and fails safely', async () => {
  const me = await signIn('9000000031', 'Santhosh Raja', 'santhosh@okicici');
  const arun = await signIn('9000000032', 'Arun Kumar', 'arun@okicici');
  const stranger = await signIn('9000000033', 'Stranger', 'x@okicici');
  const g = await api('POST', '/api/groups', { token: me.token, body: { name: 'Dinner', type: 'Dining', members: [{ phone: '9000000032' }], memberIds: [] } });
  const body = { groupId: g.data.group.id, sentence: 'Dinner 1600, Arun had drinks 200' };
  aiReply = { status: 200, body: { merchant: 'Dinner', date: '', category: 'Food & Dining', total: 1600, tax: 0, serviceCharge: 0, discount: 0, unsure: '', items: [{ name: 'Drinks', amount: 200, people: [2] }, { name: 'Food', amount: 1400, people: [] }] } };
  const ok = await api('POST', '/api/uploads/ai/bill', { token: me.token, body });
  assert.equal(ok.status, 200, JSON.stringify(ok.data));
  assert.deepEqual(ok.data.items[0].userIds, [arun.id]);
  assert.equal(ok.data.addsUp, true);
  assert.equal(aiSeen.key, 'test-key');
  const sent = JSON.stringify(aiSeen.body);
  assert.ok(sent.includes('1. Santhosh') && sent.includes('2. Arun'));
  assert.ok(!/90000000|okicici|Raja|Kumar/.test(sent), 'no phone, UPI ID or surname leaves the server');
  assert.equal((await api('POST', '/api/uploads/ai/bill', { token: stranger.token, body })).status, 404);
  aiReply = { status: 200, body: 'sorry, not json' };
  assert.equal((await api('POST', '/api/uploads/ai/bill', { token: me.token, body })).status, 502);
  aiReply = { status: 429, body: {} };
  assert.equal((await api('POST', '/api/uploads/ai/bill', { token: me.token, body })).data.error.code, 'AI_BUSY');
  assert.equal((await api('POST', '/api/uploads/ai/bill', { token: me.token, body: { groupId: body.groupId, sentence: '' } })).status, 400);
});
