{
const {T, SOURCES} = WaqqefText, $ = id => document.getElementById(id), W = Waqqef;
const mem = {get(k) { try { return JSON.parse(localStorage.getItem('waqqef.' + k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem('waqqef.' + k, JSON.stringify(v)); } catch { /* private window */ } }};
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
let lang = mem.get('lang') || 'ar';
let land = mem.get('land') || (Intl.DateTimeFormat().resolvedOptions().timeZone === 'Asia/Riyadh' ? 'sa' : 'jo'), which = 'bank', done = mem.get('lock') || [], list = null, info = null, listBad = false, sample = true, shown = null;
let t = T[lang];
const brand = key => { const b = W.BRANDS.find(x => x.key === key); return b ? b[lang] : ''; };
const say = w => (t.why[w.code] || w.code).replace('{b}', brand(w.brand)).replace('{h}', '\u2068' + (w.host || '') + '\u2069').replace('{t}', w.tld || '');

function sign(level) {
  $('top').dataset.level = level; const word = t['s' + level[0].toUpperCase() + level.slice(1)];
  $('signword').textContent = word; $('signword').setAttribute('class', word.length > 3 ? 'long' : '');
}
const reasons = why => { const seen = new Set(), u = why.filter(w => !seen.has(w.code) && seen.add(w.code)).sort((a, b) => b.points - a.points); return u.length ? `<h3>${esc(t.whyT)}</h3><ul id="why">${u.map((w, i) => `<li${i === 0 && w.points >= 5 ? ' class="top"' : ''}>${esc(say(w))}</li>`).join('')}</ul>` : ''; };
const linkRows = links => links.length ? `<div><h3>${esc(t.linksT)}</h3>${links.slice(0, 20).map(l => `<div class="link">${esc(t.goes)}<b>${esc(l.site)}</b>${l.real ? `<span class="good">${esc(l.real.gov ? t.realGov : t.realBrand.replace('{b}', brand(l.real.brand)))}</span><br><span class="note">${esc(t.realNote)}</span>` : ''}</div>`).join('')}</div>` : '';
function draw(level, head, sub, why, links, extra = '') {
  sign(level); const body = reasons(why), side = linkRows(links);
  $('result').innerHTML = `<h2>${esc(head)}</h2><p>${esc(sub)}</p>${extra}${body && side ? `<div class="two"><div>${body}</div>${side}</div>` : body + side}`;
}
function famButton() {
  const b = document.createElement('button'), out = document.createElement('p'); b.id = 'fam'; b.textContent = t.warnFam; out.className = 'note'; out.setAttribute('role', 'status');
  // Links in the copy are broken on purpose, so nobody can tap them
  const safe = `${t.famText}\n\n«${$('msg').value.trim().slice(0, 600).replace(/https?:\/\//gi, '').replace(/([a-z0-9])\.(?=[a-z0-9])/gi, '$1[.]')}»\n\n${t.famEnd}`;
  b.onclick = () => (navigator.clipboard ? navigator.clipboard.writeText(safe) : Promise.reject()).then(() => { out.textContent = t.copied; }, () => { out.textContent = t.copyFail; const pre = document.createElement('p'); pre.style.whiteSpace = 'pre-wrap'; pre.textContent = safe; out.after(pre); });
  $('result').append(Object.assign(document.createElement('div'), {className: 'row'}), out); $('result').querySelector('.row:last-of-type').append(b);
}
function runText(move) {
  shown = () => runText(false); const text = $('msg').value.trim();
  if (!text) { draw('idle', t.vIdle, t.dIdle, [], []); return; }
  const r = W.check(text, list), L = r.level[0].toUpperCase() + r.level.slice(1);
  draw(r.level, t['v' + L], r.isCode && r.level === 'none' ? t.isCode : t['d' + L], r.why.concat(...r.links.map(l => l.why)), r.links, sample ? `<p class="note">${esc(t.sample)}</p>` : '');
  if (r.level === 'danger') famButton();
  if (move) $('top').scrollIntoView();
}
async function runFile(file) {
  sample = false; $('result').innerHTML = `<h2>${esc(t.working)}</h2>`; let r;
  try { r = await WaqqefFile.checkFile(file); } catch { draw('idle', t.fileBad, t.dIdle, [], []); return; }
  if (r.kind === 'image' && r.qr) { $('msg').value = r.qr; runText(true); return; }
  if (r.kind === 'image') { draw('idle', t.qrNone, t.dIdle, [], []); return; }
  const show = () => {
    const inside = r.text ? W.check(r.text, list) : null, links = inside ? inside.links : [], why = r.why.concat(...links.map(l => l.why));
    const score = r.why.reduce((s, w) => s + w.points, 0), level = score >= 6 || (inside && inside.level === 'danger') ? 'danger' : score >= 3 || (inside && inside.level === 'warn') ? 'warn' : 'none';
    draw(level, level === 'none' ? t.fileNone : t['v' + level[0].toUpperCase() + level.slice(1)], level === 'none' ? t.fileNoneD : level === 'danger' ? t.fileDangerD : t.fileWarnD, why, links, `<p class="note">${esc(t.fileV)}<bdi>${esc(r.name)}</bdi></p>`);
    if (r.hash) $('result').insertAdjacentHTML('beforeend', `<p><a href="https://www.virustotal.com/gui/file/${r.hash}" target="_blank" rel="noopener noreferrer">${esc(t.ask)}</a><br><span class="note">${esc(t.askNote)}</span></p>`);
  };
  shown = show; show(); $('top').scrollIntoView();
}
function drawHelp() {
  $('cases').innerHTML = Object.entries(t.cases).map(([k, [name]]) => `<button data-k="${k}" aria-pressed="${k === which}">${esc(name)}</button>`).join('');
  $('steps').innerHTML = t.cases[which][1].map((s, i) => `<li${i ? '' : ' class="now"'}>${esc(s === '@report' ? t.report[land] : s)}</li>`).join('');
  $('numbers').innerHTML = t.numbers[land].map(([n, d]) => `<div><dt>${/^\d+$/.test(n) ? `<a href="${n === '330330' ? 'sms' : 'tel'}:${n}">${n}</a>` : esc(n)}</dt><dd>${esc(d)}</dd></div>`).join('');
}
function drawLock() {
  $('locks').innerHTML = t.lock.map(([a, b], i) => `<li><label><input type="checkbox" id="lock${i}" ${done.includes(i) ? 'checked' : ''}><span><b>${esc(a)}</b>${esc(b)}</span></label></li>`).join(''); countLock();
}
function countLock() { $('count').textContent = t.lockN.replace('{n}', done.length); $('barfill').style.width = done.length / 7 * 100 + '%'; }
function drawList() { $('listinfo').textContent = info ? t.listed.replace('{n}', info.count.toLocaleString('en')).replace('{d}', info.date) : listBad ? t.listFail : ''; }
function drawAll() {
  t = T[lang]; document.documentElement.lang = lang; document.documentElement.dir = t.dir;
  document.querySelectorAll('[data-t]').forEach(e => { e.textContent = t[e.dataset.t]; });
  $('lang').textContent = t.other; $('lang').lang = lang === 'ar' ? 'en' : 'ar'; $('msg').placeholder = t.hint; $('country').value = land;
  $('examples').innerHTML = `<span>${esc(t.tryit)}</span>` + t.ex.map((e, i) => `<button data-i="${i}">${esc(e)}</button>`).join('');
  $('does').innerHTML = t.honest.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('');
  $('sources').innerHTML = SOURCES.map(([n, u]) => `<li><a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(n)}</a></li>`).join('');
  $('stops').innerHTML = t.stops.map(([a, b, u]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}<br><a class="go" href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(t.stopLink)}</a></dd></div>`).join('');
  $('ways').innerHTML = t.ways.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('');
  drawHelp(); drawLock(); drawList(); shown();
}
$('go').onclick = () => runText(true);
$('msg').oninput = () => { sample = false; };
$('msg').onpaste = () => setTimeout(() => runText(true), 0);
$('clear').onclick = () => { sample = false; $('msg').value = ''; runText(false); $('msg').focus(); };
$('pick').onclick = () => $('file').click();
$('file').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) runFile(f); };
document.addEventListener('dragover', e => e.preventDefault());
document.addEventListener('drop', e => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) runFile(f); });
$('examples').onclick = e => { const i = e.target.dataset.i; if (i) { sample = true; $('msg').value = t.examples[i]; runText(true); } };
$('cases').onclick = e => { const k = e.target.dataset.k; if (k) { which = k; drawHelp(); $('cases').querySelector(`[data-k=${k}]`).focus(); } };
$('locks').onchange = e => { const i = +e.target.id.slice(4); done = done.filter(x => x !== i); if (e.target.checked) done.push(i); mem.set('lock', done); countLock(); };
$('country').onchange = e => { land = e.target.value; mem.set('land', land); drawHelp(); };
$('lang').onclick = () => { const i = T[lang].examples.indexOf($('msg').value); lang = lang === 'ar' ? 'en' : 'ar'; mem.set('lang', lang); if (sample && i >= 0) $('msg').value = T[lang].examples[i]; drawAll(); };

// A message shared from another app arrives as ?text=. It is read, then taken out of the address
// #text= does the same for iPhone shortcuts, and a browser never sends that part to the server
const given = [location.search, location.hash.slice(1)].map(x => { const q = new URLSearchParams(x); return [q.get('title'), q.get('text'), q.get('url')]; }).flat().filter(Boolean).join('\n');
if (given) history.replaceState(null, '', location.pathname);
const boot = d => { if (d.msg != null) { $('msg').value = d.msg; sample = !!d.sample; which = d.which || which; } else { $('msg').value = given || T[lang].examples[0]; sample = !given; } shown = () => runText(false); drawAll(); };
const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => ({msg: $('msg').value, sample, which}));
if (hot && hot.ready) hot.ready(boot); else boot({});
fetch('data/reported.bin').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(async b => { list = W.openList(b); info = await (await fetch('data/reported.json')).json(); }).catch(() => { listBad = !list; }).finally(() => { drawList(); if (list && shown && $('msg').value) shown(); });
if ('serviceWorker' in navigator && /github\.io$|^localhost$/.test(location.hostname)) navigator.serviceWorker.register('../sw.js');
}
