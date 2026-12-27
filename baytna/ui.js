// أدوات مشتركة: الحفظ عالجهاز، العدّادات، الأزرار، التنبيه
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const jd = x => (Math.round(x * 100) / 100).toFixed(2) + ' د.أ';
const count = (n, one, two, few, many) => n === 1 ? one : n === 2 ? two : n % 100 >= 3 && n % 100 <= 10 ? n + ' ' + few : n + ' ' + many;
const KEY = 'baytna1';
const START = () => ({ big:false,
  food:{adults:2, kids:2, days:7, budget:25, style:1, meat:2, oven:true, freezer:true, no:[], prices:{}, pantry:[{id:'rice', q:1000, exp:99}, {id:'tomato', q:1000, exp:2}, {id:'onion', q:500, exp:99}], sample:true, plan:null, lock:[], done:{}},
  safe:{preset:'flat', home:null, meet:'', num:'911', near:'', checks:{}, drills:[]},
  peace:{mode:'split', names:['', ''], items:['', '', ''], opts:['', '', '']} });
let S;
function load() {
  S = START(); let raw = null; try { raw = localStorage.getItem(KEY) } catch {}
  if (raw) try { const o = JSON.parse(raw); for (const k in S) S[k] = typeof S[k] === 'object' ? {...S[k], ...o[k]} : o[k] ?? S[k] }
    catch { S = START(); try { localStorage.setItem(KEY + '-damaged', raw) } catch {} } // بنحتفظ بالنسخة الخربانة بدل ما تنمسح مع أول حفظ
}
load();
const save = () => { let ok = true; try { localStorage.setItem(KEY, JSON.stringify(S)) } catch { ok = false } $('unsaved').hidden = ok };
let toastT; const toast = s => { $('toast').textContent = s; $('toast').classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => $('toast').classList.remove('on'), 2600) };
const copy = async s => { try { await navigator.clipboard.writeText(s); toast('انتسخ') } catch { toast('ما زبط النسخ من هالمتصفح') } };
const wa = s => 'https://wa.me/?text=' + encodeURIComponent(s);
// تبديل محتوى مع الحفاظ على مكان المؤشر والأقسام المفتوحة
function put(el, html) { const a = document.activeElement?.id, open = [...el.querySelectorAll('details[open]')].map(d => d.id);
  el.innerHTML = html; open.forEach(i => { if ($(i)) $(i).open = true }); if (a && el.querySelector('#' + CSS.escape(a))) $(a).focus({preventScroll:true}) }
const step = (id, v, lo, hi, by = 1, label = '', show = v) => `<span class="step"><button type="button" id="${id}-dn" data-step="${id}" data-by="${-by}" ${v <= lo ? 'disabled' : ''} aria-label="نقّص ${esc(label)}">−</button><output>${show}</output><button type="button" id="${id}-up" data-step="${id}" data-by="${by}" ${v >= hi ? 'disabled' : ''} aria-label="زيد ${esc(label)}">+</button></span>`;
const seg = (id, v, list, label) => `<div class="seg" role="group" aria-label="${esc(label)}">${list.map(([k, t]) => `<button type="button" id="${id}-${k}" data-seg="${id}" data-v="${k}" aria-pressed="${String(v) === String(k)}">${t}</button>`).join('')}</div>`;
const sw = (id, on, label) => `<button type="button" class="sw" id="${id}" role="switch" aria-checked="${!!on}" aria-label="${esc(label)}"></button>`;
async function savePng(canvas, filename) {
  const data = await new Promise(r => canvas.toBlob(r, 'image/png'));
  try { if (window.claude?.use) { const d = await window.claude.use('downloads'); if (!d) return toast('الحفظ مش متاح هون. خذ لقطة شاشة.'); await d.save({filename, data}) }
    else { const a = document.createElement('a'); a.href = URL.createObjectURL(data); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000) }
  } catch { toast('ما انحفظت الصورة') }
}
