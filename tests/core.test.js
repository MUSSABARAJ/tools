// node --test tests/   Checks the reading and the arithmetic of the number checker.
const test = require('node:test'), assert = require('node:assert/strict'), C = require('../numbers/core.js');
const rnd = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const by = (r, id) => r.checks.find(c => c.id === id);
const run = (text, limit, cols) => C.check(C.read(text, cols), limit);

test('numbers in the ways people write them', () => {
  for (const [s, want] of [['1,250.50', 1250.5], ['١٬٢٥٠٫٥', 1250.5], ['25.300', 25.3], ['JOD 12.5', 12.5], ['12.5 د.أ', 12.5], ['(300)', -300], ['-45', -45], ['$1,000', 1000], ['2026-01-05', null], ['5/1/2026', null], ['15%', null], ['شركة النور', null], ['Noor A100', null], ['INV-1002', null], ['فاتورة 1041', null], ['12.5 JD', 12.5], ['US$ 1,000', 1000], ['-$5', -5], ['150 ريال', 150], ['12 ر.س', 12], ['', null], ['1.250.000', 1250000]])
    assert.equal(C.amount(s), want, s);
  assert.equal(C.amount('1.250,50', true), 1250.5);
  assert.deepEqual(C.read('1.250,50\n300,25\n12,10').items.map(x => x.v), [1250.5, 300.25, 12.1]);
  assert.deepEqual(C.read('1,250\n3,400').items.map(x => x.v), [1250, 3400]);
  assert.deepEqual(C.read('إيجار 5/10/2026 350.500\nكهرباء 42.250 INV-1002').items.map(x => x.v), [350.5, 42.25]);
});
test('tables: header, quotes, columns, total rows', () => {
  const d = C.read('التاريخ;رقم الفاتورة;المورد;المبلغ\n01/02/2026;1001;النور;"1,200.00"\n02/02/2026;1002;الأمل;50.5\nالمجموع;;;1250.5');
  assert.deepEqual(d.cols, {amount: 3, who: 2, date: 0, doc: 1});
  assert.deepEqual(d.items.map(x => [x.line, x.v, x.who]), [[2, 1200, 'النور'], [3, 50.5, 'الأمل']]);
  assert.deepEqual(d.skipped, [4]);
  assert.equal(C.day('01/02/2026') - C.day('2026-02-01'), 0);
});
test('double payment is found, monthly rent is not', () => {
  const t = 'date\tinvoice\tvendor\tamount\n2026-01-01\tA1\tRent Co\t500\n2026-02-01\tA2\tRent Co\t500\n2026-02-03\tB7\tNoor\t81.25\n2026-02-06\tB9\tnoor.\t81.25\n2026-03-01\tC1\tAmal\t70\n2026-09-01\tC1\tAmal\t70';
  assert.deepEqual(by(run(t), 'twice').groups.map(g => g.map(x => x.line)), [[4, 5], [6, 7]]);
  assert.equal(by(run('500\n500'), 'twice').state, 'cant');
});
test('first digits: honest lists rarely flagged, invented ones flagged, narrow and short ones refused', () => {
  let flags = 0; const r = rnd(7);
  for (let k = 0; k < 300; k++) if (by(run(Array.from({length: 400}, () => (10 ** (1 + 4 * r())).toFixed(2)).join('\n')), 'digits').state === 'look') flags++;
  assert(flags <= 9, `about 3 of 300 expected, got ${flags}`);
  const even = Array.from({length: 400}, () => ((1 + 8.99 * r()) * 10 ** Math.floor(1 + 4 * r())).toFixed(2)).join('\n');
  assert.equal(by(run(even), 'digits').state, 'look');
  assert.equal(by(run(Array.from({length: 400}, () => (300 + 900 * r()).toFixed(0)).join('\n')), 'digits').why, 'narrow');
  assert.equal(by(run('5\n6'), 'digits').why, 'few');
});
test('first two digits find a planted 49', () => {
  const r = rnd(11), clean = Array.from({length: 3000}, () => (10 ** (1 + 4 * r())).toFixed(2));
  assert.equal(by(run(clean.join('\n')), 'pairs').state, 'fine');
  assert.equal(by(run(clean.concat(Array.from({length: 60}, () => (490 + 9 * r()).toFixed(2))).join('\n')), 'pairs').groups[0].d, 49);
  assert.equal(C.two(0.29), 29); assert.equal(C.two(1.1), 11);
});
test('just under a limit', () => {
  const low = Array.from({length: 14}, (_, i) => 480 + i), r = by(run(low.concat([510, 530]).join('\n'), 500), 'under');
  assert.equal(r.state, 'look'); assert.equal(r.items.length, 14);
  assert.equal(by(run([460, 470, 480, 490, 505, 510, 520, 530].join('\n'), 500), 'under').state, 'fine');
  assert(Math.abs(C.tail(8, 10, .5) - 56 / 1024) < 1e-12);
});
test('slipped decimal point and missing numbers', () => {
  const rows = ['no,vendor,amount']; for (let i = 0; i < 20; i++) if (i !== 7) rows.push(`${100 + i},Noor,${i === 12 ? 4210 : 40 + i}`);
  const r = run(rows.join('\n'));
  assert.deepEqual(by(r, 'big').items.map(x => x.v), [4210]);
  assert.deepEqual(by(r, 'gaps').missing, [107]);
  assert.equal(by(run('no,vendor,amount\n' + Array.from({length: 20}, (_, i) => `${i * 977},Noor,${40 + i}`).join('\n')), 'gaps').state, 'cant');
});
