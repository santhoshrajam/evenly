/* eslint-disable no-console */
/**
 * Capstone scoreboard. READ-ONLY: it never changes the database.
 *
 *   node scripts/scoreboard.js --exclude 9876543210,9123456780
 *
 * --exclude  phone numbers of your own and test accounts. They are removed as people, and any group made up
 *            only of them is ignored. A group you share with real friends still counts; you do not.
 * Needs MONGODB_URI in backend/.env. Also writes scoreboard.csv, one line per group (phone numbers are not included).
 */
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const { connectDB } = require('../config/db');
const M = require('../models');

const DAY = 86400000;
const istDay = (d) => new Date(new Date(d).getTime() + 5.5 * 3600000).toISOString().slice(0, 10);
const rs = (p) => `₹${(p / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
const pct = (a, b) => (b ? `${Math.round((a * 1000) / b) / 10}%` : 'no data');
const last10 = (p) => String(p || '').replace(/\D/g, '').slice(-10);

/**
 * Match confirmed payments to what was owed, oldest bill first, separately for each person in a group.
 * @returns rows { paise, createdAt, parts: [{ paise, at }] }
 */
function matchPayments(dues, payments) {
  const queue = dues.map((d) => ({ ...d, left: d.paise, parts: [] })).sort((a, b) => a.createdAt - b.createdAt);
  [...payments].sort((a, b) => a.at - b.at).forEach((p) => {
    let money = p.paise;
    queue.forEach((d) => {
      if (!money || !d.left) return;
      const use = Math.min(money, d.left);
      d.left -= use;
      money -= use;
      d.parts.push({ paise: use, at: p.at });
    });
  });
  return queue;
}

async function compute(excludePhones, now = new Date(), excludeNames = []) {
  const skip = new Set(excludePhones.map(last10).filter(Boolean));
  const clean = (n) => String(n || '').trim().replace(/\s+/g, ' ').toLowerCase();
  const skipNames = new Set(excludeNames.map(clean).filter(Boolean));
  const mine = (u) => skip.has(last10(u.phone)) || skipNames.has(clean(u.name));
  const [users, groups, members, expenses, parts, payments, notes, interest] = await Promise.all([
    M.User.find({}, 'name phone status').lean(), M.Group.find({}, 'name host').lean(), M.GroupMember.find({}).lean(),
    M.Expense.find({ status: 'active' }).lean(), M.ExpenseParticipant.find({ amountPaise: { $gt: 0 } }).lean(),
    M.Payment.find({ status: { $in: ['confirmed', 'resolved'] } }).lean(),
    M.Notification.find({ type: 'reminder' }, 'user readAt').lean(), M.InterestEvent.find({ offer: 'trip_pack_29' }).lean(),
  ]);
  const real = new Set(users.filter((u) => u.status === 'active' && !mine(u)).map((u) => String(u._id)));
  const excluded = new Set(users.filter((u) => mine(u)).map((u) => String(u._id)));
  const partsBy = new Map();
  parts.forEach((p) => { const k = String(p.expense); if (!partsBy.has(k)) partsBy.set(k, []); partsBy.get(k).push(p); });

  const onboarded = new Set();
  let owed7 = 0; let paid7 = 0; let owedAll = 0; let paidAll = 0;
  const speeds = [];
  const rows = [];
  groups.forEach((g) => {
    const gid = String(g._id);
    const people = members.filter((m) => String(m.group) === gid && m.status === 'active').map((m) => String(m.user));
    const realPeople = people.filter((id) => real.has(id));
    const ex = expenses.filter((e) => String(e.group) === gid);
    if (!realPeople.length) return;
    const dues = new Map();
    ex.forEach((e) => {
      const ps = partsBy.get(String(e._id)) || [];
      [String(e.paidBy), ...ps.map((p) => String(p.user))].forEach((id) => { if (real.has(id)) onboarded.add(id); });
      ps.forEach((p) => {
        const id = String(p.user);
        if (id === String(e.paidBy) || (excluded.has(id) && excluded.has(String(e.paidBy)))) return;
        if (!dues.has(id)) dues.set(id, []);
        dues.get(id).push({ paise: p.amountPaise, createdAt: new Date(e.createdAt) });
      });
    });
    let gOwed = 0; let gPaid = 0; let gPaid7 = 0;
    dues.forEach((list, id) => {
      const mine = payments.filter((p) => String(p.group) === gid && String(p.from) === id).map((p) => ({ paise: p.status === 'resolved' ? p.resolvedAmountPaise || 0 : p.amountPaise, at: new Date(p.confirmedAt || p.resolvedAt) }));
      matchPayments(list, mine).forEach((d) => {
        const in7 = d.parts.filter((x) => x.at - d.createdAt <= 7 * DAY).reduce((a, x) => a + x.paise, 0);
        const all = d.parts.reduce((a, x) => a + x.paise, 0);
        d.parts.forEach((x) => speeds.push(Math.max(0, x.at - d.createdAt) / DAY));
        owedAll += d.paise; paidAll += all; gOwed += d.paise; gPaid += all; gPaid7 += in7;
        if (now - d.createdAt >= 7 * DAY) { owed7 += d.paise; paid7 += in7; }
      });
    });
    const days = new Set(ex.map((e) => istDay(e.createdAt)));
    rows.push({ group: g.name, realMembers: realPeople.length, membersInABill: realPeople.filter((id) => onboarded.has(id)).length, peopleWhoLogged: new Set(ex.map((e) => String(e.createdBy))).size, bills: ex.length, daysWithABill: days.size, repeat: days.size >= 2 ? 'yes' : 'no', owed: gOwed / 100, confirmedPaid: gPaid / 100, confirmedIn7Days: gPaid7 / 100 });
  });
  speeds.sort((a, b) => a - b);
  const invited = users.filter((u) => u.status === 'invited').length;
  const rem = notes.filter((n) => real.has(String(n.user)));
  const seen = interest.filter((i) => real.has(String(i.user)));
  return {
    onboarded: onboarded.size, repeatGroups: rows.filter((r) => r.repeat === 'yes').length, groupsWithBills: rows.filter((r) => r.bills).length,
    owed7, paid7, owedAll, paidAll, medianDays: speeds.length ? speeds[Math.floor((speeds.length - 1) / 2)] : null,
    signedUp: real.size, invitedNotJoined: invited, remindersSent: rem.length, remindersOpened: rem.filter((n) => n.readAt).length,
    tripSeen: new Set(seen.map((i) => String(i.user))).size, tripTapped: new Set(seen.filter((i) => i.tappedAt).map((i) => String(i.user))).size,
    excludedFound: excluded.size, rows, names: users.filter((u) => real.has(String(u._id))).map((u) => u.name || '(no name)'),
    onboardedNames: users.filter((u) => onboarded.has(String(u._id))).map((u) => `${u.name || '(no name)'} (number ends ${last10(u.phone).slice(-3)})`),
  };
}

async function main() {
  const i = process.argv.indexOf('--exclude');
  const exclude = i > 0 ? process.argv.slice(i + 1).join(',').split(/[,\s]+/).filter(Boolean) : [];
  const names = (process.env.EXCLUDE_NAMES || '').split(',').map((n) => n.trim()).filter(Boolean);
  await connectDB();
  const r = await compute(exclude, new Date(), names);
  console.log(`\nEVENLY SCOREBOARD · ${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}`);
  console.log(`Own and test accounts removed: ${r.excludedFound}\n`);
  console.log(`1. Users onboarded ......... ${r.onboarded}   (signed in, in a group, and part of at least one bill)`);
  console.log(`2. Repeat groups ........... ${r.repeatGroups} of ${r.groupsWithBills}   (logged bills on 2 or more days)`);
  console.log(`3. Settled within 7 days ... ${pct(r.paid7, r.owed7)}   (${rs(r.paid7)} of ${rs(r.owed7)}, only bills at least 7 days old)`);
  console.log(`   Settled so far .......... ${pct(r.paidAll, r.owedAll)}   (${rs(r.paidAll)} of ${rs(r.owedAll)}, all bills – an early reading)\n`);
  console.log(`Median time from bill to confirmation: ${r.medianDays === null ? 'no data' : `${r.medianDays.toFixed(1)} days`}`);
  console.log(`Signed up: ${r.signedUp} · added by a friend but not joined yet: ${r.invitedNotJoined}`);
  console.log(`Reminders opened: ${r.remindersOpened} of ${r.remindersSent}`);
  console.log(`₹29 trip pack: ${r.tripTapped} tapped of ${r.tripSeen} organisers who saw it\n`);
  console.table(r.rows);
  console.log(`\nThe people counted in number 1: ${r.onboardedNames.join(', ') || 'none'}`);
  console.log('\nPeople counted as real. If you see a test account here, add its number to --exclude:');
  console.log(`  ${r.names.join(', ') || 'none'}`);
  console.log('\nNote: when two friends owe each other, the app cancels it out without a payment. That part is not counted as settled.');
  const file = path.join(__dirname, '..', 'scoreboard.csv');
  const cols = Object.keys(r.rows[0] || { group: '' });
  fs.writeFileSync(file, `﻿${[cols.join(','), ...r.rows.map((x) => cols.map((c) => `"${String(x[c]).replace(/"/g, '""').replace(/^[=+\-@]/, "'$&")}"`).join(','))].join('\r\n')}`);
  console.log(`\nSaved ${file}`);
  await mongoose.disconnect();
}

module.exports = { matchPayments, compute };
if (require.main === module) main().catch(async (e) => { console.error('\nCould not read the scoreboard:', e.message); await mongoose.disconnect(); process.exit(1); });
