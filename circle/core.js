// Pure rules of the circle. Money is whole thousandths, so halves of a dinar never drift.
const Core = {
  // "0,500" is half, never five hundred. Three decimals count only after a zero, since "1.250" could mean 1250.
  parseAmount(s) {
    const v = String(s).trim().replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
      .replace(/^(0+)[,٬](?=\d{3}$)/, '$1.').replace(/^\d{1,3}(\.\d{3})+(?=,\d{1,2}$)/, m => m.replace(/\./g, ''))
      .replace(/٬/g, '').replace(/٫/g, '.').replace(/,(?=\d{3}(\D|$))/g, '').replace(',', '.');
    if (!/^(\d+(\.\d{1,2})?|0+\.\d{3})$/.test(v)) return 0;
    return Math.round(Number(v) * 1000);
  },
  // One turn per line; "A + B" is one turn shared equally; a repeated name is the same person with more turns.
  parseTurns(text) {
    const people = [], slots = [], ids = new Map();
    for (const line of text.split('\n')) {
      const names = [...new Set(line.split('+').map(s => s.trim().replace(/\s+/g, ' ')).filter(Boolean))];
      if (!names.length) continue;
      if (names.length > 2) return {error: 'three', line: line.trim()};
      slots.push({h: names.map(n => { if (!ids.has(n)) { ids.set(n, 'p' + people.length); people.push({id: 'p' + people.length, name: n}) } return ids.get(n) })});
    }
    return {people, slots};
  },
  listText: g => g.slots.map(s => s.h.map(id => Core.person(g, id).name).join(' + ')).join('\n'),
  person: (g, id) => g.people.find(p => p.id === id),
  names: (g, i, and) => g.slots[i].h.map(id => Core.person(g, id).name).join(and),
  pot: g => g.amt * g.slots.length,
  due: (g, id) => g.slots.reduce((s, x) => s + (x.h.includes(id) ? g.amt / x.h.length : 0), 0),
  day(iso) { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d) },
  date(g, i) {
    const s = Core.day(g.start);
    if (g.freq !== 'm') return new Date(s.getFullYear(), s.getMonth(), s.getDate() + i * (g.freq === 'w' ? 7 : 14));
    const last = new Date(s.getFullYear(), s.getMonth() + i + 1, 0).getDate(); // 31 Jan is followed by 28 Feb, then 31 Mar
    return new Date(s.getFullYear(), s.getMonth() + i, Math.min(s.getDate(), last));
  },
  paid: (g, i, id) => !!g.paid[i + '|' + id],
  got: (g, i) => g.people.reduce((s, p) => s + (Core.paid(g, i, p.id) ? Core.due(g, p.id) : 0), 0),
  // Unpaid rounds before round i whose date has passed.
  late(g, i, id, today) { let n = 0; for (let k = 0; k < i; k++) if (!Core.paid(g, k, id) && Core.date(g, k) < today) n++; return n * Core.due(g, id) },
  started: g => Object.keys(g.paid).length + Object.keys(g.out).length > 0,
  current(g, today) { let i = 0; while (i < g.slots.length - 1 && Core.date(g, i + 1) <= today) i++; return i },
  // Turns already handed over stay where they are; the rest are shuffled fairly.
  draw(g, rand) {
    const free = g.slots.map((_, i) => i).filter(i => !g.out[i]), pool = free.map(i => g.slots[i]);
    for (let k = pool.length - 1; k > 0; k--) { const j = rand(k + 1); [pool[k], pool[j]] = [pool[j], pool[k]] }
    free.forEach((i, k) => { g.slots[i] = pool[k] });
  },
  // Rebuilds a circle from saved or pasted data; anything malformed gives null.
  clean(x) {
    try {
      const g = {id: String(x.id).replace(/\W/g, '').slice(0, 30), name: String(x.name).slice(0, 60), amt: x.amt, cur: String(x.cur), start: String(x.start), freq: x.freq, people: [], slots: [], paid: {}, out: {}};
      if (!g.id || !Number.isInteger(g.amt) || g.amt <= 0 || !/^[A-Z]{3}$/.test(g.cur) || !/^\d{4}-\d\d-\d\d$/.test(g.start) || !['m', '2', 'w'].includes(g.freq)) return null;
      for (const p of x.people) { if (!/^p\d+$/.test(p.id) || !p.name) return null; g.people.push({id: p.id, name: String(p.name).slice(0, 80)}) }
      const ok = id => g.people.some(p => p.id === id);
      for (const s of x.slots) { if (![1, 2].includes(s.h.length) || !s.h.every(ok)) return null; g.slots.push({h: [...s.h]}) }
      if (g.slots.length < 2 || g.slots.length > 60) return null;
      for (const k in x.paid) { const [i, id] = k.split('|'); if (i in g.slots && ok(id)) g.paid[k] = String(x.paid[k]).slice(0, 10) }
      for (const i in x.out) if (i in g.slots) g.out[i] = String(x.out[i]).slice(0, 10);
      return g;
    } catch { return null }
  }
};
if (typeof module !== 'undefined') module.exports = Core;
