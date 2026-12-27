{
const KEY = 'jamiyati-v1', $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
let S = {lang: '', groups: [], cur: '', draft: null};   // draft: {id, name, amt, cur, start, freq, list, names}
let round = 0, armed = null, toastTimer = 0, sample = null;

const T = () => TEXT[S.lang];
const today = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()) };
const iso = d => [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-');
const fmtDate = (d, year = true) => new Intl.DateTimeFormat(S.lang === 'ar' ? 'ar-JO-u-nu-latn' : 'en-GB', {day: 'numeric', month: 'long', ...(year && {year: 'numeric'})}).format(d);
const money = (g, v) => `${new Intl.NumberFormat('en', {maximumFractionDigits: 3}).format(v / 1000)} ${CUR[g.cur]?.[S.lang === 'ar' ? 0 : 1] || g.cur}`;
// Returns false when the browser refuses to save; the red band then stays until a save works.
let seen = null, unsaved = false;
function save() {
  const text = JSON.stringify(S);
  try { localStorage.setItem(KEY, text); seen = text; unsaved = false } catch { unsaved = true }
  $('unsaved').hidden = !unsaved; return !unsaved;
}
const stored = () => { try { return localStorage.getItem(KEY) } catch { return null } };
// Data that can't be read back is set aside before anything is saved over it.
const setAside = text => { try { localStorage.setItem(KEY + '-damaged', text) } catch {} };
// Another window may have changed the circles: take its version, keep the round, form and language of this one.
function sync() {
  const text = stored(); if (unsaved || !text || text === seen) return;
  let x; try { x = JSON.parse(text) } catch { return }
  seen = text; S.groups = (x.groups || []).map(Core.clean).filter(Boolean);
  if (!S.groups.some(g => g.id === S.cur)) { S.cur = S.groups[0]?.id || ''; round = Core.current(group(), today()) }
  if (!S.draft) render();
}
const group = () => S.groups.find(g => g.id === S.cur) || sample;
const isSample = () => group() === sample;

function makeSample() {
  const names = S.lang === 'ar' ? 'أم خالد\nسارة + هدى\nأبو يزن\nرنا\nعمر\nلينا\nسامر\nرنا\nدانا\nنادر' : 'Mona\nSara + Huda\nYazan\nRana\nOmar\nLina\nSamer\nRana\nDana\nNader';
  const now = today(), start = new Date(now.getFullYear(), now.getMonth() - 3, 1);
  const g = {id: 'sample', name: S.lang === 'ar' ? 'جمعية العيلة' : 'Family circle', amt: 100000, cur: 'JOD', start: iso(start), freq: 'm', ...Core.parseTurns(names), paid: {}, out: {}};
  for (let i = 0; i < 4; i++) g.people.forEach((p, k) => { if (i < 3 ? !(i === 2 && k === 6) : k < 5) g.paid[i + '|' + p.id] = iso(Core.date(g, i)) });
  for (let i = 0; i < 3; i++) g.out[i] = iso(Core.date(g, i));
  return g;
}
function toast(s) { $('toast').textContent = s; $('toast').hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { $('toast').hidden = true }, 2600) }
async function copy(s) { try { await navigator.clipboard.writeText(s); toast(T().copied) } catch { toast(T().noCopy) } }
// First press arms the button, second press within four seconds acts.
function twice(btn, ask, act) {
  if (armed?.btn === btn) { clearTimeout(armed.timer); armed = null; act(); return }
  const was = btn.textContent; btn.textContent = ask;
  armed = {btn, timer: setTimeout(() => { armed = null; btn.textContent = was }, 4000)};
}

const statusText = g => {
  const un = [], ok = []; g.people.forEach(p => (Core.paid(g, round, p.id) ? ok : un).push(p.name));
  const sep = S.lang === 'ar' ? '، ' : ', ';
  return T().mStatus(g.name, T().round(round + 1, g.slots.length), fmtDate(Core.date(g, round)), Core.names(g, round, T().and), money(g, Core.pot(g)), ok.join(sep) || T().none, un.join(sep) || T().none);
};
const remindText = (g, p) => { const l = Core.late(g, round, p.id, today()); return T().mRemind(p.name, g.name, money(g, Core.due(g, p.id)), fmtDate(Core.date(g, round)), l ? money(g, l) : '') };
const wa = s => 'https://wa.me/?text=' + encodeURIComponent(s);

function render() {
  const t = T(), rtl = S.lang === 'ar';
  document.documentElement.lang = S.lang; document.documentElement.dir = rtl ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-t]').forEach(e => { e.textContent = t[e.dataset.t] });
  $('lang').textContent = t.other;
  $('g_cur').innerHTML = Object.entries(CUR).map(([k, v]) => `<option value="${k}">${rtl ? `${v[0]} (${k})` : k}</option>`).join('');
  $('pick').innerHTML = S.groups.length ? S.groups.map(g => `<option value="${g.id}">${esc(g.name)}</option>`).join('') : `<option>${t.exPick}</option>`;
  $('pick').hidden = S.groups.length < 2; if (S.groups.length) $('pick').value = S.cur;
  const form = !!S.draft;
  $('stage').hidden = $('book').hidden = form; $('setup').hidden = !form; $('editBtn').hidden = form || isSample(); $('newBtn').hidden = form; $('bakBtn').hidden = form;
  form ? fillForm() : renderBook();
}

function renderBook() {
  const g = group(), t = T(), n = g.slots.length;
  round = Math.max(0, Math.min(round, n - 1));
  const d = Core.date(g, round), got = Core.got(g, round), pot = Core.pot(g), out = g.out[round];
  $('ex').hidden = !isSample(); $('gname').textContent = g.name;
  $('facts').textContent = t.facts(money(g, g.amt), n, t['f' + g.freq], fmtDate(Core.date(g, n - 1)));
  $('fill').style.width = got / pot * 100 + '%';
  $('got').textContent = t.got(money(g, got)); $('left').textContent = got === pot ? t.full : t.left(money(g, pot - got));
  $('outBtn').textContent = out ? t.given(fmtDate(Core.day(out), false)) : t.give; $('outBtn').setAttribute('aria-pressed', !!out);
  $('waBtn').href = wa(statusText(g));
  const size = Math.min(19, 215 / n), side = S.lang === 'ar' ? -1 : 1, short = n <= 10;
  $('ring').innerHTML = g.slots.map((s, i) => {
    const a = i / n * 2 * Math.PI, x = 50 + side * Math.sin(a) * 39, y = 50 - Math.cos(a) * 39, full = Core.names(g, i, t.and);
    const first = Core.person(g, s.h[0]).name, label = short ? (first.length > 8 ? first.split(' ')[0].slice(0, 8) : first) : i + 1;
    return `<button data-r="${i}" class="${g.out[i] ? 'out' : ''} ${i === round ? 'now' : ''}" style="left:${x}%;top:${y}%;--d:${size}%;--f:${short ? 4 : 3.4}vw" aria-label="${esc(`${i + 1}: ${full}`)}" ${i === round ? 'aria-current="true"' : ''}>${esc(label)}</button>`;
  }).join('') + `<div class="mid"><span>${t.turnOf}</span><b>${esc(Core.names(g, round, t.and))}</b><strong>${esc(money(g, pot))}</strong><span>${fmtDate(d)}</span></div>`;
  $('pTitle').textContent = t.people(fmtDate(d)); $('prev').disabled = !round; $('next').disabled = round === n - 1;
  $('people').innerHTML = g.people.map(p => {
    const at = g.paid[round + '|' + p.id], late = Core.late(g, round, p.id, today());
    return `<div class="who"><button id="w_${p.id}" data-p="${p.id}" aria-pressed="${!!at}"><span>${esc(p.name)}<small>${esc(money(g, Core.due(g, p.id)))} · ${at ? t.paidOn(fmtDate(Core.day(at), false)) : t.owes}</small>${late ? `<small class="late">${esc(t.late(money(g, late)))}</small>` : ''}</span></button>${at && !late ? '' : `<a class="btn" target="_blank" rel="noopener" href="${esc(wa(remindText(g, p)))}">${t.remind}</a>`}</div>`;
  }).join('');
  $('orderHint').textContent = t.hint;
  const free = i => i >= 0 && i < n && !g.out[i];
  $('turns').innerHTML = g.slots.map((s, i) => `<li><b>${i + 1}</b><span>${esc(Core.names(g, i, t.and))}<small>${fmtDate(Core.date(g, i))}${g.out[i] ? ` · ${t.done}` : ''}</small></span>${free(i) ? `<button id="u${i}" data-m="${i},-1" aria-label="${t.up}" ${free(i - 1) ? '' : 'disabled'}>↑</button><button id="d${i}" data-m="${i},1" aria-label="${t.down}" ${free(i + 1) ? '' : 'disabled'}>↓</button>` : ''}</li>`).join('');
  $('drawBtn').disabled = g.slots.filter((_, i) => !g.out[i]).length < 2;
}
function changed(focus) { save(); renderBook(); if (focus) $(focus)?.focus() }

const FIELDS = ['name', 'amt', 'cur', 'start', 'freq', 'list'];
const editing = () => S.groups.find(g => g.id === S.draft?.id);
function openForm(g) {
  S.draft = g ? {id: g.id, name: g.name, amt: String(g.amt / 1000), cur: g.cur, start: g.start, freq: g.freq, list: Core.listText(g), names: g.people.map(p => p.name)}
    : {id: '', name: '', amt: '', cur: S.groups.at(-1)?.cur || 'JOD', start: iso(today()), freq: 'm', list: '', names: []};
  save(); render(); $('setup').scrollIntoView(); $('g_name').focus({preventScroll: true});
}
function fillForm() {
  const g = editing(), lock = !!g && Core.started(g);
  $('setupT').textContent = g ? T().setupEdit : T().setupNew;
  FIELDS.forEach(k => { $('g_' + k).value = S.draft[k]; $('g_' + k).disabled = lock && k !== 'name' });
  $('listWrap').hidden = lock; $('del').hidden = !g; $('err').textContent = '';
  $('renames').innerHTML = lock ? `<p style="margin-bottom:12px">${T().locked}</p><div class="people">${S.draft.names.map((n, i) => `<input id="n${i}" data-n="${i}" maxlength="80" aria-label="${esc(n)}" value="${esc(n)}">`).join('')}</div>` : '';
  summary();
}
function fromDraft() {
  const d = S.draft, t = T(), old = editing(), amt = Core.parseAmount(d.amt);
  if (!d.name.trim()) return {err: t.eName};
  if (old && Core.started(old)) {
    const names = d.names.map(n => n.trim());
    if (names.some(n => !n) || new Set(names).size < names.length) return {err: t.eDup};
    return {g: {...old, name: d.name.trim(), people: old.people.map((p, i) => ({...p, name: names[i]}))}};
  }
  if (!amt) return {err: t.eAmt};
  if (!/^\d{4}-\d\d-\d\d$/.test(d.start)) return {err: t.eStart};
  const r = Core.parseTurns(d.list);
  if (r.error) return {err: t.eThree(r.line)};
  if (r.slots.length < 2) return {err: t.eTwo};
  if (r.slots.length > 60) return {err: t.eMany};
  return {g: {id: old?.id || 'g' + Date.now().toString(36), name: d.name.trim(), amt, cur: d.cur, start: d.start, freq: d.freq, people: r.people, slots: r.slots, paid: {}, out: {}}};
}
function summary() {
  const {g} = fromDraft();
  $('sum').hidden = !g; if (g) $('sum').textContent = T().sum(g.slots.length, money(g, Core.pot(g)), fmtDate(Core.date(g, g.slots.length - 1)));
}

$('lang').onclick = () => { S.lang = S.lang === 'ar' ? 'en' : 'ar'; sample = makeSample(); save(); render() };
$('pick').onchange = e => { S.cur = e.target.value; round = Core.current(group(), today()); save(); render() };
$('newBtn').onclick = () => openForm(null);
$('editBtn').onclick = () => openForm(group());
$('cancel').onclick = () => { S.draft = null; save(); render() };
$('form').oninput = e => {
  const k = e.target.id.slice(2);
  if (e.target.dataset.n) S.draft.names[e.target.dataset.n] = e.target.value; else if (FIELDS.includes(k)) S.draft[k] = e.target.value;
  $('err').textContent = ''; save(); summary();
};
$('form').onsubmit = e => {
  e.preventDefault();
  const {g, err} = fromDraft(); if (err) { $('err').textContent = err; return }
  const i = S.groups.findIndex(x => x.id === g.id); if (i < 0) S.groups.push(g); else S.groups[i] = g;
  S.cur = g.id; S.draft = null; round = Core.current(g, today()); const ok = save(); render(); scrollTo(0, 0); if (ok) toast(T().saved);
};
$('del').onclick = () => twice($('del'), T().delSure, () => {
  S.groups = S.groups.filter(g => g.id !== S.draft.id); S.cur = S.groups[0]?.id || ''; S.draft = null; round = Core.current(group(), today()); save(); render();
});
const go = i => { round = i; renderBook() };
$('prev').onclick = () => go(round - 1); $('next').onclick = () => go(round + 1);
$('ring').onclick = e => { const b = e.target.closest('[data-r]'); if (b) go(+b.dataset.r) };
$('people').onclick = e => {
  const b = e.target.closest('[data-p]'); if (!b) return;
  const g = group(), k = round + '|' + b.dataset.p; g.paid[k] ? delete g.paid[k] : g.paid[k] = iso(today()); changed(b.id);
};
$('outBtn').onclick = () => { const g = group(); g.out[round] ? delete g.out[round] : g.out[round] = iso(today()); changed() };
$('turns').onclick = e => {
  const b = e.target.closest('[data-m]'); if (!b) return;
  const [i, step] = b.dataset.m.split(',').map(Number), s = group().slots; [s[i], s[i + step]] = [s[i + step], s[i]]; changed((step < 0 ? 'u' : 'd') + (i + step));
};
const rand = n => { const lim = Math.floor(2 ** 32 / n) * n, a = new Uint32Array(1); do crypto.getRandomValues(a); while (a[0] >= lim); return a[0] % n };
$('drawBtn').onclick = () => twice($('drawBtn'), T().drawSure, () => { Core.draw(group(), rand); $('drawBtn').textContent = T().draw; changed(); toast(T().drew) });
$('copyBtn').onclick = () => copy(statusText(group()));
$('schedBtn').onclick = () => { const g = group(); copy(T().mSched(g.name, money(g, g.amt), money(g, Core.pot(g))) + g.slots.map((_, i) => `${i + 1}. ${Core.names(g, i, T().and)}: ${fmtDate(Core.date(g, i))}`).join('\n')) };

const backup = () => JSON.stringify({app: KEY, groups: S.groups});
$('bakBtn').onclick = () => { $('res').value = ''; $('resFile').value = ''; $('resErr').textContent = ''; $('bakSave').disabled = $('bakCopy').disabled = !S.groups.length; $('dlg').showModal() };
$('unsavedBak').onclick = () => $('bakBtn').onclick();
$('dlgX').onclick = () => $('dlg').close();
$('bakCopy').onclick = async () => { try { await navigator.clipboard.writeText(backup()); $('bakCopy').textContent = T().copied } catch { $('bakCopy').textContent = T().noCopy } setTimeout(() => { $('bakCopy').textContent = T().bakCopy }, 2500) };
$('bakSave').onclick = async () => {
  const filename = `jamiyati-${iso(today())}.json`, data = new Blob([backup()], {type: 'application/json'});
  try {
    if (window.claude?.use) { const d = await window.claude.use('downloads'); if (!d) { $('bakCopy').click(); return } await d.save({filename, data}) }
    else { const a = document.createElement('a'); a.href = URL.createObjectURL(data); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000) }
  } catch {}
};
$('resFile').onchange = async e => { const f = e.target.files[0]; if (f && f.size < 2e6) $('res').value = await f.text() };
$('resBtn').onclick = () => {
  let list = null; try { const x = JSON.parse($('res').value); if (x.app === KEY) list = x.groups.map(Core.clean) } catch {}
  if (!list?.length || list.includes(null)) { $('resErr').textContent = T().resBad; return }
  const put = () => {
    list.forEach(g => { const i = S.groups.findIndex(x => x.id === g.id); i < 0 ? S.groups.push(g) : S.groups[i] = g });
    S.cur = list[0].id; round = Core.current(group(), today()); $('resBtn').textContent = T().res; const ok = save(); render(); $('dlg').close(); if (ok) toast(T().resOk(list.length));
  };
  if (list.some(g => S.groups.some(x => x.id === g.id)) && armed?.btn !== $('resBtn')) { $('resErr').textContent = T().resSure; twice($('resBtn'), T().res, put) }
  else if (armed?.btn === $('resBtn')) twice($('resBtn'), '', put); else put();
};

function start(kept) {
  const text = stored(); let old = null; seen = text;
  try { old = JSON.parse(text) } catch { setAside(text) }
  if (old?.groups?.some?.(g => !Core.clean(g))) setAside(text);
  old = old || kept;
  if (old) S = {lang: old.lang, groups: (old.groups || []).map(Core.clean).filter(Boolean), cur: old.cur, draft: old.draft || null};
  if (!TEXT[S.lang]) S.lang = 'ar';
  if (!S.groups.some(g => g.id === S.cur)) S.cur = S.groups[0]?.id || '';
  sample = makeSample(); round = Core.current(group(), today()); render();
}
addEventListener('storage', e => { if (e.key === KEY) sync() });
addEventListener('visibilitychange', () => { if (!document.hidden) sync() });
const hot = window.claude?.hot;
hot?.snapshot?.(() => S);
hot?.ready ? hot.ready(start) : start(hot?.data);
}
