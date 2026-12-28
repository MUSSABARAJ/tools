// Builds data/reported.bin from the public Phishing.Database list (MIT licence).
// node tools/build-list.js <folder with phishing-domains-ACTIVE*.txt> <popular sites csv: rank,domain>
const fs = require('fs'), path = require('path'), {makeList, openList} = require('../core.js');
const [dir, popular] = process.argv.slice(2), hosts = new Set();
for (const f of fs.readdirSync(dir)) if (/^phishing-domains-ACTIVE\d+\.txt$/.test(f))
  for (const l of fs.readFileSync(path.join(dir, f), 'utf8').split('\n')) { const h = l.trim().toLowerCase().replace(/^www\./, ''); if (/^[a-z0-9.-]+\.[a-z0-9-]+$/.test(h)) hosts.add(h); }
if (hosts.size < 50000) throw new Error('list too small, keeping the old one: ' + hosts.size);
// Big services people use every day get onto the list by mistake
let dropped = 0;
if (popular) fs.readFileSync(popular, 'utf8').split('\n').slice(0, 100000).forEach(l => { const d = (l.trim().split(',')[1] || '').replace(/^www\./, ''); if (hosts.delete(d)) dropped++; });
const all = [...hosts], bin = makeList(all), list = openList(bin.buffer), out = path.join(__dirname, '../data');
for (let i = 0; i < all.length; i += 97) if (!list.has(all[i])) throw new Error('lost ' + all[i]);
fs.writeFileSync(path.join(out, 'reported.bin'), bin);
fs.writeFileSync(path.join(out, 'reported.json'), JSON.stringify({count: all.length, date: new Date().toISOString().slice(0, 10), source: 'github.com/Phishing-Database/Phishing.Database'}));
console.log(all.length, 'hosts,', dropped, 'popular sites dropped,', bin.length, 'bytes');
