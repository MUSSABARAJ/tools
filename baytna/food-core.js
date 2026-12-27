// الأكل: بيانات المكوّنات والطبخات + خوارزمية اختيار طبخات الأسبوع.
// المكوّن: [الاسم، الوحدة، حجم أصغر شروة، سعرها بالدينار، كم يوم بتضل صالحة بالبيت، نوعها، السعر من مصدر؟]
// الأسعار المعلّمة 1 مأخوذة من جداول أسعار أردنية منشورة سنة 2026، والباقي تقدير. الكل قابل للتعديل من الصفحة.
const FOOD = {};
FOOD.ING = {
  rice:['رز','غم',1000,1.30,365,'dry',1], bulgur:['برغل','غم',1000,.90,365,'dry',0], pasta:['معكرونة','غم',400,.45,365,'dry',0],
  vermi:['شعيرية','غم',400,.50,365,'dry',0], flour:['طحين','غم',1000,1.15,180,'dry',1], bread:['خبز','غم',1000,.35,3,'bread',0],
  lentil:['عدس حب','غم',500,.70,365,'dry',0], redlentil:['عدس مجروش','غم',500,.70,365,'dry',0], chickpea:['حمص حب','غم',500,.85,365,'dry',0],
  fava:['فول حب','غم',500,.75,365,'dry',0], beans:['فاصوليا بيضا','غم',500,.95,365,'dry',0],
  oil:['زيت نباتي','مل',1000,1.70,365,'dry',1], tahini:['طحينية','غم',400,1.90,180,'dry',0], paste:['رب بندورة','غم',360,.70,20,'dry',0],
  chicken:['دجاج','غم',500,.95,2,'meat',1], mince:['لحمة مفرومة','غم',250,1.70,2,'meat',0], lamb:['لحمة خاروف','غم',500,4.00,3,'meat',1],
  fish:['سمك','غم',500,1.90,2,'meat',0], tuna:['تونة','علبة',1,.75,365,'dry',0], egg:['بيض','حبة',12,1.80,21,'fresh',1],
  yogurt:['لبن رايب','غم',1000,1.20,7,'fresh',0], jameed:['جميد','غم',250,2.30,365,'dry',0],
  tomato:['بندورة','غم',500,.30,7,'fresh',1], potato:['بطاطا','غم',500,.31,21,'fresh',1], onion:['بصل','غم',500,.28,30,'fresh',1],
  carrot:['جزر','غم',500,.28,14,'fresh',0], zucchini:['كوسا','غم',500,.45,5,'fresh',0], eggplant:['باذنجان','غم',500,.25,5,'fresh',0],
  cauli:['زهرة','غم',1000,.70,6,'fresh',0], cabbage:['ملفوف','غم',1000,.45,14,'fresh',0], spinach:['سبانخ','غم',500,.40,3,'fresh',0],
  cucumber:['خيار','غم',500,.30,6,'fresh',0], lemon:['ليمون','حبة',1,.12,14,'fresh',0], parsley:['بقدونس','ضمة',1,.20,5,'fresh',0],
  gbeans:['فاصوليا خضرا','غم',400,.90,90,'frozen',0], peas:['بازيلا مفرزة','غم',400,.75,90,'frozen',0],
  okra:['بامية مفرزة','غم',400,1.10,90,'frozen',0], molokhia:['ملوخية مفرزة','غم',400,.80,90,'frozen',0]
};
// الطبخة: الاسم، البروتين، النشا، الدلال 0-3، الدقائق، فرن؟، الكميات للشخص الكبير، الطريقة باختصار
FOOD.DISHES = [
  ['مجدرة','legume','rice',1,45,0,{lentil:60,rice:60,onion:80,oil:15},'اسلق العدس نص سلقة، ضيف الرز، واقلي البصل لحد ما يشقر وحطه عالوجه.'],
  ['شوربة عدس وخبز','legume','bread',1,35,0,{redlentil:70,onion:30,carrot:30,bread:90,oil:8,lemon:.25},'اغلي العدس مع البصل والجزر، اخلطهم، وعصرة ليمون عند التقديم.'],
  ['مقلوبة دجاج','chicken','rice',3,90,0,{chicken:250,rice:90,eggplant:150,potato:80,oil:25},'اسلق الدجاج، اقلي الخضرة، رتّب الطبقات والرز فوقها ومرقة الدجاج، وعلى نار هادية.'],
  ['مقلوبة زهرة بدون لحمة','legume','rice',2,75,0,{rice:90,cauli:200,potato:80,chickpea:30,oil:25},'انقع الحمص من الليل واسلقه، اقلي الزهرة والبطاطا، ورتّبهم تحت الرز.'],
  ['صينية دجاج وبطاطا','chicken','potato',2,80,1,{chicken:280,potato:250,onion:60,tomato:80,lemon:.25,oil:15},'قطّع كل إشي بصينية مع بهار وليمون، غطّيها، وعالفرن ساعة تقريبا وبعدين حمّرها.'],
  ['شكشوكة','egg','bread',1,20,0,{egg:2,tomato:200,onion:40,bread:90,oil:12},'قلّب البصل والبندورة لحد ما يتسبكوا، وافقس البيض فوقهم.'],
  ['بطاطا وبيض','egg','potato',1,25,0,{potato:220,egg:2,onion:40,oil:15,bread:60},'حمّر البطاطا المكعبات مع البصل، وضيف البيض بالآخر.'],
  ['فول مدمس','legume','bread',1,60,0,{fava:90,tomato:50,lemon:.5,oil:12,bread:90},'انقع الفول من الليل واسلقه لحد ما يطرى، اهرسه مع ليمون وثوم، والبندورة عالوجه.'],
  ['فتة حمص','legume','bread',2,60,0,{chickpea:70,yogurt:120,bread:90,lemon:.25,tahini:10},'خبز محمّص، فوقه حمص مسلوق ومرقته، ولبن مع طحينية وثوم.'],
  ['فلافل بيت','legume','bread',2,45,0,{chickpea:80,onion:20,parsley:.2,oil:30,bread:90,tomato:60},'اطحن الحمص المنقوع بدون سلق مع البصل والبقدونس، واقليه أقراص.'],
  ['فاصوليا بيضا ورز','legume','rice',1,80,0,{beans:70,paste:20,rice:80,onion:40,oil:12},'انقع الفاصوليا من الليل، اسلقها منيح، وكمّلها بصلصة رب البندورة.'],
  ['بازيلا وجزر ورز','veg','rice',1,40,0,{peas:150,carrot:40,paste:20,rice:80,oil:12,onion:30},'قلّب البصل، ضيف البازيلا والجزر ورب البندورة ومي، واتركها تستوي.'],
  ['ملوخية بدجاج','chicken','rice',3,75,0,{molokhia:130,chicken:200,rice:80,lemon:.5,oil:10},'اسلق الدجاج، ضيف الملوخية عالمرقة، وتقلية ثوم وكزبرة ناشفة.'],
  ['كوسا ببندورة ورز','veg','rice',1,40,0,{zucchini:250,tomato:120,rice:80,onion:40,oil:12},'قلّب البصل والكوسا، ضيف البندورة، واتركها تتسبك.'],
  ['معكرونة بصلصة بندورة','veg','pasta',1,25,0,{pasta:100,tomato:100,paste:20,onion:30,oil:12},'اسلق المعكرونة، وسبّك البندورة ورب البندورة مع البصل.'],
  ['معكرونة بلبن','dairy','pasta',1,20,0,{pasta:100,yogurt:200,parsley:.1,oil:6},'اسلق المعكرونة وبرّدها شوي، واخلطها بلبن وثوم وبقدونس.'],
  ['برغل ببندورة وحمص','legume','bulgur',1,40,0,{bulgur:90,tomato:150,onion:50,chickpea:25,oil:12},'سبّك البندورة، ضيف الحمص المسلوق والبرغل ومي، وغطّيه.'],
  ['كبسة دجاج','chicken','rice',3,80,0,{chicken:250,rice:100,carrot:40,onion:40,tomato:60,oil:12},'حمّر الدجاج مع البصل والبهار، ضيف البندورة ومي، وبعدين الرز.'],
  ['فاصوليا خضرا بزيت','veg','bread',1,45,0,{gbeans:220,tomato:120,onion:40,oil:15,bread:90},'قلّب البصل والفاصوليا، ضيف البندورة، وعلى نار هادية.'],
  ['مسقعة باذنجان','veg','bread',2,60,1,{eggplant:250,tomato:150,onion:40,oil:20,bread:90,chickpea:25},'حمّر الباذنجان، وطبقات مع البصل والحمص والبندورة، وعالفرن.'],
  ['عجة بقدونس','egg','bread',1,25,0,{egg:2,parsley:.25,onion:30,flour:20,oil:15,bread:90},'اخفق البيض مع البقدونس والبصل ورشة طحين، واقليها أقراص.'],
  ['كفتة بطحينية','meat','rice',3,70,1,{mince:130,potato:150,tahini:30,lemon:.5,rice:70,onion:30},'كفتة وبطاطا بالصينية، نص استواء بالفرن، وبعدين صب الطحينية والليمون.'],
  ['سبانخ ورز بلحمة','meat','rice',2,45,0,{spinach:250,mince:50,rice:80,onion:40,oil:10,lemon:.25},'حمّر اللحمة والبصل، ضيف السبانخ لحد ما تذبل، وعصرة ليمون.'],
  ['سبانخ وحمص','legume','bread',1,40,0,{spinach:250,chickpea:50,onion:40,oil:12,lemon:.25,bread:90},'قلّب البصل، ضيف السبانخ والحمص المسلوق، وعصرة ليمون.'],
  ['رز بشعيرية ولبن وسلطة','dairy','rice',1,30,0,{rice:80,vermi:20,yogurt:200,tomato:80,cucumber:80,oil:12},'حمّر الشعيرية، ضيف الرز ومي، وقدّمه مع لبن وسلطة.'],
  ['يخنة بطاطا ورز','veg','potato',1,45,0,{potato:220,paste:20,onion:40,rice:70,carrot:40,oil:10},'قلّب البصل، ضيف البطاطا والجزر ورب البندورة ومي، لحد ما تطرى.'],
  ['ملفوف مفلفل برز','veg','rice',1,40,0,{cabbage:300,rice:80,lemon:.5,oil:12,onion:30},'فرّط الملفوف وقلّبه مع بصل وكمون، ضيف الرز ومي وغطّيه.'],
  ['معكرونة بتونة','fish','pasta',2,25,0,{pasta:100,tuna:.5,paste:20,onion:30,oil:8},'سبّك رب البندورة مع البصل، وضيف التونة والمعكرونة المسلوقة.'],
  ['سلطة بطاطا وتونة','fish','potato',1,35,0,{potato:230,tuna:.5,egg:1,lemon:.5,parsley:.1,oil:10,onion:20},'بطاطا وبيض مسلوقين، مع التونة والبقدونس وعصير ليمون.'],
  ['مسخن','chicken','bread',3,90,1,{chicken:250,onion:200,oil:35,bread:140},'اشوي الدجاج، ذبّل البصل بالزيت والسماق، وفردهم عالخبز وعالفرن شوي.'],
  ['منسف لحمة','meat','rice',3,150,0,{lamb:200,jameed:40,rice:110,bread:60},'اسلق اللحمة، ذوّب الجميد وكمّل فيه السلق وإنت بتحرّك، وقدّمه عالرز والخبز.'],
  ['منسف دجاج','chicken','rice',3,90,0,{chicken:250,jameed:40,rice:100,bread:60},'اسلق الدجاج، كمّل بالجميد المذوّب على نار هادية، وقدّمه عالرز.'],
  ['بامية بلحمة ورز','meat','rice',3,100,0,{okra:180,lamb:100,paste:20,rice:80,onion:30,oil:8},'اسلق اللحمة، ضيف البامية ورب البندورة والثوم، واتركها تتسبك.'],
  ['كشري','legume','pasta',2,60,0,{rice:40,lentil:40,pasta:50,chickpea:20,paste:20,onion:60,oil:15},'رز وعدس سوا، معكرونة لحالها، وصلصة بندورة وبصل مقلي عالوجه.'],
  ['شوربة خضار وحمص','legume','bread',1,45,0,{potato:100,carrot:60,zucchini:80,onion:30,tomato:80,chickpea:40,bread:90,oil:8},'قطّع الخضرة، اسلقها مع الحمص، وبهّرها.'],
  ['سمك بالفرن وبطاطا','fish','potato',3,55,1,{fish:250,potato:250,lemon:.5,tomato:80,onion:40,oil:15},'سمك وبطاطا بصينية مع ليمون وكمون، وعالفرن لحد ما يستوي.']
].map((d, i) => ({id:i, name:d[0], prot:d[1], carb:d[2], treat:d[3], min:d[4], oven:!!d[5], per:d[6], how:d[7], soak:['chickpea', 'fava', 'beans'].find(k => d[6][k]), list:Object.entries(d[6])}));

FOOD.portions = o => o.adults + o.kids * .6;              // حصة الولد = 0.6 من حصة الكبير (تقدير)
FOOD.price = (o, id) => o.prices && o.prices[id] >= 0 ? o.prices[id] : FOOD.ING[id][3];
FOOD.allowed = o => FOOD.DISHES.filter(d => (o.oven || !d.oven) && !d.list.some(([k]) => o.no.includes(k)));

// حساب خطة كاملة: بنمشي يوم يوم، بنستعمل الموجود بالبيت قبل ما ينتهي، والباقي بنشتريه بدفعات حسب صلاحيته.
FOOD.evaluate = function (plan, o) {
  const P = FOOD.portions(o), stock = {}, buys = {}, s = P * .25;
  for (const p of o.pantry) stock[p.id] = {q:p.q, exp:p.exp};
  let used = 0;
  plan.forEach((dish, i) => {
    const day = i + 1;
    for (const [id, per] of dish.list) {
      let need = per * P; const st = stock[id];
      if (st && day <= st.exp) { const u = Math.min(st.q, need); st.q -= u; need -= u; used += u / FOOD.ING[id][2] * FOOD.price(o, id) }
      if (need < 1e-6) continue;
      const shelf = o.freezer && /meat|bread/.test(FOOD.ING[id][5]) ? 90 : FOOD.ING[id][4], b = buys[id] || (buys[id] = []);
      let last = b[b.length - 1];
      if (!last || day > last.end) { const at = !last && day <= shelf ? 1 : day; last = {day:at, end:at + shelf - 1, q:0, first:day, lastUse:day}; b.push(last) }
      last.q += need; last.lastUse = day;
    }
  });
  let cost = 0, spare = 0, waste = 0;
  for (const id in buys) { const g = FOOD.ING[id], pr = FOOD.price(o, id);
    for (const b of buys[id]) { b.packs = Math.ceil(b.q / g[2] - 1e-9); b.cost = b.packs * pr; cost += b.cost; if (g[4] <= 7) spare += (b.packs - b.q / g[2]) * pr } }
  for (const p of o.pantry) if (p.exp <= plan.length) waste += stock[p.id].q / FOOD.ING[p.id][2] * FOOD.price(o, p.id);
  let v = 0, meat = 0; const cnt = {}, ids = {};
  if (plan[0].soak) v += 3; // بدها نقع من الليلة اللي قبل، فما بتزبط لليوم
  plan.forEach((d, i) => {
    if (ids[d.id]) v += 5000; ids[d.id] = 1;
    cnt[d.prot] = (cnt[d.prot] || 0) + 1; if (cnt[d.prot] > 2) v += 1;
    if (d.prot === 'chicken' || d.prot === 'meat') meat++;
    if (i) { if (plan[i - 1].prot === d.prot) v += 1; if (plan[i - 1].carb === d.carb) v += .5 }
  });
  const w = [[.5, 0], [1, .45], [1, 1.6]][o.style], treat = plan.reduce((a, d) => a + d.treat, 0);
  const over = Math.max(0, cost - o.budget), short = Math.max(0, Math.min(o.meat, plan.length) - meat);
  const score = cost + waste * 1.5 + spare * .4 + v * s * w[0] - treat * s * w[1] + over * 25 + short * s * 60;
  return {cost, waste, spare, used, over, short, score, buys, left:stock};
};

FOOD.random = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };

// البحث: تبريد محاكى من بدايات عشوائية، وبعده فحص كل تبديل ممكن لحد ما ما يضل تحسين.
// locks: مصفوفة طبخات مثبّتة لكل يوم (أو null)
FOOD.solve = function (o, locks = [], runs = 8, steps = 3500, seed = 7) {
  const pool = FOOD.allowed(o), n = o.days, rnd = FOOD.random(seed), s = FOOD.portions(o) * .25;
  if (pool.length < n) return null;
  const free = []; for (let i = 0; i < n; i++) if (!locks[i]) free.push(i);
  const val = p => FOOD.evaluate(p, o).score, pick = () => pool[rnd() * pool.length | 0];
  let best = null, bv = Infinity;
  for (let r = 0; r < runs; r++) {
    let cur = Array.from({length:n}, (_, i) => locks[i] || pick()), cv = val(cur);
    for (let k = 0; k < steps && free.length; k++) {
      const hot = r % 2 ? 60 : 4, T = s * hot * Math.pow(.016 / hot, k / steps), nx = cur.slice(), i = free[rnd() * free.length | 0];
      if (free.length > 1 && rnd() < .3) { const j = free[rnd() * free.length | 0]; nx[i] = cur[j]; nx[j] = cur[i] } else nx[i] = pick();
      const nv = val(nx); if (nv <= cv || rnd() < Math.exp((cv - nv) / T)) { cur = nx; cv = nv }
    }
    for (let go = true; go;) { go = false;
      for (const i of free) {
        for (const d of pool) { const nx = cur.slice(); nx[i] = d; const nv = val(nx); if (nv < cv - 1e-9) { cur = nx; cv = nv; go = true } }
        for (const j of free) if (j > i) { const nx = cur.slice(); nx[i] = cur[j]; nx[j] = cur[i]; const nv = val(nx); if (nv < cv - 1e-9) { cur = nx; cv = nv; go = true } }
      } }
    if (cv < bv) { bv = cv; best = cur }
  }
  return best;
};
FOOD.swaps = (plan, i, o, n = 4) => FOOD.allowed(o).filter(d => !plan.some(x => x.id === d.id))
  .map(d => { const p = plan.slice(); p[i] = d; const e = FOOD.evaluate(p, o); return {dish:d, cost:e.cost, score:e.score} }).sort((a, b) => a.score - b.score).slice(0, n);
if (typeof module !== 'undefined') module.exports = FOOD;
