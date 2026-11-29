// The auto sort's two steps, as plain functions with no Herdr calls.

// A profile's target order: items { id, group, fresh } in current order.
// Keeps the largest run already in group order (fewer fresh items on a tie),
// and puts each other item at the place in its group nearest to where it is.
export function nearestOrder(items) {
  const n = items.length;
  // Weights make a longer run always win, and then the one with fewer fresh items.
  const w = items.map((x) => (x.fresh ? n + 1 : n + 2));
  const best = [], prev = [];
  for (let j = 0; j < n; j++) {
    best[j] = w[j]; prev[j] = -1;
    for (let i = 0; i < j; i++) {
      if (items[i].group <= items[j].group && best[i] + w[j] > best[j]) { best[j] = best[i] + w[j]; prev[j] = i; }
    }
  }
  let end = -1;
  for (let j = 0; j < n; j++) if (end < 0 || best[j] > best[end]) end = j;
  const keep = new Set();
  for (let j = end; j >= 0; j = prev[j]) keep.add(j);
  const kept = [...keep].sort((a, b) => a - b).map((i) => items[i]);
  // Each other item goes into a gap of the kept run: the one it sits in, held inside its group.
  const gaps = kept.map(() => []).concat([[]]);
  let before = 0;
  items.forEach((x, i) => {
    if (keep.has(i)) { before++; return; }
    const lo = kept.filter((k) => k.group < x.group).length;
    const hi = lo + kept.filter((k) => k.group === x.group).length;
    gaps[Math.min(Math.max(before, lo), hi)].push({ x, i });
  });
  const out = [];
  gaps.forEach((gap, g) => {
    out.push(...gap.sort((a, b) => a.x.group - b.x.group || a.i - b.i).map((e) => e.x.id));
    if (g < kept.length) out.push(kept[g].id);
  });
  return out;
}

// The fewest moves from `order` to `target` (same ids): [{ id, index }], index from 0,
// each on the order as the earlier moves left it. The longest run of ids already in
// target order stays; each other id moves once, just before its next placed id.
export function moves(order, target) {
  const at = new Map(target.map((id, i) => [id, i]));
  const pos = order.map((id) => at.get(id));
  // Longest increasing run of target positions.
  const tails = [], prev = [];
  pos.forEach((p, i) => {
    let lo = 0, hi = tails.length;
    while (lo < hi) { const m = (lo + hi) >> 1; if (pos[tails[m]] < p) lo = m + 1; else hi = m; }
    prev[i] = lo > 0 ? tails[lo - 1] : -1;
    tails[lo] = i;
  });
  const placed = new Set();
  for (let i = tails.length ? tails[tails.length - 1] : -1; i >= 0; i = prev[i]) placed.add(order[i]);
  const list = [...order], out = [];
  for (let t = 0; t < target.length; t++) {
    const id = target[t];
    if (placed.has(id)) continue;
    let next = null;
    for (let u = t + 1; u < target.length && next === null; u++) if (placed.has(target[u])) next = target[u];
    const from = list.indexOf(id);
    list.splice(from, 1);
    const to = next === null ? list.length : list.indexOf(next);
    list.splice(to, 0, id);
    placed.add(id);
    if (to !== from) out.push({ id, index: to });
  }
  return out;
}
