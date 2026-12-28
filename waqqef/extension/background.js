// Compares each address you open with the list and the known tricks, on this device. It never reads page content and sends nothing.
importScripts('core.js');
const list = fetch(chrome.runtime.getURL('data/reported.bin')).then(r => r.arrayBuffer()).then(b => Waqqef.openList(b)).catch(() => null);
chrome.webNavigation.onBeforeNavigate.addListener(async e => {
  if (e.frameId !== 0 || !/^https?:/.test(e.url)) return;
  const r = Waqqef.checkLink(e.url, await list); if (!r || r.why.reduce((s, w) => s + w.points, 0) < 6) return;
  const {allowed = []} = await chrome.storage.session.get('allowed'); if (allowed.includes(r.host)) return;
  // The details go through storage, since an address in the page's own URL could be forged by a site
  await chrome.storage.session.set({['stop' + e.tabId]: {url: e.url, host: r.host, why: r.why}});
  chrome.tabs.update(e.tabId, {url: chrome.runtime.getURL('stop.html')});
}, {url: [{schemes: ['http', 'https']}]});
chrome.tabs.onRemoved.addListener(id => chrome.storage.session.remove('stop' + id));
