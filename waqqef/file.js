// Looks inside a file on this device: Android apps, disguised programs, PDF tricks and QR pictures. Nothing is uploaded.
(function (root) {
'use strict';
const PERMS = [
  ['BIND_ACCESSIBILITY_SERVICE', 6, 'pAccess'], ['RECEIVE_SMS', 5, 'pSms'], ['READ_SMS', 5, 'pSms'], ['BIND_NOTIFICATION_LISTENER_SERVICE', 4, 'pNotif'],
  ['BIND_DEVICE_ADMIN', 4, 'pAdmin'], ['SYSTEM_ALERT_WINDOW', 3, 'pOverlay'], ['REQUEST_INSTALL_PACKAGES', 3, 'pInstall'], ['MEDIA_PROJECTION', 3, 'pScreen'], ['READ_CONTACTS', 1, 'pContacts']
];
const RUNS = /\.(exe|scr|msi|bat|cmd|com|pif|vbs|vbe|js|jse|wsf|hta|lnk|ps1|jar|reg|iso|img|dmg|pkg)$/i;

async function inflate(bytes, limit = 30e6) {
  const reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), parts = []; let n = 0;
  for (;;) { const {done, value} = await reader.read(); if (done) break; n += value.length; if (n > limit) { reader.cancel(); throw new Error('too big'); } parts.push(value); }
  const out = new Uint8Array(n); let at = 0; for (const p of parts) { out.set(p, at); at += p.length; } return out;
}
// Reads the table at the end of a zip: [{name, method, size, start}]
async function zipList(file) {
  const tail = new Uint8Array(await file.slice(Math.max(0, file.size - 66000)).arrayBuffer()), v = new DataView(tail.buffer);
  let e = tail.length - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('no table');
  const size = v.getUint32(e + 12, true), from = v.getUint32(e + 16, true);
  if (size > 5e7) throw new Error('too big');
  const dir = new Uint8Array(await file.slice(from, from + size).arrayBuffer()), d = new DataView(dir.buffer), out = [], dec = new TextDecoder();
  for (let i = 0; i + 46 <= dir.length && d.getUint32(i, true) === 0x02014b50;) {
    const n = d.getUint16(i + 28, true);
    out.push({name: dec.decode(dir.subarray(i + 46, i + 46 + n)), method: d.getUint16(i + 10, true), size: d.getUint32(i + 20, true), start: d.getUint32(i + 42, true)});
    i += 46 + n + d.getUint16(i + 30, true) + d.getUint16(i + 32, true);
  }
  return out;
}
async function zipRead(file, entry) {
  const h = new DataView(await file.slice(entry.start, entry.start + 30).arrayBuffer());
  if (h.getUint32(0, true) !== 0x04034b50) throw new Error('bad entry');
  const at = entry.start + 30 + h.getUint16(26, true) + h.getUint16(28, true);
  const raw = new Uint8Array(await file.slice(at, at + entry.size).arrayBuffer());
  return entry.method === 0 ? raw : inflate(raw);
}
// The manifest keeps its words in one or two bytes a letter; dropping the zero bytes makes both readable
function words(bytes) { let s = ''; const b = bytes.filter(x => x); for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return s; }

async function readQr(file) {
  const pic = await createImageBitmap(file), k = Math.min(1, 1400 / Math.max(pic.width, pic.height)), c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(pic.width * k)); c.height = Math.max(1, Math.round(pic.height * k));
  const g = c.getContext('2d'); g.drawImage(pic, 0, 0, c.width, c.height);
  if (!root.jsQR) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'jsqr.js'; s.onload = ok; s.onerror = no; document.head.append(s); });
  const px = g.getImageData(0, 0, c.width, c.height), r = root.jsQR(px.data, c.width, c.height); return r && r.data;
}

async function checkFile(file) {
  const why = [], add = (code, points, extra) => why.push({code, points, ...extra}), name = file.name, out = {name, size: file.size, why, qr: null, hash: null, kind: 'other'};
  const head = new Uint8Array(await file.slice(0, 8).arrayBuffer()), is = (...b) => b.every((x, i) => head[i] === x);
  if (/[\u202a-\u202e\u2066-\u2069]/.test(name)) add('fFlip', 7);
  if (/\.(pdf|docx?|xlsx?|jpe?g|png|mp4|txt|zip)\s*\.[a-z0-9]{2,5}$/i.test(name) && (RUNS.test(name) || /\.apk$/i.test(name))) add('fDouble', 7);
  if (is(0x4d, 0x5a) && !/\.(exe|dll|scr|sys|com)$/i.test(name)) add('fHidden', 8);
  else if (is(0x4d, 0x5a) || RUNS.test(name)) { out.kind = 'program'; add('fProgram', 4); }
  if (/\.(docm|xlsm|pptm|xlam)$/i.test(name)) add('fMacro', 5);

  if (file.type.startsWith('image/') && !why.length) { out.kind = 'image'; try { out.qr = await readQr(file); } catch { /* not a readable picture */ } return out; }
  if (is(0x50, 0x4b)) {
    try {
      const list = await zipList(file), man = list.find(x => x.name === 'AndroidManifest.xml');
      if (man) {
        out.kind = 'apk'; if (!/\.apk$/i.test(name)) add('fHidden', 6);
        add('fApk', 3); const w = words(await zipRead(file, man)), had = new Set();
        for (const [p, points, code] of PERMS) if (!had.has(code) && w.includes(p)) { had.add(code); add(code, points); }
      } else if (list.some(x => /\.apk$/i.test(x.name))) { out.kind = 'apk'; add('fBundle', 5); }
      else if (list.some(x => /vbaProject\.bin$/i.test(x.name))) add('fMacro', 5);
      else if (list.some(x => RUNS.test(x.name))) add('fZipRun', 5);
    } catch { if (/\.x?apks?$/i.test(name)) { out.kind = 'apk'; add('fBroken', 6); } }
  } else if (/\.x?apks?$/i.test(name)) { out.kind = 'apk'; add('fBroken', 6); }
  if (is(0x25, 0x50, 0x44, 0x46)) {
    out.kind = 'pdf'; const t = new TextDecoder('latin1').decode(await file.slice(0, 2e7).arrayBuffer());
    if (/\/Launch\b/.test(t)) add('fPdfRun', 6); else if (/\/(JavaScript|JS)\b/.test(t)) add('fPdfJs', 3);
    out.text = [...new Set((t.match(/\/URI\s*\((https?:[^)]{4,300})\)/g) || []).map(x => x.replace(/^\/URI\s*\(/, '').slice(0, -1)))].slice(0, 30).join('\n');
  }
  if (file.size < 3e8) try { out.hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', await file.arrayBuffer()))].map(b => b.toString(16).padStart(2, '0')).join(''); } catch { /* no hash, no link */ }
  return out;
}
root.WaqqefFile = {checkFile};
})(self);
