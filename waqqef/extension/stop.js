chrome.tabs.getCurrent(async tab => {
  const key = 'stop' + tab.id, d = (await chrome.storage.session.get(key))[key], $ = id => document.getElementById(id); if (!d) return;
  $('host').textContent = d.host;
  for (const w of d.why.sort((a, b) => b.points - a.points).slice(0, 4)) for (const l of ['ar', 'en']) {
    const li = document.createElement('li'), b = Waqqef.BRANDS.find(x => x.key === w.brand); li.lang = l; li.dir = l === 'ar' ? 'rtl' : 'ltr';
    li.textContent = (WaqqefText.T[l].why[w.code] || w.code).replace('{b}', b ? b[l] : '').replace('{t}', w.tld || ''); $('why').append(li);
  }
  $('back').onclick = () => chrome.tabs.update(tab.id, {url: 'chrome://newtab'});
  $('open').onclick = async () => { const {allowed = []} = await chrome.storage.session.get('allowed'); await chrome.storage.session.set({allowed: [...allowed, d.host]}); chrome.tabs.update(tab.id, {url: d.url}); };
});
