// Keeps every tool working without internet. build.sh fills in the version and the list of files.
const CACHE = 'tools-VERSION', FILES = [/*FILES*/];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, {cache: 'reload'})))).then(() => self.skipWaiting())));
// Other apps share this address, so only this site's own old copies are deleted
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('tools-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url); if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  // The list of reported sites: the newest one when online, the last one seen when not
  if (url.pathname.includes('/waqqef/data/')) return e.respondWith(fetch(e.request, {cache: 'no-cache'}).then(r => { if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open('waqqef-list').then(c => c.put(url.pathname, copy))); } return r; }).catch(() => caches.open('waqqef-list').then(c => c.match(url.pathname)).then(r => r || Response.error())));
  const key = url.origin + url.pathname.replace(/index\.html$/, '');
  e.respondWith(caches.open(CACHE).then(c => c.match(key)).then(r => r || fetch(e.request)));
});
