{
const $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const LANG = 'odd-numbers-lang';   // the language is the only thing this page remembers
let S = {lang: 'ar', text: '', limit: '', cols: null, mine: false, file: ''}, result = null, data = null, timer = 0, open = {};
const T = () => TEXT[S.lang];
const num = v => new Intl.NumberFormat('en', {maximumFractionDigits: 3}).format(v), money = v => `<bdi dir="ltr">${num(v)}</bdi>`;

// Invented payments with four planted problems, the same every time
function example() {
  let seed = 20261; const r = () => (seed = seed * 16807 % 2147483647) / 2147483647, ar = S.lang === 'ar';
  const who = ar ? ['مكتبة الندى', 'كهرباء الحي', 'مطبعة السنديان', 'نقليات الريم', 'صيانة البرج', 'تموين الساحة', 'شبكات المدار', 'قرطاسية المرج'] : ['Nada Books', 'Hay Electric', 'Oak Print', 'Reem Transport', 'Tower Repairs', 'Square Supplies', 'Orbit Networks', 'Meadow Paper'];
  const size = [60, 180, 240, 420, 700, 130, 900, 45], rows = [];
  for (let i = 0; i < 230; i++) { const k = Math.floor(r() * 8), z = Math.sqrt(-2 * Math.log(r())) * Math.cos(6.2832 * r()); rows.push([i, k, Math.max(3, size[k] * Math.exp(z * .75))]) }
  for (let i = 0; i < 15; i++) { rows[20 + i * 13][1] = 4; rows[20 + i * 13][2] = 455 + r() * 44 }   // just under 500
  rows[88][1] = 1; rows[88][2] = 4127.5; rows[141][1] = 5; rows[141][2] = 318.4; rows[144][1] = 5; rows[144][2] = 318.4;
  const day = i => { const d = new Date(Date.UTC(2026, 0, 4 + Math.floor(i * 1.3))); return d.toISOString().slice(0, 10) };
  return [[T().date, T().doc, T().who, T().amount].join('\t')].concat(rows.filter((_, i) => i !== 173).map(([i, k, v]) => [day(i), 2001 + i, who[k], v.toFixed(2)].join('\t'))).join('\n');
}

function work() {
  const text = S.mine ? S.text : example(), limit = S.mine ? Core.amount(S.limit || '') : 500;
  data = text.trim() ? Core.read(text, S.mine ? S.cols : null) : null; result = data?.items.length ? Core.check(data, limit) : null;
}
function render() {
  const t = T(); document.documentElement.lang = S.lang; document.documentElement.dir = S.lang === 'ar' ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-t]').forEach(e => { e.textContent = t[e.dataset.t] });
  if (!S.mine) { $('text').value = example(); $('limit').value = '500' }
  $('exTag').hidden = S.mine; $('exBtn').hidden = !S.mine; $('fileName').textContent = S.file; $('fileName').hidden = !S.file;
  show();
}
function show() {
  work(); const t = T();
  $('cols').hidden = !data || data.width < 2;
  if (data) for (const [id, k] of [['cAmount', 'amount'], ['cWho', 'who'], ['cDate', 'date'], ['cDoc', 'doc']])
    $(id).innerHTML = (k === 'amount' ? '' : `<option value="-1">${t.noCol}</option>`) + Array.from({length: data.width}, (_, i) => `<option value="${i}" ${data.cols[k] === i ? 'selected' : ''}>${esc(data.head?.[i] || t.col(i + 1))}</option>`).join('');
  const has = !!result; $('out').hidden = $('chart').hidden = !has; $('empty').hidden = has || !S.text.trim() && S.mine;
  $('verdict').hidden = !has; if (!has) return;
  const looks = result.checks.filter(c => c.state === 'look');
  $('vT').textContent = looks.length ? t.verdict(looks.length) : t.clean; $('vS').textContent = looks.length ? t.lookS : t.cleanS;
  $('readT').innerHTML = t.read(num(result.n), money(result.sum));
  $('skipT').hidden = !data.skipped.length; $('skipT').textContent = t.skipped(data.skipped.length, data.skipped.slice(0, 8).join(', ') + (data.skipped.length > 8 ? ` ${t.more}` : ''));
  const d = result.checks.find(c => c.id === 'digits'), max = Math.max(...d.bars.map(b => Math.max(b.share, b.want))), pc = v => Math.round(v * 1000) / 10;
  $('bars').innerHTML = d.bars.map(b => `<div role="img" aria-label="${t.bar(b.d, pc(b.share), pc(b.want))}" title="${t.bar(b.d, pc(b.share), pc(b.want))}"><span class="pct">${Math.round(b.share * 100)}%</span><i class="${d.state === 'look' && b.d === d.top ? 'hot' : ''}" style="height:${b.share / max * 100}%"></i><u style="bottom:${b.want / max * 100}%"></u></div>`).join('');
  $('nums').innerHTML = d.bars.map(b => `<b>${b.d}</b>`).join('');
  const rank = {look: 0, fine: 1, cant: 2};
  $('list').innerHTML = result.checks.slice().sort((a, b) => rank[a.state] - rank[b.state]).map(card).join('');
  const reps = result.repeats, top = reps.top.map(x => `${money(x.v)} (${x.n}×)`).join(S.lang === 'ar' ? '، ' : ', ');
  $('also').innerHTML = [top && t.rep(top), reps.round && t.rnd(num(reps.round), pc(reps.round / result.n))].filter(Boolean).join(' ');
  $('acts').hidden = !looks.length;
}
function card(c) {
  const t = T(), why = c.state === 'cant' ? (typeof t.why[c.id] === 'object' ? t.why[c.id][c.why] : t.why[c.why]) : '';
  const text = c.state === 'look' ? t.found[c.id](c, num) : c.state === 'fine' ? t.ok[c.id] : why;
  const some = open[c.id] ? c.items : c.items.slice(0, 8), k = data.cols;
  const show = c.state === 'look' && c.items.length;
  return `<section class="check ${c.state}"><header><h2>${t.name[c.id]}</h2><em>${t[c.state]}</em></header><p>${esc(text)}</p>${show ? `<div class="scroll"><table><thead><tr><th>${t.line}</th>${k.who >= 0 ? `<th>${t.who}</th>` : ''}${k.doc >= 0 ? `<th>${t.doc}</th>` : ''}${k.date >= 0 ? `<th>${t.date}</th>` : ''}<th>${t.amount}</th></tr></thead><tbody>${some.map(x => `<tr><td>${x.line}</td>${k.who >= 0 ? `<td><bdi>${esc(x.who)}</bdi></td>` : ''}${k.doc >= 0 ? `<td><bdi>${esc(x.doc)}</bdi></td>` : ''}${k.date >= 0 ? `<td><bdi>${esc(x.date)}</bdi></td>` : ''}<td><b>${money(x.v)}</b></td></tr>`).join('')}</tbody></table></div>${c.items.length > some.length ? `<button type="button" data-all="${c.id}">${t.all(c.items.length)}</button>` : ''}` : ''}</section>`;
}

// One line per flagged payment, plus the missing numbers
function report() {
  const t = T(), rows = [[t.check, t.line, t.who, t.doc, t.date, t.amount]];
  result.checks.filter(c => c.state === 'look').forEach(c => {
    c.items.forEach(x => rows.push([t.name[c.id], x.line, x.who, x.doc, x.date, x.v]));
    (c.missing || []).forEach(n => rows.push([t.name.gaps, '', '', n, '', '']));
  });
  return rows;
}
// Text that starts like a formula gets a quote in front, so a spreadsheet shows it instead of running it
const safe = v => typeof v === 'string' && /^[=+\-@\t\r]/.test(v) ? "'" + v : String(v);
let toastTimer = 0;
function toast(s) { $('toast').textContent = s; $('toast').hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { $('toast').hidden = true }, 2600) }

function input() { S.mine = true; S.text = $('text').value; S.limit = $('limit').value; $('exTag').hidden = true; $('exBtn').hidden = false; open = {}; clearTimeout(timer); timer = setTimeout(show, 250) }
$('text').oninput = () => { S.cols = null; S.file = ''; $('fileName').hidden = true; input() };
$('limit').oninput = () => { if (!S.mine) S.text = $('text').value; const text = S.text; input(); S.text = text };
$('lang').onclick = () => { S.lang = S.lang === 'ar' ? 'en' : 'ar'; try { localStorage.setItem(LANG, S.lang) } catch {} render() };
$('clear').onclick = () => { S = {...S, text: '', limit: '', cols: null, mine: true, file: ''}; $('text').value = $('limit').value = ''; render(); $('text').focus() };
$('exBtn').onclick = () => { S = {...S, text: '', limit: '', cols: null, mine: false, file: ''}; open = {}; render() };
$('pick').onclick = () => $('file').click();
$('file').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  const b = new Uint8Array(await f.arrayBuffer());
  if (b[0] === 0x50 && b[1] === 0x4b || b[0] === 0xd0 && b[1] === 0xcf) { toast(T().badFile); return }
  let text; // Excel in Arabic often saves CSV in the older Windows encoding
  if (b[0] === 0xff && b[1] === 0xfe) text = new TextDecoder('utf-16le').decode(b); else try { text = new TextDecoder('utf-8', {fatal: true}).decode(b) } catch { text = new TextDecoder('windows-1256').decode(b) }
  S = {...S, text, limit: S.mine ? $('limit').value : '', cols: null, mine: true, file: f.name}; open = {};
  $('text').value = text.length < 2e5 ? text : ''; $('limit').value = S.limit; render();   // long files are used but not drawn in the box
};
$('cols').onchange = () => { if (!S.mine) { S.text = $('text').value; S.limit = $('limit').value; S.mine = true } S.cols = {amount: +$('cAmount').value, who: +$('cWho').value, date: +$('cDate').value, doc: +$('cDoc').value}; open = {}; render() };
$('list').onclick = e => { const b = e.target.closest('[data-all]'); if (b) { open[b.dataset.all] = 1; show() } };
$('copyBtn').onclick = async () => { try { await navigator.clipboard.writeText(report().map(r => r.map(v => safe(v).replace(/[\t\n]/g, ' ')).join('\t')).join('\n')); toast(T().copied) } catch { toast(T().noCopy) } };
$('saveBtn').onclick = async () => {
  const csv = '\ufeff' + report().map(r => r.map(v => `"${safe(v).replace(/"/g, '""')}"`).join(',')).join('\r\n'), blob = new Blob([csv], {type: 'text/csv'}), filename = 'findings.csv';
  try {
    if (window.claude?.use) { const d = await window.claude.use('downloads'); if (!d) { $('copyBtn').click(); return } await d.save({filename, data: blob}) }
    else { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000) }
  } catch {}
};
function start(kept) {
  let l = null; try { l = localStorage.getItem(LANG) } catch {}
  if (kept?.lang) S = {...S, ...kept}; else if (TEXT[l]) S.lang = l;
  if (S.mine) { $('text').value = S.text; $('limit').value = S.limit } render();
}
const hot = window.claude?.hot; hot?.snapshot?.(() => S);
hot?.ready ? hot.ready(start) : start(hot?.data);
}
