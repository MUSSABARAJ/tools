// يشتغل بدون نت بعد أول فتحة. النت أول، والنسخة المحفوظة إذا ما في نت.
const V = 'baytna-2', ALL = ['./', 'index.html', 'style.css', 'fonts/alexandria-arabic.woff2', 'fonts/alexandria-latin.woff2', 'food-core.js', 'safe-core.js', 'peace-core.js', 'ui.js', 'food.js', 'safety.js', 'peace.js', 'main.js'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(ALL)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('baytna-') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => { const u = new URL(e.request.url); if (e.request.method !== 'GET' || !/^https?:$/.test(u.protocol)) return; if (u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); caches.open(V).then(x => x.put(e.request, c)) } return r }).catch(() => caches.match(e.request, {ignoreSearch:true}).then(r => r || Response.error()))) });
