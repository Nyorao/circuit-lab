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
console.log(n,'张电路图，',bad?bad+' 处问题':'全部与实物一致');process.exitCode=bad?1:0;
