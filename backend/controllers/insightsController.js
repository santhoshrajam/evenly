const { Expense, ExpenseParticipant, Group, GroupMember, InterestEvent } = require('../models');
const { asyncHandler, parseWith, badRequest } = require('../utils/http');
const { z, objectId } = require('../utils/validators');
const { requireHost } = require('../services/groupAccess');
const { istMonth, monthRange, shiftMonth, percentages } = require('../utils/months');

/**
 * GET /api/insights/spending?month=YYYY-MM – "what did I spend this month?"
 * Spending = MY SHARE of shared bills dated in that month (India time), never the whole bill and never money I only fronted.
 */
const spending = asyncHandler(async (req, res) => {
  const now = istMonth(new Date());
  const month = req.query.month || now;
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) throw badRequest('Month must look like 2026-12');
  const first = shiftMonth(month, -5);
  const [start] = monthRange(first);
  const [, end] = monthRange(month);
  const uid = req.user._id;

  const rows = await ExpenseParticipant.find({ user: uid, amountPaise: { $gt: 0 } }, 'expense amountPaise').lean();
  const shareBy = new Map(rows.map((r) => [String(r.expense), r.amountPaise]));
  const [mine, paidAgg] = await Promise.all([
    Expense.find({ _id: { $in: rows.map((r) => r.expense) }, status: 'active', date: { $gte: start, $lt: end } }, 'title category group date amountPaise paidBy').sort({ date: -1 }).lean(),
    Expense.aggregate([{ $match: { paidBy: uid, status: 'active', date: { $gte: monthRange(month)[0], $lt: end } } }, { $group: { _id: null, total: { $sum: '$amountPaise' } } }]),
  ]);

  const trend = new Map(Array.from({ length: 6 }, (_, i) => [shiftMonth(first, i), 0]));
  const byCategory = new Map();
  const byGroup = new Map();
  const items = [];
  mine.forEach((e) => {
    const share = shareBy.get(String(e._id)) || 0;
    const m = istMonth(e.date);
    trend.set(m, (trend.get(m) || 0) + share);
    if (m !== month) return;
    byCategory.set(e.category, (byCategory.get(e.category) || 0) + share);
    byGroup.set(String(e.group), (byGroup.get(String(e.group)) || 0) + share);
    items.push({ id: String(e._id), title: e.title, category: e.category, groupId: String(e.group), date: e.date, mySharePaise: share, billPaise: e.amountPaise, paidByYou: String(e.paidBy) === String(uid) });
  });
  const groups = await Group.find({ _id: { $in: [...byGroup.keys()] } }, 'name').lean();
  const gName = new Map(groups.map((g) => [String(g._id), g.name]));
  const totalPaise = trend.get(month) || 0;
  const ranked = (map, key) => {
    const list = [...map.entries()].sort((a, b) => b[1] - a[1]);
    const pct = percentages(list.map(([, v]) => v));
    return list.map(([k, v], i) => ({ ...key(k), paise: v, percent: pct[i] }));
  };
  res.json({
    month,
    isCurrentMonth: month === now,
    totalPaise,
    previousPaise: trend.get(shiftMonth(month, -1)) || 0,
    paidUpfrontPaise: paidAgg[0] ? paidAgg[0].total : 0,
    categories: ranked(byCategory, (k) => ({ category: k })),
    groups: ranked(byGroup, (k) => ({ id: k, name: gName.get(k) || 'Group' })),
    trend: [...trend.entries()].map(([m, paise]) => ({ month: m, paise })),
    items: items.map((i) => ({ ...i, groupName: gName.get(i.groupId) || '' })),
  });
});

/** POST /api/insights/trip-pack { groupId, action } – price test. Counts each organiser once per group. No money is taken. */
const tripPack = asyncHandler(async (req, res) => {
  const { groupId, action } = parseWith(z.object({ groupId: objectId, action: z.enum(['seen', 'tapped']) }), req.body);
  const { group } = await requireHost(groupId, req.user._id);
  const field = action === 'tapped' ? 'tappedAt' : 'seenAt';
  const doc = await InterestEvent.findOneAndUpdate({ user: req.user._id, group: group._id, offer: 'trip_pack_29' }, { $setOnInsert: { user: req.user._id } }, { upsert: true, new: true });
  if (!doc.seenAt) doc.seenAt = new Date();
  if (!doc[field]) doc[field] = new Date();
  await doc.save();
  res.json({ seen: !!doc.seenAt, tapped: !!doc.tappedAt });
});

/**
 * GET /api/insights/scoreboard – live totals for the Scoreboard page. Totals only: no names, groups or rupee amounts.
 * The maker's own accounts are left out (by name, plus phone numbers in SCOREBOARD_EXCLUDE if it is set).
 */
let board = null;
const scoreboard = asyncHandler(async (req, res) => {
  if (!board || Date.now() - board.at > 60000) {
    const { compute } = require('../scripts/scoreboard');
    const r = await compute((process.env.SCOREBOARD_EXCLUDE || '').split(/[,\s]+/), new Date(), ['SANTHOSH RAJA M', 'SANTHOSH RAJA']);
    const pct = (a, b) => (b ? Math.round((a * 1000) / b) / 10 : null);
    board = { at: Date.now(), data: {
      signedUp: r.signedUp, onboarded: r.onboarded, notJoined: r.invitedNotJoined,
      groups: r.rows.length, groupsWithBills: r.groupsWithBills, repeatGroups: r.repeatGroups,
      settled7Pct: pct(r.paid7, r.owed7), settledSoFarPct: pct(r.paidAll, r.owedAll),
      remindersSent: r.remindersSent, remindersOpened: r.remindersOpened, medianDays: r.medianDays, updatedAt: new Date(),
    } };
  }
  res.json(board.data);
});

module.exports = { spending, tripPack, scoreboard };
