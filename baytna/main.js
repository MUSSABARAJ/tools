{ // الرسومات: صينية أكل وغصن زيتون
const R = FOOD.random(11), dot = (x, y, r, f) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="${f}"/>`;
let s = '<ellipse cx="206" cy="166" rx="150" ry="146" fill="#7f1f0e"/>' + dot(200, 152, 148, '#e8e3da') + dot(200, 152, 134, '#c9c1b3') + dot(200, 152, 128, '#f5d98e');
for (let i = 0; i < 230; i++) { const a = R() * 6.283, r = Math.sqrt(R()) * 122, x = 200 + Math.cos(a) * r, y = 152 + Math.sin(a) * r; s += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="6" ry="2.3" fill="${R() < .5 ? '#fff0bd' : '#e3b955'}" transform="rotate(${R() * 180 | 0} ${x.toFixed(1)} ${y.toFixed(1)})"/>` }
for (let i = 0; i < 6; i++) { const a = i * 1.047 + .3, x = 200 + Math.cos(a) * 76, y = 152 + Math.sin(a) * 76; s += i % 2 ? dot(x + 2, y + 4, 31, '#b98a2e') + dot(x, y, 30, '#4a2447') + dot(x, y, 25, '#c99a5b') + dot(x - 6, y - 5, 5, '#a87a3e') + dot(x + 7, y + 6, 4, '#a87a3e') + dot(x + 5, y - 9, 3, '#a87a3e')
  : dot(x + 2, y + 4, 29, '#b98a2e') + dot(x, y, 28, '#cf3a22') + dot(x, y, 23, '#ec6a4c') + [0, 1, 2, 3].map(k => dot(x + Math.cos(k * 1.57) * 12, y + Math.sin(k * 1.57) * 12, 6, '#f7b26a')).join('') }
for (let i = 0; i < 26; i++) { const a = R() * 6.283, r = Math.sqrt(R()) * 112; s += dot(200 + Math.cos(a) * r, 152 + Math.sin(a) * r, 3.4, i % 3 ? '#3f7a34' : '#fff6e2') }
$('tray').innerHTML = s;
const leaf = (x, y, a, k = 1) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${k})"><path d="M0 0C22-25 66-25 94 0 66 21 22 21 0 0Z" fill="#c9d7a0"/><path d="M0 0C22 21 66 21 94 0Z" fill="#8fa65c"/><path d="M0 0H86" stroke="#6f8543" stroke-width="2"/></g>`;
const oil = (x, y) => `<path d="M${x} ${y - 38}V${y - 16}" stroke="#d9c79a" stroke-width="4"/><ellipse cx="${x}" cy="${y}" rx="17" ry="22" fill="#2b2338"/><ellipse cx="${x - 6}" cy="${y - 8}" rx="4" ry="7" fill="#8d84a3"/>`;
$('olive').innerHTML = '<path d="M20 262C110 236 230 180 352 40" fill="none" stroke="#d9c79a" stroke-width="8" stroke-linecap="round"/>' + [[62, 249, -88], [96, 236, 12], [140, 214, -98], [176, 194, 18], [212, 170, -108], [250, 140, 26], [282, 112, -118], [312, 82, 30], [345, 48, -52]].map(([x, y, a], i) => leaf(x, y, a, i === 8 ? .8 : 1)).join('') + oil(128, 262) + oil(222, 208) + oil(166, 246);
const show = {home:() => {}, food:showFood, safety:showSafety, peace:showPeace};
function go() { const h = location.hash.slice(1), v = show[h] ? h : 'home'; for (const k in show) $('v-' + k).hidden = k !== v;
  document.body.classList.toggle('at-home', v === 'home'); document.querySelectorAll('#top nav a').forEach(a => a.hash === '#' + v ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')); show[v](); scrollTo(0, 0) }
const big = () => { document.documentElement.classList.toggle('big', S.big); $('big').setAttribute('aria-pressed', S.big) };
$('big').onclick = () => { S.big = !S.big; save(); big() };
addEventListener('hashchange', go);
addEventListener('storage', e => { if (e.key === KEY) { load(); big(); go() } }); // نافذة ثانية حفظت: منعرض آخر نسخة بدل ما نمسحها
 big(); go();
if ('serviceWorker' in navigator && /github\.io$|^localhost$/.test(location.hostname)) navigator.serviceWorker.register('sw.js').catch(() => {});
}
