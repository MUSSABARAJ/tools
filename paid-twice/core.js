// خوارزمية كشف الفواتير المدفوعة مرتين. ما فيها إشي من الشاشة، فبتنفحص لحالها.
const latin=s=>String(s??'').replace(/[٠-٩]/g,c=>c.charCodeAt(0)-1632).replace(/[۰-۹]/g,c=>c.charCodeAt(0)-1776);

// "1,250.50" و "١٬٢٥٠٫٥" و "(120)" و "120-" و "JOD 85" ... بترجع رقم، أو NaN
// "0,500" يعني نص، مش خمسمية
function toAmount(v){
  if(typeof v==='number') return v;
  let s=latin(v).replace(/٬/g,',').replace(/٫/g,'.').replace(/[\u200e\u200f\u00a0\s]/g,'').replace(/[−–]/g,'-');
  const neg=/^\(.*\)$/.test(s)||/^-|-$/.test(s.replace(/[^\d-]/g,''));
  s=s.replace(/^[^\d.]+|[^\d]+$/g,'');
  if(!/^[\d.,']*\d$/.test(s)) return NaN;
  s=s.replace(/'/g,'');
  const c=s.lastIndexOf(','),d=s.lastIndexOf('.');
  if(c>=0&&d>=0) s=c>d?s.replace(/\./g,'').replace(',','.'):s.replace(/,/g,'');
  else if(c>=0) s=/^(?!0+,\d{3}$)\d{1,3}(,\d{3})+$/.test(s)?s.replace(/,/g,''):s.replace(',','.');
  else if((s.match(/\./g)||[]).length>1) s=s.replace(/\./g,'');
  const n=Number(s);
  return neg?-n:n;
}
// رقم الفاتورة من غير فواصل وأصفار وكلمة INV بالأول: "INV-00101" و "101" نفس الإشي
const numKey=v=>latin(v).toUpperCase().replace(/[^\p{L}\p{N}]/gu,'').replace(/^(INVOICE|INV|NO|فاتورة|فاتوره|رقم)+(?=\d)/u,'').replace(/(^|\p{L})0+(?=\d)/gu,'$1');
// الأرقام بس، مع تصليح الأحرف اللي بتشبه أرقام
const nearDigit=to=>(c,i,t)=>/\d/.test((t[i-1]||'')+(t[i+1]||''))?to:c;
const digits=v=>latin(v).toUpperCase().replace(/O/g,nearDigit('0')).replace(/[IL]/g,nearDigit('1')).replace(/\D/g,'').replace(/^0+/,'');

const FILLER=new Set('شركه مؤسسه موسسه مكتب محلات محل مجموعه ذمم شمم مم للتجاره والتجاره co company ltd llc inc est corp limited the and'.split(' '));
function supKey(v){
  const words=latin(v).toLowerCase().normalize('NFKD').replace(/[\u064b-\u065f\u0670\u0640\u0300-\u036f]/g,'').replace(/[أإآٱ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/[ؤ]/g,'و').replace(/[ئ]/g,'ي')
    .replace(/\./g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim().split(' ').filter(Boolean);
  const keep=words.filter(w=>!FILLER.has(w)).map(w=>w.replace(/^ال(?=..)/,''));
  return (keep.length?keep:words).sort().join(' ');
}
const dateKey=v=>latin(v).trim().replace(/[T ]\d{1,2}:\d{2}.*$/,'').replace(/[.\-]/g,'/');

// رقمين متشابهين: نفس الأرقام مع حروف زيادة، أو خانتين مقلوبات، أو خانة زيادة.
// أرقام ورا بعض (1001 و 1002) مش تشابه، لأنها اشتراك أو توريد متكرر عادي.
function alike(a,b){
  const x=digits(a),y=digits(b);
  if(x.length<3||y.length<3) return false;
  if(x===y) return true;
  if(Math.min(x.length,y.length)<4) return false;
  if(x.length===y.length){
    const i=[...x].findIndex((c,k)=>c!==y[k]);
    return x[i]===y[i+1]&&x[i+1]===y[i]&&x.slice(i+2)===y.slice(i+2);
  }
  const [s,l]=x.length<y.length?[x,y]:[y,x];
  if(l.length-s.length!==1) return false;
  let i=0;while(i<s.length&&s[i]===l[i]) i++;
  return s.slice(i)===l.slice(i+1);
}

// rows: [{line,number,supplier,amount,date}] ، amount رقم
// بترجّع مجموعات: {kind,level,rows,extra,reversed}
function findDuplicates(rows){
  const R=rows.filter(r=>Number.isFinite(r.amount)&&r.amount!==0).map(r=>({...r,n:numKey(r.number),s:supKey(r.supplier),a:Math.round(r.amount*1000),d:dateKey(r.date)}));
  const pay=R.filter(r=>r.a>0),back=new Map(),out=[],taken=new Set();
  for(const r of R)if(r.a<0){const k=r.s+'|'+-r.a;back.set(k,(back.get(k)||0)+1)}
  const by=(list,f)=>{const m=new Map();for(const r of list){const k=f(r);if(k===null)continue;m.has(k)?m.get(k).push(r):m.set(k,[r])}return [...m.values()].filter(g=>g.length>1)};
  const has=(g,f)=>new Set(g.map(f)).size;
  const add=(kind,level,g)=>{
    const id=g.map(r=>r.line).sort((a,b)=>a-b);
    // ما بنعيد نفس الأسطر تحت سبب أضعف
    if(out.some&&id.every((x,i)=>i===0||taken.has(id[0]+':'+x))) return;
    for(const x of id)for(const y of id)if(x!==y)taken.add(x+':'+y);
    const same=has(g,r=>r.a)===1,rev=same?Math.min(g.length-1,back.get(g[0].s+'|'+g[0].a)||0):0;
    const extra=same?(g.length-1-rev)*g[0].a/1000:0;
    out.push({kind,level,rows:g,extra,reversed:rev,settled:same&&rev>=g.length-1});
  };
  // نفس المورد ونفس المبلغ: بنجمع الأسطر اللي رقمها نفسه أو بيشبه
  for(const g of by(pay,r=>r.s+'|'+r.a)){
    const nums=[...new Set(g.map(r=>r.n).filter(Boolean))],up=new Map(nums.map(n=>[n,n]));
    const root=n=>{while(up.get(n)!==n)n=up.get(n);return n};
    if(nums.length<=300) for(let i=0;i<nums.length;i++)for(let j=i+1;j<nums.length;j++)if(alike(nums[i],nums[j]))up.set(root(nums[i]),root(nums[j]));
    for(const c of by(g,r=>r.n?root(r.n):null)) has(c,r=>r.n)===1?add('same',1,c):add('alike',2,c);
  }
  // نفس الرقم ونفس المبلغ، بس اسم المورد غير
  for(const g of by(pay,r=>r.n.length>=3?r.n+'|'+r.a:null)) if(has(g,r=>r.s)>1) add('supplier',2,g);
  // نفس المورد ونفس الرقم، بس المبلغ غير
  for(const g of by(pay,r=>r.n&&r.s?r.s+'|'+r.n:null)) if(has(g,r=>r.a)>1) add('amount',3,g);
  // نفس المورد والمبلغ والتاريخ، بس الرقم غير أو ناقص
  for(const g of by(pay,r=>r.d&&r.s?r.s+'|'+r.a+'|'+r.d:null)) add('day',3,g);
  return out.sort((x,y)=>x.settled-y.settled||x.level-y.level||y.extra-x.extra||y.rows[0].a-x.rows[0].a);
}

// ---- قراءة الجدول ----
function parseText(text){
  text=text.replace(/^\ufeff/,'').replace(/\r\n?/g,'\n');
  const first=text.slice(0,5000),n=c=>first.split(c).length;
  const sep=first.includes('\t')?'\t':n(';')>n(',')?';':',';
  const rows=[];let row=[],cell='',q=false;
  for(let i=0;i<text.length;i++){
    const c=text[i];
    if(q){if(c==='"'){if(text[i+1]==='"'){cell+='"';i++}else q=false}else cell+=c}
    else if(c==='"'&&!cell.trim()) {q=true;cell=''}
    else if(c===sep){row.push(cell.trim());cell=''}
    else if(c==='\n'){row.push(cell.trim());rows.push(row);row=[];cell=''}
    else cell+=c;
  }
  row.push(cell.trim());rows.push(row);
  return rows;
}
const WORDS={
  date:[/تاريخ|\bdate\b/i],
  amount:[/مبلغ|\bamount\b|\bamt\b/i,/قيم[ةه]|صافي|\bnet\b|\bvalue\b|\bpaid\b/i,/مجموع|اجمالي|إجمالي|\btotal\b|مدين|\bdebit\b/i],
  supplier:[/مورد|\bsupplier\b|\bvendor\b/i,/مستفيد|\bpayee\b|\bbeneficiary\b|شرك[ةه]|جه[ةه]/i,/اسم|\bname\b|بيان|\bdescription\b/i],
  number:[/رقم.*فاتور|\binvoice\s*(no|num|#|id)|\binv\b.*(no|#)/i,/فاتور|\binvoice\b|\binv\b/i,/مرجع|\bref|سند|رقم|\bno\b|\bnumber\b/i]
};
const isDate=v=>/^\d{1,4}[\/\-.]\d{1,2}[\/\-.]\d{1,4}/.test(latin(v).trim());
// بيلاقي سطر العناوين وأي عمود لأي إشي. الشخص بيقدر يغيّر.
function guess(table){
  const map={number:-1,supplier:-1,amount:-1,date:-1},wide=Math.max(0,...table.slice(0,200).map(r=>r.length));
  const assign=cells=>{
    const m={number:-1,supplier:-1,amount:-1,date:-1},used=new Set();
    for(const f of ['date','amount','supplier','number'])for(const re of WORDS[f]){
      const i=cells.findIndex((c,k)=>!used.has(k)&&re.test(String(c))&&!(f==='amount'&&/رقم/.test(c))&&!(f==='supplier'&&/رقم|\b(no|id|code)\b|فاتور|invoice/i.test(c)));
      if(i>=0){m[f]=i;used.add(i);break}
    }
    return m;
  };
  let head=-1,best=1;
  for(let i=0;i<Math.min(15,table.length);i++){
    if(table[i].some(c=>c!==''&&Number.isFinite(toAmount(c))&&!/\p{L}/u.test(String(c)))) continue;
    const m=assign(table[i]),k=Object.values(m).filter(x=>x>=0).length;
    if(k>best){best=k;head=i;Object.assign(map,m)}
  }
  if(head>=0) return {head,map,wide};
  const body=table.slice(0,200),cols=[...Array(wide).keys()].map(i=>{
    const v=body.map(r=>r[i]??'').filter(x=>x!==''),n=v.length||1,share=f=>v.filter(f).length/n;
    return {i,full:v.length,date:share(isDate),num:share(x=>!isDate(x)&&!/\p{L}/u.test(String(x))&&Number.isFinite(toAmount(x))),frac:share(x=>/[.,٫]\d{1,3}$/.test(latin(x))),text:share(x=>/\p{L}{2}/u.test(String(x))&&!/\d/.test(latin(x)))};
  }).filter(c=>c.full);
  const take=(f,min)=>{const c=cols.filter(c=>!Object.values(map).includes(c.i)&&f(c)>=min).sort((a,b)=>f(b)-f(a)||b.i-a.i)[0];return c?c.i:-1};
  map.date=take(c=>c.date,.6);map.supplier=take(c=>c.text,.5);
  map.amount=take(c=>c.num>.7?c.num+c.frac:0,.7);map.number=take(c=>c.full?1-c.text:0,.5);
  return {head,map,wide};
}
function readRows(table,head,map){
  const rows=[];let skipped=0;
  const at=(r,i)=>i<0?'':String(r[i]??'').trim();
  table.forEach((r,i)=>{
    if(i<=head||r.every(c=>String(c).trim()==='')) return;
    const amount=toAmount(map.amount<0?'':r[map.amount]);
    const row={line:i+1,number:at(r,map.number),supplier:at(r,map.supplier),amount,date:at(r,map.date)};
    if(!Number.isFinite(amount)||(!row.number&&!row.supplier)) skipped++; else rows.push(row);
  });
  return {rows,skipped};
}

// ---- ملف xlsx: هو zip فيه XML ----
async function readXlsx(buf,parseXml){
  const v=new DataView(buf),u=new Uint8Array(buf);
  let e=buf.byteLength-22;while(e>=0&&v.getUint32(e,true)!==0x06054b50)e--;
  if(e<0) throw Error('zip');
  const files={};let p=v.getUint32(e+16,true);
  for(let k=v.getUint16(e+10,true);k>0;k--){
    const nl=v.getUint16(p+28,true),name=new TextDecoder().decode(u.subarray(p+46,p+46+nl));
    files[name]={how:v.getUint16(p+10,true),size:v.getUint32(p+20,true),at:v.getUint32(p+42,true)};
    p+=46+nl+v.getUint16(p+30,true)+v.getUint16(p+32,true);
  }
  const text=async n=>{
    const f=files[n];if(!f) return '';
    const s=f.at+30+v.getUint16(f.at+26,true)+v.getUint16(f.at+28,true),raw=u.slice(s,s+f.size);
    if(!f.how) return new TextDecoder().decode(raw);
    return new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
  };
  const xml=async n=>{const t=await text(n);return t?parseXml(t):null};
  const all=(d,t)=>d?[...d.getElementsByTagNameNS('*',t)]:[];
  const say=si=>all(si,'t').filter(t=>t.parentNode.localName!=='rPh').map(t=>t.textContent).join('');
  const strings=all(await xml('xl/sharedStrings.xml'),'si').map(say);
  const st=await xml('xl/styles.xml'),custom={};
  for(const f of all(st,'numFmt')) custom[f.getAttribute('numFmtId')]=f.getAttribute('formatCode');
  const dated=all(all(st,'cellXfs')[0],'xf').map(x=>{const id=+x.getAttribute('numFmtId');return (id>=14&&id<=17)||id===22||/[yd]/i.test((custom[id]||'').replace(/"[^"]*"|\[[^\]]*\]|\\./g,''))});
  const wb=await xml('xl/workbook.xml'),rel={};
  for(const r of all(await xml('xl/_rels/workbook.xml.rels'),'Relationship')) rel[r.getAttribute('Id')]=r.getAttribute('Target').replace(/^\/?(xl\/)?/,'xl/');
  const shift=all(wb,'workbookPr').some(x=>/^(1|true)$/.test(x.getAttribute('date1904')))?1462:0;
  const sheets=[];
  for(const s of all(wb,'sheet')){
    const id=[...s.attributes].find(a=>a.localName==='id'&&a.name!=='id')?.value,doc=await xml(rel[id]);
    const table=[];
    for(const row of all(doc,'row')){
      const cells=[];
      for(const c of all(row,'c')){
        const ref=c.getAttribute('r'),i=ref?[...ref.replace(/\d/g,'')].reduce((n,x)=>n*26+x.charCodeAt(0)-64,0)-1:cells.length;
        const t=c.getAttribute('t'),val=all(c,'v')[0]?.textContent??'';
        cells[i]=t==='s'?strings[+val]??'':t==='inlineStr'?say(c):t==='str'||t==='b'||t==='e'||val===''?val
          :dated[+c.getAttribute('s')]?new Date(Math.round((+val+shift-25569)*864e5)).toISOString().slice(0,10):+val;
      }
      const at=(+row.getAttribute('r')||table.length+1)-1;
      table[at]=Array.from(cells,x=>x??'');
    }
    if(table.length) sheets.push({name:s.getAttribute('name'),table:Array.from(table,r=>r||[])});
  }
  return sheets;
}
if(typeof module!=='undefined') module.exports={toAmount,numKey,supKey,alike,findDuplicates,parseText,guess,readRows,readXlsx};
