// Opens the built site in a real browser. Run: ./build.sh && node tests/browser.js   (needs Playwright with Chromium)
const http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const {chromium} = require('playwright');
const root = path.join(__dirname, '../_site');
const types = {html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', woff2: 'font/woff2', webmanifest: 'application/manifest+json', xml: 'text/xml'};
const server = http.createServer((q, r) => {
  const f = path.join(root, q.url.split('?')[0].replace(/^\/tools/, '').replace(/\/$/, '/index.html'));
  if (!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end() }
  r.writeHead(200, {'content-type': types[f.split('.').pop()] || 'text/plain'}); r.end(fs.readFileSync(f));
});
(async () => {
  await new Promise(ok => server.listen(0, ok));
  const base = `http://localhost:${server.address().port}/tools/`, browser = await chromium.launch(), bad = [];
  const context = o => browser.newContext({viewport: {width: 390, height: 800}, ...o});
  const page = async (ctx, url, before) => {
    const p = await ctx.newPage(); p.on('pageerror', e => bad.push(url + ': ' + e.message));
    p.on('request', r => { if (!/^(http:\/\/localhost|data:|blob:)/.test(r.url())) bad.push(url + ' asks another site: ' + r.url()) });
    if (before) await p.addInitScript(before); await p.goto(base + url); return p;
  };

  // Every page: fits a phone, has what search engines need, and opens again with the internet off
  let ctx = await context(), first = await page(ctx, '');
  await first.evaluate(() => navigator.serviceWorker.ready); await first.waitForFunction(() => navigator.serviceWorker.controller);
  await new Promise(ok => { server.close(ok); server.closeAllConnections() });
  for (const url of ['', 'speak/', 'circle/', 'toolbox/', 'numbers/', 'speak/index.html']) {
    const p = await page(ctx, url);
    assert((await p.innerText('body')).length > 60, url + ' is empty offline');
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), url + ' is wider than a phone');
    assert(await p.getAttribute('meta[name=description]', 'content') && await p.getAttribute('link[rel=canonical]', 'href'), url + ' lacks search details');
    await p.evaluate(() => document.fonts.ready);
    if (!url.includes('index')) assert(await p.evaluate(() => [...document.fonts].some(f => f.status === 'loaded')), url + ' has no font offline');
    await p.close();
  }
  await ctx.close(); await new Promise(ok => server.listen(new URL(base).port, ok));

  // Savings circle: two windows keep each other's work
  ctx = await context(); const a = await page(ctx, 'circle/'), b = await page(ctx, 'circle/');
  const add = async (p, name) => { await p.click('#newBtn'); await p.fill('#g_name', name); await p.fill('#g_amt', '50'); await p.fill('#g_list', 'Mona\nSara\nOmar'); await p.click('#form [type=submit]') };
  const groups = p => p.evaluate(() => JSON.parse(localStorage['jamiyati-v1']).groups.map(g => g.name + Object.keys(g.paid).length).join());
  await add(a, 'One'); await b.waitForFunction(() => document.getElementById('gname').textContent === 'One');
  await add(b, 'Two'); await a.waitForFunction(() => !document.getElementById('pick').hidden);
  await a.click('.who button'); assert.equal(await groups(a), 'One1,Two0');
  await ctx.close();
  // and it says so when the browser refuses to save
  const full = () => { Storage.prototype.setItem = () => { throw new Error('full') } };
  ctx = await context(); const c = await page(ctx, 'circle/', full); await add(c, 'One');
  assert(await c.isVisible('#unsaved')); assert(await c.isHidden('#toast'));
  await c.click('#unsavedBak'); assert(await c.isVisible('#bakSave')); await ctx.close();
  // a ledger that can't be read is set aside
  ctx = await context(); const d = await page(ctx, 'circle/', () => { if (!localStorage['jamiyati-v1-damaged']) localStorage['jamiyati-v1'] = '{"groups":[{"id"' });
  await add(d, 'New'); assert.equal(await d.evaluate(() => localStorage['jamiyati-v1-damaged']), '{"groups":[{"id"'); await ctx.close();

  // Medical card: another window's change shows, and a refused save is reported in every language
  ctx = await context(); const e = await page(ctx, 'speak/'), f = await page(ctx, 'speak/');
  await e.click('#c_penicillin'); await f.waitForFunction(() => document.getElementById('c_penicillin').getAttribute('aria-pressed') === 'true');
  await f.fill('#f_name', 'Test'); assert.deepEqual(await e.evaluate(() => { const m = JSON.parse(localStorage['speak-for-me-v1']).me; return [m.name, m.all[0]] }), ['Test', 'penicillin']);
  await ctx.close(); ctx = await context(); const g = await page(ctx, 'speak/', full);
  for (const l of await g.$$eval('#uiLang option', o => o.map(x => x.value))) { await g.selectOption('#uiLang', l); assert((await g.innerText('#unsaved')).length > 15, l) }
  await ctx.close();

  // Number checker: the example, a pasted table, hostile text, a file in the older Arabic encoding
  ctx = await context(); const n = await page(ctx, 'numbers/');
  const looks = () => n.$$eval('.check.look h2', h => h.length);
  assert.equal(await looks(), 4); await n.click('#lang'); assert.equal(await looks(), 4);
  await n.click('#clear'); assert(await n.isHidden('#verdict'));
  await n.fill('#text', 'vendor,invoice,amount\n<img src=x onerror=alert(1)>,=1+1,50\n<img src=x onerror=alert(1)>,=1+1,50'); await n.waitForSelector('.check.look');
  assert.equal(await n.$$eval('.check img', x => x.length), 0); assert.equal(await looks(), 1);
  const [dl] = await Promise.all([n.waitForEvent('download'), n.click('#saveBtn')]);
  assert(fs.readFileSync(await dl.path(), 'utf8').includes(`"'=1+1"`));
  await n.setInputFiles('#file', {name: 'a.csv', mimeType: 'text/csv', buffer: Buffer.concat([Buffer.from([0xe3, 0xc8, 0xe1, 0xdb]), Buffer.from(',x\n12.5,1\n13,2\n')])});
  await n.waitForFunction(() => document.getElementById('cAmount').selectedOptions[0].textContent === 'مبلغ');
  await ctx.close();

  assert.deepEqual(bad, []); await browser.close(); server.close(); server.closeAllConnections(); console.log('ok');
})().catch(e => { console.error(e); process.exit(1) });
