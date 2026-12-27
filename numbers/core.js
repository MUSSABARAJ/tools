/* Reads a pasted list or table and runs the checks. No page code here, so tests/core.test.js can run it alone.
   Every check only says where to look. None of them proves a mistake or a fraud. */
const Core = (() => {
  const tidy = s => String(s).replace(/[٠-٩]/g, c => c.charCodeAt(0) - 1632).replace(/[۰-۹]/g, c => c.charCodeAt(0) - 1776)
    .replace(/٬/g, ',').replace(/٫/g, '.').replace(/[–−]/g, '-').replace(/[\u00a0\u202f\u200e\u200f\u2066-\u2069]/g, m => m < '\u2000' || m === '\u202f' ? ' ' : '');

  // ---- reading ----
  function splitLine(line, sep) {
    const out = []; let cell = '', quoted = false;
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (quoted) { if (c !== '"') cell += c; else if (line[i + 1] === '"') { cell += '"'; i++ } else quoted = false }
      else if (c === '"' && !cell.trim()) { quoted = true; cell = '' }
      else if (c === sep) { out.push(cell.trim()); cell = '' }
      else cell += c;
    }
    out.push(cell.trim()); return out;
  }
  const DATE = /^(\d{1,4})[/.-](\d{1,2})[/.-](\d{1,4})(?:[T ].*)?$/;
  function table(text) {
    const lines = tidy(text).replace(/^\ufeff/, '').split(/\r\n|\n|\r/).filter(l => l.trim());
    if (!lines.length) return {rows: [], width: 0};
    let sep = null;
    // Lines that are each one number, such as 1,250 or 1.250,50, are one column, not two
    const single = lines.every(l => /^\s*-?(\d+(\.\d+)?|\d{1,3}(,\d{3})+(\.\d+)?|\d{1,3}(\.\d{3})*,\d{1,3}|\d+,\d{1,3})\s*$/.test(l));
    if (!single) for (const s of ['\t', ';', ',', '|']) {
      const widths = lines.map(l => splitLine(l, s).length), most = widths.slice().sort((a, b) => a - b)[widths.length >> 1];
      if (most > 1 && widths.filter(w => w === most).length >= lines.length * .8) { sep = s; break }
    }
    const rows = lines.map((l, i) => ({line: i + 1, cells: sep ? splitLine(l, sep) : [l.trim()]}));
    const width = Math.max(...rows.map(r => r.cells.length));
    let head = null;
    const data = c => amount(c) !== null || DATE.test(c);
    if (rows.length > 1 && !rows[0].cells.some(data) && rows.slice(1, 6).some(r => r.cells.some(data))) head = rows.shift().cells;
    return {rows, width, head};
  }
  const MONEY = /^\s*-?\s*(?:(?:JOD|JD|SAR|SR|AED|DH|EGP|LE|ILS|NIS|SYP|LBP|IQD|KWD|KD|QAR|QR|BHD|BD|OMR|YER|MAD|DZD|TND|LYD|SDG|TRY|TL|USD|US|EUR|GBP|INR|PKR|Rs)\b\.?\s*|[$€£¥₹₪₺]\s*)+|\s*(?:(?:JOD|JD|SAR|SR|AED|DH|EGP|LE|ILS|NIS|SYP|LBP|IQD|KWD|KD|QAR|QR|BHD|BD|OMR|YER|MAD|DZD|TND|LYD|SDG|TRY|TL|USD|EUR|GBP|INR|PKR|Rs)\.?|[$€£¥₹₪₺]|دينار|دنانير|ريال|درهم|جنيه|ليرة|شيكل|دولار|يورو|(?:د|ر|ج|ل|ش)\.?\s?(?:أ|ا|س|إ|م|ل|ع|ك|ق|ب|ي|ج|ت)?\.?)\s*-?\s*$/gi;
  // A cell as a number, or null. comma: true where 1.250,50 means one thousand two hundred fifty and a half.
  function amount(cell, comma) {
    let s = tidy(cell).trim(); if (!s || DATE.test(s) || /%/.test(s)) return null;
    const neg = /^\(.*\)$/.test(s) || /^[^\d]*-/.test(s) || /-$/.test(s);
    // Only a known currency may stand beside the number: "JOD 12" is an amount, "INV 12" is not
    s = s.replace(/[()'’]/g, '').replace(MONEY, '').replace(/\s/g, '').replace(/^-|-$/g, '').replace(MONEY, '');
    const m = s.match(/^(\d[\d.,]*|\.\d+)$/); if (!m) return null;
    let n = m[1].replace(/[.,]$/, '');
    if (comma) n = n.replace(/\./g, '').replace(',', '.');
    else { n = n.replace(/,/g, ''); if ((n.match(/\./g) || []).length > 1) n = n.replace(/\./g, '') }
    n = Number(n); return Number.isFinite(n) ? (neg ? -n : n) : null;
  }
  // A line of plain words with a number in it, such as "Rent October 350.500"
  function loose(cell, comma) {
    const s = tidy(cell).replace(/\d{1,4}[/.-]\d{1,2}[/.-]\d{1,4}/g, ' ').replace(/\d{1,2}:\d\d(:\d\d)?/g, ' ').replace(/[#A-Za-z]+-?\d+/g, ' ');
    const all = (s.match(/\(?-?\d[\d.,]*\)?/g) || []).map(x => amount(x, comma)).filter(x => x !== null);
    const parts = s.match(/\d[\d.,]*/g) || [], k = parts.map(x => /[.,]\d/.test(x)).lastIndexOf(true);
    return all.length ? all[k >= 0 && k < all.length ? k : all.length - 1] : null;
  }
  const commaDecimals = cells => {
    let yes = 0, no = 0;
    for (const c of cells) { const s = tidy(c).replace(/[^\d.,]/g, ''); if (/^\d*,\d{1,2}$|\.\d{3},\d+$/.test(s)) yes++; else if (/\.\d{1,2}$|,\d{3}\./.test(s)) no++ }
    return yes > no;
  };
  function day(cell, monthFirst) {
    const m = tidy(cell || '').trim().match(DATE); if (!m) return null;
    let [y, mo, d] = m.slice(1, 4).map(Number);
    if (m[1].length < 3) { [y, d, mo] = [d, y, mo]; if (monthFirst) [mo, d] = [d, mo]; if (y < 100) y += 2000 }
    const t = Date.UTC(y, mo - 1, d) / 864e5; return mo >= 1 && mo <= 12 && d >= 1 && d <= 31 ? t : null;
  }
  const HEAD = {
    amount: /amount|value|total|debit|credit|paid|price|مبلغ|قيمة|المجموع|مدين|دائن|المدفوع|السعر/i,
    date: /date|تاريخ/i,
    doc: /invoice|voucher|doc|ref|cheque|check|number|\bno\b|#|رقم|فاتورة|سند|مرجع|شيك/i,
    who: /vendor|supplier|payee|name|customer|client|beneficiary|party|description|مورد|اسم|جهة|المستفيد|عميل|زبون|بيان|وصف/i
  };
  // Which column is which. The person can correct every one of these.
  function guess(t) {
    const cols = Array.from({length: t.width}, (_, i) => {
      const cells = t.rows.map(r => r.cells[i] || '').filter(Boolean), n = cells.length || 1;
      const nums = cells.filter(c => amount(c) !== null).length / n, dates = cells.filter(c => DATE.test(c)).length / n;
      return {i, name: t.head?.[i] || '', nums, dates, full: cells.length / (t.rows.length || 1), unique: new Set(cells).size / n, frac: cells.filter(c => /[.,]\d{1,3}\D*$/.test(c)).length / n};
    });
    const used = new Set(), take = (list, score) => { const c = list.filter(c => !used.has(c.i)).sort((a, b) => score(b) - score(a))[0]; if (!c) return -1; used.add(c.i); return c.i };
    const named = k => c => HEAD[k].test(c.name) ? 1 : 0;
    if (t.width === 1) return {amount: 0, who: -1, date: -1, doc: -1};
    const date = take(cols.filter(c => c.dates > .6), c => named('date')(c) + c.dates);
    const isDoc = c => HEAD.doc.test(c.name) && !HEAD.amount.test(c.name);
    const am = take(cols.filter(c => c.nums > .6), c => named('amount')(c) * 3 + c.frac + c.full - (isDoc(c) ? 4 : 0));
    const doc = take(cols.filter(isDoc), c => c.unique);
    const who = take(cols.filter(c => c.nums < .3 && c.dates < .3 && c.full > .5), c => named('who')(c) * 2 - c.unique);
    return {amount: am, who, date, doc};
  }
  const TOTAL = /^(sub|grand )?total\b|^(ال)?مجموع|^(ال)?إجمالي|^(ال)?اجمالي/i;
  function read(text, cols) {
    const t = table(text); cols = cols || guess(t);
    const at = (r, i) => i >= 0 ? r.cells[i] || '' : '', cells = t.rows.map(r => at(r, cols.amount)), comma = commaDecimals(cells);
    const monthFirst = cols.date >= 0 && t.rows.some(r => { const m = at(r, cols.date).match(DATE); return m && m[1].length < 3 && +m[2] > 12 });
    const items = [], skipped = [];
    t.rows.forEach((r, k) => {
      let v = amount(cells[k], comma); if (v === null && t.width === 1) v = loose(cells[k], comma);
      if (v === null || v === 0 || r.cells.some(c => TOTAL.test(c.trim()))) { skipped.push(r.line); return }
      items.push({line: r.line, v, raw: cells[k], who: at(r, cols.who).replace(/\s+/g, ' ').trim(), doc: at(r, cols.doc).trim(), day: day(at(r, cols.date), monthFirst), date: at(r, cols.date)});
    });
    return {items, skipped, cols, head: t.head, width: t.width};
  }

  // ---- checks ----
  const lead = n => +Math.abs(n).toExponential()[0];
  const two = n => { const e = Math.abs(n).toExponential(12); return +(e[0] + e[2]) };
  const ben = d => Math.log10(1 + 1 / d);
  const sorted = a => a.slice().sort((x, y) => x - y);
  const median = a => { const s = sorted(a), k = s.length >> 1; return s.length % 2 ? s[k] : (s[k - 1] + s[k]) / 2 };
  const MIN = 110, CHI = 20.09, MIN2 = 1000, Z2 = 3.5;   // 1% limit with 8 degrees; 3.5 because 90 groups are tested at once

  // Can the first-digit law say anything about this list at all?
  function fits(items) {
    const a = sorted(items.map(x => Math.abs(x.v)));
    if (a.length < MIN) return 'few';
    return a[Math.floor(a.length * .99)] / a[Math.floor(a.length * .01)] < 100 ? 'narrow' : '';
  }
  function digits(items) {
    const n = items.length, no = fits(items), count = Array(10).fill(0); items.forEach(x => count[lead(x.v)]++);
    const D = [1, 2, 3, 4, 5, 6, 7, 8, 9], bars = D.map(d => ({d, got: count[d], share: n ? count[d] / n : 0, want: ben(d)}));
    const chi = bars.reduce((s, b) => s + (b.got - b.want * n) ** 2 / (b.want * n || 1), 0), mad = bars.reduce((s, b) => s + Math.abs(b.share - b.want), 0) / 9;
    // In very long lists a harmless wobble already passes the chi-square limit, so the size of the gap must count too
    const state = no ? 'cant' : chi > CHI && (n <= 5000 || mad > .015) ? 'look' : 'fine';
    const top = bars.slice().sort((a, b) => (b.share - b.want) - (a.share - a.want))[0];
    return {id: 'digits', state, why: no, n, bars, chi, mad, top: top.d, items: state === 'look' ? items.filter(x => lead(x.v) === top.d) : []};
  }
  function pairs(items) {
    const list = items.filter(x => Math.abs(x.v) >= 10), n = list.length;
    if (n < MIN2 || fits(list)) return {id: 'pairs', state: 'cant', why: n < MIN2 ? 'few' : 'narrow', n, groups: [], items: []};
    const by = {}; list.forEach(x => (by[two(x.v)] ||= []).push(x));
    const groups = Object.entries(by).map(([d, g]) => { const p = ben(+d); return {d: +d, got: g.length, want: p * n, z: (g.length / n - p - 1 / (2 * n)) / Math.sqrt(p * (1 - p) / n), g} })
      .filter(g => g.z > Z2).sort((a, b) => b.z - a.z).slice(0, 5);
    return {id: 'pairs', state: groups.length ? 'look' : 'fine', n, groups, items: groups.flatMap(g => g.g)};
  }
  const same = s => tidy(s).toLowerCase().replace(/[\u064b-\u0652ـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  // The same payment twice: same name and same amount, with the same number or at most a week apart. Monthly rent is not one.
  function twice(items, cols) {
    if (cols.who < 0 && cols.doc < 0) return {id: 'twice', state: 'cant', why: 'cols', groups: [], items: []};
    const by = new Map(); items.forEach(x => { if (cols.who >= 0 && !same(x.who)) return; const k = same(x.who) + '|' + x.v; by.has(k) ? by.get(k).push(x) : by.set(k, [x]) });
    const groups = [];
    for (const g of by.values()) {
      if (g.length < 2) continue;
      const hit = new Set();
      for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) {
        const a = g[i], b = g[j], doc = same(a.doc) && same(a.doc) === same(b.doc), near = a.day !== null && b.day !== null && Math.abs(a.day - b.day) <= 7;
        if (doc || (cols.who >= 0 && (near || (cols.date < 0 && cols.doc < 0)))) hit.add(a).add(b);
      }
      if (hit.size) groups.push([...hit]);
    }
    groups.sort((a, b) => Math.abs(b[0].v) * (b.length - 1) - Math.abs(a[0].v) * (a.length - 1));
    return {id: 'twice', state: groups.length ? 'look' : 'fine', groups, items: groups.flat(), sum: groups.reduce((s, g) => s + Math.abs(g[0].v) * (g.length - 1), 0)};
  }
  // Chance of at least k heads in n throws
  function tail(k, n, p) { let c = Math.pow(1 - p, n), s = 0; if (!c) return null; for (let i = 0; i <= n; i++) { if (i >= k) s += c; c *= (n - i) / (i + 1) * p / (1 - p) } return Math.min(1, s) }
  function under(items, limit) {
    if (!(limit > 0)) return {id: 'under', state: 'cant', why: 'limit', items: []};
    const abs = x => Math.abs(x.v), low = items.filter(x => abs(x) >= limit * .9 && abs(x) < limit), high = items.filter(x => abs(x) > limit && abs(x) <= limit * 1.1).length, n = low.length + high;
    // amounts that ignore the limit would put about 53% of these just below it
    let p = n ? tail(low.length, n, .525) : 1; if (p === null) p = (low.length / n - .525) / Math.sqrt(.25 / n) > 2.33 ? 0 : 1;
    return {id: 'under', state: n < 8 ? (low.length ? 'cant' : 'fine') : p < .01 ? 'look' : 'fine', why: 'near', items: low, high, limit};
  }
  // One amount at least ten times the usual one for the same name: often a slipped decimal point
  function big(items, cols) {
    if (cols.who < 0) return {id: 'big', state: 'cant', why: 'who', items: []};
    const by = new Map(); items.forEach(x => { const k = same(x.who); if (k) by.has(k) ? by.get(k).push(x) : by.set(k, [x]) });
    const out = []; let tested = 0;
    for (const g of by.values()) { if (g.length < 6) continue; tested++;
      g.forEach(x => { const usual = median(g.filter(y => y !== x).map(y => Math.abs(y.v))); if (Math.abs(x.v) >= usual * 10) out.push({...x, usual, times: Math.abs(x.v) / usual}) }) }
    out.sort((a, b) => b.times - a.times);
    return {id: 'big', state: !tested ? 'cant' : out.length ? 'look' : 'fine', why: 'whofew', items: out};
  }
  // Missing or repeated numbers, only where the numbers really form one run
  function gaps(items, cols) {
    const none = why => ({id: 'gaps', state: 'cant', why, missing: [], items: []});
    if (cols.doc < 0) return none('doc');
    const parsed = items.map(x => { const m = tidy(x.doc).match(/^(.*?)(\d{1,12})$/); return m && {x, pre: same(m[1]), n: +m[2]} }).filter(Boolean);
    const runs = {}; parsed.forEach(p => (runs[p.pre] ||= []).push(p));
    const run = Object.values(runs).sort((a, b) => b.length - a.length)[0]; if (!run || run.length < 10) return none('run');
    const nums = [...new Set(run.map(p => p.n))].sort((a, b) => a - b), lo = nums[0], hi = nums[nums.length - 1];
    if (hi - lo + 1 > nums.length * 1.5) return none('run');
    const have = new Set(nums), missing = []; for (let i = lo; i <= hi; i++) if (!have.has(i)) missing.push(i);
    const seen = {}; run.forEach(p => (seen[p.n] ||= []).push(p.x));
    const again = Object.values(seen).filter(g => g.length > 1).flat();
    return {id: 'gaps', state: missing.length || again.length ? 'look' : 'fine', missing, lo, hi, items: again};
  }
  function repeats(items) {
    const by = new Map(); items.forEach(x => by.set(x.v, (by.get(x.v) || 0) + 1));
    const top = [...by].filter(([, n]) => n > 2).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([v, n]) => ({v, n}));
    return {top, round: items.filter(x => Math.abs(x.v) >= 100 && x.v % 100 === 0).length};
  }
  function check(data, limit) {
    const {items, cols} = data;
    return {n: items.length, sum: items.reduce((s, x) => s + x.v, 0), repeats: repeats(items),
      checks: [twice(items, cols), under(items, limit), big(items, cols), gaps(items, cols), digits(items), pairs(items)]};
  }
  return {tidy, table, amount, loose, day, guess, read, check, lead, two, ben, same, tail};
})();
if (typeof module !== 'undefined') module.exports = Core;
