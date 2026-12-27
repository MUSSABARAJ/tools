{
const KEY = 'speak-for-me-v1';
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const blank = () => ({name:'',born:'',blood:'',all:[],other:'',con:[],meds:'',note:'',ice:'',tel:'',upd:''});
// Phone and people below are invented; the page marks this card as an example.
const EXAMPLE = {name:'Sami Haddad',born:'1968',blood:'O+',all:['penicillin','nuts'],other:'',con:['dm2','thin'],
  meds:'Metformin 1000 mg, 2x/day\nWarfarin 5 mg, 1x/day',note:'',ice:'Lina',tel:'+1 555 0142',upd:''};

let S = {ui:null, to:null, me:blank()};
let example = false, speech = null, picture = null, sureTimer = 0;

const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) } catch { return null } };
let unsaved = false;
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); unsaved = false } catch { unsaved = true } $('unsaved').hidden = !unsaved };
// Another window may have changed the card: show its version, unless someone is typing here.
function sync() {
  const x = load(); if (unsaved || !x?.me || $('form').contains(document.activeElement) || JSON.stringify(x.me) === JSON.stringify(S.me)) return;
  S.me = {...blank(), ...x.me}; render();
}
const today = () => { const d = new Date(); return [d.getFullYear(), d.getMonth()+1, d.getDate()].map(n => String(n).padStart(2,'0')).join('-') };
const at = lang => LANGS.indexOf(lang);
const t = (key, lang = S.ui) => UI[key][at(lang)];
const dir = lang => lang === 'ar' ? 'rtl' : 'ltr';
const me = () => example ? {...EXAMPLE, upd: today()} : S.me;
const date = (iso, lang) => { const [y,m,d] = iso.split('-').map(Number); return new Intl.DateTimeFormat(lang + '-u-nu-latn-ca-gregory', {dateStyle:'long'}).format(new Date(y, m-1, d)) };
const langName = (code, lang) => new Intl.DisplayNames([lang], {type:'language'}).of(code);
const isEmpty = p => !Object.entries(p).some(([k,v]) => k !== 'upd' && v.length);

/* One description of the card, used by the screen, the QR text and the picture.
   Missing answers read "Not stated", never "none", so nobody mistakes a gap for a clean history. */
function describe(lang) {
  const p = me(), ns = t('ns', lang), i = at(lang);
  const term = (list, k) => ({text: list[k][i], en: lang === 'en' ? '' : list[k][0]});
  const known = p.all.includes('nka')
    ? [{text: t('nka', lang), en: lang === 'en' ? '' : UI.nka[0]}]
    : p.all.map(k => term(ALLERGIES, k));
  const other = p.other.trim() ? [{text: p.other.trim(), en:'', raw:true}] : [];
  return {
    ns, name: p.name.trim(), born: p.born.trim(), blood: p.blood,
    none: p.all.includes('nka'),
    all: [...known, ...other],
    con: p.con.map(k => term(CONDITIONS, k)),
    meds: p.meds.split('\n').map(s => s.trim()).filter(Boolean),
    note: p.note.trim(), ice: p.ice.trim(), tel: p.tel.trim(),
    speaks: langName(S.ui, lang), upd: p.upd ? date(p.upd, lang) : ''
  };
}

function cardHTML(lang) {
  const c = describe(lang);
  const val = v => v ? `<bdi>${esc(v)}</bdi>` : `<span class="blank">${c.ns}</span>`;
  const row = (key, html, cls = '') => `<div class="${cls}"><dt>${t(key, lang)}</dt><dd>${html}</dd></div>`;
  const list = a => a.length ? `<ul>${a.map(x => `<li><bdi>${esc(x.text)}</bdi>${x.en ? `<small lang="en" dir="ltr">${x.en}</small>` : ''}</li>`).join('')}</ul>` : val('');
  const phone = c.tel ? `<a href="tel:${esc(c.tel.replace(/[^+\d]/g, ''))}" dir="ltr">${esc(c.tel)}</a>` : '';
  const contact = c.ice || phone ? [c.ice && `<bdi>${esc(c.ice)}</bdi>`, phone].filter(Boolean).join('<br>') : val('');
  return `<header><b>${t('card', lang)}</b>${lang === 'en' ? '' : `<small lang="en" dir="ltr">${UI.card[0]}</small>`}</header><dl>`
    + row('all', list(c.all), c.none && c.all.length === 1 ? 'w' : 'w a')
    + row('con', list(c.con), 'w')
    + row('meds', c.meds.length ? c.meds.map(m => `<bdi>${esc(m)}</bdi>`).join('<br>') : val(''), 'h')
    + row('ice', contact, 'h')
    + row('name', val(c.name)) + row('born', val(c.born)) + row('blood', c.blood ? `<bdi dir="ltr">${c.blood}</bdi>` : val(''))
    + row('speaks', esc(c.speaks))
    + (c.note ? row('note', val(c.note), 'w') : '')
    + `</dl>${c.upd ? `<footer>${t('upd', lang)} <bdi>${esc(c.upd)}</bdi></footer>` : ''}`;
}

function cardText(lang) {
  const c = describe(lang), L = [t('card', lang)];
  if (example) L.push(t('exOn', lang));
  const add = (key, v) => L.push(`${t(key, lang)}: ${v || c.ns}`);
  add('all', c.all.map(x => x.text).join('; '));
  add('con', c.con.map(x => x.text).join('; '));
  add('meds', c.meds.join('; '));
  add('name', c.name); add('born', c.born); add('blood', c.blood);
  add('ice', [c.ice, c.tel].filter(Boolean).join(' '));
  add('speaks', c.speaks);
  if (c.note) add('note', c.note);
  if (c.upd) L.push(`${t('upd', lang)} ${c.upd}`);
  return L.join('\n');
}

const QR_MAX = 1500; // bytes; denser codes stop scanning from a phone screen
function drawQR(canvas, text) {
  qrcode.stringToBytes = s => Array.from(new TextEncoder().encode(s));
  if (qrcode.stringToBytes(text).length > QR_MAX) return false;
  const q = qrcode(0, 'L'); q.addData(text, 'Byte'); q.make();
  const n = q.getModuleCount(), k = 6, quiet = 4;
  canvas.width = canvas.height = (n + quiet*2) * k;
  const g = canvas.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, canvas.width, canvas.height); g.fillStyle = '#000';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) g.fillRect((x+quiet)*k, (y+quiet)*k, k, k);
  return true;
}

/* Lock screen picture: the top third stays plain for the clock. Text shrinks to fit; if that is
   still not enough the picture grows taller, so no fact is ever cut off. */
function paint(lang) {
  const c = describe(lang), W = 1080, H = 2340, top = 780, bottom = 260, pad = 60, inner = W - 2*(40+pad);
  const cv = document.createElement('canvas'), g = cv.getContext('2d');
  const font = (px, w) => `${w} ${px}px 'IBM Plex Sans','IBM Plex Sans Arabic',system-ui,'PingFang SC','Microsoft YaHei','Noto Sans SC','Noto Sans CJK SC',sans-serif`;
  const iso = s => '\u2068' + s + '\u2069';
  const head = [t('card', lang)]; if (example) head.push(t('exOn', lang));
  const rows = [
    ['all', c.all, '#c4122f'], ['con', c.con], ['meds', c.meds],
    ['ice', [c.ice, c.tel].filter(Boolean)],
    [null, [`${t('name', lang)}: ${iso(c.name || c.ns)}`, `${t('born', lang)}: ${iso(c.born || c.ns)}`, `${t('blood', lang)}: ${iso(c.blood || c.ns)}`, `${t('speaks', lang)}: ${iso(c.speaks)}`]]];
  if (c.note) rows.push(['note', c.note.split('\n')]);
  if (c.upd) rows.push([null, [`${t('upd', lang)} ${iso(c.upd)}`], '#6b4a50']);
  // Each line follows its own first letter, so English and phone numbers read correctly inside an Arabic card.
  const lineDir = s => /^[^A-Za-z\u00c0-\u058f\u0600-\u06ff\u4e00-\u9fff]*[\u0600-\u06ff]/.test(s) ? 'rtl' : 'ltr';
  const pieces = s => lang === 'zh' ? s.match(/[\u2068\u2069]|[\x21-\x7e\u00c0-\u06ff]+|\s+|./gu) : s.split(/(\s+)/);
  const wrap = s => {
    const out = []; let line = '';
    for (let w of pieces(s)) {
      if (g.measureText(line + w).width > inner && line.trim()) { out.push(line); line = '' }
      while (g.measureText(w).width > inner) { let n = w.length - 1; while (n > 1 && g.measureText(w.slice(0, n)).width > inner) n--; out.push(w.slice(0, n)); w = w.slice(n) }
      line += line ? w : w.trimStart();
    }
    if (line.trim()) out.push(line);
    return out;
  };
  const layout = k => {
    const L = []; let y = pad;
    const put = (s, px, w, col, gap) => { g.font = font(px*k, w); for (const l of wrap(s)) { y += px*k*1.36; L.push([l, y, px*k, w, col]) } y += gap*k };
    head.forEach(h => put(h, 46, 700, '#1f0d11', 10)); y += 12*k;
    for (const [key, vals, col] of rows) {
      if (key) put(t(key, lang), 32, 400, '#6b4a50', 0);
      const small = !key;
      const color = vals.length ? col || '#1f0d11' : '#6b4a50';
      (vals.length ? vals : [c.ns]).forEach(v => {
        put(v.text || v, small ? 34 : 43, small ? 400 : 700, color, v.en ? 0 : 4);
        if (v.en) put(v.en, 29, 400, color, 8);
      });
      y += 20*k;
    }
    return {L, h: y + pad - 20*k};
  };
  let k = 1, box = layout(k);
  while (box.h > H - top - bottom && k > .62) box = layout(k -= .04);
  cv.width = W; cv.height = Math.max(H, Math.ceil(top + box.h + bottom));
  g.fillStyle = '#c4122f'; g.fillRect(0, 0, W, cv.height);
  g.fillStyle = '#fff'; g.beginPath(); g.roundRect(40, top, W - 80, box.h, 36); g.fill();
  g.textAlign = dir(lang) === 'rtl' ? 'right' : 'left'; g.textBaseline = 'alphabetic';
  const x = dir(lang) === 'rtl' ? W - 40 - pad : 40 + pad;
  for (const [s, y, px, w, col] of box.L) { g.font = font(px, w); g.fillStyle = col; g.direction = lineDir(s); g.fillText(s, x, top + y - px*.28) }
  return cv;
}

function render() {
  const u = S.ui;
  document.documentElement.lang = u; document.documentElement.dir = dir(u);
  document.querySelectorAll('[data-t]').forEach(e => { e.textContent = t(e.dataset.t) });
  $('uiLang').value = u; $('toLang').value = S.to;
  $('phr').innerHTML = PHRASES.map((p, i) => `<button type="button" data-i="${i}">${p[at(u)]}</button>`).join('');
  const chips = (list, on) => Object.entries(list).map(([k, v]) => `<button type="button" id="c_${k}" data-c="${k}" aria-pressed="${on.includes(k)}">${v[at(u)]}</button>`).join('');
  $('allergies').innerHTML = chips({nka: UI.nka, ...ALLERGIES}, S.me.all);
  $('conditions').innerHTML = chips(CONDITIONS, S.me.con);
  document.querySelectorAll('[data-k]').forEach(e => { if (e.value !== S.me[e.dataset.k]) e.value = S.me[e.dataset.k] });
  renderCard();
}
function renderCard() {
  $('card').lang = S.to; $('card').dir = dir(S.to); $('card').innerHTML = cardHTML(S.to);
  $('exTag').hidden = !example;
  $('exBtn').textContent = t(example ? 'exOff' : 'ex'); $('exBtn').hidden = !example && !isEmpty(S.me);
  $('mine').hidden = example; $('fillBtn').hidden = example;
}
function changed() { S.me.upd = isEmpty(S.me) ? '' : today(); save(); renderCard() }

function open(html, say) {
  $('view').innerHTML = html; $('msg').textContent = '';
  speech = say; $('sayBtn').hidden = !say;
  if (!$('dlg').open) $('dlg').showModal();
  $('dlg').scrollTop = 0;
}
function speak() {
  const synth = window.speechSynthesis, want = VOICES[at(S.to)];
  const voices = synth ? synth.getVoices() : [];
  const voice = voices.find(v => v.lang.replace('_', '-') === want) || voices.find(v => v.lang.slice(0, 2) === S.to);
  if (!synth || !voice) { $('msg').textContent = t('novoice'); return }
  $('msg').textContent = ''; synth.cancel();
  const a = new SpeechSynthesisUtterance(speech); a.voice = voice; a.lang = voice.lang; a.rate = .9;
  a.onerror = e => { if (!/interrupted|canceled/.test(e.error)) $('msg').textContent = t('novoice') };
  synth.speak(a);
}

$('uiLang').innerHTML = $('toLang').innerHTML = LANGS.map((l, i) => `<option value="${l}">${LANG_NAMES[i]}</option>`).join('');
$('f_blood').innerHTML = '<option value=""></option>' + ['O+','O-','A+','A-','B+','B-','AB+','AB-'].map(b => `<option>${b}</option>`).join('');

$('uiLang').onchange = e => { S.ui = e.target.value; save(); render() };
$('toLang').onchange = e => { S.to = e.target.value; save(); renderCard() };
$('exBtn').onclick = () => { example = !example; renderCard() };
$('fillBtn').onclick = () => { $('mine').scrollIntoView(); $('f_name').focus({preventScroll: true}) };
$('form').onsubmit = e => e.preventDefault();
$('form').oninput = e => { const k = e.target.dataset.k; if (k) { S.me[k] = e.target.value; changed() } };
$('form').onclick = e => {
  const b = e.target.closest('[data-c]'); if (!b) return;
  const k = b.dataset.c, key = b.parentNode.id === 'allergies' ? 'all' : 'con', had = S.me[key].includes(k);
  let next = had ? S.me[key].filter(x => x !== k) : [...S.me[key], k];
  if (key === 'all' && !had) next = k === 'nka' ? ['nka'] : next.filter(x => x !== 'nka');
  S.me[key] = next;
  b.parentNode.querySelectorAll('[data-c]').forEach(c => c.setAttribute('aria-pressed', next.includes(c.dataset.c)));
  changed();
};
$('phr').onclick = e => {
  const b = e.target.closest('[data-i]'); if (!b) return;
  const p = PHRASES[b.dataset.i], text = p[at(S.to)];
  open(`<p class="say" lang="${S.to}" dir="${dir(S.to)}">${text}</p>${S.to === S.ui ? '' : `<p class="orig">${p[at(S.ui)]}</p>`}`, text);
};
$('showBtn').onclick = () => {
  open(`${example ? `<span class="tag" style="align-self:start;margin:0">${t('exOn', S.to)}</span>` : ''}<article class="card" lang="${S.to}" dir="${dir(S.to)}">${cardHTML(S.to)}</article><div class="qr" lang="${S.to}" dir="${dir(S.to)}"><canvas id="qr"></canvas><span id="qrT"></span></div>`, null);
  const ok = drawQR($('qr'), cardText(S.to));
  $('qr').hidden = !ok; $('qrT').textContent = ok ? t('qr', S.to) : t('big');
};
$('imgBtn').onclick = async () => {
  open('', null);
  if (document.fonts) await Promise.race([Promise.all([400, 700].flatMap(w => ["'IBM Plex Sans'", "'IBM Plex Sans Arabic'"].map(f => document.fonts.load(`${w} 40px ${f}`, 'Aбع')))).catch(() => {}), new Promise(r => setTimeout(r, 2500))]);
  const cv = paint(S.to);
  picture = await new Promise(r => cv.toBlob(r, 'image/png'));
  open(`<div class="pic"><img alt="${esc(t('img'))}" src="${cv.toDataURL('image/png')}"><button id="saveBtn">${t('save')}</button><p>${t('saveHint')}</p></div>`, null);
};
$('view').onclick = async e => {
  if (e.target.id !== 'saveBtn') return;
  const filename = 'emergency-card.png';
  try {
    if (window.claude?.use) {
      const d = await window.claude.use('downloads'); if (!d) return;
      await d.save({filename, data: picture});
    } else {
      const a = document.createElement('a'); a.href = URL.createObjectURL(picture); a.download = filename; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 9000);
    }
    $('msg').textContent = t('saved');
  } catch {}
};
$('sayBtn').onclick = speak;
$('closeBtn').onclick = () => $('dlg').close();
$('dlg').onclose = () => { window.speechSynthesis?.cancel(); $('view').innerHTML = ''; picture = null };
$('clearBtn').onclick = () => {
  const b = $('clearBtn');
  if (!sureTimer) { b.textContent = t('sure'); sureTimer = setTimeout(() => { sureTimer = 0; b.textContent = t('clear') }, 4000); return }
  clearTimeout(sureTimer); sureTimer = 0; example = false; S.me = blank(); save(); render();
};

function start(kept) {
  const old = kept?.me ? kept : load();
  if (old?.me) S = {ui: old.ui, to: old.to, me: {...blank(), ...old.me}};
  if (!LANGS.includes(S.ui)) S.ui = (navigator.languages || []).map(l => l.slice(0, 2)).find(l => LANGS.includes(l)) || 'en';
  if (!LANGS.includes(S.to)) S.to = S.ui === 'en' ? 'es' : 'en';
  S.me.all = S.me.all.filter(k => k === 'nka' || ALLERGIES[k]); S.me.con = S.me.con.filter(k => CONDITIONS[k]);
  render(); window.speechSynthesis?.getVoices();
}
addEventListener('storage', e => { if (e.key === KEY) sync() });
addEventListener('visibilitychange', () => { if (!document.hidden) sync() });
const hot = window.claude?.hot;
hot?.snapshot?.(() => S);
hot?.ready ? hot.ready(start) : start(hot?.data);
}
