// 对每个实验：标准接线应判为正确；拆掉任意一根非冗余导线应判为不同
['engine','parts','exp-junior','exp-senior'].forEach(f=>require('../js/'+f+'.js'));
const L=globalThis.Lab;let bad=0,miss=[],slow=0;
for(const e of L.EXPS)for(const v of e.vs||[e]){const mk=skip=>{const s=new L.Sim();s.speed=v.speed||1;for(const p of v.parts)s.add(...p);v.wires.forEach((w,i)=>i!==skip&&s.wire(...w.split(' ')));return s;};
const t=Date.now(),r=L.compare(mk(-1),mk(-1));slow=Math.max(slow,Date.now()-t);if(Object.keys(r).length){bad++;console.log('误判',e.id,v.n||'',r);}
v.wires.forEach((w,i)=>{if(!Object.keys(L.compare(mk(-1),mk(i))).length)miss.push(e.id+(v.n||'')+' '+w);});}
console.log('误判',bad,'单次最慢',slow,'ms');console.log('漏判（拆线后仍算对）',miss);
