import { allocateByWeights } from './splits.js';

/**
 * Shares from a bill the AI has read and the person has checked. Pure arithmetic: the AI never does the sums.
 * Each item is divided between the people who had it (nobody chosen = everyone at the table). Tax, service charge,
 * discount and rounding follow each person's food, so the shares always add up to exactly the total.
 * @returns {{ [userId]: paise }} only people with a share above zero
 */
export function sharesFromBill({ items, totalPaise }, everyone) {
  if (!everyone.length || !(totalPaise > 0)) return {};
  const weight = Object.fromEntries(everyone.map((id) => [id, 0]));
  items.forEach((it) => {
    const who = (it.userIds || []).filter((id) => id in weight);
    const list = who.length ? who : everyone;
    // scaled so that dividing by the number of people never loses a paisa
    allocateByWeights(it.amountPaise * 1000, list.map(() => 1)).forEach((v, i) => { weight[list[i]] += v; });
  });
  const ids = everyone.filter((id) => weight[id] > 0);
  const use = ids.length ? ids : everyone;
  const out = allocateByWeights(totalPaise, use.map((id) => (ids.length ? weight[id] : 1)));
  return Object.fromEntries(use.map((id, i) => [id, out[i]]).filter(([, v]) => v > 0));
}
