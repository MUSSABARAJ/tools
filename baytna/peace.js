{ const el = $('v-peace'), P = () => S.peace; let stage = 'set', turn = 0, seen = false, rate = [];
const clean = a => a.map(x => x.trim()).filter(Boolean), things = () => clean(P().mode === 'split' ? P().items : P().opts), folk = () => clean(P().names);
const line = (k, v, i, ph, min) => `<div class="line"><input type="text" id="${k}-${i}" data-k="${k}" data-i="${i}" maxlength="40" placeholder="${ph}" aria-label="${ph}" value="${esc(v)}"><button type="button" class="x" data-rm="${k}" data-i="${i}" ${min ? 'disabled' : ''} aria-label="شيل">×</button></div>`;
const LIM = {names:() => P().mode === 'split' ? 4 : 8, items:() => 12, opts:() => 8};
function render() {
  const p = P(), split = p.mode === 'split', list = split ? 'items' : 'opts', t = things(), n = folk();
  if (stage === 'set') put(el, `<section class="hero"><div class="in"><h1>${split ? 'كل واحد يطلع راضي بحصته' : 'حل ما حدا بيرفضه'}</h1><p>${split ? 'كل واحد بيقول بالسر قديش بهمه كل غرض، والبرنامج بيقسم.' : 'كل واحد بيقيّم الخيارات بالسر، والبرنامج بيختار اللي بيرضي الكل، مش بس الأكثرية.'}</p></div></section>
    <div class="in"><div style="max-width:520px;margin-bottom:26px">${seg('p-mode', p.mode, [['split', 'نقسم أغراض'], ['choose', 'نختار حل']], 'شو بدكم')}</div><div class="cols">
    <section><h2>مين الأطراف</h2>${p.names.map((v, i) => line('names', v, i, 'الاسم', p.names.length <= 2)).join('')}<div class="btns"><button type="button" class="btn alt" data-more="names">+ ضيف اسم</button></div></section>
    <section><h2>${split ? 'شو بدنا نقسم' : 'شو الخيارات'}</h2>${p[list].map((v, i) => line(list, v, i, split ? 'مثلا: الغسالة' : 'مثلا: نروح العقبة', p[list].length <= 2)).join('')}<div class="btns"><button type="button" class="btn alt" data-more="${list}">${split ? '+ ضيف غرض' : '+ ضيف خيار'}</button></div></section></div>
    <div class="btns" style="margin-top:28px"><button type="button" class="btn" id="go">ابدأوا التقييم</button><button type="button" class="btn alt" id="demo">شوف مثال جاهز</button></div>
    <div class="note" style="margin-top:32px"><h3>وين ما بينفع</h3><p style="margin-top:6px">مش للميراث: الحصص الشرعية والقانونية بتحددها المحكمة، وهون القسمة بالتساوي بين الأطراف. ومش بديل عن محامي أو قاضي.</p><p>إذا في تهديد أو عنف، الحل مش بالقسمة. بالأردن اتصل على 911، أو واتساب إدارة حماية الأسرة والأحداث: <a href="https://wa.me/962790193193" dir="ltr">+962 790 193 193</a>.</p></div>
    <details id="d-how"><summary>كيف بيحسب</summary><div class="fold"><p>${split ? 'بيجرّب كل القسمات الممكنة، وبيختار اللي بتعطي أعلى حاصل ضرب لرضا الأطراف (Maximum Nash Welfare). مثبت رياضيا إنه ما حدا بيفضّل حصة غيره إلا بفرق غرض واحد على الأكثر، وإنه ما في قسمة ثانية أحسن لواحد بدون ما تضر الثاني. وبين اثنين بيعطيكم كمان قسمة متعادلة تماما، ممكن تحتاج تتشاركوا بغرض واحد.' : 'بيشوف لكل خيار مين أقل واحد راضي عنه، وبيختار الخيار اللي هالأقل فيه أعلى إشي. إذا تعادلوا بيشوف اللي بعده. الصفر يعني مرفوض.'}</p><p>النتيجة عادلة حسب الأرقام اللي أعطاها كل واحد. إذا حدا ما كان صريح، ممكن تتغير. الأسماء والأغراض بتنحفظ على هالجهاز بس، والتقييمات ما بتنحفظ.</p></div></details></div>`);
  else if (stage === 'rate') put(el, seen ? `<section class="hero"><div class="in"><h1>${esc(n[turn])}، ${split ? 'قديش بهمك كل غرض؟' : 'قديش راضي عن كل خيار؟'}</h1><p>${split ? '0 ما بدي ياه، 10 كثير بهمني.' : '0 مرفوض، 10 ممتاز.'}</p></div></section><div class="in" style="max-width:680px">${t.map((x, i) => `<div class="rate"><div><label for="v-${i}">${esc(x)}</label><output id="vo-${i}">${rate[turn][i]}</output></div><input type="range" min="0" max="10" step="1" id="v-${i}" data-r="${i}" value="${rate[turn][i]}"></div>`).join('')}<div class="btns" style="margin-top:22px"><button type="button" class="btn" id="next">${turn < n.length - 1 ? 'خلصت، خبّي أرقامي' : 'خلصت، ورجينا النتيجة'}</button></div></div>`
    : `<div class="in pass"><h1>الدور على ${esc(n[turn])}</h1><p>${turn ? 'أرقام اللي قبلك مخبّاية. ' : ''}خذ التلفون لحالك، وقيّم بصراحة.</p><div class="btns"><button type="button" class="btn" id="mine">أنا ${esc(n[turn])}</button></div><div class="btns"><button type="button" class="btn alt" id="back">ارجع للبداية</button></div></div>`);
  else put(el, split ? resSplit(n, t) : resChoose(n, t));
}
let msg = '', demo = false;
const foot = () => `<div class="btns" style="margin-top:26px"><a class="btn" href="${wa(msg)}" target="_blank" rel="noopener">ابعتها واتساب</a><button type="button" class="btn alt" id="copyP">انسخها</button><button type="button" class="btn alt" id="back">عدّل وعيد</button></div>`;
const pct = x => Math.round(x) + '%';
function resSplit(n, t) {
  const v = rate.map(PEACE.norm), own = PEACE.nash(v), w = PEACE.views(v, own), envy = PEACE.envy(v, own), mineOf = i => t.filter((_, g) => own[g] === i);
  msg = 'القسمة اللي طلعت من بيتنا:\n' + n.map((x, i) => x + ': ' + (mineOf(i).join('، ') || 'ولا غرض')).join('\n');
  let h = `<section class="hero"><div class="in"><h1>${envy.length ? 'أقرب قسمة للعدل بدون ما نقسم غرض' : 'ما حدا بيفضّل حصة غيره'}</h1><p>${demo ? 'هذا مثال. ' : ''}${envy.length ? envy.map(e => `${esc(n[e.i])} شايف حصة ${esc(n[e.j])} أحسن شوي، والفرق غرض واحد بس.`).join(' ') : 'كل واحد، بأرقامه هو، شايف حصته أحسن أو زي حصة غيره.'}</p></div></section><div class="in"><div class="cols"><section><h2>القسمة</h2>
    ${n.map((x, i) => `<div class="share"><h3>${esc(x)}</h3><p>${mineOf(i).map(esc).join('، ') || 'ولا غرض'}</p>${n.map((y, j) => `<div class="lab"><span>${i === j ? 'هالحصة بأرقام ' + esc(x) : 'حصة ' + esc(y) + ' بأرقام ' + esc(x)}</span><b>${pct(w[i][j])}</b></div>${i === j ? `<div class="bar"><i style="width:${w[i][j]}%"></i></div>` : ''}`).join('')}</div>`).join('')}</section>`;
  if (n.length === 2) { const a = PEACE.adjusted(v[0], v[1]), g = a.share.findIndex(x => x > .005 && x < .995), get = i => t.filter((_, k) => i ? a.share[k] <= .005 : a.share[k] >= .995);
    h += `<section><h2>أو تعادل تام</h2><p>كل واحد بياخذ ${pct(a.a)} من اللي بهمه بالزبط.</p>${n.map((x, i) => `<div class="share"><h3>${esc(x)}</h3><p>${get(i).map(esc).join('، ') || 'ولا غرض كامل'}</p></div>`).join('')}${g >= 0 ? `<div class="note" style="margin-top:16px"><h3>${esc(t[g])} مشترك</h3><p style="margin-top:6px">${esc(n[0])} ${pct(a.share[g] * 100)}، و${esc(n[1])} ${pct(100 - a.share[g] * 100)}. ممكن بالتناوب، أو واحد يشتري حصة الثاني، أو تبيعوه وتقسموا حقه.</p></div>` : ''}</section>`;
    msg += '\n\nأو تعادل تام:\n' + n.map((x, i) => x + ': ' + (get(i).join('، ') || 'ولا غرض كامل')).join('\n') + (g >= 0 ? `\nمشترك: ${t[g]} (${n[0]} ${pct(a.share[g] * 100)}، ${n[1]} ${pct(100 - a.share[g] * 100)})` : '') }
  return h + '</div>' + foot() + '</div>';
}
function resChoose(n, t) {
  const c = PEACE.choose(rate), b = c.rank[0]; const min = k => n.filter((_, i) => rate[i][k] === 0);
  msg = c.none ? 'ولا خيار مقبول من الكل. بدنا خيار جديد.' : 'اخترنا: ' + t[b.k] + '\nأقل واحد راضي عنه ' + b.low + ' من 10.';
  return `<section class="hero"><div class="in"><h1>${c.none ? 'ولا خيار مقبول من الكل' : esc(t[b.k])}</h1><p>${demo ? 'هذا مثال. ' : ''}${c.none ? 'كل خيار في حدا رافضه. ضيفوا خيار جديد، واسألوا كل واحد شو اللي مضايقه بالزبط.' : `حتى أقل واحد راضي أعطاه ${b.low} من 10.${c.vote.k !== b.k && c.vote.low < b.low ? ` التصويت العادي كان اختار ${esc(t[c.vote.k])}، بس في حدا أعطاه ${c.vote.low}.` : ''}`}</p></div></section>
   <div class="in" style="max-width:760px"><h2>ترتيب الخيارات</h2>${c.rank.map(o => `<div class="share"><h3>${esc(t[o.k])}</h3><div class="lab"><span>أقل رضا ${o.low} من 10</span><span>المعدّل ${(o.sum / n.length).toFixed(1)}</span></div><div class="bar"><i style="width:${o.low * 10}%"></i></div>${min(o.k).length ? `<p class="bad">في مين رافضه</p>` : ''}</div>`).join('')}${foot()}</div>`;
}
el.addEventListener('input', e => { const d = e.target.dataset; if (d.k) { P()[d.k][d.i] = e.target.value; save() } else if (d.r) { rate[turn][d.r] = +e.target.value; $('vo-' + d.r).textContent = e.target.value } });
el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset, p = P();
  if (d.seg) { p.mode = d.v; if (p.mode === 'split') p.names.length = Math.min(4, p.names.length); save(); render() }
  else if (d.more) { if (p[d.more].length >= LIM[d.more]()) return toast('هذا أقصى حد'); p[d.more].push(''); save(); render(); $(d.more + '-' + (p[d.more].length - 1)).focus() }
  else if (d.rm) { p[d.rm].splice(d.i, 1); save(); render() }
  else if (b.id === 'go') { const n = folk(), t = things(); if (n.length < 2) return toast('اكتبوا اسمين على الأقل'); if (new Set(n).size < n.length) return toast('في اسم مكرر، ميّزوه'); if (t.length < 2) return toast(p.mode === 'split' ? 'اكتبوا غرضين على الأقل' : 'اكتبوا خيارين على الأقل'); rate = n.map(() => t.map(() => 5)); turn = 0; seen = demo = false; stage = 'rate'; render(); scrollTo(0, 0) }
  else if (b.id === 'demo') { if (folk().length || things().length) if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'رح يمسح اللي كتبتوه. أكيد؟'; return }
    if (p.mode === 'split') { p.names = ['سارة', 'ليلى']; p.items = ['الغسالة', 'التلفزيون', 'طقم الكنب', 'مكنة الخياطة', 'السجادة']; rate = [[8, 3, 6, 10, 4], [9, 7, 8, 1, 5]] } else { p.names = ['سارة', 'ليلى', 'عمر']; p.opts = ['العقبة', 'عجلون', 'البحر الميت']; rate = [[10, 7, 3], [9, 6, 5], [0, 7, 6]] } demo = true; stage = 'res'; save(); render(); scrollTo(0, 0) }
  else if (b.id === 'mine') { seen = true; render(); scrollTo(0, 0) }
  else if (b.id === 'next') { seen = false; if (++turn >= folk().length) stage = 'res'; render(); scrollTo(0, 0) }
  else if (b.id === 'back') { stage = 'set'; rate = []; render(); scrollTo(0, 0) }
  else if (b.id === 'copyP') copy(msg) });
window.showPeace = render;
}
