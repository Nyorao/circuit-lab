/* 标准电路图：每个接线实验一张，元件编号与实物图相同。
   坐标以格为单位（1 格 = 40 像素）。元件写成 “编号:x,y方向”，方向 h 左进右出、v 上进下出、H 右进左出、V 下进上出，后缀 m 表示镜像。
   导线写成折线 “x,y x,y”，多根用 | 分隔。端点相接或端点落在另一根导线上才算连通，单纯交叉不连通。
   test/diagram.test.js 会把图中的连接关系与实物接线逐一比对。 */
(function (root) {
  const Lab = root.Lab, { DEFS, util } = Lab, { ohm } = util, U = 40;
  const near = (a, b) => Math.abs(a - b) < 1e-6;

  /* 各类元件在图上的接线端（格） */
  const two = (a, b) => ({ [a]: [-1, 0], [b]: [1, 0] });
  const TERM = {
    cell: two('+', '-'), psu: two('+', '-'), fruit: two('+', '-'), gen: two('a', 'b'), sw: two('a', 'b'), clip: two('a', 'b'), res: two('a', 'b'), rbox: two('a', 'b'), ntc: two('a', 'b'), ldr: two('a', 'b'),
    lamp: two('a', 'b'), bulb: two('a', 'b'), motor: two('a', 'b'), led: two('a', 'b'), diode: two('a', 'b'), heater: two('a', 'b'), am: two('+', '-'), vm: two('+', '-'), galv: two('a', 'b'), head: two('a', 'b'),
    mm: two('r', 'b'), dmm: two('r', 'b'), sensor: two('a', 'b'), cap: two('+', '-'), ind: two('a', 'b'), emag: two('0', '2'), oersted: two('a', 'b'), solen: two('a', 'b'), fuse: two('a', 'b'),
    rheo: { A: [-1, 0], B: [1, 0], P: [0, -1] }, rwire: { a: [-1, 0], b: [1, 0], p: [0, -1] }, spdt: { c: [-1, 0], a: [1, -.5], b: [1, .5] },
    xfmr: { p0: [-1, -1], p8: [-1, 1], s0: [1, -1], s4: [1, 1] }, relay: { a: [-2, .5], b: [-2, 1.5], nc: [2, -1], com: [2, 0], no: [2, 1] },
    mains: { L: [1, -1], N: [1, 0], E: [1, 1] }, rcd: { L1: [-1, -.5], N1: [-1, .5], L2: [1, -.5], N2: [1, .5] }, kwh: { L1: [-1, -.5], N1: [-1, .5], L2: [1, -.5], N2: [1, .5] },
    appl: { L: [0, -1], N: [0, 1], E: [1, 0] }, body: { h: [-1, 0] }, pen: { a: [-1, 0] }
  };
  const turn = (o, [x, y]) => { if (o[1] === 'm') y = -y; return { h: [x, y], v: [-y, x], H: [-x, -y], V: [y, -x] }[o[0]]; };

  /* ---------- 图的描述 ---------- */
  const parse = d => ({
    s: d.s.trim().split(/\s+/).map(t => { const m = /^(.+):(-?[\d.]+),(-?[\d.]+)([hvHV]m?)$/.exec(t); if (!m) throw new Error('电路图元件写错：' + t); return { id: m[1], x: +m[2], y: +m[3], o: m[4] }; }),
    w: d.w.split('|').map(l => l.trim()).filter(Boolean).map(l => l.split(/\s+/).map(p => p.split(',').map(Number)))
  });

  /* 梯形图生成器：top 是含电源的干路（从左到右），rows 是各支路（从右到左）。
     “id!” 表示反向接入；“r:PB” 表示从滑片进、从 B 出 */
  function lad(W, top, rows, o = {}) {
    const s = [], w = [], at = {}, pol = (...p) => w.push(p);
    const lay = (items, y, dir) => {
      const n = items.length; let px = dir > 0 ? 0 : W;
      items.forEach((it, i) => {
        const m = /^([^:!]+)(!?)(?::(\w)(\w))?$/.exec(it), c = W * (i + 1) / (n + 1), x = dir > 0 ? c : W - c; let rev = !!m[2], a = x - dir, b = x + dir;
        if (m[3]) {
          rev = m[3] === 'P' ? m[4] === 'A' : m[3] === 'B'; const up = [x, y - 1];
          if (m[3] === 'P') { a = x - 1.6 * dir; pol([a, y], [a, y - 1], up); } else { b = x + 1.6 * dir; pol(up, [b, y - 1], [b, y]); }
        }
        let k = dir > 0 !== rev ? 'h' : 'H'; if (m[3] && k === 'H') k = 'Hm';
        s.push({ id: m[1], x, y, o: k }); at[m[1]] = { a, b, y, dir }; if (!near(px, a)) pol([px, y], [a, y]); px = b;
      });
      const end = dir > 0 ? W : 0; if (!near(px, end)) pol([px, y], [end, y]);
    };
    lay(top, 0, 1); const ys = o.ys || rows.map((_, i) => (i + 1) * 3); rows.forEach((r, i) => lay(r, ys[i], -1));
    const Y = ys[ys.length - 1]; pol([0, 0], [0, Y]); pol([W, 0], [W, Y]);
    const D = { s, w };
    /* 并联在第 i 到第 j 个元件两端的电表 */
    D.across = (id, i, j, dy, m1 = .3, m2 = m1) => {
      const rev = id.endsWith('!'); id = id.replace('!', ''); const p = at[i], q = at[j], x1 = p.a - m1 * p.dir, x2 = q.b + m2 * p.dir, y = p.y + dy, x = (x1 + x2) / 2;
      s.push({ id, x, y, o: p.dir > 0 !== rev ? 'h' : 'H' }); pol([x1, p.y], [x1, y], [x - p.dir, y]); pol([x + p.dir, y], [x2, y], [x2, p.y]); return D;
    };
    return D;
  }
  const VA = () => lad(12, ['e!', 'k', 'r:PB'], [['x!', 'a']], { ys: [3.4] }).across('v', 'x', 'x', 2, .4);
  /* 分压电路：e、k、r 固定，负载支路从滑片出发回到 A 端 */
  const VD = (a, x, xo, inner, extra = '', ew = '4,2 4,1 10,1 10,-.6 9,-.6') => parse({ s: `e:2.5,5H k:5.5,5h r:4,3h ${a}:8,-.6H ${x}:4.6,-.6${xo} v:${inner ? 5.8 : 4.6},-2.6H ${extra}`, w: `3.5,5 4.5,5|6.5,5 7.5,5 7.5,3 5,3|1.5,5 .5,5 .5,3 3,3|${ew}|7,-.6 5.6,-.6|3.6,-.6 .5,-.6 .5,3|${inner ? '9.6,-.6 9.6,-2.6 6.8,-2.6|4.8,-2.6 2.6,-2.6 2.6,-.6' : '6.4,-.6 6.4,-2.6 5.6,-2.6|3.6,-2.6 2.6,-2.6 2.6,-.6'}` });
  const P = (s, w) => () => parse({ s, w });

  const DIAG = Lab.DIAG = {
    conductor: () => lad(11, ['e!', 'k', 'c'], [['l!', 'a']]),
    'series-parallel/0': () => lad(9, ['l1!', 'l2!'], [['e!', 'k']]),
    'series-parallel/1': () => lad(9, ['e!', 'k'], [['k1', 'l1'], ['k2', 'l2']], { ys: [2.4, 4.8] }),
    'current-rule/0': () => lad(13, ['a1', 'l1', 'a2', 'l2!', 'a3'], [['e!', 'k']]),
    'current-rule/1': () => lad(11, ['a3', 'e!', 'k'], [['a1', 'l1'], ['a2', 'l2']], { ys: [2.4, 4.8] }),
    'voltage-rule/0': () => lad(11, ['l1', 'l2'], [['e!', 'k']], { ys: [2.2] }).across('v1', 'l1', 'l1', -1.9, .2).across('v2', 'l2', 'l2', -1.9, .2).across('v', 'l1', 'l2', -3.5, .9),
    'voltage-rule/1': () => lad(9, ['e!', 'k'], [['l1'], ['l2'], ['v']], { ys: [2, 5.4, 8.6] }).across('v1', 'l1', 'l1', 1.6, .4).across('v2', 'l2', 'l2', 1.6, .4),
    fruit: () => lad(13, ['f1!', 'f2!', 'f3!', 'k'], [['d']]).across('v!', 'f1', 'f3', -1.9, .5),
    resistance: () => lad(12, ['e!', 'k', 'w:aP'], [['r!', 'a']]),
    rheostat: () => lad(12, ['e!', 'k', 'r:PB'], [['l!', 'a']]),
    'ohm-iu': VA, 'ohm-ir': VA, 'measure-r': VA, 'lamp-power': VA,
    kwh: P('m:0,1h k:4,.5h a:8,1h', '1,0 3,0|1,1 3,1|5,0 8,0|5,1 6,1 6,2.6 8,2.6 8,2|1,2 1.6,2 1.6,3.4 9.6,3.4 9.6,1 9,1'),
    'joule/0': () => lad(11, ['h1', 'h2', 'a'], [['e!', 'k']]),
    'joule/1': () => lad(11, ['h1', 'h2', 'a'], [['e!', 'k']]).across('r', 'h2', 'h2', -1.7, .3),
    'house/0': P('m:0,1h w:4,.5h q:8,.5h k:13,1v l:13,4v a:16.5,2.5h p:12,-1.2h', '1,0 3,0|1,1 3,1|5,0 7,0|5,1 7,1|9,0 16.5,0 16.5,1.5|13,2 13,3|9,1 10,1 10,5.4 16.5,5.4 16.5,3.5|13,5 13,5.4|17.5,2.5 18.2,2.5 18.2,6.4 1.6,6.4 1.6,2 1,2|10.4,0 10.4,-1.2 11,-1.2'),
    'house/1': P('m:0,1h f:3,0h k1:6,0h k2:10,0Hm l:13,2V', '1,0 2,0|4,0 5,0|7,-.5 9,-.5|7,.5 9,.5|11,0 13,0 13,1|13,3 13,4 2,4 2,1 1,1'),
    'safety/0': P('m:0,1h f:3,0h a:7,1.2h b:10.4,1.2h', '1,0 2,0|4,0 7,0 7,.2|1,1 2,1 2,3 7,3 7,2.2|8,1.2 9.4,1.2'),
    'safety/1': P('m:0,1h f:3,0h a:7,1.2h b:10.4,1.2h', '1,0 2,0|4,0 7,0 7,.2|1,1 2,1 2,3 7,3 7,2.2|8,1.2 9.4,1.2|1,2 1.4,2 1.4,3.8 8.6,3.8 8.6,1.2'),
    'safety/2': P('m:0,1h q:4,.5h a:8,1.2h b:11.4,1.2h', '1,0 3,0|1,1 3,1|5,0 8,0 8,.2|5,1 6,1 6,3 8,3 8,2.2|9,1.2 10.4,1.2'),
    oersted: () => lad(12, ['e!', 'k', 'o'], [['r:PA', 'a']]),
    solenoid: () => lad(12, ['e!', 'k', 's'], [['r:PA']]),
    electromagnet: () => lad(12, ['e!', 'k', 'r:PB'], [['m', 'a']]),
    relay: P('j:7,2h r:2.5,1h e:1.6,5H k:4.1,5h l1:11.2,1h l2:11.2,3h e2:11.2,5h', '5,2.5 4.4,2.5 4.4,0 2.5,0|1.5,1 0,1 0,5 .6,5|2.6,5 3.1,5|5.1,5 5.1,3.5 5,3.5|9,1 10.2,1|9,3 10.2,3|9,2 9.6,2 9.6,5 10.2,5|12.2,1 13,1 13,5 12.2,5|12.2,3 13,3'),
    'capacitor-charge': P('e:0,2v s:3,.5Hm i:6.2,.5h r:9.2,.5h c:12,2.25v u:15,2.25v', '0,1 0,0 2,0|2,1 2,4|0,3 0,4 15,4 15,3.25|4,.5 5.2,.5|7.2,.5 8.2,.5|10.2,.5 15,.5 15,1.25|12,.5 12,1.25|12,3.25 12,4'),
    resistivity: () => lad(12, ['e!', 'k', 'r:PB'], [['x:aP', 'a']], { ys: [3.4] }).across('v', 'x', 'x', 2, .5, .3),
    'lamp-curve': () => VD('a', 'x', 'h', false),
    'inner-outer/0': () => VD('a', 'x', 'H', false),
    'inner-outer/1': () => VD('a', 'x', 'H', true),
    'meter-refit/0': () => VD('b', 'g', 'H', true),
    'meter-refit/1': () => lad(13, ['e!', 'k', 'r:PB'], [['p', 'v', 'g']]).across('b', 'g', 'g', 1.8, .3),
    'half-deflection': () => lad(12, ['e!', 'k', 'r:PB'], [['g'], ['b!', 'k2!']], { ys: [2.6, 5] }),
    'emf/0': () => lad(11, ['e!', 'k', 'r:PB'], [['a']]).across('v!', 'e', 'e', -2, .3),
    'emf/1': () => lad(9, ['e!', 'k'], [['b', 'a']]),
    'emf/2': () => lad(9, ['e!', 'k'], [['b']]).across('v', 'b', 'b', 2, .4),
    'multimeter/0': () => lad(6, ['m!'], [['x']]),
    'multimeter/1': () => lad(9, ['e!', 'k'], [['l']]).across('m', 'l', 'l', 2, .4),
    'multimeter/2': () => lad(9, ['e!', 'k'], [['r', 'm']]),
    'multimeter/3': () => lad(6, ['m'], [['d']]),
    'bridge/0': P('b:2.5,0h x:7.5,0h g:5,1v w:5,3h e:2,5.4H k:5,5.4h p:8,5.4h', '0,0 1.5,0|0,0 0,3 4,3|3.5,0 6.5,0|8.5,0 10,0 10,3 6,3|0,3 0,5.4 1,5.4|3,5.4 4,5.4|6,5.4 7,5.4|9,5.4 10,5.4 10,3'),
    'bridge/1': P('r1:2.5,0h r2:7.5,0h g:5,1.4v b:2.5,2.8h x:7.5,2.8h e:2,5H k:5,5h p:8,5h', '0,0 1.5,0|3.5,0 6.5,0|8.5,0 10,0 10,5 9,5|0,0 0,5 1,5|0,2.8 1.5,2.8|3.5,2.8 6.5,2.8|8.5,2.8 10,2.8|5,0 5,.4|5,2.4 5,2.8|3,5 4,5|6,5 7,5'),
    'motor-power': () => lad(11, ['e!', 'k', 'a'], [['m']]).across('v', 'm', 'm', 2, .4),
    'diode-curve/0': () => VD('a', 'x', 'H', false, 'p:7.2,1h', '4,2 4,1 6.2,1|8.2,1 10,1 10,-.6 9,-.6'),
    'diode-curve/1': P('e:2.5,5H k:5.5,5h r:4,3h p:7.2,1h a:8,-.6H x:4.6,-.6h v:4.6,-2.6h', '3.5,5 4.5,5|6.5,5 7.5,5 7.5,3 5,3|1.5,5 .5,5 .5,3 3,3|4,2 4,1 6.2,1|8.2,1 10,1 10,-.6 9,-.6|7,-.6 5.6,-.6|3.6,-.6 .5,-.6 .5,3|6.4,-.6 6.4,-2.6 5.6,-2.6|3.6,-2.6 2.6,-2.6 2.6,-.6'),
    'self-induction/0': () => lad(9, ['e!', 'k'], [['r', 'l1'], ['c', 'l2']], { ys: [2.4, 4.8] }),
    'self-induction/1': () => lad(9, ['e!', 'k'], [['c'], ['l1']], { ys: [2.4, 4.8] }),
    transformer: P('e:0,2.5V k:3,3.5h v1:5.2,2.5V t:8,2.5h v2:11,2.5V', '0,1.5 7,1.5|0,3.5 2,3.5|4,3.5 7,3.5|9,3.5 11,3.5|9,1.5 11,1.5'),
    'transmission/0': P('e:0,2v k:2.2,1h r1:5.6,1h r2:5.6,3h l:8.6,2v', '0,1 1.2,1|3.2,1 4.6,1|6.6,1 8.6,1|0,3 4.6,3|6.6,3 8.6,3'),
    'transmission/1': P('e:0,2.5v k:2,1.5h t1:5,2.5H r1:8.5,1.5h r2:8.5,3.5h t2:12,2.5hm l:15,2.5V', '0,1.5 1,1.5|3,1.5 4,1.5|0,3.5 4,3.5|6,1.5 7.5,1.5|9.5,1.5 11,1.5|6,3.5 7.5,3.5|9.5,3.5 11,3.5|13,1.5 15,1.5|13,3.5 15,3.5'),
    'ac-lc/0': () => lad(10, ['g!', 'c', 'l'], [['a']]), 'ac-lc/1': () => lad(10, ['g!', 'c', 'l'], [['a']]),
    'ac-lc/2': () => lad(9, ['g!'], [['c', 'l'], ['c2', 'l2']], { ys: [2.4, 4.8] }),
    'lc-osc': P('e:1,2.6v s:5,1V c:5,3.3v u:7.8,3.3v l:10.6,1.4v i:10.6,3.7v', '4.5,0 1,0 1,1.6|1,3.6 1,5 10.6,5 10.6,4.7|5,2 5,2.3|5,4.3 5,5|5,2 7.8,2 7.8,2.3|7.8,4.3 7.8,5|5.5,0 10.6,0 10.6,.4|10.6,2.4 10.6,2.7'),
    'sensor-r/0': () => lad(6, ['m!'], [['x']]), 'sensor-r/1': () => lad(6, ['m!'], [['x']]),
    'auto-control/0': P('j:7,2h x:2.5,1h e:1.6,5H k:4.1,5h l:11.2,1h e2:11.2,3H', '5,2.5 4.4,2.5 4.4,1 3.5,1|1.5,1 0,1 0,5 .6,5|2.6,5 3.1,5|5.1,5 5.1,3.5 5,3.5|9,1 10.2,1|9,2 9.6,2 9.6,3 10.2,3|12.2,1 13,1 13,3 12.2,3'),
    'auto-control/1': P('j:7,2h r:2.5,1h x:0,3V e:1.6,5H k:4.1,5h l:11.2,1h l2:11.2,3h e2:11.2,5H', '5,2.5 4.4,2.5 4.4,0 2.5,0|1.5,1 0,1 0,2|0,4 0,5 .6,5|2.6,5 3.1,5|5.1,5 5.1,3.5 5,3.5|9,1 10.2,1|9,3 10.2,3|9,2 9.6,2 9.6,5 10.2,5|12.2,1 13,1 13,5 12.2,5|12.2,3 13,3')
  };
  Lab.diagramOf = (id, vi) => { const f = DIAG[id + '/' + vi] || DIAG[id]; return f ? f() : null; };

  /* ---------- 连接关系 ---------- */
  function group(par) { const f = k => { while (par[k] !== k) k = par[k]; return k; }, g = {}; for (const k in par) if (!k.startsWith('#')) (g[f(k)] = g[f(k)] || []).push(k); return Object.values(g).filter(x => x.length > 1).map(x => x.sort().join(' ')).sort(); }
  const join = (par, a, b) => { const f = k => { if (!(k in par)) par[k] = k; while (par[k] !== k) k = par[k]; return k; }; par[f(a)] = f(b); };
  Lab.diagramNets = (D, types) => {
    const par = {}, pts = []; const key = ([x, y]) => '#' + x.toFixed(3) + ',' + y.toFixed(3);
    for (const e of D.s) { const T = TERM[types[e.id]]; if (!T) throw new Error('电路图里没有元件 ' + e.id); for (const t in T) { const [dx, dy] = turn(e.o, T[t]), p = [e.x + dx, e.y + dy]; pts.push(p); join(par, e.id + '.' + t, key(p)); } }
    for (const l of D.w) l.forEach((p, i) => { pts.push(p); if (i) join(par, key(l[i - 1]), key(p)); });
    for (const l of D.w) for (let i = 1; i < l.length; i++) { const [a, b] = [l[i - 1], l[i]]; for (const p of pts) if (near(a[0], b[0]) ? near(p[0], a[0]) && p[1] > Math.min(a[1], b[1]) - 1e-6 && p[1] < Math.max(a[1], b[1]) + 1e-6 : near(p[1], a[1]) && p[0] > Math.min(a[0], b[0]) - 1e-6 && p[0] < Math.max(a[0], b[0]) + 1e-6) join(par, key(a), key(p)); }
    return group(par);
  };
  Lab.simNets = sim => {
    const par = {}, used = {}; for (const w of sim.wires) used[w.a] = used[w.b] = 1;
    const al = t => { const [i, k] = t.split('.'), q = sim.get(i); if (!q) return t; const u = x => used[i + '.' + x];
      switch (q.type) { case 'rheo': return k === 'C' || k === 'D' ? i + '.P' : t; case 'am': case 'vm': return (k === 'lo' || k === 'hi') && !(u('lo') && u('hi')) ? i + '.+' : t; case 'emag': return k === '1' && !u('2') ? i + '.2' : t; case 'xfmr': return /^p(2|14)$/.test(k) && !u('p8') ? i + '.p8' : k === 's1' && !u('s4') ? i + '.s4' : t; } return t; };
    for (const w of sim.wires) join(par, al(w.a), al(w.b)); return group(par);
  };

  /* ---------- 绘制 ---------- */
  const K = 'class="k"', tx = (x, y, s, z = 14, a = 'middle') => `<text x="${x}" y="${y}" font-size="${z}" text-anchor="${a}">${Lab.esc ? Lab.esc(s) : s}</text>`;
  const RB = `<path ${K} d="M-40 0H-22M22 0H40"/><rect ${K} x="-22" y="-9" width="44" height="18"/>`, CI = `<path ${K} d="M-40 0H-16M16 0H40"/><circle ${K} class="k pf" r="16"/>`;
  const plates = n => { n = Math.min(3, Math.max(1, n)); let d = '', x = -(n * 14 - 7) / 2; const x0 = x; for (let i = 0; i < n; i++) { d += `M${x} -15V15`; x += 7; d += `M${x} -7V7`; x += 7; } return `<path ${K} d="M-40 0H${x0}M${x - 7} 0H40${d}"/>`; };
  const coil = (x, y1, y2, sw) => { let d = `M${x} ${y1}`; const n = 5, r = (y2 - y1) / n / 2; for (let i = 0; i < n; i++) d += `a${r} ${r} 0 0 ${sw} 0 ${2 * r}`; return d; };
  const wind = 'M-40 0H-28a7 7 0 0 1 14 0a7 7 0 0 1 14 0a7 7 0 0 1 14 0a7 7 0 0 1 14 0H40', gnd = (x, y) => `M${x - 11} ${y}h22M${x - 7} ${y + 5}h14M${x - 3} ${y + 10}h6`;
  const contact = '<circle class="dot" cx="-16" r="2.6"/><circle class="dot" cx="16" r="2.6"/>';
  const G = {
    cell: q => plates(q.p.n), fruit: () => plates(1),
    psu: q => q.p.ac ? `<path ${K} d="M-40 0H-12M12 0H40"/><circle ${K} class="k pf" cx="-12" r="4"/><circle ${K} class="k pf" cx="12" r="4"/><path ${K} d="M-6 0q3 -7 6 0t6 0"/>` : plates(3),
    gen: () => CI + `<path ${K} d="M-9 0q4.500 -10 9 0t9 0"/>`,
    sw: q => `<path ${K} d="M-40 0H-16M16 0H40M-16 0L${q.p.on ? '16 0' : '13 -15'}"/>` + contact,
    spdt: q => `<path ${K} d="M-40 0H-16M40 -20H16M40 20H16M-16 0L${q.p.s === 1 ? '16 -19' : q.p.s === 2 ? '16 19' : '17 0'}"/><circle class="dot" cx="-16" r="2.6"/><circle class="dot" cx="16" cy="-20" r="2.6"/><circle class="dot" cx="16" cy="20" r="2.6"/>`,
    res: () => RB, heater: () => RB, clip: () => `<path ${K} d="M-40 0H-22M22 0H40"/><rect ${K} x="-22" y="-10" width="44" height="20" stroke-dasharray="4 3"/>`,
    rheo: q => { const x = -16 + 32 * q.p.pos; return RB + `<path ${K} d="M0 -40V-26H${x}V-12"/><path class="dot" d="M${x - 4.5} -18h9l-4.5 9z"/>`; }, rwire: q => G.rheo(q),
    rbox: () => RB + `<path ${K} d="M-17 17L16 -18"/><path class="dot" d="M20 -22l-3.500 9.500 -5.500 -5z"/>`,
    ntc: () => RB + `<path ${K} d="M-25 17H-15L17 -17"/>`, ldr: () => RB + `<path ${K} d="M-14 -27l8 11M0 -27l8 11"/><path class="dot" d="M-4 -13l-6.500 -3 5 -3.600zM10 -13l-6.500 -3 5 -3.600z"/>`,
    lamp: q => { const g = q.d.glow ? Math.min(1, q.d.glow(q)) : 0; return `<path ${K} d="M-40 0H-16M16 0H40"/><circle class="glow" r="16" opacity="${g.toFixed(2)}"/><circle ${K} r="16"/><path ${K} d="M-11.300 -11.300L11.300 11.300M-11.300 11.300L11.300 -11.300"/>`; }, bulb: q => G.lamp(q),
    motor: () => CI, am: () => CI, vm: () => CI, galv: () => CI, head: () => CI, mm: () => CI, dmm: () => CI, sensor: () => CI,
    diode: () => `<path ${K} d="M-40 0H40M11 -12V12"/><path class="dot" d="M-10 -12V12L11 0z"/>`, led: () => G.diode() + `<path ${K} d="M-2 -17l8 -10M8 -17l8 -10"/><path class="dot" d="M9 -31l-1 7 -5 -4zM19 -31l-1 7 -5 -4z"/>`,
    cap: () => `<path ${K} d="M-40 0H-4M4 0H40M-4 -15V15M4 -15V15"/>`, ind: q => `<path ${K} d="${wind}"/>` + (q.p.core ? `<path ${K} d="M-28 -13H28"/>` : ''),
    emag: q => `<path ${K} d="${wind}"/>` + (q.p.core ? `<path ${K} d="M-30 -13H30"/>` : ''), solen: q => G.emag(q), oersted: () => `<path ${K} d="M-40 0H40"/>`,
    fuse: () => RB + `<path ${K} d="M-22 0H22"/>`,
    xfmr: q => `<path ${K} d="M-40 -40H-14M-40 40H-14M40 -40H14M40 40H14${coil(-14, -40, 40, 1)}${coil(14, -40, 40, 0)}${q.p.core ? 'M-3 -40V40M3 -40V40' : ''}"/>`,
    relay: q => `<path ${K} d="M-80 20H-40V28M-80 60H-40V52M80 -40H0V-22M80 40H0V22M80 0H42L0 ${q.s.on ? 19 : -19}"/><rect ${K} x="-54" y="28" width="28" height="24"/><path ${K} d="M-40 28V0H20" stroke-dasharray="5 4"/><circle class="dot" cx="42" r="2.6"/><circle class="dot" cy="-22" r="2.6"/><circle class="dot" cy="22" r="2.6"/>`,
    mains: () => `<rect ${K} x="-26" y="-56" width="48" height="112" rx="5"/><path ${K} d="M22 -40H40M22 0H40M22 40H40"/>`,
    rcd: q => `<rect ${K} x="-26" y="-38" width="52" height="76" stroke-dasharray="5 4"/><path ${K} d="M-40 -20H-14M14 -20H40M-40 20H-14M14 20H40M-14 -20L${q.p.on ? '14 -20' : '11 -33'}M-14 20L${q.p.on ? '14 20' : '11 7'}"/>`,
    kwh: () => `<rect ${K} class="k pf" x="-26" y="-32" width="52" height="64"/><path ${K} d="M-40 -20H-26M26 -20H40M-40 20H-26M26 20H40"/>`,
    appl: q => `<rect ${K} x="-24" y="-30" width="48" height="60" rx="5" stroke-dasharray="5 4"/><path ${K} d="M0 -40V-20M0 20V40M24 0H40${q.p.leak ? 'M8 -8L24 0' : ''}"/><rect ${K} x="-8" y="-20" width="16" height="40"/>`,
    body: q => `<path ${K} d="M-40 0H0M0 -8V14M0 14L-9 34M0 14L9 34M0 0L14 8${gnd(0, 38)}"/><circle ${K} cy="-17" r="9"/>`,
    pen: q => `<path ${K} d="M-40 0H-14"/><circle class="glow" r="14" opacity="${q.s.lit ? 1 : 0}"/><circle ${K} r="14"/><path ${K} d="M-4 -6V6M4 -6V6M14 0H26"/>`
  };
  const inside = { motor: () => 'M', am: q => q.p.label, vm: q => q.p.label, galv: () => 'G', head: () => 'G', mm: q => ({ v: 'V', a: 'V', m: 'mA', o: 'Ω' }[q.p.m === 'off' ? '' : q.p.m[0]] || '—'), dmm: q => ({ V: 'V', 'V~': 'V', A: 'A', 'A~': 'A', R: 'Ω' }[q.p.m]), sensor: q => q.p.m === 'I' ? 'A' : 'V', kwh: () => 'kWh' };
  const sub = (id, l) => id.replace(/^[a-z]+/, l);
  const name = {
    cell: q => q.p.secret ? 'E, r' : +(q.p.n * q.p.e).toFixed(2) + ' V', psu: q => (q.p.ac ? '交流 ' : '') + q.p.u + ' V', gen: q => q.p.f + ' Hz', fruit: q => sub(q.id, ''), sw: q => q.p.label || (/^k\d?$/.test(q.id) ? q.id.replace('k', 'S') : 'S'),
    spdt: q => /^k\d$/.test(q.id) ? q.id.replace('k', 'S') : 'S', clip: q => q.p.m, res: q => (q.p.label ? q.p.label : '') + (q.p.secret ? '' : (q.p.label ? ' ' : '') + ohm(q.p.r)), heater: q => (q.id === 'h1' ? '左 ' : q.id === 'h2' ? '右 ' : '') + ohm(q.p.r),
    rheo: q => ohm(q.p.r), rwire: q => '电阻丝', rbox: q => q.p.v.toFixed(1) + ' Ω', ntc: q => q.p.T + ' ℃', ldr: q => q.p.x + ' lx', lamp: q => q.p.label || '', bulb: () => '', led: () => 'LED', cap: q => q.p.c + ' μF', ind: () => 'L',
    emag: q => `电磁铁 ${q.con && q.con['1'] && !q.con['2'] ? 50 : 100} 匝`, solen: () => '螺线管', oersted: () => '直导线（下方小磁针）', fuse: () => '保险丝', xfmr: q => { const c = q.con || {}; return [c.p14 && !c.p8 ? 1400 : c.p2 && !c.p8 ? 200 : 800, c.s1 && !c.s4 ? 100 : 400]; }, relay: () => '继电器', rcd: () => '保护器', appl: () => '用电器', body: () => '', pen: () => '测电笔', mains: () => '220 V'
  };
  const f2 = n => +(n * U).toFixed(1);

  /* 返回 SVG 字符串；sim 提供开关、滑片、亮度等实时状态 */
  Lab.drawDiagram = (D, sim, sel) => {
    let s = '', x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; const ends = {}, seg = []; const ext = (x, y, r = 0) => { x0 = Math.min(x0, x - r); x1 = Math.max(x1, x + r); y0 = Math.min(y0, y - r); y1 = Math.max(y1, y + r); };
    const hit = (x, y) => { const k = x.toFixed(2) + ',' + y.toFixed(2); ends[k] = (ends[k] || 0) + 1; };
    for (const l of D.w) { s += `<path ${K} d="M${l.map(p => f2(p[0]) + ' ' + f2(p[1])).join('L')}"/>`; l.forEach((p, i) => { ext(...p); if (i) seg.push([l[i - 1], p]); }); hit(...l[0]); hit(...l[l.length - 1]); }
    let parts = '';
    for (const e of D.s) {
      const q = sim.get(e.id); if (!q) continue; const T = TERM[q.type], X = f2(e.x), Y = f2(e.y), rot = { h: 0, v: 90, H: 180, V: 270 }[e.o[0]], big = ['relay', 'mains', 'xfmr'].includes(q.type); ext(e.x, e.y, big ? 1.4 : .75);
      const free = {}; for (const t in T) { const [a, b] = turn(e.o, T[t]); hit(e.x + a, e.y + b); ext(e.x + a, e.y + b); }
      let g = `<g transform="translate(${X} ${Y}) rotate(${rot})${e.o[1] ? ' scale(1 -1)' : ''}">${G[q.type](q)}</g>`; const vert = rot % 180 !== 0;
      if (inside[q.type]) { const t = inside[q.type](q) || ''; g += `<text x="${X}" y="${Y + 5.5}" font-size="${t.length > 2 ? 11.5 : t.length > 1 ? 13 : 16}" font-weight="700" text-anchor="middle">${t}</text>`; }
      let n = name[q.type] ? name[q.type](q) : ''; if (Array.isArray(n)) n = (rot === 180 ? [n[1], n[0]] : n).join(' : '); if (n) { const at = q.type === 'mains' ? [X - 2, Y - 64, 'middle'] : q.type === 'xfmr' ? [X, Y + 60, 'middle'] : q.type === 'relay' ? [X - 40, Y + 78, 'middle'] : q.type === 'rcd' ? [X, Y + 56, 'middle'] : q.type === 'appl' ? [X - 32, Y + 5, 'end'] : vert ? [X + 23, Y + 5, 'start'] : [X, Y + (q.type === 'rheo' || q.type === 'rwire' ? 27 : q.type === 'spdt' ? -30 : -21), 'middle']; g += tx(...at.slice(0, 2), n, 13.5, at[2]); if (vert) ext(e.x + .7 + n.length * .24, e.y); else ext(e.x, e.y, 1.1); }
      if (q.type === 'mains') g += tx(X + 8, Y - 35, 'L', 13) + tx(X + 8, Y + 5, 'N', 13) + `<path ${K} d="${gnd(X - 2, Y + 34)}"/>`;
      if (q.type === 'relay') g += tx(X + 62, Y - 46, '常闭', 11.5) + tx(X + 62, Y + 55, '常开', 11.5);
      if (q.type === 'oersted') g += `<circle ${K} cx="${X}" cy="${Y + 20}" r="10"/><path class="dot" d="M${X - 8} ${Y + 20}l8 -3v6z"/><path ${K} d="M${X} ${Y + 20}h8"/>`;
      parts += `<g class="ds${sel === e.id ? ' on' : ''}" data-p="${e.id}"><title>${q.d.name}</title><rect class="hitbox" x="${X - (vert ? 26 : 40)}" y="${Y - (vert ? 40 : 26)}" width="${vert ? 52 : 80}" height="${vert ? 80 : 52}" rx="8"/>${g}</g>`;
    }
    let dots = ''; for (const k in ends) { const [x, y] = k.split(',').map(Number); let n = ends[k]; for (const [a, b] of seg) if (near(a[0], b[0]) ? Math.abs(x - a[0]) < .01 && y > Math.min(a[1], b[1]) + .01 && y < Math.max(a[1], b[1]) - .01 : Math.abs(y - a[1]) < .01 && x > Math.min(a[0], b[0]) + .01 && x < Math.max(a[0], b[0]) - .01) n += 2; if (n > 2) dots += `<circle class="dot" cx="${f2(x)}" cy="${f2(y)}" r="3.6"/>`; }
    const p = .45, W0 = 9.5; if (x1 - x0 < W0) { const m = (W0 - x1 + x0) / 2; x0 -= m; x1 += m; } return `<svg viewBox="${f2(x0 - p)} ${f2(y0 - p - .25)} ${f2(x1 - x0 + 2 * p)} ${f2(y1 - y0 + 2 * p + .3)}" role="img" aria-label="电路图">${s}${dots}${parts}</svg>`;
  };
})(typeof window !== 'undefined' ? window : globalThis);
