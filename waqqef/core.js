// The checking engine. Runs in the page, in the browser extension and in Node tests. Sends nothing anywhere.
(function (root) {
'use strict';

// Real sites. [key, Arabic name, English name, words that name it, its own domains]
const BRANDS = [
  ['absher', 'أبشر', 'Absher', ['absher', 'ابشر'], ['absher.sa']],
  ['najiz', 'ناجز', 'Najiz', ['najiz', 'ناجز'], ['najiz.sa']],
  ['nafath', 'نفاذ', 'Nafath', ['nafath', 'نفاذ'], ['nafath.sa', 'iam.gov.sa']],
  ['spl', 'سبل (البريد السعودي)', 'SPL (Saudi Post)', ['splonline', 'saudipost', 'saudi post', 'سبل', 'البريد السعودي'], ['splonline.com.sa', 'sp.com.sa']],
  ['musaned', 'مساند', 'Musaned', ['musaned', 'مساند'], ['musaned.com.sa']],
  ['qiwa', 'قوى', 'Qiwa', ['qiwa', 'منصه قوي'], ['qiwa.sa']],
  ['nusuk', 'نسك', 'Nusuk', ['nusuk', 'منصه نسك'], ['nusuk.sa']],
  ['sadad', 'سداد', 'SADAD', ['sadad'], ['sadad.com']],
  ['rajhi', 'مصرف الراجحي', 'Al Rajhi Bank', ['alrajhi', 'rajhi', 'الراجحي'], ['alrajhibank.com.sa', 'alrajhibank.com.jo', 'alrajhi-capital.sa', 'alrajhi-capital.com']],
  ['snb', 'البنك الأهلي السعودي', 'Saudi National Bank', ['alahli', 'snb', 'الاهلي السعودي'], ['alahli.com', 'alahli.com.sa']],
  ['riyad', 'بنك الرياض', 'Riyad Bank', ['riyadbank', 'بنك الرياض'], ['riyadbank.com', 'riyadbank.com.sa']],
  ['alinma', 'مصرف الإنماء', 'Alinma Bank', ['alinma', 'مصرف الانماء', 'بنك الانماء'], ['alinma.com']],
  ['albilad', 'بنك البلاد', 'Bank Albilad', ['bankalbilad', 'albilad', 'بنك البلاد'], ['bankalbilad.com', 'bankalbilad.com.sa']],
  ['stc', 'stc', 'stc', ['stcbank', 'stcpay', 'stc bank', 'stc pay'], ['stc.com.sa', 'stcbank.com.sa', 'stcpay.com.sa']],
  ['sanad', 'سند', 'Sanad', ['sanadjo', 'sanad jo', 'تطبيق سند', 'منصه سند'], ['sanad.gov.jo']],
  ['jopost', 'البريد الأردني', 'Jordan Post', ['jordanpost', 'jordan post', 'jopost', 'البريد الاردني'], ['jordanpost.com.jo', 'myjobox.jo']],
  ['arabbank', 'البنك العربي', 'Arab Bank', ['arabbank', 'البنك العربي'], ['arabbank.com', 'arabbank.jo', 'arabbank.com.jo']],
  ['hbtf', 'بنك الإسكان', 'Housing Bank', ['hbtf', 'بنك الاسكان'], ['hbtf.com', 'hbtf.com.jo']],
  ['jib', 'البنك الإسلامي الأردني', 'Jordan Islamic Bank', ['jordanislamicbank', 'الاسلامي الاردني'], ['jordanislamicbank.com']],
  ['etihad', 'بنك الاتحاد', 'Bank al Etihad', ['bankaletihad', 'بنك الاتحاد'], ['bankaletihad.com']],
  ['capital', 'كابيتال بنك', 'Capital Bank', ['capitalbankjo', 'كابيتال بنك'], ['capitalbank.jo']],
  ['cab', 'بنك القاهرة عمان', 'Cairo Amman Bank', ['cairoamman', 'القاهره عمان'], ['cab.jo']],
  ['efawateer', 'إي فواتيركم', 'eFAWATEERcom', ['efawateer', 'فواتيركم'], ['efawateercom.jo']],
  ['umniah', 'أمنية', 'Umniah', ['umniah'], ['umniah.com']],
  ['zain', 'زين', 'Zain', ['zaincash'], ['zain.com']],
  ['aramex', 'أرامكس', 'Aramex', ['aramex', 'ارامكس'], ['aramex.com']],
  ['dhl', 'DHL', 'DHL', ['dhl'], ['dhl.com', 'dhl.de']],
  ['whatsapp', 'واتساب', 'WhatsApp', ['whatsapp', 'watsapp', 'whatsap'], ['whatsapp.com', 'whatsapp.net', 'wa.me']],
  ['telegram', 'تيليجرام', 'Telegram', ['telegram'], ['telegram.org', 'telegram.me', 't.me', 'telegra.ph', 'telegram.dog']],
  ['facebook', 'فيسبوك', 'Facebook', ['facebook'], ['facebook.com', 'fb.com', 'fb.me', 'facebook.net', 'messenger.com']],
  ['instagram', 'إنستغرام', 'Instagram', ['instagram'], ['instagram.com', 'ig.me', 'cdninstagram.com']],
  ['snapchat', 'سناب شات', 'Snapchat', ['snapchat'], ['snapchat.com']],
  ['tiktok', 'تيك توك', 'TikTok', ['tiktok'], ['tiktok.com', 'tiktokcdn.com', 'tiktokv.com', 'tiktokv.us', 'tiktokv.eu', 'tiktokw.us', 'tiktokcdn-us.com', 'tiktokcdn-eu.com', 'tiktokpangle.us', 'tiktokpangle-b.us', 'tiktokpangle-cdn-us.com', 'tiktokglobalshopv.com', 'tiktok-minis.com', 'tiktok-minis.us', 'tiktokminis.us', 'tiktok-row.net', 'tiktokshop.com']],
  ['google', 'جوجل', 'Google', ['google'], ['google.com', 'google.jo', 'google.com.sa', 'google.sa', 'goo.gl', 'googleapis.com', 'g.co', 'withgoogle.com', 'googleblog.com', 'googlesource.com', 'googleusercontent.com', 'googlevideo.com', 'googleadservices.com', 'googlesyndication.com', 'googletagmanager.com', 'google-analytics.com', 'googletagservices.com', 'googledomains.com', 'googlezip.net', 'googlemail.com', 'googlehosted.com', 'googleforwork.com', 'googleapis.cn', 'google.net', 'google.org', 'google.cat', 'googlecloud.com', 'thinkwithgoogle.com', 'googledrive.com']],
  ['apple', 'أبل', 'Apple', ['appleid', 'icloud'], ['apple.com', 'icloud.com', 'icloud-content.com', 'apple.news', 'icloud.com.cn']],
  ['microsoft', 'مايكروسوفت', 'Microsoft', ['microsoft', 'office365'], ['microsoft.com', 'live.com', 'office.com', 'office365.com', 'microsoftonline.com', 'outlook.com', 'windows.com', 'microsoft365.com', 'windows.net', 'microsoftonline-p.com', 'microsoftedge.com', 'microsoftapp.net', 'microsoftstream.com', 'onmicrosoft.com', 'microsoftazuread-sso.com', 'microsoftpersonalcontent.com', 's-microsoft.com', 'microsoft.us', 'microsoft.net', 'microsofttranslator.com', 'office365.us']],
  ['netflix', 'نتفلكس', 'Netflix', ['netflix'], ['netflix.com', 'netflix.net']],
  ['paypal', 'PayPal', 'PayPal', ['paypal'], ['paypal.com', 'paypal.me', 'paypalobjects.com']],
  ['amazon', 'أمازون', 'Amazon', ['amazon'], ['amazon.com', 'amazon.sa', 'amazon.ae', 'amazon.eg', 'amazon.de', 'amazon.co.uk', 'amazon.fr', 'amazon.es', 'amazon.it', 'amazon.in', 'amazon.co.jp', 'amazon.ca', 'amazon.com.au', 'amazon.com.br', 'amazon.com.tr', 'amazon.com.mx', 'amazon.nl', 'amazon.se', 'amazon.pl', 'amazon.ie', 'amazon.sg', 'amazon.com.be', 'amazonaws.com', 'amazon.dev', 'media-amazon.com', 'ssl-images-amazon.com', 'amazon-adsystem.com', 'amazonvideo.com', 'amazontrust.com', 'amazonalexa.com', 'amazonses.com', 'amazonpay.com', 'amazoncognito.com', 'amazon.co.za', 'amazon-dss.com', 'aboutamazon.com', 'amazonmusic.com', 'amazon.eu', 'images-amazon.com', 'payments-amazon.com', 'amazoncrl.com', 'amazon-ads-attestation.com', 'amazonaws.com.cn']],
  ['binance', 'بينانس', 'Binance', ['binance'], ['binance.com', 'binance.org', 'binance.us', 'binance.vision']],
  ['metamask', 'MetaMask', 'MetaMask', ['metamask'], ['metamask.io']],
  ['steam', 'Steam', 'Steam', ['steamcommunity'], ['steamcommunity.com', 'steampowered.com']]
].map(([key, ar, en, words, domains]) => ({key, ar, en, words, domains}));

const SHORT = new Set('bit.ly tinyurl.com is.gd cutt.ly rb.gy t.ly shorturl.at ow.ly buff.ly tiny.cc rebrand.ly s.id v.gd soo.gd shrtco.de urlz.fr qr.ae lnkd.in did.li surl.li t.co goo.gl'.split(' '));
const HOSTING = 'pages.dev workers.dev vercel.app netlify.app web.app firebaseapp.com blogspot.com weebly.com weeblysite.com wixsite.com wixstudio.com github.io glitch.me repl.co herokuapp.com 000webhostapp.com r2.dev ipfs.io dweb.link webflow.io godaddysites.com square.site mystrikingly.com jimdosite.com duckdns.org ewp.live codeanyapp.com ngrok.io ngrok-free.app trycloudflare.com onrender.com framer.app myshopify.com wordpress.com surge.sh azurewebsites.net'.split(' ');
const CHEAP = new Set('top xyz icu cyou cfd sbs click live shop online site buzz rest monster quest vip win loan bond lol lat autos beauty hair skin makeup mom pics cam zip mov tk ml ga cf gq club work fit support info'.split(' '));
const TLDS = 'com|net|org|edu|gov|sa|jo|ae|eg|kw|qa|bh|om|iq|ps|lb|sy|ye|ma|dz|tn|ly|sd|tr|io|co|me|app|dev|ai|gg|cc|tv|us|uk|de|fr|es|it|nl|ru|cn|in|pk|id|my|ph|br|mx|ca|au|ch|be|se|pl|pt|gr|ro|to|biz|name|store|link|page|web|cloud|tech|pro|gl|ws|pw|su|eu|asia|world|today|space|website|digital|finance|money|bank|host|fun|' + [...CHEAP].join('|');
const URL_RE = new RegExp('(?:(?:https?|hxxps?|ftp)://[^\\s<>"\'،؛]+)|(?:(?<![\\w@.-])(?:[a-z0-9-]+\\.)+(?:' + TLDS + ')(?![\\w.-]*@)(?![a-z0-9-])(?::\\d+)?(?:[/?#][^\\s<>"\'،؛]*)?)', 'giu');

const HIDDEN = /[\u00ad\u061c\u200b-\u200f\u202a-\u202e\u2060-\u2064\ufeff]/g;
const toLatinDigits = s => s.replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
function plain(s) {
  return toLatinDigits(s.normalize('NFKC').replace(HIDDEN, '')).toLowerCase()
    .replace(/[\u064b-\u065f\u0670\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/[ \t]+/g, ' ');
}

function siteOf(host) {
  const p = host.split('.'), n = p.length;
  if (n <= 2) return host;
  return p.slice(p[n - 1].length === 2 && /^(com|co|gov|net|org|edu|ac|mil|sch|med|pub|name)$/.test(p[n - 2]) ? -3 : -2).join('.');
}
// google.jo, google.com.eg: Google holds its name in every country. Address endings such as .google belong to the company itself
const HOUSE = /(?:^|\.)google\.(?:com?\.)?[a-z]{2}$|\.(google|microsoft|amazon|apple|netflix)$/;
const under = (host, d) => host === d || host.endsWith('.' + d);

const LOOKS = {а: 'a', е: 'e', о: 'o', р: 'p', с: 'c', у: 'y', х: 'x', і: 'i', ј: 'j', ѕ: 's', ԁ: 'd', һ: 'h', ո: 'n', α: 'a', ο: 'o', ρ: 'p', ν: 'v', ι: 'i', κ: 'k', τ: 't', ı: 'i', ɡ: 'g', ӏ: 'l', ł: 'l', ø: 'o'};
const skeleton = s => [...s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '')].map(c => LOOKS[c] || c).join('')
  .replace(/0/g, 'o').replace(/[1|]/g, 'l').replace(/3/g, 'e').replace(/5/g, 's').replace(/4/g, 'a').replace(/rn/g, 'm').replace(/vv/g, 'w');
// One letter added, dropped, changed, or two neighbours swapped
function oneOff(a, b) {
  if (a === b || Math.abs(a.length - b.length) > 1) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  const x = a.slice(i), y = b.slice(i);
  return x.slice(1) === y || x === y.slice(1) || x.slice(1) === y.slice(1) || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
}

// Bloom filter over reported phishing hosts. File: 4 bytes bit count, 4 bytes hash count, then the bits.
function hash2(s) {
  let a = 0x811c9dc5, b = 0x9747b28c;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 0x01000193); b = Math.imul(b ^ c, 0x5bd1e995); b ^= b >>> 13; }
  a ^= a >>> 16; a = Math.imul(a, 0x85ebca6b); a ^= a >>> 13; b = Math.imul(b ^ (b >>> 15), 0xc2b2ae35); b ^= b >>> 16;
  return [a >>> 0, (b | 1) >>> 0];
}
function openList(buf) {
  const v = new DataView(buf), m = v.getUint32(0, true), k = v.getUint32(4, true), bits = new Uint8Array(buf, 8);
  if (bits.length * 8 < m || !k) throw new Error('bad list');
  return {has(host) { const [a, b] = hash2(host); for (let i = 0; i < k; i++) { const p = (a + i * b) % m; if (!(bits[p >> 3] & (1 << (p & 7)))) return false; } return true; }};
}
function makeList(hosts, bitsPer = 20) {
  const m = Math.ceil(hosts.length * bitsPer / 8) * 8, k = Math.round(bitsPer * 0.693), out = new Uint8Array(8 + m / 8), v = new DataView(out.buffer);
  v.setUint32(0, m, true); v.setUint32(4, k, true);
  for (const h of hosts) { const [a, b] = hash2(h); for (let i = 0; i < k; i++) { const p = (a + i * b) % m; out[8 + (p >> 3)] |= 1 << (p & 7); } }
  return out;
}

const isIp = h => /^\d{1,3}(\.\d{1,3}){3}$/.test(h) || h.startsWith('[');

// What one link shows about itself
function checkLink(raw, list) {
  const why = [], add = (code, points, extra) => why.push({code, points, ...extra});
  let text = raw.replace(HIDDEN, '').replace(/^hxxp/i, 'http').replace(/[).,!?؟»\]}*_]+$/, '');
  if (!/^[a-z]+:\/\//i.test(text)) text = 'http://' + text;
  let url; try { url = new URL(text); } catch { return null; }
  const host = url.hostname.toLowerCase().replace(/\.$/, ''), site = siteOf(host), bare = host.replace(/^www\./, '');
  const seen = (text.split('://')[1] || '').split(/[/?#]/)[0].split('@').pop().split(':')[0].toLowerCase();
  const tld = host.split('.').pop(), out = {shown: raw, host, site, why, real: null};
  if (!host.includes('.') && !isIp(host)) return null;

  const house = HOUSE.exec(host), own = house ? BRANDS.find(b => b.key === (house[1] || 'google')) : BRANDS.find(b => b.domains.some(d => under(host, d)));
  if (/(^|\.)gov\.(sa|jo)$/.test(site) || under(host, 'gov.sa') || under(host, 'gov.jo')) out.real = {gov: tld};
  else if (own) out.real = {brand: own.key};

  if (url.username) add('at', 6);
  if (/\.(apk|xapk|apks|exe|scr|msi|bat|jar|dmg)$/i.test(url.pathname)) add('file', 5);
  if (out.real) return out;

  if (isIp(host)) add('ip', 5);
  const home = HOSTING.find(h => under(host, h) || (h === 'blogspot.com' && /\.blogspot\.[a-z.]+$/.test(host)));
  const label = home ? host.slice(0, -home.length - 1) : host;
  const skel = skeleton(seen), odd = /[^\x00-\x7f]/.test(seen) || /(^|\.)xn--/.test(host);
  let fake = null;
  for (const b of BRANDS) {
    if (fake) break;
    for (const w of b.words) {
      if (!/^[a-z0-9]+$/.test(w)) continue;
      const parts = label.split(/[.-]/), sk = skel.split(/[.-]/), name = site.split('.')[0], sw = skeleton(w);
      // Short names must stand alone (dhl-track.top); longer ones count anywhere in the address
      const inside = w.length < 6 || w === 'icloud' ? parts.includes(w) : label.replace(/-/g, '').includes(w);
      const dressed = !inside && w.length >= 5 && (sk.includes(sw) || (w.length >= 6 && w !== 'icloud' && sk.some(p => p.includes(sw))));
      const near = !inside && !dressed && w.length >= 6 && w !== 'icloud' && parts.concat(name).some(p => p.length >= 6 && p !== 'finance' && oneOff(p, w));
      if (inside || dressed || near) { fake = b; add(inside ? 'brand' : 'lookalike', inside ? 6 : 7, {brand: b.key}); break; }
    }
    // The real domain written at the front of somebody else's: absher.sa.verify-user.top
    if (!fake && b.domains.some(d => host.startsWith(d + '.') || host.includes('.' + d + '.'))) { fake = b; add('brand', 7, {brand: b.key}); }
  }
  if (!fake && /(^|[.-])gov([.-]|$)/.test(host) && !/(^|\.)(gov|gouv|gob)(\.[a-z]{2})?$/.test(host)) add('fakegov', 6);
  if (odd && !fake) add('letters', /[^\x00-\x7f]/.test(seen) && /[a-z]/.test(seen.split('.').slice(0, -1).join('')) ? 6 : 2);
  if (list && (list.has(host) || list.has(bare))) {
    // Companies in these two countries prove who they are to get a .sa or .jo name, so a listed one is usually a hacked real site
    if (tld === 'sa' || tld === 'jo') add('listedlocal', 3); else add('listed', 8);
  }
  if (SHORT.has(site) || SHORT.has(host)) add('short', 3);
  if (home && !fake) add('hosting', 1);
  if (CHEAP.has(tld)) add('cheap', 2, {tld});
  if (url.protocol === 'http:' && /^http:/i.test(raw)) add('plain', 1);
  if ((site.match(/-/g) || []).length >= 2 || label.split('.').length > 4) add('messy', 2);
  if (/(login|signin|verify|secure|update|account|wallet|confirm|unlock|otp|payment|refund|bank)/.test(host + url.pathname) && why.length) add('bait', 2);
  return out;
}

const near = (a, b, n = 45) => new RegExp(`(?:${a})[^.!؟?\\n]{0,${n}}(?:${b})|(?:${b})[^.!؟?\\n]{0,${n}}(?:${a})`, 'u');
const CODE = 'رمز|الكود|كود|رقم التحقق|otp|verification code|security code|the code|6 digit|6-digit|one.time (?:code|password)';
// What the words of the message are trying to do. Tested against text already passed through plain().
const RULES = [
  ['otp', 7, near('ارسل|ارسلي|ابعث|ابعت|بعث|تبعت|تبعث|اعطيني|اعطني|عطني|عطيني|زودنا|زودني|شاركنا|قل لي|احكيلي|send me|send us|give me|tell me|forward|share it|reply with|share the', CODE)],
  ['otp', 7, /(?:وصلك|بيوصلك|رح يوصلك|بيجيك|يجيك|جاك).{0,30}(?:رمز|كود).{0,60}(?:ابعث|ابعت|ارسل|عطني|اعطيني|زودني)|(?:رمز|كود).{0,30}(?:بالغلط|بالخطا)|code.{0,30}by mistake/u],
  ['secret', 6, near('ادخل|ادخال|اكتب|ارسل|ابعث|ابعت|زودنا|تزويدنا|اعطيني|تحديث|enter|send|provide|reply with|confirm', 'رقم البطاقه|رقم بطاقتك|بيانات بطاقتك|بيانات البطاقه|معلومات البطاقه|الرقم السري|كلمه السر|كلمه المرور|cvv|رمز الامان|card number|card details|your password|your pin|seed phrase|recovery phrase|12 words')],
  ['blackmail', 8, /(?:صورك|صورتك|فيديوهاتك|فيديو لك|تسجيلات لك|مقاطعك).{0,80}(?:انشر|نشر|افضح|فضح|لاهلك|لاصحابك|اصدقايك|ادفع|حول)|(?:انشر|بنشر|افضح|بفضح).{0,60}(?:صورك|صورتك|فيديو|مقاطعك)|(?:your|you).{0,40}(?:video|photos|webcam|nudes).{0,120}(?:pay|send|bitcoin|friends|family)/u],
  ['remote', 7, /any ?desk|team ?viewer|rust ?desk|quick ?support|ultra ?viewer|ايني ?ديسك|اني ?ديسك|تيم ?فيور|شارك شاشتك|مشاركه الشاشه|share your screen/u],
  ['officer', 6, /(?:معك|انا|نحن|نحنا|معاك).{0,20}(?:الضابط|الملازم|النقيب|الرايد|العقيد|المباحث|المخابرات|البحث الجنايي|الجرايم الالكترونيه|النيابه|المدعي العام)|(?:قضيه|مذكره|امر قبض|تعميم).{0,30}(?:بحقك|ضدك|عليك|باسمك)|warrant.{0,20}arrest|this is (?:officer|detective)/u],
  // iPhones switch off links from strangers until you answer, so scammers ask for any reply
  ['activate', 7, /(?:الرد|رد|ارسل|اكتب|اجب)(?: علي)? ?(?:ب|بـ|بحرف|برقم)? ?["'«(]?(?:y|yes|1|نعم)(?![\p{L}\p{N}])[^\n]{0,90}(?:رابط|تفعيل|افتح|فتح)|(?:reply|respond|answer)(?: with| to)? ?["'(]?(?:y|yes|1)(?![\p{L}\p{N}]).{0,110}(?:link|activat|open|safari|browser)/u],
  ['secrecy', 4, /(?:لا تخبر|لا تحكي ل|ما تحكي ل|لا تقول ل|ما تقول ل|لا تبلغ).{0,25}(?:حدا|احد|اهلك|البنك|زوج|اي شخص)|(?:don'?t|do not) tell (?:anyone|your|the bank)/u],
  ['newnumber', 6, /(?:هاد|هذا|هاي).{0,10}رقمي الجديد|رقمي (?:الجديد|الثاني).{0,80}(?:حول|محتاج|ضروري)|(?:تلفوني|جوالي|موبايلي).{0,20}(?:انكسر|خرب|ضاع|انسرق).{0,120}(?:حول|محتاج|دينار|ريال|رقمي)|(?:mum|mom|dad).{0,30}(?:new number|broke my phone)/u],
  ['transfer', 4, /(?:حول|تحول|ابعت|ابعث|ارسل)(?:ي|لي|يلي|لنا)?(?!\p{L}).{0,25}(?:\d+ ?(?:دينار|ريال|دولار|jod|sar|usd|\$)|المبلغ|مبلغ|فلوس|مصاري|رصيد)|(?:بطاقات?|كروت|كرت) (?:ايتونز|جوجل بلاي|قوقل بلاي|شحن|سوا|هدايا)|gift ?cards?|western union|(?:send|transfer|wire).{0,20}(?:\$|usd|money|\d+ (?:dollars|jod|sar))/u],
  ['prize', 6, /(?:تم اختيارك|اختيار رقمك).{0,40}(?:جايزه|هديه|سحب|قرعه)|(?:مبروك|مبارك|تهانينا).{0,60}(?:ربح|فزت|فايز|جايزه|اختيارك|اختارك|كسبت)|(?:ربحت|كسبت|فزت ب|لقد ربحت|لقد فزت)|(?:جايزه|هديه) (?:بقيمه|ماليه|نقديه|مجانيه)|you(?:'ve| have)? (?:won|been selected)|claim your (?:prize|reward|gift)/u],
  ['invest', 6, /(?:ربح|ارباح|عايد|دخل).{0,20}(?:مضمون|يومي|ثابت|بدون مخاطر|خلال (?:ساعات|ايام|يوم))|(?:ضاعف|مضاعفه|نضاعف|بنضاعف).{0,20}(?:اموالك|فلوسك|مصاريك|راس|المبلغ)|guaranteed (?:profit|return)|double your (?:money|bitcoin)|risk.free (?:profit|return)/u],
  ['job', 6, /(?:وظيفه|عمل|شغل|دوام).{0,40}(?:من المنزل|من البيت|عن بعد|جزيي).{0,120}(?:يوميا|باليوم|في اليوم|تليجرام|تيليجرام|تلجرام|واتساب|عموله|بدون خبره)|(?:لايك|اعجاب|تقييم|متابعه).{0,40}(?:مقابل|مدفوع|عموله|تربح|اربح|تكسب|دينار|ريال)|(?:part.time|remote|online) job.{0,120}(?:per day|daily|telegram|whatsapp|\$)/u],
  ['fee', 3, /(?:رسوم|غرامه|مخالفه|مخالفات|ضريبه|جمارك|تخليص|مستحقات|فاتوره).{0,70}(?:سداد|سدد|ادفع|دفع|تسديد|الرابط|اضغط|لتجنب|مضاعفه)|(?:سداد|سدد|ادفع|دفع|تسديد).{0,40}(?:رسوم|غرامه|مخالف|ضريبه|جمارك)|(?:unpaid|outstanding|pay).{0,30}(?:fee|toll|fine|customs|charge)/u],
  ['parcel', 2, /(?:شحنتك|شحنه|طردك|الطرد|طرد|parcel|package|shipment|delivery).{0,90}(?:عنوان|cannot be delivered|could not be delivered|معلق|محتجز|تاكيد|رسوم|تعذر|فشل|تحديث|انتظار|بانتظار|address|pending|held|failed|confirm|fee)/u],
  ['threat', 3, /(?:سيتم|سوف يتم|رح يتم|تم) (?:ايقاف|تجميد|تعليق|حظر|اغلاق|الغاء|حجب|قطع)|(?:حسابك|بطاقتك|خدماتك|رقمك|هويتك).{0,25}(?:موقوف|معلق|مجمد|محظور|سينتهي|منتهي|انتهت|ايقاف|تجميد)|(?:account|card|access).{0,30}(?:suspended|locked|blocked|limited|deactivated|expire)/u],
  ['hurry', 2, /خلال \d+ ?(?:ساعه|ساعات|دقيقه|دقايق)|(?:فورا|حالا|عاجل|علي الفور|اخر فرصه|قبل فوات|باسرع وقت|اليوم فقط)|immediately|urgent|within \d+ (?:hours|minutes)|last chance|act now|right away/u],
  ['aid', 3, /(?:دعم|مساعده|مساعدات|معونه|منحه|تعويض|مكرمه|حساب المواطن|راتب).{0,70}(?:سجل|التسجيل|رابط|اضغط|استلام|لاستلام)|(?:سجل|اضغط).{0,50}(?:الدعم|المساعده|المنحه|المعونه)|(?:relief|government) (?:grant|aid|payment)/u],
  ['loan', 4, /(?:قرض|تمويل|سلفه).{0,60}(?:بدون كفيل|بدون كفلاء|بدون تحويل راتب|فوري|خلال ساعه|للمتعثرين)|سداد القروض|(?:instant|guaranteed) loan/u],
  ['receive', 6, /(?:لاستلام|لتستلم|عشان تستلم|حتي تستلم|to receive).{0,60}(?:امسح|باركود|qr|الرقم السري|بيانات|بطاقتك|scan|pin|card)|(?:امسح|scan).{0,40}(?:باركود|الكود|qr).{0,50}(?:لاستلام|لتستلم|تستلم|receive)/u],
  ['app', 4, /(?:حمل|نزل|ثبت|تحميل|تنزيل|تثبيت).{0,20}(?:التطبيق|تطبيق|البرنامج).{0,70}(?:الرابط|رابط|من هنا|https?:|apk)|\.apk\b|(?:install|download).{0,20}app.{0,40}(?:link|here|https?:)/u],
  ['click', 1, /اضغط (?:هنا|علي الرابط|الرابط)|عبر الرابط|من خلال الرابط|علي الرابط|(?:click|tap) (?:here|the link|below)|follow the link/u]
];
// "Never share this code" is good advice, so a warning is removed before looking for the demand
const GOOD = new RegExp(`(?:لا|لن|ما|عدم|يمنع|ممنوع|تجنب|don'?t|do not|never|not)\\s+(?:\\S+\\s+){0,3}?(?:تشارك|تعطي|ترسل|تبعت|تبعث|تفصح|تزود|مشاركه|تقدم|تدخل|نطلب|يطلب|نطلبه|share|give|send|disclose|tell|ask|forward)[^.!؟?\\n،]{0,80}`, 'gu');

function check(text, list) {
  const why = [], p = plain(text), p2 = p.replace(GOOD, ' ');
  const links = []; const got = new Set();
  // Links hidden behind dots in brackets are read too
  const src = text.normalize('NFKC').replace(/\[\.\]|\(\.\)/g, '.');
  for (const m of src.match(URL_RE) || []) { const l = checkLink(m, list); if (l && !got.has(l.host + l.shown)) { got.add(l.host + l.shown); links.push(l); } }
  const words = p2.replace(/https?:\/\/\S+/g, ' https: ');
  const hits = new Set();
  for (const [code, points, re] of RULES) if (!hits.has(code) && re.test(words)) { hits.add(code); why.push({code, points}); }
  const named = BRANDS.filter(b => b.words.some(w => w.length > 3 && new RegExp(`(?:^|[^\\p{L}\\p{N}])(?:و|ب|ل|من )?${w}(?:$|[^\\p{L}\\p{N}])`, 'u').test(words)));
  const away = links.filter(l => !l.real && !l.why.some(w => w.brand));
  if (away.length && named.length && !links.some(l => l.real)) why.push({code: 'mismatch', points: 5, brand: named[0].key, host: away[0].host});
  else if (away.some(l => l.why.length) && ['parcel', 'fee', 'aid', 'prize', 'threat', 'loan'].some(c => hits.has(c))) why.push({code: 'storylink', points: 2});
  if (HIDDEN.test(text.replace(/[\u200c-\u200f\u061c\u202a-\u202e]/g, '')) || /[\p{L}][\u200b\u2060][\p{L}]/u.test(text)) why.push({code: 'hidden', points: 2});
  HIDDEN.lastIndex = 0;
  const worst = Math.max(0, ...links.map(l => l.why.reduce((s, w) => s + w.points, 0)));
  const score = worst + why.reduce((s, w) => s + w.points, 0);
  const code = /(?:رمز|كود|code|otp)[^\n]{0,40}\b\d{4,8}\b|\b\d{4,8}\b[^\n]{0,40}(?:رمز|كود|code|otp)/u.test(p);
  return {score, level: score >= 6 ? 'danger' : score >= 3 ? 'warn' : 'none', why, links, isCode: code && !hits.has('otp')};
}

const api = {check, checkLink, openList, makeList, plain, siteOf, BRANDS};
if (typeof module === 'object' && module.exports) module.exports = api; else root.Waqqef = api;
})(typeof self !== 'undefined' ? self : this);
