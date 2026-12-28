// 用 node test/engine.test.js 运行
require('../js/engine.js');require('../js/parts.js');
const {Sim,DEFS}=globalThis.Lab;let bad=0;
const near=(n,x,y,t=.02)=>{const ok=Math.abs(x-y)<=t*Math.max(Math.abs(y),1e-9);if(!ok)bad++;console.log(ok?'通过':'失败',n,'得',+x.toPrecision(5),'应为',+y.toPrecision(5));};
function mk(parts,wires){const s=new Sim();for(const [t,i,p] of parts)s.add(t,i,0,0,p);for(const w of wires){const [a,b]=w.split(' ');s.wire(a,b);}return s;}
let s=mk([['cell','e',{n:2,r:0.5}],['res','r',{r:9}],['am','a'],['vm','v']],['e.+ a.lo','a.- r.a','r.b e.-','v.lo r.a','v.- r.b']).settle();
near('闭合电路电流',s.get('r').i.r,3/(1+9*3000/3009+.12));near('电压表',s.get('v').s.f*3,s.get('r').i.r*9);
s=mk([['cell','e',{n:3,r:.01}],['res','a',{r:10}],['res','b',{r:15}]],['e.+ a.a','e.+ b.a','a.b e.-','b.b e.-']).settle();near('并联总电流',-s.get('e').i.e,4.5/6);
s=mk([['psu','e',{u:2.5}],['lamp','l',{u:2.5,i:.3}]],['e.+ l.a','l.b e.-']).settle(2);near('灯泡额定电流',s.get('l').i.r,.3,.04);
s=mk([['psu','e',{u:1.25}],['lamp','l',{u:2.5,i:.3}]],['e.+ l.a','l.b e.-']).settle(2);near('半压时灯泡电阻比',s.get('l').v.r/s.get('l').i.r/8.33,.73,.05);
s=mk([['psu','e',{u:8}],['res','r',{r:1000}],['cap','c',{c:1000}]],['e.+ r.a','r.b c.+','c.- e.-']);s.settle(1);near('RC 充电 1τ',s.get('c').v.c,8*(1-Math.exp(-1)),.01);
s=mk([['psu','e',{u:6}],['res','r',{r:16}],['ind','l',{l:2,r:4}]],['e.+ r.a','r.b l.a','l.b e.-']);s.settle(.1);near('RL 通电 1τ',s.get('l').i.r,.3*(1-Math.exp(-1)),.03);
s=mk([['gen','g',{f:50,u:5}],['cap','c',{c:100}],['dmm','m',{m:'A~'}]],['g.a c.+','c.- m.r','m.b g.b']).settle(1);near('电容交流电流',s.get('m').d.val(s.get('m')),5/Math.hypot(.52,1/(2*Math.PI*50*1e-4)),.03);
s=mk([['psu','e',{u:8,ac:true}],['xfmr','x'],['dmm','a',{m:'V~'}],['dmm','b',{m:'V~'}]],['e.+ x.p8','e.- x.p0','a.r x.p8','a.b x.p0','b.r x.s4','b.b x.s0']).settle(1.5);
near('变压器 800:400',s.get('b').d.val(s.get('b'))/s.get('a').d.val(s.get('a')),.5,.02);
s=mk([['gen','g',{f:1,u:0}],['cap','c',{c:4700}],['ind','l',{l:5,r:.5}]],['c.+ l.a','c.- l.b']);s.get('c').s.cv=5;let z=[],p=5;for(let i=0;i<6000;i++){s.step(1e-3);const v=s.get('c').v.c;if(p>0&&v<=0)z.push(s.t);p=v;}near('LC 周期',z[1]-z[0],2*Math.PI*Math.sqrt(5*4.7e-3),.01);
s=mk([['cell','e',{n:2,r:.1}],['res','r',{r:100}],['diode','d']],['e.+ r.a','r.b d.a','d.b e.-']).settle();near('二极管正向电流',s.get('d').i.r,(3-.045*Math.log(.023/5.6e-9))/100.8,.01);
s=mk([['cell','e',{n:2,r:.1}],['res','r',{r:100}],['diode','d']],['e.+ r.a','r.b d.b','d.a e.-']).settle();console.log('反向电流',s.get('d').i.r);
s=mk([['mm','m',{m:'o10',adj:.5}],['res','r',{r:150}]],['m.r r.a','m.b r.b']).settle();near('欧姆表中值',s.get('m').s.f,.5);
s=mk([['mains','m'],['pen','p'],['kwh','k'],['appl','a',{on:true}]],['m.L p.a','m.L k.L1','m.N k.N1','k.L2 a.L','k.N2 a.N']).settle(1);console.log('测电笔亮',s.get('p').s.lit);near('用电器功率',s.get('a').s.p,1000,.03);near('电能表转数',s.get('k').s.n,1000*s.t/3.6e6*2500,.08);
s=mk([['mains','m'],['rcd','k'],['body','b']],['m.L k.L1','m.N k.N1','k.L2 b.h']).settle(1);console.log('漏保',s.get('k').s.why,s.get('b').s.i);
const t0=Date.now();s=mk([['psu','e',{u:8,ac:true}],['xfmr','x'],['dmm','a',{m:'V~'}],['dmm','b',{m:'V~'}]],['e.+ x.p8','e.- x.p0','a.r x.p8','a.b x.p0','b.r x.s4','b.b x.s0']);for(let i=0;i<60;i++)s.advance(1/60);console.log('变压器 1 秒仿真耗时',Date.now()-t0,'ms');
console.log(bad?bad+' 项失败':'全部通过');process.exitCode=bad?1:0;
