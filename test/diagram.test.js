// 标准电路图与实物接线的连接关系必须完全一致
['engine','parts','exp-junior','exp-senior','diagram'].forEach(f=>require('../js/'+f+'.js'));
const L=globalThis.Lab;let bad=0,n=0;
for(const e of L.EXPS)(e.vs||[e]).forEach((v,k)=>{n++;const s=new L.Sim();v.parts.forEach(p=>s.add(...p));v.wires.forEach(w=>s.wire(...w.split(' ')));
try{const D=L.diagramOf(e.id,k);if(!D){bad++;return console.log('缺图',e.id,k);}
const ty=Object.fromEntries(s.parts.map(q=>[q.id,q.type])),a=L.simNets(s),b=L.diagramNets(D,ty),ma=a.filter(x=>!b.includes(x)),mb=b.filter(x=>!a.includes(x));
if(ma.length||mb.length){bad++;console.log('不一致',e.id,v.n||'','\n  实物',ma,'\n  图  ',mb);}
const miss=s.parts.filter(q=>Object.keys(q.con||{}).length||v.wires.some(w=>w.includes(q.id+'.'))).filter(q=>!D.s.some(z=>z.id===q.id));if(miss.length){bad++;console.log('图中缺元件',e.id,miss.map(q=>q.id));}
const seen=new Set;for(const z of D.s){if(seen.has(z.id)){bad++;console.log('重复元件',e.id,z.id);}seen.add(z.id);}
if(/NaN|undefined/.test(L.drawDiagram(D,s))){bad++;console.log('绘制异常',e.id,k);}}catch(x){bad++;console.log('异常',e.id,k,x.message);}});
console.log(n,'张电路图，',bad?bad+' 处问题':'全部与实物一致');
// 自动整理：连接关系必须与接线一致，否则应退回按位置画；拆掉任意一根线也不能出错
let lad=0,raw=0,all=0;const fail=(...a)=>{bad++;console.log(...a);};
const go=(tag,parts,wires,want)=>{all++;try{const s=new L.Sim();parts.forEach(p=>s.add(...p));wires.forEach(w=>s.wire(...w.split(' ')));s.build();const ids=new Set(wires.flatMap(w=>w.split(' ').map(t=>t.split('.')[0]))),D=L.diagramFor(s,true);if(!D)return fail('没有图',tag);
if(/NaN|undefined/.test(L.drawDiagram(D,s)))fail('绘制异常',tag);const lost=[...ids].filter(i=>s.get(i).type!=='tie'&&!D.s.some(z=>z.id===i));if(lost.length)fail('缺元件',tag,lost);if(D.raw){raw++;if(D.w.length!==wires.length)fail('少画导线',tag);if(want)fail('应能整理成课本画法',tag);}else{lad++;const a=L.simNets(s),b=L.diagramNets(D,Object.fromEntries(s.parts.map(q=>[q.id,q.type])));if(!parts.some(p=>p[0]==='tie')&&a.join()!==b.join())fail('不一致',tag);}}catch(x){fail('异常',tag,x.message);}};
L.Bench=L.Bench||class{};if(!L.Bench.prototype.route)L.Bench.prototype.route=(a,b)=>'M'+a[0]+' '+a[1]+'L'+b[0]+' '+a[1]+'L'+b[0]+' '+b[1];
const HARD=/^(kwh|house|safety|relay|auto-control|bridge|transformer|transmission|lamp-curve|inner-outer|diode-curve|meter-refit|capacitor-charge|lc-osc)/;
for(const e of L.EXPS)if(!e.kind)(e.vs||[e]).forEach((v,k)=>{go(e.id+'/'+k,v.parts,v.wires,!HARD.test(e.id)||e.id+k==='meter-refit1');v.wires.forEach((_,i)=>go(e.id+'/'+k+' 去掉第'+i+'根',v.parts,v.wires.filter((_,j)=>j!==i)));});
const c=['cell','e',0,0],R=i=>['res','r'+i,0,0];
go('混联',[c,R(1),R(2),R(3),['vm','v',0,0]],['e.+ r1.a','r1.b r2.a','r1.b r3.b','r2.b e.-','r3.a r2.b','v.lo r2.a','v.- r2.b'],true);
go('滑片与一端相接',[c,['rheo','r',0,0],R(1)],['e.+ r.C','r.D r.A','r.B r1.a','r1.b e.-'],true);
go('接线柱',[c,['tie','t',0,0],R(1),R(2)],['e.+ t.a','t.a r1.a','t.a r2.a','r1.b e.-','r2.b e.-'],true);
go('短接',[c,R(1),R(2)],['e.+ r1.a','r1.b r2.a','r2.b e.-','r1.a r1.b']);
console.log('自动整理',all,'种接线：课本画法',lad,'，按位置',raw,bad?'，有问题':'，全部正确');process.exitCode=bad?1:0;
