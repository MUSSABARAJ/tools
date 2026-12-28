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
  for (const url of ['', 'speak/', 'circle/', 'toolbox/', 'paid-twice/', 'digits/', 'waqqef/', 'speak/index.html']) {
    const p = await page(ctx, url);
    assert((await p.innerText('body')).length > 60, url + ' is empty offline');
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), url + ' is wider than a phone');
    assert(await p.getAttribute('meta[name=description]', 'content') && await p.getAttribute('link[rel=canonical]', 'href'), url + ' lacks search details');
    await p.evaluate(() => document.fonts.ready);
    if (!url.includes('index')) assert(await p.evaluate(() => [...document.fonts].some(f => f.status === 'loaded')), url + ' has no font offline');
    await p.close();
  }
  await ctx.close(); await new Promise(ok => server.listen(new URL(base).port, ok));

  // Scam checker: a shared message is judged and taken out of the address; the list loads; the extension zip is there
  ctx = await context(); const w = await page(ctx, 'waqqef/?text=' + encodeURIComponent('أبشر: حدّث بياناتك https://absher-sa.top/login'));
  await w.waitForFunction(() => document.getElementById('listinfo').textContent.length > 20);
  assert.equal(await w.getAttribute('#top', 'data-level'), 'danger'); assert(!w.url().includes('text='));
  assert.match(await w.innerText('#listinfo'), /\d{3},\d{3}/); assert(await w.evaluate(() => fetch('waqqef-extension.zip').then(r => r.ok)));
  const w2 = await page(ctx, 'waqqef/#text=' + encodeURIComponent('بعتلك كود بالغلط & ابعتلي الرمز')); await w2.waitForFunction(() => document.getElementById('msg').value.includes('& ابعتلي')); assert(!w2.url().includes('#text'));
  await w.fill('#msg', 'شو رأيك نتغدى بكرا؟'); await w.click('#go'); assert.equal(await w.getAttribute('#top', 'data-level'), 'none');
  await ctx.close();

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

  // Invoice tools: hostile text stays text, and a pasted list is judged
  ctx = await context(); const n = await page(ctx, 'paid-twice/'), evil = '<img src=x onerror=alert(1)>';
  await n.fill('textarea', `vendor\tinvoice no\tamount\n${evil}\t1001\t50.5\n${evil}\t1001\t50.5\nNoor\t7\t12`); await n.click('#go');
  await n.waitForFunction(() => document.body.innerText.includes('onerror=alert(1)')); assert.equal(await n.$$eval('main img', x => x.length), 0);
  const d1 = await page(ctx, 'digits/');
  await d1.fill('#mine', Array.from({length: 400}, (_, i) => (10 ** (1 + 4 * (i * 0.618 % 1))).toFixed(2)).join('\n')); await d1.click('#check');
  assert((await d1.innerText('#verdict')).startsWith('قريبة من المتوقع')); await ctx.close();

  // Household app: works offline by itself, follows a second window, and says when nothing is saved
  ctx = await context(); const h = await page(ctx, 'baytna/'), h2 = await page(ctx, 'baytna/#food');
  assert(await h.getAttribute('link[rel=canonical]', 'href')); await h.goto(base + 'baytna/#food');
  await h.click('#f-kids-up'); await h2.waitForFunction(() => S.food.kids === 3);
  await h.evaluate(() => navigator.serviceWorker.ready); await h.waitForFunction(() => navigator.serviceWorker.controller);
  await h.evaluate(() => document.fonts.ready); assert(await h.evaluate(() => [...document.fonts].some(x => x.status === 'loaded')));
  await ctx.setOffline(true); await h.reload(); assert((await h.innerText('#v-food')).length > 60); await ctx.close();
  ctx = await context(); const h3 = await page(ctx, 'baytna/#food', full); assert(await h3.isVisible('#unsaved')); await ctx.close();
  ctx = await context(); const h4 = await page(ctx, 'baytna/#food', () => { if (!localStorage['baytna1-damaged']) localStorage.baytna1 = '{"food":' });
  assert.equal(await h4.evaluate(() => localStorage['baytna1-damaged']), '{"food":'); await ctx.close();

  assert.deepEqual(bad, []); await browser.close(); server.close(); server.closeAllConnections(); console.log('ok');
})().catch(e => { console.error(e); process.exit(1) });
