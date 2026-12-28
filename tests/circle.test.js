// Checks how the savings circle reads the share amount, and that saved circles open as they were
const test = require('node:test'), assert = require('node:assert/strict'), C = require('../circle/core.js');

test('a share of half a dinar is half, in every way of writing it', () => {
  for (const s of ['0,500', '0.500', '٠٫٥٠٠', '٠٬٥٠٠', '0,5', '0.5', '٠٫٥', '0,50']) assert.equal(C.parseAmount(s), 500, s);
  assert.equal(C.parseAmount('0,250'), 250);
});
test('other amounts read as before, in thousandths', () => {
  for (const [s, want] of [['50', 50], ['١٠٠', 100], ['12.5', 12.5], ['12,50', 12.5], ['1,250', 1250], ['١٬٢٥٠', 1250], ['1,234.50', 1234.5], ['10,000,000', 1e7], ['1.234,50', 1234.5]])
    assert.equal(C.parseAmount(s), want * 1000, s);
});
test('what is not one clear amount is refused', () => {
  for (const s of ['', '0', '0,000', '-5', '1.250', '12.500', 'abc', '1,2,3', '5 6']) assert.equal(C.parseAmount(s), 0, s);
});
test('a saved circle opens with its own amount, and editing it changes nothing', () => {
  for (const amt of [500, 250, 50000, 12500, 500000, 1234500]) {
    const g = {id: 'g1', name: 'Family', amt, cur: 'JOD', start: '2026-01-01', freq: 'm', ...C.parseTurns('Mona\nSara'), paid: {'0|p0': '2026-01-01'}, out: {}};
    assert.deepEqual(C.clean(JSON.parse(JSON.stringify(g))), g);
    assert.equal(C.parseAmount(String(amt / 1000)), amt);
  }
});
