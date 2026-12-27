// Meals, fair division and fire routes against brute force on random cases
const F=require('../baytna/food-core.js'),S=require('../baytna/safe-core.js'),P=require('../baytna/peace-core.js');const A=require('assert');
let r=F.random(3),ri=n=>r()*n|0,ids=Object.keys(F.ING);
// data sanity
for(const d of F.DISHES)for(const[k]of d.list)A(F.ING[k],d.name+k);
// food: vs brute force at 3 days on random configs
let hit=0,N=12,gap=0;
for(let t=0;t<N;t++){const o={adults:1+ri(5),kids:ri(5),days:3,budget:2+ri(20),style:ri(3),meat:ri(3),oven:r()<.6,freezer:r()<.6,no:r()<.3?[ids[ri(ids.length)]]:[],prices:{},pantry:[...new Set([ri(38),ri(38),ri(38)])].map(i=>({id:ids[i],q:F.ING[ids[i]][2]*(1+ri(3))/2,exp:[2,3,99][ri(3)]}))};
 const pool=F.allowed(o);let b=1e9;for(const x of pool)for(const y of pool)if(y!==x)for(const z of pool)if(z!==x&&z!==y){const v=F.evaluate([x,y,z],o).score;if(v<b)b=v}
 const s=F.evaluate(F.solve(o),o).score;A(s>=b-1e-6);if(s-b<1e-6)hit++;else gap=Math.max(gap,s-b)}
console.log('food optimal',hit,'/',N,'worst gap',gap);
const o={adults:2,kids:2,days:7,budget:25,style:1,meat:2,oven:true,freezer:true,no:[],prices:{},pantry:[{id:'rice',q:1000,exp:99},{id:'tomato',q:1000,exp:2}]};
const vals=[];let t0=Date.now();for(let k=1;k<=6;k++)vals.push(F.evaluate(F.solve(o,[],5,3500,k*99),o).score);console.log('7d seeds',vals.map(v=>v.toFixed(3)),(Date.now()-t0)/6,'ms');
const big=F.evaluate(F.solve(o,[],30,12000),o).score;console.log('long run',big.toFixed(3));
for(const st of[0,1,2]){const p=F.solve({...o,style:st});const e=F.evaluate(p,o);console.log(st,e.cost.toFixed(2),p.map(d=>d.name).join('، '))}
const poor={...o,budget:0};console.log('budget0',F.evaluate(F.solve({...poor,meat:0}),poor).cost);
// peace: nash vs brute + EF1 + PO ; AW properties
for(let t=0;t<300;t++){const n=2+ri(3),m=1+ri(n==4?5:6),v=[...Array(n)].map(()=>P.norm([...Array(m)].map(()=>ri(3)?ri(11):0)));const own=P.nash(v);
 A(P.envy(v,own).every(e=>e.one),'EF1');const u=P.views(v,own).map((w,i)=>w[i]);
 for(let c=0;c<n**m;c++){const al=[...Array(m)].map((_,g)=>(c/n**g|0)%n),w=P.views(v,al).map((x,i)=>x[i]);A(!(w.every((x,i)=>x>=u[i]-1e-7)&&w.some((x,i)=>x>u[i]+1e-6)),'PO')}
 const a=P.norm([...Array(m)].map(()=>ri(11))),b=P.norm([...Array(m)].map(()=>ri(11))),q=P.adjusted(a,b);
 A(Math.abs(q.a-q.b)<1e-6,'equitable '+q.a+' '+q.b);A(q.a>=50-1e-6,'envyfree');A(q.share.filter(x=>x>1e-9&&x<1-1e-9).length<=1)}
let z=Date.now();P.nash([...Array(4)].map(()=>P.norm([...Array(12)].map(()=>ri(11)))));console.log('nash 4x12 ms',Date.now()-z);
// safety: two() vs independent brute (two simple cell-room paths sharing no other room)
let c2=0;for(let t=0;t<400;t++){const h={cells:Array(30).fill(''),open:{},ground:r()<.5,people:[]};
 for(let i=0;i<9;i++)h.cells[(i/3|0)*5+i%3]='r'+(r()<.25&&i?ri(i):i);
 // drop disconnected duplicates: relabel each cell component
 const lab={};let L=0;h.cells.forEach((q,i)=>{if(q&&!(i in lab)){L++;const st=[i];while(st.length){const x=st.pop();if(x in lab)continue;lab[x]='k'+L;for(const d in S.DIR){const j=S.near(x,d);if(j>=0&&h.cells[j]===q)st.push(j)}}}});h.cells=h.cells.map((q,i)=>q?lab[i]:'');
 for(const e of S.edges(h))if(r()<(e.ext?.15:.4))h.open[e.k]=e.ext&&r()<.5?'win':'door';
 const adj={},ex={};S.rooms(h).forEach(x=>{adj[x]=new Set;ex[x]=0});for(const e of S.edges(h))if(h.open[e.k]){if(e.ext){if(h.open[e.k]=='door'||h.ground)ex[h.cells[e.i]]++}else{adj[h.cells[e.i]].add(h.cells[e.j]);adj[h.cells[e.j]].add(h.cells[e.i])}}
 for(const s of S.rooms(h)){const ps=[];(function go(x,p){for(let k=0;k<ex[x];k++)ps.push([p.slice(1),x===s?k:-1]);for(const y of adj[x])if(!p.includes(y))go(y,[...p,y])})(s,[s]);
  let two=false;for(let i=0;i<ps.length&&!two;i++)for(let j=i+1;j<ps.length;j++)if(!ps[i][0].some(x=>ps[j][0].includes(x))){two=true;break}
  A.equal(S.two(h,s),two);A.equal(!!S.path(h,s),ps.length>0);c2++}}
console.log('safety rooms checked',c2,'all ok');
