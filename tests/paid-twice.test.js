// Checks the shared reader and the duplicate finder of the two invoice tools
const test = require('node:test'), assert = require('node:assert/strict'), C = require('../paid-twice/core.js');
const find = text => { const t = C.parseText(text), g = C.guess(t); return C.findDuplicates(C.readRows(t, g.head, g.map).rows).map(x => [x.kind, x.rows.map(r => r.line), x.extra]) };
const head = 'date\tinvoice no\tvendor\tamount\n';

test('amounts in the ways people write them', () => {
  for (const [s, want] of [['1,250.50', 1250.5], ['١٬٢٥٠٫٥', 1250.5], ['1.250,50', 1250.5], ['25.300', 25.3], ['JOD 12.5', 12.5], ['12.5 د.أ', 12.5], ['(300)', -300], ['-45', -45], ['120-', -120], ['$1,000', 1000], ['0,500', 0.5], ['٠٬٢٥٠', 0.25], ['-0,500', -0.5], ['JOD 0,750', 0.75], ['1,250', 1250], ['0,500,000', 500000]])
    assert.equal(C.toAmount(s), want, s);
  for (const s of ['', 'النور', '2026-01-05', '5/1/2026']) assert(Number.isNaN(C.toAmount(s)), s);
});
test('same invoice paid twice, however the number and the name are written', () => {
  assert.deepEqual(find(head + '2026-01-01\tINV-00101\tشركة النور\t80\n2026-02-01\t101\tالنور\t80\n2026-02-02\t102\tالأمل\t80'), [['same', [2, 3], 80]]);
});
test('monthly invoices with following numbers are left alone, swapped digits are not', () => {
  assert.deepEqual(find(head + '2026-01-01\t1001\tNoor\t80\n2026-02-01\t1002\tNoor\t80'), []);
  assert.deepEqual(find(head + '2026-01-01\t1243\tNoor\t80\n2026-02-01\t1234\tNoor\t80')[0].slice(0, 2), ['alike', [2, 3]]);
});
test('a returned payment is not counted as lost', () => {
  assert.equal(find(head + '2026-01-01\t55\tNoor\t80\n2026-01-02\t55\tNoor\t80\n2026-01-03\t55\tNoor\t-80')[0][2], 0);
});
