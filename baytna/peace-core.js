// السلام: قسمة أغراض واختيار حل مشترك.
const PEACE = {};
PEACE.norm = row => { const s = row.reduce((a, b) => a + b, 0); return s ? row.map(x => x * 100 / s) : row.map(() => 100 / row.length) };
// أعظم حاصل ضرب للرضا (Maximum Nash Welfare): بيضمن إنه ما حدا بيغار من غيره بأكثر من غرض واحد، وما في قسمة ثانية أحسن للكل.
PEACE.nash = function (vals) {
  const n = vals.length, m = vals[0].length, u = Array(n).fill(0), num = Array(n).fill(0), cur = Array(m);
  const order = [...Array(m).keys()].sort((a, b) => Math.max(...vals.map(v => v[b])) - Math.max(...vals.map(v => v[a])));
  const rest = vals.map(v => { const r = Array(m + 1).fill(0); for (let k = m - 1; k >= 0; k--) r[k] = r[k + 1] + v[order[k]]; return r });
  let best = null, bc = -1, bp = -1, bt = Infinity;
  (function go(k) {
    let c = 0, p = 1; for (let i = 0; i < n; i++) { const x = u[i] + rest[i][k]; if (x > 1e-9) { c++; p *= x } }
    if (c < bc || c === bc && p < bp * (1 - 1e-12)) return;
    if (k === m) { const t = num.reduce((a, x) => a + x * x, 0); if (c > bc || p > bp * (1 + 1e-9) || t < bt) { bc = c; bp = p; bt = t; best = cur.slice() } return }
    const g = order[k]; for (let i = 0; i < n; i++) { cur[g] = i; u[i] += vals[i][g]; num[i]++; go(k + 1); u[i] -= vals[i][g]; num[i]-- }
  })(0);
  return best;
};
// كيف كل واحد شايف كل حصة، بأرقامه هو
PEACE.views = (vals, own) => vals.map(v => vals.map((_, j) => own.reduce((a, o, g) => a + (o === j ? v[g] : 0), 0)));
// الحسد "إلا غرض": هل بيختفي لو شلنا غرض واحد من حصة الثاني؟
PEACE.envy = function (vals, own) { const w = PEACE.views(vals, own), out = [];
  vals.forEach((v, i) => vals.forEach((_, j) => { if (i !== j && w[i][j] > w[i][i] + 1e-9) out.push({i, j, gap:w[i][j] - w[i][i], one:w[i][j] - Math.max(...own.map((o, g) => o === j ? v[g] : 0)) <= w[i][i] + 1e-9}) })); return out };
// الرابح المعدّل (Brams-Taylor) لطرفين: تعادل تام، وغرض واحد على الأكثر بينقسم. الناتج: حصة الطرف الأول من كل غرض.
PEACE.adjusted = function (a, b) {
  const x = a.map((v, g) => v >= b[g] ? 1 : 0), sum = () => [a.reduce((s, v, g) => s + v * x[g], 0), b.reduce((s, v, g) => s + v * (1 - x[g]), 0)];
  let [A, B] = sum(); const rich = A >= B ? [a, b, 1, 0] : [b, a, 0, 1], [r, p, from, to] = rich;
  const list = x.map((v, g) => g).filter(g => x[g] === from).sort((g, k) => (p[g] ? r[g] / p[g] : 1e9) - (p[k] ? r[k] / p[k] : 1e9));
  let R = Math.max(A, B), Q = Math.min(A, B);
  for (const g of list) { if (R - Q < 1e-9) break;
    if (R - r[g] >= Q + p[g]) { x[g] = to; R -= r[g]; Q += p[g] } else { const f = (R - Q) / (r[g] + p[g]); x[g] = from ? 1 - f : f; R -= f * r[g]; Q += f * p[g] } }
  const [ua, ub] = sum(); return {share:x, a:ua, b:ub};
};
// اختيار حل: بنرفع أقل واحد رضا لأعلى إشي ممكن، وبعده اللي بعده (leximin). صفر = مرفوض.
PEACE.choose = function (rate) {
  const m = rate[0].length, opt = [...Array(m).keys()].map(k => { const v = rate.map(r => r[k]).sort((a, b) => a - b); return {k, v, low:v[0], sum:v.reduce((a, b) => a + b, 0), top:rate.filter(r => r[k] === Math.max(...r) && r[k] > 0).length} });
  const rank = opt.slice().sort((a, b) => { for (let i = 0; i < a.v.length; i++) if (a.v[i] !== b.v[i]) return b.v[i] - a.v[i]; return a.k - b.k });
  const vote = opt.slice().sort((a, b) => b.top - a.top || b.sum - a.sum)[0];
  return {rank, vote, none:rank[0].low === 0};
};
if (typeof module !== 'undefined') module.exports = PEACE;
