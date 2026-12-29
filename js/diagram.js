/* 标准电路图：每个接线实验一张，按初高中课本的画法，只标元件代号，具体数值放在悬停提示里。元件编号与实物图相同。
   坐标以格为单位（1 格 = 40 像素）。元件写成 “编号:x,y方向”，方向 h 左进右出、v 上进下出、H 右进左出、V 下进上出，后缀 m 表示镜像，
   再后面的数字是火线与零线的间距（只用于进户线、电能表、保护器）。
   导线写成折线 “x,y x,y”，多根用 | 分隔，“g x,y” 表示该点接地。端点相接或端点落在另一根导线上才算连通，单纯交叉不连通。
   test/diagram.test.js 会把图中的连接关系与实物接线逐一比对。 */
(function (root) {
  const Lab = root.Lab, { util } = Lab, { ohm } = util, U = 40;
  const near = (a, b) => Math.abs(a - b) < 1e-6;

  /* 各类元件在图上的接线端（格） */
  const two = (a, b) => ({ [a]: [-1, 0], [b]: [1, 0] }), pair = n => ({ L1: [-1, -n / 2], N1: [-1, n / 2], L2: [1, -n / 2], N2: [1, n / 2] });
  const TERM = {
    cell: two('+', '-'), psu: two('+', '-'), fruit: two('+', '-'), gen: two('a', 'b'), sw: two('a', 'b'), clip: two('a', 'b'), res: two('a', 'b'), rbox: two('a', 'b'), ntc: two('a', 'b'), ldr: two('a', 'b'),
    lamp: two('a', 'b'), bulb: two('a', 'b'), motor: two('a', 'b'), led: two('a', 'b'), diode: two('a', 'b'), heater: two('a', 'b'), am: two('+', '-'), vm: two('+', '-'), galv: two('a', 'b'), head: two('a', 'b'),
    mm: two('r', 'b'), dmm: two('r', 'b'), sensor: two('a', 'b'), cap: two('+', '-'), ind: two('a', 'b'), emag: two('0', '2'), oersted: two('a', 'b'), solen: two('a', 'b'), fuse: two('a', 'b'),
    rheo: { A: [-.55, 0], B: [.55, 0], P: [0, -.8] }, rwire: { a: [-.55, 0], b: [.55, 0], p: [0, -.8] }, spdt: { c: [-1, 0], a: [1, -.5], b: [1, .5] },
    xfmr: { p0: [-1, -1], p8: [-1, 1], s0: [1, -1], s4: [1, 1] }, relay: { a: [0, -1], b: [0, 1], com: [2, 1], no: [1.6, -1], nc: [2.4, -1] },
    mains: n => ({ L: [0, 0], N: [0, n], E: null }), rcd: pair, kwh: pair, appl: { L: [0, -1], N: [0, 1], E: [1, 0] }, body: { h: [-1, 0] }, pen: { a: [-1, 0] }, tie: { a: [0, 0] }, scope: { 1: [-1, 0], g: [0, 1], 2: [1, 0] }
  };
  const termsOf = (type, n) => { const T = TERM[type]; return typeof T === 'function' ? T(n || 1) : T; };
  const turn = (o, [x, y]) => { if (o[1] === 'm') y = -y; return { h: [x, y], v: [-y, x], H: [-x, -y], V: [y, -x] }[o[0]]; };

  /* ---------- 图的描述 ---------- */
  const parse = d => {
    const w = [], g = []; for (const l of d.w.split('|').map(x => x.trim()).filter(Boolean)) { const p = l.replace(/^g /, '').split(/\s+/).map(q => q.split(',').map(Number)); if (l[0] === 'g') g.push(p[0]); else w.push(p); }
    return { s: d.s.trim().split(/\s+/).map(t => { const m = /^(.+):(-?[\d.]+),(-?[\d.]+)([hvHV]m?)([\d.]+)?$/.exec(t); if (!m) throw new Error('电路图元件写错：' + t); return { id: m[1], x: +m[2], y: +m[3], o: m[4], n: +m[5] || 1 }; }), w, g };
  };

  /* 画笔：place 把一个元件放在水平线上，返回进、出两端的横坐标。
     “id!” 表示反向接入；“r:PB” 表示从滑片进、从 B 出，“r:PB+” 表示另一端也接在滑片上 */
  function pen() {
    const s = [], w = [], o = []; const pol = (...p) => { p = p.filter((q, i) => !i || !near(q[0], p[i - 1][0]) || !near(q[1], p[i - 1][1])); if (p.length > 1) w.push(p); };
    const place = (it, x, y, dir) => {
      if (it === '#gap') { o.push([x - .5, y], [x + .5, y]); return [x - .5 * dir, x + .5 * dir]; }
      const m = /^([^:!]+)(!?)(?::(\w)(\w)(\+?))?$/.exec(it), id = m[1], E = .55, F = 1.05; let rev = !!m[2], a = x - dir, b = x + dir, k;
      if (m[3] === 'c' || m[4] === 'c') { rev = m[4] === 'c'; const up = (m[3] === 'a' || m[4] === 'a'), q = rev ? a : b; k = dir > 0 !== rev ? 'h' : 'Hm'; pol([q, y + (up ? -.5 : .5)], [q, y]); s.push({ id, x, y, o: k }); return [a, b]; }
      if (m[3]) {
        const P = z => z === 'P' || z === 'p', A = z => z === 'A' || z === 'a'; a = x - E * dir; b = x + E * dir;
        if (P(m[3])) { rev = A(m[4]); const e = a; a = x - F * dir; pol([a, y], [a, y - .8], [x, y - .8]); if (m[5]) pol([a, y], [e, y]); } else if (P(m[4])) { rev = !A(m[3]); const e = b; b = x + F * dir; pol([x, y - .8], [b, y - .8], [b, y]); if (m[5]) pol([b, y], [e, y]); } else rev = !A(m[3]);
      }
      k = dir > 0 !== rev ? 'h' : m[3] ? 'Hm' : 'H'; s.push({ id, x, y, o: k }); return [a, b];
    };
    return { s, w, o, pol, place };
  }
  /* 梯形图：top 是上边（从左到右），rows 是各支路（从右到左） */
  function lad(W, top, rows, ys = rows.map((_, i) => (i + 1) * 2.8)) {
    const D = pen(), { s, pol, place } = D, at = {};
    const lay = (items, y, dir) => {
      const n = items.length; let px = dir > 0 ? 0 : W;
      items.forEach((it, i) => { const c = W * (i + 1) / (n + 1), x = dir > 0 ? c : W - c, [a, b] = place(it, x, y, dir); at[it.replace(/[!:].*/, '')] = { a, b, y, dir }; pol([px, y], [a, y]); px = b; });
      pol([px, y], [dir > 0 ? W : 0, y]);
    };
    lay(top, 0, 1); rows.forEach((r, i) => lay(r, ys[i], -1)); const Y = ys[ys.length - 1]; pol([0, 0], [0, Y]); pol([W, 0], [W, Y]);
    /* 并联在第 i 到第 j 个元件两端的电表 */
    D.across = (id, i, j, dy, m1 = .4, m2 = m1) => {
      const rev = id.endsWith('!'); id = id.replace('!', ''); const p = at[i], q = at[j], x1 = p.a - m1 * p.dir, x2 = q.b + m2 * p.dir, y = p.y + dy, x = (x1 + x2) / 2;
      s.push({ id, x, y, o: p.dir > 0 !== rev ? 'h' : 'H' }); pol([x1, p.y], [x1, y], [x - p.dir, y]); pol([x + p.dir, y], [x2, y], [x2, p.y]); return D;
    };
    return D;
  }
  const VA = () => lad(9, ['e!', 'k', 'r:PB'], [['x!', 'a']]).across('v', 'x', 'x', 1.6);
  /* 分压电路：下面是电源和滑动变阻器，上面是从滑片取电压的负载支路 */
  const VD = (a, x, vo, inner, p) => parse({
    s: `e:2.4,4.8H k:5.6,4.8h r:4,3.2h ${a}:6,0H ${x}:2.6,0${p === 'rev' ? 'h' : vo[0]} v:${inner ? '4.1' : '2.6'},-1.6${vo[1]} ${p ? 'p:6,1.6h' : ''}`,
    w: `3.4,4.8 4.6,4.8|6.6,4.8 8,4.8 8,3.2 4.55,3.2|1.4,4.8 0,4.8 0,3.2 3.45,3.2|0,3.2 0,0 1.6,0|3.6,0 5,0|7,0 8,0 8,1.6 ${p ? '7,1.6|5,1.6 ' : ''}4,1.6 4,2.4|${inner ? '1.2,0 1.2,-1.6 3.1,-1.6|5.1,-1.6 7.4,-1.6 7.4,0' : '1.2,0 1.2,-1.6 1.6,-1.6|3.6,-1.6 4.2,-1.6 4.2,0'}`
  });
  const P = (s, w) => () => parse({ s, w });

  const DIAG = Lab.DIAG = {
    conductor: () => lad(9, ['e!', 'k', 'c'], [['l!', 'a']]),
    'series-parallel/0': () => lad(8, ['l1!', 'l2!'], [['e!', 'k']]),
    'series-parallel/1': () => lad(8, ['e!', 'k'], [['k1', 'l1'], ['k2', 'l2']], [2, 4]),
    'current-rule/0': P('l1:2,0h a2:4,0h l2:6,0H a1:0,1.5V a3:8,1.5v e:5.4,3h k:2.6,3H', '0,.5 0,0 1,0|7,0 8,0 8,.5|8,2.5 8,3 6.4,3|4.4,3 3.6,3|1.6,3 0,3 0,2.5'),
    'current-rule/1': () => lad(9, ['a3', 'e!', 'k'], [['a1', 'l1'], ['a2', 'l2']], [2, 4]),
    'voltage-rule/0': () => lad(9, ['l1', 'l2'], [['e!', 'k']], [2]).across('v1', 'l1', 'l1', -1.5, .5).across('v2', 'l2', 'l2', -1.5, .5).across('v', 'l1', 'l2', -2.8, 1.3),
    'voltage-rule/1': () => lad(8, ['e!', 'k'], [['l1'], ['l2']], [2, 5]).across('v1', 'l1', 'l1', 1.4, .6).across('v2', 'l2', 'l2', 1.4, .6).across('v!', 'e', 'k', -1.6, .7),
    fruit: () => lad(8, ['f1!', 'f2!', 'f3!'], [['k', 'd']]).across('v!', 'f1', 'f3', -1.6, .5),
    resistance: () => lad(9, ['e!', 'k', 'w:aP'], [['r!', 'a']]),
    rheostat: () => lad(9, ['e!', 'k', 'r:PB'], [['l!', 'a']]),
    'ohm-iu': VA, 'ohm-ir': VA, 'measure-r': VA, 'lamp-power': VA,
    kwh: P('m:0,0h2.4 k:3,1.2h2.4 a:6.4,1.2h', '0,0 2,0|0,2.4 2,2.4|4,0 6.4,0 6.4,.2|4,2.4 6.4,2.4 6.4,2.2|7.4,1.2 7.9,1.2 7.9,1.9|g 7.9,1.9'),
    'joule/0': () => lad(9, ['h1', 'h2', 'a'], [['e!', 'k']]),
    'joule/1': () => lad(9.6, ['h1', 'h2', 'a'], [['e!', 'k']]).across('r', 'h2', 'h2', -1.5, .2),
    'house/0': P('m:0,0h w:2.2,.5h q:4.8,.5h k:7.6,1v l:7.6,3v a:10,2h p:8.8,-1.1h', '0,0 1.2,0|0,1 1.2,1|3.2,0 3.8,0|3.2,1 3.8,1|5.8,0 10,0 10,1|5.8,1 6.2,1 6.2,4 10,4 10,3|11,2 11.5,2 11.5,2.7|g 11.5,2.7|6.8,0 6.8,-1.1 7.8,-1.1'),
    'house/1': P('m:0,0h2.8 f:1.6,0h k1:4,0h k2:7.4,0Hm l:9,1.4V', '0,0 .6,0|2.6,0 3,0|5,-.5 6.4,-.5|5,.5 6.4,.5|8.4,0 9,0 9,.4|9,2.4 9,2.8 0,2.8'),
    'safety/0': P('m:0,0h2.4 f:2,0h a:4.6,1.2h b:7,1.2h', '0,0 1,0|3,0 4.6,0 4.6,.2|0,2.4 4.6,2.4 4.6,2.2|5.6,1.2 6,1.2'),
    'safety/1': P('m:0,0h2.4 f:2,0h a:4.6,1.2h b:7.6,1.2h', '0,0 1,0|3,0 4.6,0 4.6,.2|0,2.4 4.6,2.4 4.6,2.2|5.6,1.2 6.6,1.2|6,1.2 6,2.15|g 6,2.15'),
    'safety/2': P('m:0,0h2.4 q:2.4,1.2h2.4 a:5,1.2h b:7.4,1.2h', '0,0 1.4,0|0,2.4 1.4,2.4|3.4,0 5,0 5,.2|3.4,2.4 5,2.4 5,2.2|6,1.2 6.4,1.2'),
    oersted: () => lad(9, ['e!', 'k', 'o'], [['r:PA', 'a']]),
    solenoid: () => lad(9, ['e!', 'k', 's'], [['r:PA']]),
    electromagnet: () => lad(9, ['e!', 'k', 'r:PB'], [['m', 'a']]),
    relay: P('j:4.6,1.4h r:2.3,-.8h e:1.3,3.6H k:3.4,3.6h l2:8.3,-1.3h l1:8.3,.4h e2:8.3,3.6h', '1.75,-.8 0,-.8 0,3.6 .3,3.6|2.3,-1.6 3.35,-1.6 3.35,-.8 4.6,-.8 4.6,.4|2.3,3.6 2.4,3.6|4.4,3.6 4.6,3.6 4.6,2.4|6.2,.4 6.2,-1.3 7.3,-1.3|7,.4 7.3,.4|6.6,2.4 6.6,3.6 7.3,3.6|9.3,-1.3 9.8,-1.3 9.8,3.6 9.3,3.6|9.3,.4 9.8,.4'),
    'capacitor-charge': P('e:0,2v s:2.4,.5Hm i:4.6,.5h r:6.8,.5h c:8.2,2.2v u:10,2.2v', '0,1 0,0 1.4,0|1.4,1 1.4,3.6|0,3 0,3.6 10,3.6 10,3.2|3.4,.5 3.6,.5|5.6,.5 5.8,.5|7.8,.5 10,.5 10,1.2|8.2,.5 8.2,1.2|8.2,3.2 8.2,3.6'),
    resistivity: () => lad(9, ['e!', 'k', 'r:PB'], [['x:aP', 'a']], [3.4]).across('v', 'x', 'x', 1.6, .5),
    'lamp-curve': () => VD('a', 'x', 'hH', false),
    'inner-outer/0': () => VD('a', 'x', 'HH', false),
    'inner-outer/1': () => VD('a', 'x', 'HH', true),
    'meter-refit/0': () => VD('b', 'g', 'HH', true),
    'meter-refit/1': () => lad(9, ['e!', 'k', 'r:PB'], [['p', 'v', 'g']]).across('b', 'g', 'g', 1.5, .1),
    'half-deflection': () => lad(9, ['e!', 'k', 'r:PB'], [['g'], ['b!', 'k2!']], [2.2, 4.2]),
    'emf/0': () => lad(9, ['e!', 'k', 'r:PB'], [['a']]).across('v!', 'e', 'e', -1.6, .1),
    'emf/1': () => lad(8, ['e!', 'k'], [['b', 'a']]),
    'emf/2': () => lad(8, ['e!', 'k'], [['b']]).across('v', 'b', 'b', 1.6),
    'multimeter/0': () => lad(5, ['m!'], [['x']], [2.4]),
    'multimeter/1': () => lad(8, ['e!', 'k'], [['l']]).across('m', 'l', 'l', 1.6),
    'multimeter/2': () => lad(8, ['e!', 'k'], [['r', 'm']]),
    'multimeter/3': () => lad(5, ['m'], [['d']], [2.4]),
    'bridge/0': P('b:2,0h x:6,0h g:4,1.1v w:4,2.9h e:1.6,4.6H k:4,4.6h p:6.4,4.6h', '0,0 1,0|0,0 0,2.9 3.45,2.9|3,0 5,0|4,0 4,.1|7,0 8,0 8,2.9 4.55,2.9|0,2.9 0,4.6 .6,4.6|2.6,4.6 3,4.6|5,4.6 5.4,4.6|7.4,4.6 8,4.6 8,2.9'),
    'bridge/1': P('r1:2,0h r2:6,0h g:4,1.2v b:2,2.4h x:6,2.4h e:1.6,4.2H k:4,4.2h p:6.4,4.2h', '0,0 1,0|3,0 5,0|7,0 8,0 8,4.2 7.4,4.2|0,0 0,4.2 .6,4.2|0,2.4 1,2.4|3,2.4 5,2.4|7,2.4 8,2.4|4,0 4,.2|4,2.2 4,2.4|2.6,4.2 3,4.2|5,4.2 5.4,4.2'),
    'motor-power': () => lad(9, ['e!', 'k', 'a'], [['m']]).across('v', 'm', 'm', 1.6),
    'diode-curve/0': () => VD('a', 'x', 'HH', false, 'fwd'),
    'diode-curve/1': () => VD('a', 'x', 'hh', false, 'rev'),
    'self-induction/0': () => lad(8, ['e!', 'k'], [['r', 'l1'], ['c', 'l2']], [2, 4]),
    'self-induction/1': () => lad(8, ['e!', 'k'], [['c'], ['l1']], [2, 4]),
    transformer: P('e:0,1.2V k:1.8,2.2h v1:3.6,1.2V t:6,1.2h v2:8.2,1.2V', '0,.2 5,.2|0,2.2 .8,2.2|2.8,2.2 5,2.2|7,2.2 8.2,2.2|7,.2 8.2,.2'),
    'transmission/0': P('e:0,1.2v k:2,0h r1:5,0h r2:5,2.4h l:7.4,1.2v', '0,.2 0,0 1,0|3,0 4,0|6,0 7.4,0 7.4,.2|0,2.2 0,2.4 4,2.4|6,2.4 7.4,2.4 7.4,2.2'),
    'transmission/1': P('e:0,1v k:1.5,0h t1:3.8,1H r1:6.3,0h r2:6.3,2h t2:8.8,1hm l:11,1V', '0,0 .5,0|2.5,0 2.8,0|0,2 2.8,2|4.8,0 5.3,0|7.3,0 7.8,0|4.8,2 5.3,2|7.3,2 7.8,2|9.8,0 11,0|9.8,2 11,2'),
    'ac-lc/0': () => lad(8.4, ['g!', 'c', 'l'], [['a']]), 'ac-lc/1': () => lad(8.4, ['g!', 'c', 'l'], [['a']]),
    'ac-lc/2': () => lad(8, ['g!'], [['c', 'l'], ['c2', 'l2']], [2, 4]),
    'lc-osc': P('e:0,2.4v s:3,1V c:3,3.2v u:5.2,3.2v l:7.4,1.2v i:7.4,3.4v', '2.5,0 0,0 0,1.4|0,3.4 0,4.6 7.4,4.6 7.4,4.4|3,2 3,2.2|3,4.2 3,4.6|3,2 5.2,2 5.2,2.2|5.2,4.2 5.2,4.6|3.5,0 7.4,0 7.4,.2|7.4,2.2 7.4,2.4'),
    'sensor-r/0': () => lad(5, ['m!'], [['x']], [2.4]), 'sensor-r/1': () => lad(5, ['m!'], [['x']], [2.4]),
    'auto-control/0': P('j:4.6,1.4h x:2.3,-.4h e:1.3,3.2H k:3.4,3.2h l:8.3,-.4h e2:8.3,3.2H', '3.3,-.4 4.6,-.4 4.6,.4|1.3,-.4 0,-.4 0,3.2 .3,3.2|2.3,3.2 2.4,3.2|4.4,3.2 4.6,3.2 4.6,2.4|7,.4 7,-.4 7.3,-.4|6.6,2.4 6.6,3.2 7.3,3.2|9.3,-.4 9.8,-.4 9.8,3.2 9.3,3.2'),
    'auto-control/1': P('j:4.6,1.4h r:2.3,-.8h x:0,1.4V e:1.3,3.6H k:3.4,3.6h l2:8.3,-1.3h l:8.3,.4h e2:8.3,3.6H', '1.75,-.8 0,-.8 0,.4|0,2.4 0,3.6 .3,3.6|2.3,-1.6 3.35,-1.6 3.35,-.8 4.6,-.8 4.6,.4|2.3,3.6 2.4,3.6|4.4,3.6 4.6,3.6 4.6,2.4|6.2,.4 6.2,-1.3 7.3,-1.3|7,.4 7.3,.4|6.6,2.4 6.6,3.6 7.3,3.6|9.3,-1.3 9.8,-1.3 9.8,3.6 9.3,3.6|9.3,.4 9.8,.4')
  };
  /* 与实验步骤里的叫法对应的代号 */
  const LABEL = {
    resistance: { r: 'R0', w: 'R' }, resistivity: { x: 'Rx' }, 'inner-outer/0': { x: 'Rx' }, 'inner-outer/1': { x: 'Rx' }, 'half-deflection': { r: 'R1', b: 'R2' }, 'meter-refit/0': { b: 'R' }, 'meter-refit/1': { b: 'R', p: 'R0' },
    'bridge/0': { b: 'R0', p: 'R', w: '电阻丝' }, 'bridge/1': { b: 'R3', p: 'R' }, 'diode-curve/0': { p: 'R0' }, 'diode-curve/1': { p: 'R0' }, 'joule/1': { r: 'R3' }
  };
  Lab.diagramOf = (id, vi) => { const k = DIAG[id + '/' + vi] ? id + '/' + vi : id; if (!DIAG[k]) return null; const D = DIAG[k](); D.t = LABEL[k]; return D; };

  /* ---------- 连接关系 ---------- */
  const find = (par, k) => { if (!(k in par)) par[k] = k; while (par[k] !== k) k = par[k]; return k; }, join = (par, a, b) => { par[find(par, a)] = find(par, b); };
  function group(par) { const g = {}; for (const k in par) if (!k.startsWith('#')) { const f = find(par, k); (g[f] = g[f] || []).push(k); } return Object.values(g).filter(x => x.length > 1).map(x => x.sort().join(' ')).sort(); }
  Lab.diagramNets = (D, types) => {
    const par = {}, pts = []; const key = ([x, y]) => '#' + x.toFixed(3) + ',' + y.toFixed(3);
    for (const e of D.s) { const T = termsOf(types[e.id], e.n); if (!T) throw new Error('电路图里没有元件 ' + e.id); for (const t in T) { if (!T[t]) { join(par, e.id + '.' + t, '#gnd'); continue; } const [dx, dy] = turn(e.o, T[t]), p = [e.x + dx, e.y + dy]; pts.push(p); join(par, e.id + '.' + t, key(p)); } }
    for (const p of D.g || []) { pts.push(p); join(par, key(p), '#gnd'); }
    for (const l of D.w) l.forEach((p, i) => { pts.push(p); if (i) join(par, key(l[i - 1]), key(p)); });
    for (const l of D.w) for (let i = 1; i < l.length; i++) { const [a, b] = [l[i - 1], l[i]]; for (const p of pts) if (near(a[0], b[0]) ? near(p[0], a[0]) && p[1] > Math.min(a[1], b[1]) - 1e-6 && p[1] < Math.max(a[1], b[1]) + 1e-6 : near(p[1], a[1]) && p[0] > Math.min(a[0], b[0]) - 1e-6 && p[0] < Math.max(a[0], b[0]) + 1e-6) join(par, key(a), key(p)); }
    return group(par);
  };
  /* 实物上作用相同的接线柱归为图上的同一端 */
  function alias(sim) {
    const used = {}; for (const w of sim.wires) used[w.a] = used[w.b] = 1;
    return t => { const [i, k] = t.split('.'), q = sim.get(i); if (!q) return t; const u = x => used[i + '.' + x];
      switch (q.type) { case 'rheo': return k === 'C' || k === 'D' ? i + '.P' : t; case 'am': case 'vm': return (k === 'lo' || k === 'hi') && !(u('lo') && u('hi')) ? i + '.+' : t; case 'emag': return k === '1' && !u('2') ? i + '.2' : t; case 'xfmr': return /^p(2|14)$/.test(k) && !u('p8') ? i + '.p8' : k === 's1' && !u('s4') ? i + '.s4' : t; } return t; };
  }
  const netPar = sim => { const par = {}, al = alias(sim); for (const w of sim.wires) join(par, al(w.a), al(w.b)); return par; };
  Lab.simNets = sim => group(netPar(sim));

  /* ---------- 按任意接线生成课本画法 ---------- */
  const typesOf = sim => Object.fromEntries(sim.parts.map(q => [q.id, q.type])), SRC = ['cell', 'psu', 'gen', 'fruit', 'mm', 'dmm'];
  /* 和某个实验的标准接线相同，就直接用那张标准图 */
  let STD = null; const stdKey = (types, ids, nets) => ids.sort().map(i => i + ':' + types[i]).join() + '|' + nets.join(';');
  function known(sim, types, ids, nets) {
    if (!STD) { STD = {}; for (const e of Lab.EXPS) if (!e.kind) (e.vs || [e]).forEach((v, k) => { const D = Lab.diagramOf(e.id, k), t = Object.fromEntries(v.parts.map(p => [p[1], p[0]])); if (D) STD[stdKey(t, D.s.map(z => z.id), Lab.diagramNets(D, t))] = [e.id, k]; }); }
    const f = STD[stdKey(types, ids, nets)]; return f ? Lab.diagramOf(...f) : null;
  }
  /* 能化成串并联的电路：电源放下边，其余按串联并排、并联分层，画成矩形框 */
  function ladder(sim, ids) {
    const par = netPar(sim), al = alias(sim), wired = new Set(sim.wires.flatMap(w => [al(w.a), al(w.b)])), E = [];
    for (const id of ids) {
      const ty = sim.get(id).type, T = TERM[ty], net = t => find(par, id + '.' + t), on = t => wired.has(id + '.' + t); if (ty === 'tie') continue; let k = Object.keys(T), f = '', b = '';
      if (ty === 'rheo' || ty === 'rwire') {
        const [A, B, S] = k, u = k.filter(on); if (u.length === 1) u.push(u[0] === S ? B : S); const t = [...new Set(u.map(net))]; if (u.length < 2 || t.length !== 2) return null; const c = z => z === S ? 'P' : z;
        if (!on(S) || !on(A) || !on(B)) { k = u; f = ':' + c(k[0]) + c(k[1]); b = ':' + c(k[1]) + c(k[0]); } else { if (net(A) === net(B)) return null; k = net(S) === net(A) ? [S, B] : [S, A]; f = ':P' + k[1] + '+'; b = ':' + k[1] + 'P+'; }
      } else if (ty === 'spdt') { if (on('a') && on('b') || !on('c')) return null; const t = on('b') ? 'b' : 'a'; k = ['c', t]; f = ':c' + t; b = ':' + t + 'c'; } else if (k.length === 2 && T[k[0]][0] === -1) b = '!'; else return null;
      const n = k.map(net); if (n[0] === n[1]) return null; E.push({ a: n[0], b: n[1], t: { f: id + f, b: id + b, id, v: ty === 'vm' || ty === 'dmm' && /V/.test(sim.get(id).p.m) } });
    }
    if (E.length < 2) return null;
    const deg = () => { const d = {}; for (const e of E) { d[e.a] = (d[e.a] || 0) + 1; d[e.b] = (d[e.b] || 0) + 1; } return d; }, loose = Object.entries(deg()).filter(x => x[1] === 1).map(x => x[0]);
    if (loose.length === 2) E.push({ a: loose[0], b: loose[1], t: { f: '#gap', b: '#gap', id: '' } }); else if (loose.length) return null;
    let r = -1; for (const s of SRC) if (r < 0) r = E.findIndex(e => e.t.id && sim.get(e.t.id).type === s); if (r < 0) r = 0; const src = E.splice(r, 1)[0];
    const flip = t => t.k ? { k: t.k, c: (t.k === 's' ? t.c.slice().reverse() : t.c).map(flip) } : Object.assign({}, t, { f: t.b, b: t.f }), kids = (k, t) => t.k === k ? t.c : [t];
    for (let go = true; go;) {
      go = false;
      for (let i = 0; i < E.length; i++) for (let j = i + 1; j < E.length; j++) { const p = E[i], q = E[j], same = p.a === q.a && p.b === q.b; if (same || p.a === q.b && p.b === q.a) { p.t = { k: 'p', c: [...kids('p', p.t), ...kids('p', same ? q.t : flip(q.t))] }; E.splice(j--, 1); go = true; } }
      const d = deg(); for (const n in d) if (d[n] === 2 && n !== src.a && n !== src.b) { const [p, q] = E.filter(e => e.a === n || e.b === n); if (!q || p === q) continue; const l = p.b === n ? p : { a: p.b, b: p.a, t: flip(p.t) }, m = q.a === n ? q : { a: q.b, b: q.a, t: flip(q.t) }; if (l.a === m.b) return null; E.splice(E.indexOf(p), 1); E.splice(E.indexOf(q), 1, { a: l.a, b: m.b, t: { k: 's', c: [...kids('s', l.t), ...kids('s', m.t)] } }); go = true; break; }
    }
    if (E.length !== 1) return null; const main = E[0].a === src.a ? E[0].t : flip(E[0].t);
    /* 每一块的宽度、上方和下方占的高度；电压表排在并联的最外层 */
    const M = 2.4, size = t => { if (!t.k) return Object.assign(t, { w: M, u: .9, d: .6 }); t.c.forEach(size); if (t.k === 's') return Object.assign(t, { w: t.c.reduce((s, c) => s + c.w, 0), u: Math.max(...t.c.map(c => c.u)), d: Math.max(...t.c.map(c => c.d)) }); t.c.sort((x, y) => !!x.v - !!y.v); let h = 0; t.y = t.c.map((c, i) => i ? h += t.c[i - 1].u + c.d + .1 : 0); return Object.assign(t, { w: Math.max(...t.c.map(c => c.w)) + .6, u: h + t.c[t.c.length - 1].u, d: t.c[0].d }); };
    const top = kids('s', size(main)).slice(), bot = [size(flip(src.t))], sum = l => l.reduce((s, c) => s + c.w, 0);
    while (top.length > 1 && sum(bot) + M <= sum(top) - M + .01) { if (!top[top.length - 1].k) bot.unshift(top.pop()); else if (!top[0].k) bot.push(top.shift()); else break; }
    const D = pen(), W = Math.max(sum(top), sum(bot), 4) + .4, H = Math.max(2.4, Math.max(...top.map(t => t.d)) + Math.max(...bot.map(t => t.u)) + .7), { pol, place } = D;
    const row = (l, x0, x1, y, dir) => { const sp = (Math.abs(x1 - x0) - sum(l)) / l.length; let x = x0; for (const t of l) { const n = x + dir * (t.w + sp); put(t, x, n, y, dir); x = n; } };
    const put = (t, x0, x1, y, dir) => {
      if (t.k === 's') return row(t.c, x0, x1, y, dir); if (!t.k) { const [a, b] = place(t.f, (x0 + x1) / 2, y, dir); pol([x0, y], [a, y]); pol([b, y], [x1, y]); return; }
      const g = Math.max(.2, Math.min(.8, (Math.abs(x1 - x0) - t.w) / 4 + .2)) * dir, a = x0 + g, b = x1 - g; pol([x0, y], [a, y]); pol([b, y], [x1, y]); t.c.forEach((c, i) => { const h = y - t.y[i]; if (i) { pol([a, y - t.y[i - 1]], [a, h]); pol([b, y - t.y[i - 1]], [b, h]); } put(c, a, b, h, dir); });
    };
    row(top, 0, W, 0, 1); row(bot, W, 0, H, -1); pol([0, 0], [0, H]); pol([W, 0], [W, H]); return D;
  }
  /* 其余情况（没接完、桥式、家庭电路等）：元件按实物位置排开，用直角线连接 */
  function placed(sim, ids) {
    const al = alias(sim), k = 1 / 1.4, at = {}, box = [], s = []; let W = 0, H = 0;
    for (const id of ids) {
      const q = sim.get(id), T = termsOf(q.type, 1), t = Object.keys(T), X = z => { const m = q.d.terms.find(c => c[0] === z || al(id + '.' + c[0]) === id + '.' + z); return m ? m[1] : 0; };
      const o = t.length === 2 && X(t[0]) > X(t[1]) ? 'H' : 'h', x = Math.round((q.x + q.d.w / 2) * k / 10) * 10 + 60, y = Math.round((q.y + q.d.h / 2) * k / 10) * 10 + 60; s.push({ id, x: x / U, y: y / U, o, n: 1 }); let l = x - 26, r = x + 26, u = y - 26, d = y + 26;
      for (const z of t) { if (!T[z]) continue; const [a, b] = turn(o, T[z]), px = x + a * U, py = y + b * U; at[id + '.' + z] = q.type === 'mains' ? [px, py, 1, 0] : Math.abs(a) >= Math.abs(b) || ['rcd', 'kwh', 'xfmr', 'spdt'].includes(q.type) ? [px, py, Math.sign(a), 0] : [px, py, 0, Math.sign(b)]; l = Math.min(l, px); r = Math.max(r, px); u = Math.min(u, py); d = Math.max(d, py); }
      if (q.type === 'mains') { at[id + '.E'] = [x, y + 80, 1, 0]; d = y + 80; } box.push({ x: l - 4, y: u - 4, d: { w: r - l + 8, h: d - u + 12 } }); W = Math.max(W, r + 70); H = Math.max(H, d + 70);
    }
    const c = { sim: { parts: box }, segs: [], W, H }, w = []; for (const z of sim.wires) { const a = at[al(z.a)], b = at[al(z.b)]; if (a && b && a !== b) w.push(Lab.Bench.prototype.route.call(c, a, b).slice(1).split('L').map(p => p.split(' ').map(n => +(n / U).toFixed(4)))); }
    return { s, w, raw: true };
  }
  Lab.diagramFor = (sim, auto) => {
    const types = typesOf(sim), al = alias(sim), on = new Set(sim.wires.flatMap(w => [w.a.split('.')[0], w.b.split('.')[0]])); if (!on.size) sim.parts.forEach(q => on.add(q.id)); const ids = sim.parts.map(q => q.id).filter(i => on.has(i) && TERM[types[i]]); if (!ids.length) return null;
    const nets = Lab.simNets(sim), std = !auto && known(sim, types, ids.slice(), nets); if (std) return std;
    if (sim.wires.length) { const D = ladder(sim, ids), clean = nets.map(n => n.split(' ').filter(t => types[t.split('.')[0]] !== 'tie')).filter(n => n.length > 1).map(n => n.join(' ')).sort(); if (D && Lab.diagramNets(D, types).join(';') === clean.join(';')) return D; }
    return placed(sim, ids);
  };

  /* ---------- 绘制 ---------- */
  const K = 'class="k"', esc = s => Lab.esc ? Lab.esc(s) : s, ring = (x, y = 0) => `<circle class="k pf" cx="${x}" cy="${y}" r="3.2"/>`, line = d => `<path ${K} d="${d}"/>`;
  const RB = line('M-40 0H-22M22 0H40') + `<rect ${K} x="-22" y="-8" width="44" height="16"/>`, CI = line('M-40 0H-16M16 0H40') + `<circle class="k pf" r="16"/>`, CELL = line('M-40 0H-4M4 0H40M-4 -15V15') + `<path class="k tk" d="M4 -8V8"/>`;
  const coil = (x, y1, y2, sw) => { let d = `M${x} ${y1}`; const n = 5, r = (y2 - y1) / n / 2; for (let i = 0; i < n; i++) d += `a${r} ${r} 0 0 ${sw} 0 ${2 * r}`; return d; };
  const WIND = 'M-40 0H-28a7 7 0 0 1 14 0a7 7 0 0 1 14 0a7 7 0 0 1 14 0a7 7 0 0 1 14 0H40', gnd = (x, y) => line(`M${x - 11} ${y}h22M${x - 7} ${y + 5}h14M${x - 3} ${y + 10}h6`);
  const G = {
    cell: () => CELL, fruit: () => CELL, psu: q => q.p.ac ? line('M-40 0H-16M16 0H40') + ring(-14) + ring(14) : CELL, gen: () => CI,
    sw: q => line(`M-40 0H-17M17 0H40M-11.500 ${q.p.on ? '0H11' : '-1.500L13 -14'}`) + ring(-14) + ring(14),
    spdt: q => line(`M-40 0H-17M40 -20H17M40 20H17M-11.500 0L${q.p.s === 1 ? '11 -18' : q.p.s === 2 ? '11 18' : '15 0'}`) + ring(-14) + ring(14, -20) + ring(14, 20),
    res: () => RB, heater: () => RB, clip: () => RB, rheo: () => `<rect ${K} x="-22" y="-8" width="44" height="16"/>` + line('M0 -32V-14') + '<path class="dot" d="M-4.500 -18h9l-4.500 10z"/>', rwire: () => G.rheo(),
    rbox: () => RB + line('M-17 17L15 -17') + '<path class="dot" d="M20 -22l-3.500 9.500 -5.500 -5z"/>', ntc: () => RB + line('M-26 17H-16L17 -17'), ldr: () => RB + line('M-12 -27l7 9M2 -27l7 9') + '<path class="dot" d="M-1.500 -12l-7 -3.500 5 -4zM12.500 -12l-7 -3.500 5 -4z"/>',
    lamp: () => CI + line('M-11.300 -11.300L11.300 11.300M-11.300 11.300L11.300 -11.300'), bulb: () => G.lamp(), motor: () => CI, am: () => CI, vm: () => CI, galv: () => CI, head: () => CI, mm: () => CI, dmm: () => CI, sensor: () => CI,
    diode: () => line('M-40 0H40M10 -11V11') + '<path class="dot" d="M-10 -11V11L10 0z"/>', led: () => G.diode() + line('M-2 -16l7 -9M8 -16l7 -9') + '<path class="dot" d="M8 -29l-1 7 -5 -4zM18 -29l-1 7 -5 -4z"/>',
    cap: () => line('M-40 0H-4M4 0H40M-4 -14V14M4 -14V14'), ind: q => line(WIND + (q.p.core ? 'M-28 -12H28' : '')), emag: q => G.ind(q), solen: q => G.ind(q), oersted: () => line('M-40 0H40'), fuse: () => RB + line('M-22 0H22'),
    xfmr: q => line(`M-40 -40H-13M-40 40H-13M40 -40H13M40 40H13${coil(-13, -40, 40, 1)}${coil(13, -40, 40, 0)}${q.p.core ? 'M0 -40V40' : ''}`),
    relay: q => { const x = q.s.on ? 1 : -1; return line(`M0 -40V-25M0 25V40${coil(0, -25, 25, 0)}M-9 -25V25M80 40V25M64 -40V-15M96 -40V-15M${80 - 1.5 * x} 19L${80 - 14 * x} -9`) + `<path class="k da" d="M10 5H${80 - 7.500 * x}"/>` + ring(80, 22) + ring(64, -12) + ring(96, -12); },
    mains: (q, e) => ring(0, 0) + ring(0, e.n * U) + (q.con && q.con.E && e.raw ? ring(0, 80) : ''),
    rcd: (q, e) => { const n = e.n * 20, b = y => line(`M-40 ${y}H-17M17 ${y}H40M-11.500 ${q.p.on ? y + 'H11' : y - 1.5 + 'L13 ' + (y - 14)}`) + ring(-14, y) + ring(14, y); return `<rect class="k da" x="-27" y="${-n - 20}" width="54" height="${2 * n + 34}"/>` + b(-n) + b(n); },
    kwh: (q, e) => { const n = e.n * 20; return `<rect ${K} x="-26" y="${-n - 14}" width="52" height="${2 * n + 28}"/>` + line(`M-40 ${-n}H-26M26 ${-n}H40M-40 ${n}H-26M26 ${n}H40`); },
    appl: q => { const E = q.con && q.con.E; return line(`M0 -40V-20M0 20V40${E ? 'M22 0H40' : ''}${q.p.leak ? 'M8 -8L22 0' : ''}`) + `<rect ${K} x="-8" y="-20" width="16" height="40"/>` + (E ? `<rect class="k da" x="-22" y="-29" width="44" height="58"/>` : ''); },
    body: () => line('M-40 0H0M0 -8V14M0 14L-9 34M0 14L9 34M0 0L14 8') + `<circle ${K} cy="-17" r="9"/>` + gnd(0, 38), pen: () => line('M-40 0H-14M-4 -6V6M4 -6V6M14 0H24') + `<circle ${K} r="14"/>`,
    tie: () => '<circle class="dot" r="4"/>', scope: () => line('M-40 0H-22M22 0H40M0 18V40') + `<rect ${K} x="-22" y="-18" width="44" height="36"/>` + line('M-12 0q6 -14 12 0t12 0')
  };
  /* 左右对称的元件不需要倒过来画 */
  const FREE = new Set(['gen', 'sw', 'clip', 'res', 'rbox', 'ntc', 'ldr', 'lamp', 'bulb', 'motor', 'heater', 'am', 'vm', 'galv', 'head', 'mm', 'dmm', 'sensor', 'cap', 'ind', 'emag', 'oersted', 'solen', 'fuse']);
  const inside = { motor: () => 'M', am: q => q.p.label, vm: q => q.p.label, galv: () => 'G', head: () => 'G', mm: q => ({ v: 'V', a: 'V', m: 'mA', o: 'Ω' }[q.p.m === 'off' ? '' : q.p.m[0]] || '—'), dmm: q => ({ V: 'V', 'V~': 'V', A: 'A', 'A~': 'A', R: 'Ω' }[q.p.m]), sensor: q => q.p.m === 'I' ? 'A' : 'V', kwh: () => 'kWh' };
  /* 代号写法：首字母后面的数字和小写字母排成下标 */
  const sub = s => { if (s === 'E r') return '<tspan class="it">E</tspan>&#160;&#160;<tspan class="it">r</tspan>'; if (s === 'r') return '<tspan class="it">r</tspan>'; const m = /^([A-Z])(′?)([0-9xTG]*)$/.exec(s); return m ? `<tspan class="${/[RCE]/.test(m[1]) ? 'it' : ''}">${m[1]}</tspan>${m[2]}${m[3] ? `<tspan dy="4" font-size=".7em">${m[3]}</tspan>` : ''}` : esc(s); };
  const TXT = { 保护: 'R0', 并联: 'R', 输电线: 'r' };
  const name = {
    cell: q => q.p.secret ? 'E r' : '', sw: q => q.p.label || (/^k\d$/.test(q.id) ? 'S' + q.id[1] : 'S'), spdt: q => /^k\d$/.test(q.id) ? 'S' + q.id[1] : 'S', clip: q => q.p.m, res: q => TXT[q.p.label] || (/^Rx\d$/.test(q.p.label) ? 'Rx' : q.p.label) || 'R', heater: () => 'R', rheo: () => 'R′', rwire: () => 'R', rbox: () => 'R',
    ntc: () => 'RT', ldr: () => 'RG', lamp: q => q.p.label || 'L', cap: () => 'C', ind: () => 'L', emag: () => '电磁铁', solen: () => '螺线管', oersted: () => '直导线', fuse: () => '保险丝', rcd: () => '漏电保护器', appl: () => '用电器', pen: () => '测电笔', scope: () => '示波器'
  };
  /* 悬停提示里的具体数值 */
  const value = {
    cell: q => q.p.secret ? '' : +(q.p.n * q.p.e).toFixed(2) + ' V', psu: q => (q.p.ac ? '交流 ' : '') + q.p.u + ' V', gen: q => q.p.f + ' Hz', res: q => q.p.secret ? '' : ohm(q.p.r), heater: q => ohm(q.p.r), rheo: q => '最大 ' + ohm(q.p.r), rbox: q => q.p.v.toFixed(1) + ' Ω', ntc: q => q.p.T + ' ℃', ldr: q => q.p.x + ' lx', cap: q => q.p.c + ' μF',
    xfmr: (q, r) => { const c = q.con || {}, n = [c.p14 && !c.p8 ? 1400 : c.p2 && !c.p8 ? 200 : 800, c.s1 && !c.s4 ? 100 : 400]; return (r ? n.reverse() : n).join(' : ') + ' 匝'; }, emag: q => (q.con && q.con['1'] && !q.con['2'] ? 50 : 100) + ' 匝'
  };
  function labels(D, sim) {
    const t = {}, n = {}, coils = D.s.some(e => { const q = sim.get(e.id); return q && q.type === 'ind'; });
    for (const e of D.s) { const q = sim.get(e.id); if (!q) continue; let s = D.t && D.t[e.id] || (name[q.type] ? name[q.type](q) : ''); if (s === 'L' && q.type === 'lamp' && coils) s = ''; t[e.id] = s; if (s) (n[s] = n[s] || []).push(e.id); }
    for (const s in n) if (n[s].length > 1 && /^[RSLC]$/.test(s)) { let i = 0; for (const id of n[s]) { do i++; while (n[s + i]); t[id] = s + i; } } return t;
  }
  const f2 = n => +(n * U).toFixed(1);

  /* 返回 SVG 字符串；sim 提供开关等实时状态 */
  Lab.drawDiagram = (D, sim, sel) => {
    if (!D) return ''; let s = '', x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; const ends = {}, seg = [], T = labels(D, sim); const ext = (x, y, r = 0, v = r) => { x0 = Math.min(x0, x - r); x1 = Math.max(x1, x + r); y0 = Math.min(y0, y - v); y1 = Math.max(y1, y + v); };
    const hit = (x, y) => { const k = x.toFixed(2) + ',' + y.toFixed(2); ends[k] = (ends[k] || 0) + 1; }, tx = (x, y, t, z = 17, a = 'middle') => `<text x="${x}" y="${y}" font-size="${/[一-龥]/.test(t) ? 13 : z}" text-anchor="${a}">${sub(t)}</text>`;
    for (const l of D.w) { s += line('M' + l.map(p => f2(p[0]) + ' ' + f2(p[1])).join('L')); l.forEach((p, i) => { ext(...p); if (i) seg.push([l[i - 1], p]); }); hit(...l[0]); hit(...l[l.length - 1]); }
    for (const [x, y] of D.g || []) { s += gnd(f2(x), f2(y)); ext(x, y + .3); } for (const [x, y] of D.o || []) { ext(x, y); }
    let parts = '';
    for (const e of D.s) {
      const q = sim.get(e.id); if (!q) continue; const ty = q.type, Z = termsOf(ty, e.n), X = f2(e.x), Y = f2(e.y); let rot = { h: 0, v: 90, H: 180, V: 270 }[e.o[0]], mir = e.o[1] === 'm'; const vert = rot % 180 !== 0; if (FREE.has(ty) || ty === 'psu' && q.p.ac) { rot %= 180; mir = false; }
      let b = vert ? [-26, -40, 52, 80] : [-40, -26, 80, 52]; if (ty === 'relay') b = [-20, -44, 132, 88]; if (ty === 'mains') b = [-44, -16, 56, e.n * U + 32]; if (ty === 'xfmr') b = [-40, -46, 80, 92]; if (ty === 'rcd' || ty === 'kwh') b = [-32, -e.n * 20 - 22, 64, e.n * 40 + 44]; if (ty === 'appl' || ty === 'body') b = [-32, -40, 64, 80];
      ext(e.x + (b[0] + b[2] / 2) / U, e.y + (b[1] + b[3] / 2) / U, Math.min(1, b[2] / 2 / U), Math.min(b[3] / 2 / U, vert || b[3] > 60 ? 9 : .45)); for (const t in Z) if (Z[t]) { const [a, c] = turn(e.o, Z[t]); if (ty === 'rheo' || ty === 'rwire' ? q.con && !(q.con[t] || t === 'P' && (q.con.C || q.con.D)) : 0) continue; hit(e.x + a, e.y + c); ext(e.x + a, e.y + c); }
      let g = `<g transform="translate(${X} ${Y}) rotate(${rot})${mir ? ' scale(1 -1)' : ''}">${G[ty](q, { n: e.n || 1, raw: D.raw })}</g>`;
      if (inside[ty]) { const t = inside[ty](q) || ''; g += tx(X, Y + 6, t, t === 'mA' || t === 'kWh' ? 14 : 18); } if (ty === 'gen' || ty === 'psu' && q.p.ac) g += line(`M${X - 8} ${Y + 1}q4 -9 8 0t8 0`);
      const n = T[e.id]; if (n && !(D.bare && /[一-龥]/.test(n))) { const c = /[一-龥]/.test(n), com = ty === 'spdt' && !/\d$/.test(e.id) && turn(e.o, [-.4, 0]), at = com ? [X + com[0] * U + (vert ? 14 : 0), Y + com[1] * U + (vert ? 8 : -10), vert ? 'start' : 'middle'] : ty === 'rcd' ? [X, Y + e.n * 20 + 30, 'middle'] : ty === 'appl' ? [X + (q.con && q.con.E ? -28 : -14), Y + 5, 'end'] : vert ? [X + 22, Y + 6, 'start'] : [X, Y + (ty === 'rheo' || ty === 'rwire' ? 26 : ty === 'spdt' ? -30 : ty === 'oersted' ? -10 : ty === 'scope' ? -26 : ty === 'ldr' ? 26 : /lamp|bulb|motor|galv|head/.test(ty) ? -23 : -19), 'middle'], w = n.length * (c ? 13 : 9) / U; g += tx(at[0], at[1], n, 17, at[2]); const lx = at[0] / U + (at[2] === 'end' ? -w / 2 : at[2] === 'start' ? w / 2 : 0); ext(lx, at[1] / U - .1, w / 2, .25); }
      if (ty === 'mains') { g += tx(X - 9, Y + 5, '火线', 13, 'end') + tx(X - 9, Y + e.n * U + 5, '零线', 13, 'end') + (D.raw && q.con && q.con.E ? tx(X - 9, Y + 85, '地线', 13, 'end') : ''); }
      if (ty === 'xfmr') { const i = /2$/.test(e.id) ? 2 : 0; g += [[-1, 1], [1, 2]].map(([m, k]) => `<text x="${X + m * 32}" y="${Y + 5}" font-size="16" text-anchor="middle"><tspan class="it">n</tspan><tspan dy="4" font-size=".7em">${k + i}</tspan></text>`).join(''); }
      if (ty === 'spdt' && !/\d$/.test(e.id)) g += [['1', -.8], ['2', .8]].map(([t, v]) => { const [a, c] = turn(e.o, [.4, v]); return tx(X + a * U, Y + c * U + 5, t, 13); }).join('');
      if (ty === 'oersted') g += `<circle ${K} cx="${X}" cy="${Y + 20}" r="10"/><path class="dot" d="M${X - 8} ${Y + 20}l8 -3v6z"/>${line(`M${X} ${Y + 20}h8`)}`;
      const v = value[ty] ? value[ty](q, rot === 180) : ''; parts += `<g class="ds${sel === e.id ? ' on' : ''}" data-p="${e.id}"><title>${esc(q.d.name + (v ? ' ' + v : ''))}</title><rect class="hitbox" x="${X + b[0]}" y="${Y + b[1]}" width="${b[2]}" height="${b[3]}" rx="8"/>${g}</g>`;
    }
    for (const [x, y] of D.o || []) parts += ring(f2(x), f2(y));
    let dots = ''; for (const k in ends) { const [x, y] = k.split(',').map(Number); let n = ends[k]; for (const [a, b] of seg) if (near(a[0], b[0]) ? Math.abs(x - a[0]) < .01 && y > Math.min(a[1], b[1]) + .01 && y < Math.max(a[1], b[1]) - .01 : Math.abs(y - a[1]) < .01 && x > Math.min(a[0], b[0]) + .01 && x < Math.max(a[0], b[0]) - .01) n += 2; if (n > 2) dots += `<circle class="dot" cx="${f2(x)}" cy="${f2(y)}" r="3.2"/>`; }
    /* 各图用同样的符号大小：宽度不超过图本身的尺寸 */
    const p = .3, w = f2(x1 - x0 + 2 * p), h = f2(y1 - y0 + 2 * p); return `<svg viewBox="${f2(x0 - p)} ${f2(y0 - p)} ${w} ${h}" style="--w:${w}px;--h:${h}px" role="img" aria-label="电路图">${s}${dots}${parts}</svg>`;
  };
})(typeof window !== 'undefined' ? window : globalThis);
