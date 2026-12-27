{ const F = () => S.food, el = $('v-food'), ING = FOOD.ING;
let openDay = -1, swapDay = -1, T = 0;
const WD = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const dayName = i => { if (i === 0) return 'اليوم'; if (i === 1) return 'بكرا'; const d = new Date(); d.setDate(d.getDate() + i); return WD[d.getDay()] };
const fresh = {meat:1, bread:1, fresh:1};
const amt = (id, q) => { const u = ING[id][1]; if (u === 'غم' || u === 'مل') { if (q >= 1000) return +(q / 1000).toFixed(2) + (u === 'غم' ? ' كيلو' : ' لتر'); return Math.max(5, Math.round(q / 5) * 5) + ' ' + u } return (q < 1 ? +q.toFixed(1) : Math.ceil(q * 2 - .01) / 2) + ' ' + u };
const packs = (id, n) => { const g = ING[id], u = g[1]; return u === 'غم' && fresh[g[5]] || g[2] === 1 ? amt(id, n * g[2]) : n === 1 ? amt(id, g[2]) : n + ' × ' + amt(id, g[2]) };
const byId = i => FOOD.DISHES[i];
const plan = () => (F().plan || []).map(byId);
function solve(keep) { const f = F(), lock = Array.from({length:f.days}, (_, i) => f.lock[i] && f.plan?.[i] != null && FOOD.allowed(f).includes(byId(f.plan[i])) ? byId(f.plan[i]) : null);
  if (!keep) { openDay = swapDay = -1 } const p = FOOD.solve(f, lock); f.plan = p && p.map(d => d.id); f.lock = lock.map(Boolean); f.done = {}; save(); render() }
const later = () => { clearTimeout(T); T = setTimeout(() => solve(), 250); save(); render() };
const groups = e => { const g = {}; for (const id in e.buys) for (const b of e.buys[id]) (g[b.day] ??= []).push({id, ...b}); return Object.entries(g).sort((a, b) => a[0] - b[0]) };
const freezeNote = b => F().freezer && /meat|bread/.test(ING[b.id][5]) && b.lastUse > ING[b.id][4] ? 'فرّز اللي مش لليوم أول ما توصل' : '';
function text(e) { return 'قائمة المشتريات من بيتنا\n' + groups(e).map(([d, l]) => '\n' + (d == 1 ? 'اليوم' : dayName(d - 1)) + ':\n' + l.map(b => '- ' + ING[b.id][0] + ': ' + packs(b.id, b.packs)).join('\n')).join('\n') + '\n\nالمجموع التقريبي: ' + jd(e.cost) + '\n\nالطبخات:\n' + plan().map((d, i) => dayName(i) + ': ' + d.name).join('\n') }
function render() {
  const f = F(), p = plan(), e = p.length ? FOOD.evaluate(p, f) : null, P = FOOD.portions(f);
  const head = !e ? 'الممنوعات كثيرة وما ضل طبخات تكفي' : e.over > .005 ? 'أرخص خطة لقيتها أعلى من ميزانيتك بـ ' + jd(e.over) : 'أكل ' + count(p.length, 'يوم', 'يومين', 'أيام', 'يوم') + ' بـ ' + jd(e.cost);
  const urgent = f.pantry.filter(x => x.exp <= f.days), usedIn = i => p[i].list.filter(([id]) => { const x = f.pantry.find(y => y.id === id); return x && i + 1 <= x.exp && x.exp <= f.days }).map(([id]) => ING[id][0]);
  put(el, `<section class="hero"><div class="in"><h1>${head}</h1>${e ? `<div class="sum"><div><b>${jd(e.cost / f.days)}</b>لكل يوم، للعيلة كلها</div><div><b>${jd(e.used)}</b>قيمة أكل من بيتكم انستعمل</div>${urgent.length ? `<div><b>${e.waste < .005 ? 'ولا إشي' : jd(e.waste)}</b>بيخرب من الموجود</div>` : ''}</div><button type="button" class="btn toset" id="toset">غيّر العيلة والموجود بالبيت</button>
    ${e.over > .005 ? '<p>جرّب تقلل أيام اللحمة والدجاج، أو ضيف اللي عندك بالبيت.</p>' : ''}${e.short ? '<p>ما قدرت أوصل لعدد أيام اللحمة والدجاج اللي طلبته مع هالاختيارات.</p>' : ''}` : '<p>شيل ممنوع أو اثنين من القائمة تحت.</p>'}</div></section>
  <div class="in cols"><div>
    <section class="block" id="f-set" style="scroll-margin-top:76px"><h2>عيلتكم</h2>
      <div class="row"><span>كبار</span>${step('f-adults', f.adults, 1, 12, 1, 'الكبار')}</div>
      <div class="row"><span>أولاد</span>${step('f-kids', f.kids, 0, 12, 1, 'الأولاد')}</div>
      <div class="row"><span>كم يوم</span>${seg('f-days', f.days, [[3, '3'], [5, '5'], [7, '7']], 'عدد الأيام')}</div>
      <div class="row"><span>معي للأكل</span>${step('f-budget', f.budget, 0, 300, f.budget > 40 ? 10 : f.budget > 10 ? 5 : 1, 'الميزانية', f.budget + ' د.أ')}</div>
      <div class="row"><span>لحمة أو دجاج</span>${step('f-meat', f.meat, 0, 7, 1, 'أيام اللحمة', count(f.meat, 'يوم', 'يومين', 'أيام', 'يوم').replace(/^0 يوم$/, 'بلا'))}</div>
      <div style="margin-top:14px">${seg('f-style', f.style, [[0, 'الأوفر'], [1, 'متوازن'], [2, 'أكل عزومة']], 'نوع الخطة')}</div></section>
    <section class="block"><h2>الموجود بالبيت</h2>${f.sample ? '<p class="dim">هذا مثال. غيّره للي عندك.</p>' : ''}
      ${f.pantry.map((x, i) => `<div class="pan"><h3>${ING[x.id][0]}</h3>${step('p-' + x.id, x.q, 0, 1e5, ING[x.id][2] >= 250 ? 250 : 1, ING[x.id][0], amt(x.id, x.q))}${seg('e-' + x.id, x.exp, [[2, 'لازم يخلص بيومين'], [5, 'خلال 5 أيام'], [99, 'مش مستعجل']], 'متى لازم يخلص')}</div>`).join('')}
      <details id="d-add"><summary>ضيف إشي موجود عندك</summary><div class="fold chips">${Object.keys(ING).filter(k => !f.pantry.some(x => x.id === k)).map(k => `<button type="button" class="chip" id="a-${k}" data-add="${k}">${ING[k][0]}</button>`).join('')}</div></details>
      <details id="d-no"><summary>${f.no.length ? 'ممنوع: ' + f.no.map(k => ING[k][0]).join('، ') : 'في إشي ما بتاكلوه؟'}</summary><div class="fold"><p class="dim">اللي بتختاره ما بتطلع ولا طبخة فيها منه. إذا في حساسية، اقرأ كمان المكونات عالعلبة.</p><div class="chips">${Object.keys(ING).map(k => `<button type="button" class="chip" id="n-${k}" data-no="${k}" aria-pressed="${f.no.includes(k)}">${ING[k][0]}</button>`).join('')}</div></div></details>
      <div class="row"><span>عندي فرن</span><span class="hit">${sw('f-oven', f.oven, 'عندي فرن')}</span></div><div class="row"><span>عندي فريزر</span><span class="hit">${sw('f-freezer', f.freezer, 'عندي فريزر')}</span></div></section>
  </div><div>${e ? `<section class="block"><h2>الطبخات</h2>${p.map((d, i) => { const u = usedIn(i); return `<div class="day"><div class="head"><span class="when">${dayName(i)}</span><button type="button" class="name" id="o-${i}" data-open="${i}" aria-expanded="${openDay === i}">${d.name}</button><span class="act"><button type="button" id="l-${i}" data-lock="${i}" aria-pressed="${!!f.lock[i]}">ثبّت</button><button type="button" id="s-${i}" data-swap="${i}" aria-pressed="${swapDay === i}">بدّل</button></span></div>
      <div class="use">حوالي ${count(d.min, 'دقيقة', 'دقيقتين', 'دقائق', 'دقيقة')}${d.oven ? '، بالفرن' : ''}${d.soak ? '، وانقع ' + (d.soak === 'chickpea' ? 'الحمص' : d.soak === 'fava' ? 'الفول' : 'الفاصوليا') + ' الليلة اللي قبل' : ''}${u.length ? '، وبتلحّق ' + u.join(' و') + ' قبل ما يخرب' : ''}</div>
      ${openDay === i ? `<div class="more"><p>${d.how}</p><p class="dim">${d.list.map(([id, q]) => ING[id][0] + ' ' + amt(id, q * P)).join('، ')}</p></div>` : ''}
      ${swapDay === i ? `<div class="more">${FOOD.swaps(p, i, f).map(x => `<button type="button" class="swap" data-to="${x.dish.id}"><span>${x.dish.name}</span><span>${Math.abs(x.cost - e.cost) < .005 ? 'نفس السعر' : x.cost > e.cost ? 'أغلى ' + jd(x.cost - e.cost) : 'أوفر ' + jd(e.cost - x.cost)}</span></button>`).join('')}</div>` : ''}</div>` }).join('')}
      <button type="button" class="btn alt wide" id="again" style="margin-top:12px">خطة جديدة، والمثبّت بيضل</button></section>
    <section class="block"><h2>المشتريات</h2>${groups(e).map(([d, l]) => `<h3 style="margin-top:16px;color:var(--ct)">${d == 1 ? 'اشتريها اليوم' : 'اشتريها ' + dayName(d - 1)}</h3>${l.map(b => { const k = b.id + b.day, nt = freezeNote(b); return `<label class="buy ${f.done[k] ? 'on' : ''}"><input type="checkbox" id="b-${k}" data-buy="${k}" ${f.done[k] ? 'checked' : ''}><b>${ING[b.id][0]}<small>${packs(b.id, b.packs)}${nt ? '. ' + nt : ''}</small></b><span>${jd(b.cost)}</span></label>` }).join('')}`).join('') || '<p>ما بدك تشتري إشي. كله من البيت.</p>'}
      <div class="btns"><a class="btn" href="${wa(text(e))}" target="_blank" rel="noopener">ابعتها واتساب</a><button type="button" class="btn alt" id="copyBuy">انسخها</button></div></section>` : ''}
    <section class="block"><details id="d-price"><summary>عدّل الأسعار حسب دكانتك</summary><div class="fold"><p class="dim">الأسعار تقريبية لعمّان بالدينار. اللي جنبها نجمة من جداول أسعار منشورة سنة 2026، والباقي تقدير.</p>${Object.keys(ING).map(k => `<label class="price"><span>${ING[k][0]}${ING[k][6] ? ' *' : ''} <span class="dim">${amt(k, ING[k][2])}</span></span><input type="number" inputmode="decimal" min="0" step="0.05" id="r-${k}" data-price="${k}" value="${FOOD.price(f, k)}"></label>`).join('')}<div class="btns"><button type="button" class="btn alt" id="resetPrice">رجّع الأسعار الأصلية</button></div></div></details>
      <details id="d-about"><summary>كيف بتنحسب، وشو ما بتعرف</summary><div class="fold"><p>البرنامج بيجرّب آلاف الترتيبات من ${FOOD.DISHES.length} طبخة، وبيختار اللي بتكلّف أقل، وبتستعمل اللي قرّب يخرب أول، وبتنوّع بين الأيام.</p><p>بيحسب وجبة رئيسية وحدة باليوم. الفطور والعشا والبهارات والملح مش محسوبين. حصة الولد محسوبة 60% من حصة الكبير، والكميات تقديرية.</p><p>مش نظام غذائي طبي. إذا في سكري أو ضغط أو حساسية قوية، اسأل الدكتور.</p><p>الدجاج واللحمة المفرومة الني بيضلوا بالثلاجة يوم ليومين، والأكل المطبوخ 3 إلى 4 أيام، حسب <a href="https://www.foodsafety.gov/food-safety-charts/cold-food-storage-charts" target="_blank" rel="noopener">جدول FoodSafety.gov</a>.</p></div></details></section>
  </div></div>`);
}
const nums = {'f-adults':['adults', 1, 12], 'f-kids':['kids', 0, 12], 'f-budget':['budget', 0, 300], 'f-meat':['meat', 0, 7]};
el.addEventListener('click', ev => { const b = ev.target.closest('button'); if (!b) return; const f = F(), d = b.dataset;
  if (d.step) { const n = nums[d.step]; if (n) f[n[0]] = Math.min(n[2], Math.max(n[1], f[n[0]] + +d.by)); else { const x = f.pantry.find(x => 'p-' + x.id === d.step); x.q += +d.by; f.sample = false; if (x.q <= 0) f.pantry = f.pantry.filter(y => y !== x) } later() }
  else if (d.seg) { if (d.seg.startsWith('e-')) { f.pantry.find(x => 'e-' + x.id === d.seg).exp = +d.v; f.sample = false } else f[d.seg.slice(2)] = +d.v; later() }
  else if (d.add) { f.pantry.push({id:d.add, q:ING[d.add][2], exp:ING[d.add][4] <= 5 ? 2 : ING[d.add][4] <= 7 ? 5 : 99}); f.sample = false; later() }
  else if (d.no) { f.no = f.no.includes(d.no) ? f.no.filter(x => x !== d.no) : [...f.no, d.no]; later() }
  else if (b.id === 'f-oven' || b.id === 'f-freezer') { f[b.id.slice(2)] = !f[b.id.slice(2)]; later() }
  else if (d.open) { openDay = openDay === +d.open ? -1 : +d.open; swapDay = -1; render() }
  else if (d.swap) { swapDay = swapDay === +d.swap ? -1 : +d.swap; openDay = -1; render() }
  else if (d.lock) { f.lock[d.lock] = !f.lock[d.lock]; save(); render() }
  else if (d.to) { f.plan[swapDay] = +d.to; f.lock[swapDay] = true; f.done = {}; swapDay = -1; save(); render() }
  else if (b.id === 'again') { const old = f.plan.slice(), lock = f.plan.map((x, i) => f.lock[i] ? byId(x) : null), ban = new Set(old.filter((_, i) => !f.lock[i]));
    // نمنع نص الطبخات الحالية غير المثبّتة حتى تطلع خطة مختلفة فعلا
    const drop = [...ban].sort(() => Math.random() - .5).slice(0, Math.ceil(ban.size / 2)), all = FOOD.allowed; FOOD.allowed = o => all(o).filter(x => !drop.includes(x.id));
    let p; try { p = FOOD.solve(f, lock, 8, 3500, Math.random() * 1e9 | 0) } finally { FOOD.allowed = all }
    if (p) { f.plan = p.map(x => x.id); f.done = {}; openDay = -1; save(); render(); toast('خطة جديدة') } else toast('ما ضل طبخات ثانية تكفي') }
  else if (b.id === 'toset') $('f-set').scrollIntoView({behavior:'smooth'});
  else if (b.id === 'copyBuy') copy(text(FOOD.evaluate(plan(), f)));
  else if (b.id === 'resetPrice') { f.prices = {}; later() } });
el.addEventListener('change', ev => { const d = ev.target.dataset, f = F(); if (d.buy) { f.done[d.buy] = ev.target.checked; save(); render() } if (d.price) { const v = parseFloat(ev.target.value); if (v >= 0) f.prices[d.price] = v; else delete f.prices[d.price]; later() } });
window.showFood = () => { if (!F().plan || F().plan.length !== F().days) solve(); else render() };
}
