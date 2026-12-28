const $ = id => document.getElementById(id), t = WaqqefText.T.ar; let list = null;
function run() {
  const text = $('msg').value.trim(), r = text && Waqqef.check(text, list); document.body.dataset.level = r ? r.level : ''; $('why').textContent = ''; $('say').textContent = '';
  if (!r) return; $('say').textContent = t['v' + r.level[0].toUpperCase() + r.level.slice(1)];
  const seen = new Set();
  for (const w of r.why.concat(...r.links.map(l => l.why)).sort((a, b) => b.points - a.points)) { if (seen.has(w.code)) continue; seen.add(w.code); const b = Waqqef.BRANDS.find(x => x.key === w.brand), li = document.createElement('li'); li.textContent = (t.why[w.code] || w.code).replace('{b}', b ? b.ar : '').replace('{h}', w.host || '').replace('{t}', w.tld || ''); $('why').append(li); }
}
$('msg').oninput = run; fetch('data/reported.bin').then(r => r.arrayBuffer()).then(b => { list = Waqqef.openList(b); run(); });
