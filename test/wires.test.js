// 实物导线：两端接到指定接线柱，横平竖直，不穿过别的器材
['engine','parts','wires','exp-junior','exp-senior'].forEach(f=>require('../js/'+f+'.js'));
const L=globalThis.Lab;let bad=0,n=0;const fail=(...a)=>{bad++;console.log(...a);};
for(const e of L.EXPS)if(!e.kind)for(const v of e.vs||[e]){const s=new L.Sim();v.parts.forEach(p=>s.add(...p));v.wires.forEach(w=>s.wire(...w.split(' ')));const P=s.parts,W=1200,H=640,
pos=t=>{const [i,k]=t.split('.'),q=s.get(i),d=q.d.terms.find(z=>z[0]===k);return[q.x+d[1],q.y+d[2],d[3],d[4]];},own=t=>P.findIndex(q=>q.id===t.split('.')[0]);
const jobs=s.wires.map((w,i)=>({a:pos(w.a),b:pos(w.b),qa:own(w.a),qb:own(w.b),net:i,pts:null}));L.wirePlan(P,jobs,W,H);
jobs.forEach((j,i)=>{n++;const p=j.pts,t=e.id+' '+v.wires[i],z=p[p.length-1];if(p[0][0]!==j.a[0]||p[0][1]!==j.a[1]||z[0]!==j.b[0]||z[1]!==j.b[1])fail('端点不对',t);if(p.some((q,k)=>k&&q[0]!==p[k-1][0]&&q[1]!==p[k-1][1]))fail('有斜线',t);if(p.some(q=>q[0]<0||q[1]<0||q[0]>W||q[1]>H))fail('出界',t);if(L.wireHits(p,P,[j.qa,j.qb]))fail('穿过器材',t);if(/NaN|undefined/.test(L.wirePath(p)))fail('路径异常',t);});}
console.log(n,'根导线，',bad?bad+' 处问题':'全部正常');process.exitCode=bad?1:0;
