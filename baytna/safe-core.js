// الأمان: البيت شبكة مربعات. كل مربع لغرفة، وبين المربعات أبواب، وعالحد الخارجي مخارج.
const SAFE = {W:5, H:6};
SAFE.DIR = {N:[0,-1], E:[1,0], S:[0,1], W:[-1,0]};
SAFE.near = (i, d) => { const x = i % SAFE.W + SAFE.DIR[d][0], y = (i / SAFE.W | 0) + SAFE.DIR[d][1]; return x < 0 || y < 0 || x >= SAFE.W || y >= SAFE.H ? -1 : y * SAFE.W + x };
SAFE.key = (a, b) => a < b ? a + '|' + b : b + '|' + a;
SAFE.rooms = h => [...new Set(h.cells.filter(Boolean))];
// كل الحدود اللي ممكن ينحط عليها باب أو مخرج
SAFE.edges = function (h) {
  const out = [];
  h.cells.forEach((r, i) => { if (!r) return;
    for (const d in SAFE.DIR) { const j = SAFE.near(i, d), q = j < 0 ? '' : h.cells[j];
      if (!q) out.push({k:i + d, i, d, ext:true}); else if (q !== r && j > i) out.push({k:SAFE.key(i, j), i, j, d, ext:false}) } });
  return out;
};
SAFE.clean = h => { const ok = new Set(SAFE.edges(h).map(e => e.k)); for (const k in h.open) if (!ok.has(k)) delete h.open[k]; const rs = new Set(SAFE.rooms(h)); h.people.forEach(p => { if (!rs.has(p.room)) p.room = '' }) };
SAFE.exits = (h, skip) => SAFE.edges(h).filter(e => e.ext && h.open[e.k] && e.k !== skip && (h.open[e.k] === 'door' || h.ground));
SAFE.steps = (h, i, burn) => { const a = []; for (const d in SAFE.DIR) { const j = SAFE.near(i, d); if (j >= 0 && h.cells[j] && h.cells[j] !== burn && (h.cells[j] === h.cells[i] || h.open[SAFE.key(i, j)])) a.push(j) } return a };
// أقصر مسافة لكل مربع من المخارج، بدون المرور بغرفة الحريق. الشباك أصعب من الباب فبنحسبه أبعد.
SAFE.flow = function (h, burn, skip) {
  const dist = Array(h.cells.length).fill(Infinity), next = {}, door = {}, todo = [];
  for (const e of SAFE.exits(h, skip)) { if (h.cells[e.i] === burn) continue; const c = h.open[e.k] === 'win' ? 3 : 1; if (c < dist[e.i]) { dist[e.i] = c; door[e.i] = e; todo.push(e.i) } }
  while (todo.length) { todo.sort((a, b) => dist[b] - dist[a]); const i = todo.pop();
    for (const j of SAFE.steps(h, i, burn)) if (dist[i] + 1 < dist[j]) { dist[j] = dist[i] + 1; next[j] = i; delete door[j]; todo.push(j) } }
  return {dist, next, door};
};
// مربع يمثّل الغرفة: الأقرب لوسطها
SAFE.spot = function (h, room) { const c = h.cells.map((r, i) => r === room ? i : -1).filter(i => i >= 0); if (!c.length) return -1;
  const mx = c.reduce((a, i) => a + i % SAFE.W, 0) / c.length, my = c.reduce((a, i) => a + (i / SAFE.W | 0), 0) / c.length, f = i => (i % SAFE.W - mx) ** 2 + ((i / SAFE.W | 0) - my) ** 2;
  return c.sort((a, b) => f(a) - f(b) || a - b)[0] };
// طريق الخروج من غرفة. لو الحريق بنفس الغرفة، بنسمح بالخروج منها.
SAFE.path = function (h, room, burn, skip) {
  const start = SAFE.spot(h, room); if (start < 0) return null;
  const f = SAFE.flow(h, burn === room ? null : burn, skip);
  if (f.dist[start] === Infinity) return null;
  const cells = [start]; let i = start; while (!f.door[i]) { i = f.next[i]; cells.push(i) }
  return {cells, exit:f.door[i], how:h.open[f.door[i].k], len:f.dist[start]};
};
// طريقين مستقلين؟ (نظرية مينجر) ما في غرفة وحدة ولا مخرج واحد من نفس الغرفة إذا تسكّر بينقطع الطريق.
SAFE.cuts = (h, room) => SAFE.rooms(h).filter(r => r !== room && !SAFE.path(h, room, r));
SAFE.two = function (h, room) {
  if (!SAFE.path(h, room) || SAFE.cuts(h, room).length) return false;
  return SAFE.exits(h).filter(e => h.cells[e.i] === room).every(e => SAFE.path(h, room, null, e.k));
};
// الغرفة اللي إذا ولعت بتحبس أكبر عدد ناس
SAFE.choke = h => SAFE.rooms(h).map(r => ({room:r, who:h.people.filter(p => p.room && p.room !== r && SAFE.path(h, p.room) && !SAFE.path(h, p.room, r))})).sort((a, b) => b.who.length - a.who.length)[0];
// أحسن شباك نجاة واحد ممكن ينضاف (للطابق الأرضي)
SAFE.advise = function (h) {
  if (!h.ground) return null;
  const score = x => { const seen = {}; return x.people.filter(p => p.room && (seen[p.room] ??= SAFE.two(x, p.room))).length }, base = score(h); let best = null;
  const tried = {};
  for (const e of SAFE.edges(h)) if (e.ext && !h.open[e.k]) { const r = h.cells[e.i]; if (tried[r]) continue; tried[r] = 1;
    const s = score({...h, open:{...h.open, [e.k]:'win'}}); if (s > base && (!best || s > best.s)) best = {room:r, s, base, k:e.k} }
  return best;
};
// مين بيساعد مين: أقل مسافة كلية مع توزيع الحمل
SAFE.helpers = function (h, burn) {
  const need = h.people.filter(p => p.help && p.room), can = h.people.filter(p => !p.help && p.room);
  if (!need.length || !can.length) return [];
  const walk = (a, b) => { // مسافة بين غرفتين بدون غرفة الحريق
    const s = SAFE.spot(h, a), t = SAFE.spot(h, b), block = burn === a || burn === b ? null : burn, d = {[s]:0}, q = [s];
    for (let k = 0; k < q.length; k++) { if (q[k] === t) return d[t]; for (const j of SAFE.steps(h, q[k], block)) if (!(j in d)) { d[j] = d[q[k]] + 1; q.push(j) } } return 1000 };
  const cost = need.map(n => can.map(c => walk(c.room, n.room))), load = can.map(() => 0), cur = [];
  let best = null, bv = Infinity, count = 0;
  (function go(i, v) { if (v >= bv || ++count > 200000) return; if (i === need.length) { bv = v; best = cur.slice(); return }
    for (const c of can.map((_, x) => x).sort((a, b) => cost[i][a] + load[a] * 8 - cost[i][b] - load[b] * 8)) { cur[i] = c; const add = cost[i][c] + load[c] * 8; load[c]++; go(i + 1, v + add); load[c]-- } })(0, 0);
  return need.map((n, i) => ({need:n, by:can[best[i]], ok:cost[i][best[i]] < 1000}));
};
if (typeof module !== 'undefined') module.exports = SAFE;
