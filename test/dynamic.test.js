// 需要随时间操作的实验：充放电、LC、半偏法、电桥、自感、温控、光控
['engine','parts','exp-junior','exp-senior'].forEach(f=>require('../js/'+f+'.js'));
const L=globalThis.Lab,g=(id,v=0)=>{const e=L.EXPS.find(x=>x.id===id),d=e.vs?e.vs[v]:e,s=new L.Sim();s.speed=d.speed||1;d.parts.forEach(p=>s.add(...p));d.wires.forEach(w=>s.wire(...w.split(' ')));s.parts.forEach(q=>q.type==='sw'&&(q.p.on=true));return s;};let bad=0;
const ok=(n,x,lo,hi)=>{const y=x>=lo&&x<=hi;if(!y)bad++;console.log(y?'通过':'失败',n,+(+x).toPrecision(4));};
let s=g('capacitor-charge');s.get('s').p.s=1;s.settle(8);s.get('i').d.act(s.get('i'));s.get('s').p.s=2;s.settle(8);ok('放电电荷/mC',Math.abs(s.get('i').s.q)*1e3,5.7,6.3);
s=g('lc-osc');s.settle(1);s.get('s').p.s=2;s.settle(4);{const h=s.get('u').s.h,z=[];for(let i=1;i<h.length;i++)if(h[i-1]>0&&h[i]<=0)z.push(i);ok('LC 周期/s',(z.at(-1)-z[0])/(z.length-1)*5/250,.93,1);}
s=g('half-deflection');s.get('k2').p.on=false;s.settle();ok('满偏 μA',s.get('g').s.f*300,285,303);let lo=0,hi=1;for(let i=0;i<14;i++){const m=(lo+hi)/2;s.get('r').p.pos=m;s.settle(.6);s.get('g').s.f<1?lo=m:hi=m;}s.get('k2').p.on=true;lo=50;hi=300;for(let i=0;i<14;i++){const m=(lo+hi)/2;s.get('b').p.v=m;s.settle(.6);s.get('g').s.f<.5?lo=m:hi=m;}ok('半偏法 R2/Ω（真值 128）',lo,124,128);
s=g('bridge');lo=.05;hi=1;s.get('w').p.pos=1;s.settle();const sg=Math.sign(s.get('g').s.f);for(let i=0;i<14;i++){const m=(lo+hi)/2;s.get('w').p.pos=m;s.settle(.6);Math.sign(s.get('g').s.f)===sg?hi=m:lo=m;}console.log('  平衡位置',lo);ok('电桥 Rx/Ω（真值 68）',50*(1-lo)/lo,66.5,69.5);
s=g('self-induction',1);s.settle(12);const i0=s.get('l1').i.r;s.get('k').p.on=false;s.settle(.1);ok('断电后灯中电流反向且更大',-s.get('l1').i.r/i0,1.2,4);ok('灯未烧坏',+!!s.get('l1').s.burnt,0,0);
s=g('auto-control',1);const at=T=>{s.get('x').p.T=T;s.settle(.5);return s.get('j').s.on;};let T=25;while(T<100&&!at(T))T++;ok('报警温度/℃',T,30,90);
s=g('auto-control',0);let x=1000;s.get('x').p.x=x;s.settle();while(x>1&&s.get('j').s.on){x-=5;s.get('x').p.x=x;s.settle(.3);}ok('路灯点亮光照/lx',x,30,300);
s=g('house');s.get('a').p.on=true;s.get('a').p.w=4400;s.settle(1);console.log('  4400W:',s.get('q').s.why);ok('过流跳闸',+(s.get('q').s.why==='过流跳闸'),1,1);
for(const [v,n] of [[0,'人触电'],[1,'保险丝熔断'],[2,'漏电跳闸']]){s=g('safety',v);s.settle(.5);s.get('a').p.leak=true;s.settle(1);console.log('  ',n,'人体 mA',(s.get('b').s.i*1e3).toFixed(2),s.get('f')?'熔断 '+!!s.get('f').s.blown:s.get('q').s.why);}
console.log(bad?bad+' 项失败':'全部通过');process.exitCode=bad?1:0;
