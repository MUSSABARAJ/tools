{ const el = $('v-safety'), C = 64, M = 30, VW = SAFE.W * C + 2 * M, VH = SAFE.H * C + 2 * M;
const L = {S:'الصالون', L:'غرفة القعدة', B:'غرفة نوم 1', C:'غرفة نوم 2', K:'المطبخ', T:'الحمّام', M:'الممر', A:'الغرفة'};
const PRE = {
  one:{t:'غرفة وصالون', g:false, rows:['BBSSS', 'BBSSS', 'KKSST', '.....', '.....', '.....'], open:{'1|2':'door', '11|12':'door', '13|14':'door', '4E':'door', '0N':'win', '2N':'win', '10S':'win'}, who:[['أنا', 'B', false], ['الأولاد', 'S', true]]},
  flat:{t:'شقة', g:false, rows:['SSSKK', 'SSSKK', 'MMMMM', 'BBCCT', 'BBCCT', '.....'], open:{'6|11':'door', '8|13':'door', '11|16':'door', '12|17':'door', '14|19':'door', '10W':'door', '1N':'win', '4N':'win', '20S':'win', '22S':'win'}, who:[['أنا', 'B', false], ['الأولاد', 'C', true]]},
  house:{t:'بيت أرضي', g:true, rows:['SSSKK', 'SSSKK', 'LLMTT', 'LLMCC', 'BBMCC', 'BB...'], open:{'7|12':'door', '7|8':'door', '11|12':'door', '12|13':'door', '17|18':'door', '21|22':'door', '1N':'door', '4E':'door', '25S':'win'}, who:[['أنا', 'B', false], ['الأولاد', 'C', true]]},
  empty:{t:'أرسم من الصفر', g:false, rows:Array(6).fill('.....'), open:{}, who:[['أنا', '', false]]}
};
const make = k => { const p = PRE[k], cells = p.rows.join('').split('').map(c => c === '.' ? '' : c), names = {}; cells.forEach(c => { if (c) names[c] = L[c] }); if (k === 'empty') names.A = L.A;
  return {cells, names, open:{...p.open}, ground:p.g, people:p.who.map(([name, room, help]) => ({name, room, help})), sample:k !== 'empty'} };
const H = () => S.safe.home; if (!H()) S.safe.home = make('flat');
let mode = 'fire', burn = '', brush = '', t0 = 0, tick, out = {};
const COL = ['#ffd9a0', '#bfe0f5', '#d7e8b4', '#f3c6c0', '#dccdf0', '#c9e9e0', '#f2e3b3', '#d5d9dd', '#ffd0e0', '#c8d3f5'];
const colour = r => COL[Object.keys(H().names).indexOf(r) % COL.length];
const cx = i => M + (i % SAFE.W + .5) * C, cy = i => M + ((i / SAFE.W | 0) + .5) * C;
const wall = (i, d) => { const x = cx(i), y = cy(i), [a, b] = SAFE.DIR[d], h = C / 2; return {x:x + a * h, y:y + b * h, x1:x + a * h - Math.abs(b) * h, y1:y + b * h - Math.abs(a) * h, x2:x + a * h + Math.abs(b) * h, y2:y + b * h + Math.abs(a) * h, a, b} };
// اسم الغرفة بنص أعرض صف فيها، وبخط بيوسع
const tag = r => { const c = H().cells, s = SAFE.spot(H(), r), y = s / SAFE.W | 0; let a = s, b = s; while (a % SAFE.W && c[a - 1] === r) a--; while (b % SAFE.W < SAFE.W - 1 && c[b + 1] === r) b++; const w = (b - a + 1) * C - 8, t = H().names[r]; return {x:(cx(a) + cx(b)) / 2, y:M + (y + .5) * C, z:Math.max(9, Math.min(15, w / (t.length * .58))), t} };
const shrink = (w, k) => [w.x + (w.x1 - w.x) * k, w.y + (w.y1 - w.y) * k, w.x + (w.x2 - w.x) * k, w.y + (w.y2 - w.y) * k];
function shape(route) { const e = route.exit, w = wall(e.i, e.d); return [...route.cells.map(i => [cx(i), cy(i)]), [w.x + w.a * 20, w.y + w.b * 20]] }
const routes = () => { const h = H(), seen = new Set(); return h.people.filter(p => p.room && !seen.has(p.room) && seen.add(p.room)).map(p => ({room:p.room, r:SAFE.path(h, p.room, burn)})) };
function svg() {
  const h = H(), edges = SAFE.edges(h); const deep = mode === 'draw' ? SAFE.H : Math.max(2, ...h.cells.map((r, i) => r ? (i / SAFE.W | 0) + 1 : 0)); let s = `<svg id="plan" viewBox="0 0 ${VW} ${deep * C + 2 * M}" role="group" aria-label="خريطة البيت">`;
  h.cells.forEach((r, i) => { const x = cx(i) - C / 2, y = cy(i) - C / 2, act = mode === 'draw' || mode === 'fire' && r;
    s += `<rect x="${x}" y="${y}" width="${C + .5}" height="${C + .5}" fill="${r ? r === burn ? '#ff6a3d' : colour(r) : 'transparent'}" ${mode === 'draw' && !r ? 'stroke="#7d8b94" stroke-dasharray="4 5"' : ''} ${act ? `role="button" tabindex="0" id="c${i}" data-cell="${i}" aria-label="${esc(r ? h.names[r] : 'مربع فاضي')}"` : ''}/>` });
  for (const e of edges) { const w = wall(e.i, e.d), o = h.open[e.k];
    s += `<path d="M${w.x1} ${w.y1}L${w.x2} ${w.y2}" stroke="#17303f" stroke-width="5" stroke-linecap="square" pointer-events="none"/>`;
    if (o) { const [a, b, c, d] = shrink(w, .55); s += o === 'win' ? `<path d="M${a} ${b}L${c} ${d}" stroke="#fff" stroke-width="7"/><path d="M${a} ${b}L${c} ${d}" stroke="#2f8fc4" stroke-width="3"/>` : `<path d="M${a} ${b}L${c} ${d}" stroke="${e.ext ? '#2c9a4b' : '#fff'}" stroke-width="${e.ext ? 9 : 7}"/>` } }
  if (mode === 'fire') for (const {r} of routes()) if (r) s += `<polyline class="way" points="${shape(r).map(p => p.join()).join(' ')}" fill="none" stroke="#0a5a26" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="1 10"/>`;
  for (const r of SAFE.rooms(h)) { const i = SAFE.spot(h, r), who = h.people.filter(p => p.room === r); who.forEach((p, k) => { const x = cx(i) + (k - (who.length - 1) / 2) * 20, lost = !SAFE.path(h, r, burn); s += `<circle cx="${x}" cy="${cy(i) + 9}" r="10" fill="${lost ? '#a8200d' : '#123a5a'}" stroke="#fff" stroke-width="2"/><text x="${x}" y="${cy(i) + 13.5}" text-anchor="middle" font-size="12" font-weight="600" fill="#fff">${esc([...p.name.trim()][0] || '؟')}</text>` }) }
  for (const r of SAFE.rooms(h)) { const t = tag(r), who = h.people.some(p => p.room === r); s += `<text x="${t.x}" y="${t.y - (who ? 13 : -5)}" text-anchor="middle" font-size="${t.z.toFixed(1)}" font-weight="600" fill="#17191a" stroke="${r === burn ? '#ff6a3d' : colour(r)}" stroke-width="4" paint-order="stroke">${esc(t.t)}</text>` }
  if (mode === 'doors') for (const e of edges) { const w = wall(e.i, e.d), o = h.open[e.k], n = e.ext ? h.names[h.cells[e.i]] + ' على برا' : h.names[h.cells[e.i]] + ' و' + h.names[h.cells[e.j]];
    s += `<g role="button" tabindex="0" id="e${e.k.replace('|', '-')}" data-edge="${e.k}" data-ext="${e.ext ? 1 : ''}" aria-label="${esc((o === 'win' ? 'شباك' : o ? 'باب' : 'حيط') + ' بين ' + n)}"><circle cx="${w.x}" cy="${w.y}" r="23" fill="transparent"/><circle cx="${w.x}" cy="${w.y}" r="10" fill="${o === 'win' ? '#2f8fc4' : o ? '#2c9a4b' : '#fff'}" stroke="#17303f" stroke-width="2"/></g>` }
  return s + '</svg>';
}
const trapped = 'سكّر باب الغرفة، سدّ تحته بشرشف أو منشفة، روح عالشباك ولوّح ونادي، واتصل على ';
const via = r => { const h = H(), seq = []; r.cells.forEach(i => { if (seq.at(-1) !== h.cells[i]) seq.push(h.cells[i]) }); const a = seq.slice(1).map(x => h.names[x]); return (a.length ? 'من ' + a.join('، بعدين ') + '، وبعدين ' : 'مباشرة ') + (r.how === 'win' ? 'من الشباك لبرا' : 'من الباب لبرا') };
function verdict() {
  const h = H(), num = S.safe.num || '911', ps = h.people.filter(p => p.room); if (!SAFE.rooms(h).length) return ['ارسم بيتك مربع مربع', 'اختار غرفة، والمس المربعات اللي هي فيها.'];
  if (!SAFE.exits(h).length) return ['ما في باب لبرا بعد', 'افتح "الأبواب والمخارج" والمس الحيط اللي فيه باب البيت.'];
  if (!ps.length) return ['مين بينام وين؟', 'اختار لكل واحد غرفته تحت الخريطة.'];
  if (burn) { const lost = ps.filter(p => !SAFE.path(h, p.room, burn)); return lost.length ? ['إذا ولّع ' + esc(h.names[burn]) + '، في ناس بتنحبس', 'بينحبس: ' + lost.map(p => esc(p.name || 'شخص')).join(' و') + '. ' + trapped + esc(num) + '.'] : ['إذا ولّع ' + esc(h.names[burn]) + '، في طريق للكل عالخريطة', 'الكل بيطلع لنقطة اللقاء، وما حدا بيرجع لجوا. إذا الطريق فيه دخان، دوّروا على غيره.'] }
  const no = ps.filter(p => !SAFE.path(h, p.room)); if (no.length) return ['في حدا ما إله طريق خروج', no.map(p => esc(p.name || 'شخص')).join(' و') + ': تأكد إنه كل غرفة إلها باب عالخريطة.'];
  const c = SAFE.choke(h); if (c?.who.length) return ['أخطر مكان: ' + esc(h.names[c.room]), 'إذا ولّع، بيسكّر الطريق على ' + c.who.map(p => esc(p.name || 'شخص')).join(' و') + '. ' + tip()];
  return ps.every(p => SAFE.two(h, p.room)) ? ['لكل واحد طريقين عالخريطة', 'ممتاز. ضل تتمرّنوا عليهم مرتين بالسنة.'] : ['في مخرج واحد بس', 'إذا تسكّر المخرج نفسه، ما في بديل. ' + tip()] }
function tip() { const h = H(), a = SAFE.advise(h); return a ? 'أكثر إشي بيفيد: شباك نجاة بيفتح من جوا في ' + esc(h.names[a.room]) + '.' : 'ركّبوا جهاز إنذار دخان، وناموا والأبواب مسكّرة.' }
function people() { const h = H(); return h.people.filter(p => p.room).map(p => { const r = SAFE.path(h, p.room, burn), cut = burn ? [] : SAFE.cuts(h, p.room), n = `<b>${esc(p.name || 'شخص')}</b>`;
  return `<div class="out">${n} <span class="${r ? 'good' : 'bad'}">${r ? 'بيطلع' : 'ما في طريق'}</span><div>${r ? esc(via(r)) : trapped + esc(S.safe.num || '911')}</div>${r && !burn ? `<div class="dim">${SAFE.two(h, p.room) ? 'عنده طريقين مستقلين.' : cut.length ? 'بينقطع طريقه إذا ولّع: ' + cut.map(x => esc(h.names[x])).join('، ') : 'مخرج واحد بس، بدون بديل.'}</div>` : ''}</div>` }).join('')
  + SAFE.helpers(h, burn).map(x => `<div class="out">${x.ok ? `<b>${esc(x.by.name || 'شخص')}</b> بيساعد <b>${esc(x.need.name || 'شخص')}</b>` : `<span class="bad">ما حدا بيقدر يوصل لـ${esc(x.need.name || 'شخص')}</span><div>بلّغ الدفاع المدني فورا عن مكانه بالزبط.</div>`}</div>`).join('') }
const CHECK = [['hose', 'فحصت خرطوم الغاز والوصلات والمنظّم'], ['air', 'بنهوّي البيت كل يوم، والصوبة ما بتشتغل وإحنا نايمين'], ['fuel', 'ما بنعبّي صوبة الكاز وهي شغالة، ولا جوا البيت'], ['coal', 'ما بنشعل فحم ولا مولّد كهربا جوا البيت أبدا'], ['smoke', 'في جهاز إنذار دخان، وفحصت بطاريته'], ['co', 'في جهاز كشف أول أكسيد الكربون قريب من غرف النوم'], ['bars', 'حماية الشبابيك بتنفتح من جوا'], ['clear', 'الطريق للباب فاضي، والمفتاح مكانه معروف']];
const clock = ms => { const s = ms / 1000; return Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0') };
function top() { const [a, b] = verdict(); $('s-h').innerHTML = a; $('s-p').innerHTML = b }
function render() {
  const h = H(), s = S.safe, n = Math.max(1, h.people.length), rs = Object.keys(h.names);
  put(el, `<section class="hero"><div class="in" aria-live="polite"><h1 id="s-h"></h1><p id="s-p"></p></div></section>
  <div class="in cols" style="padding-bottom:0"><div>
    ${seg('s-mode', mode, [['fire', 'جرّب حريق'], ['draw', 'الغرف'], ['doors', 'الأبواب']], 'وضع الخريطة')}
    <p style="margin:12px 0">${mode === 'fire' ? burn ? 'المس الغرفة مرة ثانية لتطفي الحريق.' : 'المس أي غرفة وشوف شو بيصير إذا ولّعت.' : mode === 'draw' ? 'اختار غرفة، وبعدين المس مربعاتها.' : 'المس الدوائر: بين غرفتين باب أو حيط، وعالحد لبرا باب أخضر أو شباك أزرق.'}</p>
    ${mode === 'draw' ? `<div class="chips" style="margin-bottom:12px">${rs.map(r => `<button type="button" class="chip" id="r-${r}" data-brush="${r}" aria-pressed="${brush === r}">${esc(h.names[r])}</button>`).join('')}<button type="button" class="chip" id="r-new" data-brush="+">+ غرفة</button><button type="button" class="chip" id="r-x" data-brush="x" aria-pressed="${brush === 'x'}">امسح</button></div>${h.names[brush] ? `<input type="text" id="r-name" maxlength="16" aria-label="اسم الغرفة" value="${esc(h.names[brush])}" style="margin-bottom:12px">` : ''}` : ''}
    ${svg()}
    <div class="row" style="margin-top:8px"><span>الشبابيك قريبة من الأرض وبينطلع منها بأمان</span><span class="hit">${sw('s-ground', h.ground, 'الشبابيك مخرج آمن')}</span></div>
    <details id="d-pre"><summary>ابدأ من شكل جاهز</summary><div class="fold chips">${Object.entries(PRE).map(([k, p]) => `<button type="button" class="chip" data-pre="${k}" id="pre-${k}">${p.t}</button>`).join('')}</div></details>
  </div><div>
    <section class="block"><h2>مين بالبيت</h2>${h.sample ? '<p class="dim">هذا مثال. غيّره لبيتك وعيلتك.</p>' : ''}
      ${h.people.map((p, i) => `<div class="per"><input type="text" id="w-${i}" data-name="${i}" maxlength="18" placeholder="الاسم" aria-label="الاسم" value="${esc(p.name)}"><select id="wr-${i}" data-room="${i}" aria-label="بينام وين"><option value="">بينام وين؟</option>${SAFE.rooms(h).map(r => `<option value="${r}" ${p.room === r ? 'selected' : ''}>${esc(h.names[r])}</option>`).join('')}</select><button type="button" class="x" data-del="${i}" aria-label="شيل ${esc(p.name)}">×</button><label>بده حدا يساعده يطلع ${sw('wh-' + i, p.help, 'بده مساعدة')}</label></div>`).join('')}
      <div class="btns"><button type="button" class="btn alt" id="addP">+ ضيف شخص</button></div></section>
    <section class="block"><h2>${burn ? 'وقت الحريق' : 'طريق كل واحد'}</h2><div id="s-out">${people()}</div></section></div></div>
  <div class="in cols"><div>
    <section class="block"><h2>الاتفاق</h2><p class="dim">عبّوها سوا. الفاضي بيطلع فاضي عالورقة.</p>
      <label>نقطة اللقاء برا البيت<input type="text" id="s-meet" data-f="meet" maxlength="60" value="${esc(s.meet)}" placeholder="مثلا: عند الشجرة مقابل الباب"></label><div style="height:12px"></div>
      <label>رقم الطوارئ (911 بالأردن)<input type="tel" id="s-num" data-f="num" maxlength="12" value="${esc(s.num)}"></label><div style="height:12px"></div>
      <label>جار أو قريب نتصل فيه<input type="text" id="s-near" data-f="near" maxlength="60" value="${esc(s.near)}" placeholder="الاسم والرقم"></label>
      <div class="btns"><button type="button" class="btn" id="poster">صورة للثلاجة</button></div></section>
    <section class="block"><h2>تمرين الخروج</h2><p>اضغط ابدأ وانتو بأماكن نومكم. كل ما حدا يوصل نقطة اللقاء، المس اسمه.</p><div class="clock" id="clock">${t0 ? clock(Date.now() - t0) : '0:00'}</div>
      <div class="chips" style="justify-content:center">${t0 ? h.people.map((p, i) => `<button type="button" class="chip" data-out="${i}" id="x-${i}" aria-pressed="${i in out}">${esc(p.name || 'شخص')}${i in out ? ' ' + clock(out[i]) : ''}</button>`).join('') : ''}</div>
      <div class="btns"><button type="button" class="btn ${t0 ? 'alt' : ''}" id="drill">${t0 ? 'وقّف بدون حفظ' : 'ابدأ التمرين'}</button></div>
      ${s.drills.length ? `<p class="dim" style="margin-top:14px">آخر تمارين: ${s.drills.slice(0, 4).map(d => esc(d.date) + ' بوقت ' + clock(d.ms)).join('، ')}</p>` : ''}</section></div>
  <div><section class="block"><h2>قبل ما تناموا الليلة</h2>${CHECK.map(([k, t]) => `<label class="tick"><input type="checkbox" id="k-${k}" data-check="${k}" ${s.checks[k] ? 'checked' : ''}><span>${t}</span></label>`).join('')}</section>
    <section class="block note warn"><h3>صداع ودوخة وغثيان، والصوبة شغالة؟</h3><p style="margin-top:6px">ممكن يكون تسمم بأول أكسيد الكربون. ما إله ريحة. اطلعوا كلكم للهوا فورا، اتصلوا على ${esc(s.num || '911')}، وما ترجعوا لجوا لحد ما يقولولكم. النايم ممكن يموت قبل ما يحس.</p></section>
    <section class="block"><details id="d-rules"><summary>وقت الحريق</summary><div class="fold"><p>انزل تحت الدخان وازحف. جسّ الباب بظهر إيدك، وإذا سخن لا تفتحه.</p><p>سكّر الأبواب وراك لأنها بتبطّئ النار. الدرج مش الأصنصير.</p><p>اطلع أول، واتصل من برا. ما ترجع لأي إشي.</p></div></details>
    <details id="d-kit"><summary>شنطة الطوارئ</summary><div class="fold"><p>مي: حوالي ${Math.ceil(n * 3.8 * 3)} لتر لـ${count(n, 'شخص واحد', 'شخصين', 'أشخاص', 'شخص')} لثلاث أيام (3.8 لتر للشخص باليوم للشرب والنظافة).</p><p>أكل ما بيخرب، كشّاف وبطاريات، إسعاف أولي، راديو، شاحن متنقل، صفّارة، أدويتكم، وصور عن الهويات.</p></div></details>
    <details id="d-lim"><summary>شو ما بيعرف هالبرنامج</summary><div class="fold"><p>بيفحص الأبواب والطرق اللي رسمتها بس. ما بيحسب سرعة النار ولا الدخان، وما بيضمن إنه الطريق آمن وقتها. مش بديل عن الدفاع المدني ولا عن أجهزة الإنذار.</p><p>النصايح من <a href="https://www.tdi.texas.gov/tips/how-to-escape-from-a-house-fire.html" target="_blank" rel="noopener">الهروب من حريق البيت</a> و<a href="https://www.mass.gov/service-details/create-and-practice-a-home-escape-plan" target="_blank" rel="noopener">خطة الخروج (Mass.gov)</a> و<a href="https://www.cdc.gov/carbon-monoxide/about/index.html" target="_blank" rel="noopener">CDC</a> و<a href="https://www.nhs.uk/conditions/carbon-monoxide-poisoning/" target="_blank" rel="noopener">NHS</a> و<a href="https://www.ready.gov/kit" target="_blank" rel="noopener">Ready.gov</a>، وتحذيرات <a href="https://almamlakatv.com/ar/news/185063-الدفاع-المدني-حوادث-الاختناق-والحرائق-تتكرر-بسبب-سوء-الاستخدام" target="_blank" rel="noopener">الدفاع المدني الأردني</a>.</p></div></details></section></div></div>`);
  top();
}
const mine = () => { H().sample = false; SAFE.clean(H()); if (burn && !H().cells.includes(burn)) burn = ''; save(); render() };
function tap(ev) { const b = ev.target.closest('[role=button],button'); if (!b) return; const d = b.dataset, h = H();
  if (d.seg) { mode = d.v; burn = ''; if (mode === 'draw' && !h.names[brush]) brush = Object.keys(h.names)[0] || ''; render() }
  else if (d.cell) { const i = +d.cell; if (mode === 'fire') { burn = burn === h.cells[i] ? '' : h.cells[i]; render() } else { if (!brush) return toast('اختار غرفة أول'); h.cells[i] = brush === 'x' || h.cells[i] === brush ? '' : brush; mine() } }
  else if (d.edge) { const o = h.open[d.edge]; const nx = d.ext ? {undefined:'door', door:'win'}[o] : o ? undefined : 'door'; if (nx) h.open[d.edge] = nx; else delete h.open[d.edge]; mine() }
  else if (d.brush) { if (d.brush === '+') { let k = 1; while (h.names['x' + k]) k++; if (Object.keys(h.names).length >= 10) return toast('أقصى حد 10 غرف'); h.names['x' + k] = 'غرفة ' + k; brush = 'x' + k; mine() } else { brush = d.brush; render() } }
  else if (d.pre) { S.safe.home = make(d.pre); burn = ''; mode = d.pre === 'empty' ? 'draw' : 'fire'; brush = d.pre === 'empty' ? 'A' : ''; save(); render() }
  else if (b.id === 's-ground') { h.ground = !h.ground; mine() }
  else if (b.id.startsWith('wh-')) { const p = h.people[b.id.slice(3)]; p.help = !p.help; mine() }
  else if (d.del) { h.people.splice(d.del, 1); mine() }
  else if (b.id === 'addP') { if (h.people.length >= 12) return toast('أقصى حد 12 شخص'); h.people.push({name:'', room:'', help:false}); mine(); $('w-' + (h.people.length - 1)).focus() }
  else if (b.id === 'drill') { clearInterval(tick); if (t0) t0 = 0; else { if (!h.people.length) return toast('ضيف الأشخاص أول'); t0 = Date.now(); out = {}; tick = setInterval(() => { if (t0 && $('clock')) $('clock').textContent = clock(Date.now() - t0) }, 250) } render() }
  else if (d.out) { if (!(d.out in out)) out[d.out] = Date.now() - t0; if (Object.keys(out).length === h.people.length) { const ms = Math.max(...Object.values(out)); clearInterval(tick); t0 = 0; S.safe.drills.unshift({date:new Date().toLocaleDateString('en-GB'), ms}); S.safe.drills.length = Math.min(8, S.safe.drills.length); save(); toast('الكل برا بوقت ' + clock(ms)) } render() }
  else if (b.id === 'poster') poster() }
el.addEventListener('click', tap);
el.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('svg [role=button]')) { e.preventDefault(); tap(e) } });
el.addEventListener('input', e => { const d = e.target.dataset, h = H(); if (d.name) { h.people[d.name].name = e.target.value; h.sample = false } else if (d.f) S.safe[d.f] = e.target.value; else if (e.target.id === 'r-name') h.names[brush] = e.target.value || 'غرفة'; else return; save(); $('s-out').innerHTML = people(); top() });
el.addEventListener('change', e => { const d = e.target.dataset; if (d.room) { H().people[d.room].room = e.target.value; mine() } else if (d.check) { S.safe.checks[d.check] = e.target.checked; save() } else if (d.name || d.f || e.target.id === 'r-name') setTimeout(render) });
async function poster() {
  const h = H(), s = S.safe, W = 1240, c = document.createElement('canvas'), g = c.getContext('2d'), fire = burn; burn = ''; await document.fonts?.ready;
  const ps = h.people.filter(p => p.room), k = 1.9, top = 190, lines = [];
  const font = (z, w = 400) => { g.font = `${w} ${z}px Alexandria, Tahoma, sans-serif` };
  const wrap = (t, z, w) => { font(z, w); let l = ''; for (const x of t.split(' ')) { if (g.measureText(l + ' ' + x).width > W - 140 && l) { lines.push([l, z, w]); l = x } else l = l ? l + ' ' + x : x } lines.push([l, z, w]) };
  for (const p of ps) { const r = SAFE.path(h, p.room); wrap((p.name || 'شخص') + ': ' + (r ? via(r) : 'ما في طريق عالخريطة'), 34, 600) }
  for (const x of SAFE.helpers(h)) if (x.ok) wrap((x.by.name || 'شخص') + ' بيساعد ' + (x.need.name || 'شخص'), 32, 400);
  wrap('نقطة اللقاء: ' + (s.meet || '........................................'), 38, 700); wrap('الطوارئ: ' + (s.num || '..........') + '     جار أو قريب: ' + (s.near || '..............................'), 34, 600);
  wrap('إذا الطريق مسكّر: سكّر باب الغرفة، سدّ تحته بمنشفة، روح عالشباك ونادي.', 30, 400); wrap('اطلع أول واتصل من برا. ما ترجع لأي إشي.', 30, 400);
  const used = h.cells.map((r, i) => r ? i / SAFE.W | 0 : -1), bot = Math.max(1, ...used) + 1, mapH = (bot * C + 2 * M) * k;
  c.width = W; c.height = top + mapH + 40 + lines.reduce((a, l) => a + l[1] * 1.75, 0) + 60;
  g.fillStyle = '#fff'; g.fillRect(0, 0, W, c.height); g.fillStyle = '#123a5a'; g.fillRect(0, 0, W, 150); g.direction = 'rtl'; g.fillStyle = '#fff'; g.textAlign = 'right'; font(64, 700); g.fillText('خطة الخروج من بيتنا', W - 70, 98);
  g.save(); g.translate((W - VW * k) / 2, top - 20); g.scale(k, k);
  h.cells.forEach((r, i) => { if (r) { g.fillStyle = colour(r); g.fillRect(cx(i) - C / 2, cy(i) - C / 2, C + .5, C + .5) } });
  const ln = (a, b, x, y, col, w, dash = []) => { g.beginPath(); g.moveTo(a, b); g.lineTo(x, y); g.strokeStyle = col; g.lineWidth = w; g.setLineDash(dash); g.stroke() };
  for (const e of SAFE.edges(h)) { const w = wall(e.i, e.d), o = h.open[e.k]; ln(w.x1, w.y1, w.x2, w.y2, '#17303f', 5); if (o) ln(...shrink(w, .55), o === 'win' ? '#2f8fc4' : e.ext ? '#2c9a4b' : '#fff', 7) }
  for (const {r} of routes()) if (r) { g.beginPath(); shape(r).forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.strokeStyle = '#0a5a26'; g.lineWidth = 5; g.lineCap = 'round'; g.setLineDash([1, 10]); g.stroke(); g.setLineDash([]); g.lineCap = 'butt' }
  g.textAlign = 'center'; for (const r of SAFE.rooms(h)) { const t = tag(r), who = h.people.filter(p => p.room === r).map(p => p.name).filter(Boolean).join(' و'); g.strokeStyle = colour(r); g.lineWidth = 4; g.lineJoin = 'round'; g.fillStyle = '#17191a'; font(t.z, 600); g.strokeText(t.t, t.x, t.y - 11); g.fillText(t.t, t.x, t.y - 11); if (who) { font(12, 600); g.fillStyle = '#123a5a'; g.strokeText(who, t.x, t.y + 22); g.fillText(who, t.x, t.y + 22) } }
  g.restore(); g.textAlign = 'right'; g.fillStyle = '#17191a'; let y = top + mapH + 40; for (const [t, z, w] of lines) { font(z, w); g.fillText(t, W - 70, y); y += z * 1.75 }
  burn = fire; await savePng(c, 'khuruj-baytna.png');
}
window.showSafety = render;
}
