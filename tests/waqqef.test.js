const fs = require('fs'), path = require('path'), assert = require('assert'), W = require('../waqqef/core.js');
const b = fs.readFileSync(path.join(__dirname, '../waqqef/data/reported.bin')), list = W.openList(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
// The scam messages are written after the patterns described in official warnings in Jordan and Saudi Arabia
const danger = [
  'البريد الأردني: شحنتك معلقة بسبب نقص العنوان. ادفع رسوم 0.75 دينار خلال 24 ساعة: https://jordanpost-jo.top/pay',
  'أبشر: سيتم إيقاف خدماتك لعدم تحديث البيانات، حدّث الآن http://absher-sa.com/login',
  'عزيزي العميل تم تجميد بطاقتك البنكية، لتحديث بيانات البطاقة ادخل رقم البطاقة والرقم السري على الرابط bit.ly/3xyz',
  'مرحبا، بعتلك كود بالغلط على رقمك، ممكن تبعتلي الرمز؟',
  'معك الضابط أحمد من البحث الجنائي، في قضية بحقك، ابعتلي صورة هويتك ولا تحكي لحدا',
  'ماما هاد رقمي الجديد، تلفوني انكسر. ضروري حوليلي 150 دينار على كليك',
  'وظيفة من المنزل بدون خبرة، 50 دينار يوميا، راسلنا على تيليجرام',
  'استثمر معنا أرباح مضمونة 30% خلال أيام',
  'معي صورك وفيديوهاتك، ادفع 500 دينار وإلا بنشرها لأهلك',
  'نزل برنامج AnyDesk عشان نحل مشكلة حسابك البنكي',
  'لاستلام المبلغ امسح الباركود وادخل الرقم السري',
  'SPL: Your parcel is held. Pay 3 SAR customs fee https://splonline.com.sa.track-id.icu',
  'Your Apple account is suspended, verify immediately https://appleid-support.info',
  'تابع المباراة مجاناً، حمل التطبيق من الرابط http://match-live.site/app.apk',
  'مخالفة مرورية غير مسددة، سدد فورا لتجنب مضاعفة الغرامة https://psd-gov.jo-pay.com',
  'Hi mom, this is my new number, I broke my phone. Can you send money today?',
  'I sent you a 6 digit code by mistake, can you forward it to me',
  'https://аbsher.sa', 'https://whatsapp.com@evil.example.com/login', 'www.alrajhii.com', 'https://arabbank.com.secure-login.xyz'
];
danger.push('عزيزي العميل، لديك مبلغ مسترد 350 ريال من الزكاة والضريبة، لاستكمال الاسترداد ادخل بيانات بطاقتك: zatca-refund.info','السلام عليكم انا من خدمة عملاء البنك، بيجيك رمز الحين عطني اياه عشان نحدث بياناتك','لقد تم اختيارك للحصول على جائزة من قرعة رمضان بقيمة 100 الف ريال تواصل معنا واتساب','تم تعليق حسابك في أبشر، يرجى التحديث عبر الرابط التالي: bit.ly/absh','مطلوب موظفين للعمل عن بعد، راتب 300 ريال في اليوم، تواصل تليجرام','أخوي أنا بالمستشفى وجوالي خرب، حول لي 500 ريال على هالحساب ضروري','بدك تبيع الكنبة؟ انا بالخارج، ببعتلك شركة شحن، ادخل على الرابط وحط رقم البطاقة عشان يوصلك المبلغ','صندوق المعونة الوطنية: سجل الآن للحصول على دعم 200 دينار https://takaful-jo.online','Dear customer, your package could not be delivered. Update your address: https://uspss-redelivery.vip','تداول معنا بالذهب، ربح يومي ثابت 5%','فرصة: سوي لايك لفيديوهات وتكسب 20 دينار','اشتراك نتفلكس انتهى، جدد الدفع http://netfIix-renew.shop','عندي تسجيلات لك، اذا ما دفعت بنشرها','تحديث واتساب الذهبي حمله من هنا http://wa-gold.xyz/WhatsAppGold.apk','محفظتك زين كاش موقوفة، ارسل الرقم السري لتفعيلها');
// Two real ones, received on an iPhone in Jordan in 2023 and 2024
danger.push("مكتب البريد - نأسف لإبلاغك بأننا غير قادرين على تسليم الطرد الخاص بك بسبب فقدان العنوان. عنوان التحديث:\n\nhttps://splfn.com\n\n(يرجى الرد بـ Y ثم الخروج من الرسالة النصية وفتحها مرة أخرى لتفعيل الرابط، أو نسخ الرابط وفتحه في أو الرد بـ T وإعادة الحزمة إلى التاجر)", "Aramex: Your package has arrived at the warehouse but cannot be delivered due to an incomplete address. Please update your shipping details to facilitate delivery. Redelivery costs will be borne by you. Please click on the link below to make changes:\n\nhttps://aramexgeva.com/gw/\n\n(Please reply to 1, then exit the SMS, open the SMS activation link again, or copy the link to Safari browser and open it) Please correct it quickly within 12 hours to avoid unnecessary losses, Aramx!", 'تعذر توصيل الطرد بسبب العنوان، رد بـ 1 لتفعيل الرابط https://jpost-x.com');
const calm = ['Reply YES to confirm your appointment tomorrow', 'للتأكيد أرسل 1 وللإلغاء أرسل 2',
  'رمز التحقق الخاص بك هو 482913. لا تشارك الرمز مع أي شخص.',
  'البنك العربي: تم خصم 12.500 دينار من بطاقتك لدى كارفور. الرصيد المتاح 340 دينار',
  'مرحبا كيفك؟ شو رأيك نتغدى بكرا الساعة 2؟', 'ابعتلي رقم أبو أحمد لو سمحت', 'وصلت شحنتك إلى مكتب البريد، يمكنك الاستلام من 8 صباحا',
  'Your verification code is 123456. Do not share it with anyone.', 'https://www.absher.sa/wps/portal', 'https://sanad.gov.jo', 'https://www.jordanpost.com.jo/ar/track',
  'شوف هالفيديو https://www.youtube.com/watch?v=abc', 'https://wa.me/962790000000', 'https://mussabaraj.github.io/tools/', 'موعد اجتماع مجلس الآباء الأحد القادم الساعة 5 مساء في المدرسة',
  'Meeting moved to 3pm, see notes at https://docs.google.com/document/d/abc', 'أبشر: تم تسجيل الدخول إلى حسابك. إذا لم تكن أنت تواصل معنا عبر www.absher.sa', 'خالد حوّل لي الموعد لبكرا', 'user@gmail.com', 'المبلغ 12.500 دينار', 'https://ar.wikipedia.org/wiki/الأردن'
];
calm.push('صباح الخير، الاجتماع تأجل لبكرا الساعة 10 عن بعد على زووم','حوّلتلك 20 دينار على كليك، احكيلي لما توصل','ممكن ترسل لي العنوان؟ بدي ابعتلك الهدية','فاتورة الكهرباء لشهر 12 جاهزة، القيمة 34.5 دينار','مبروك التخرج! الف مبروك يا بطل','تذكير: موعدك في العيادة غدا الساعة 4','Hey, can you send me the photos from yesterday?','تم إيداع راتبك 650 دينار','نزلت التطبيق من متجر جوجل واشتغل تمام','شحنتك خرجت للتوصيل اليوم','بعتلك مصاري الكهربا مع أحمد','عرض اليوم فقط: خصم 20% على كل الملابس','المدرسة: الرجاء سداد القسط الثاني قبل نهاية الشهر','Your order has shipped https://www.amazon.sa/orders');
let bad = 0; const say = (t, r) => { bad++; console.log('✗', r.level, r.score, t, JSON.stringify([r.why, r.links.map(l => [l.host, l.why])])); };
for (const t of danger) { const r = W.check(t, list); if (r.level !== 'danger') say(t, r); }
for (const t of calm) { const r = W.check(t, list); if (r.level !== 'none') say(t, r); }
assert.equal(W.siteOf('a.b.com.sa'), 'b.com.sa'); assert.equal(W.siteOf('a.t.co'), 't.co');
console.log(danger.length + calm.length - bad, 'of', danger.length + calm.length, 'messages judged right'); process.exit(bad ? 1 : 0);
