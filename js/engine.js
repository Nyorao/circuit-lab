/* 电路求解引擎：节点电压法 + 牛顿迭代（二极管）+ θ 法瞬态（电容、电感、变压器）
   每个元件每一步给出若干“基元”，引擎把它们装配成 G·v = I 求解。
   基元：
     {k:'R',a,b,r}            电阻
     {k:'E',a,b,e,r}          电源，a 为正极，必须带内阻
     {k:'C',a,b,c,key}        电容
     {k:'L',a,b,l,key}        电感
     {k:'D',a,b,is,n,key}     二极管，a 为正极
     {k:'M',ports,G,key}      互感线圈组，G 为电感矩阵的逆
   节点名 '#e' 表示大地（电势零点）。 */
(function (root) {
  const GMIN = 1e-9, TH = 0.6;
  const DEFS = {};

  class Sim {
    constructor() { this.parts = []; this.wires = []; this.t = 0; this.idx = null; this.speed = 1; }

    add(type, id, x, y, p) {
      const d = DEFS[type];
      if (!d) throw new Error('未知元件 ' + type);
      const part = { type, id, x, y, d, p: Object.assign({}, d.p, p), s: {}, i: {}, v: {}, con: {} };
      if (d.init) d.init(part);
      this.parts.push(part); this.idx = null;
      return part;
    }
    get(id) { return this.parts.find(q => q.id === id); }
    remove(id) {
      this.parts = this.parts.filter(q => q.id !== id);
      this.wires = this.wires.filter(w => w.a.split('.')[0] !== id && w.b.split('.')[0] !== id);
      this.idx = null;
    }
    wire(a, b, c) {
      if (a === b || this.wires.some(w => (w.a === a && w.b === b) || (w.a === b && w.b === a))) return null;
      const w = { a, b, c }; this.wires.push(w); this.idx = null; return w;
    }
    unwire(w) { this.wires = this.wires.filter(q => q !== w); this.idx = null; }

    /* 导线把接线柱并成同一个节点 */
    build() {
      const par = this.par = {};
      const find = this.find = k => { if (!(k in par)) par[k] = k; while (par[k] !== k) k = par[k] = par[par[k]]; return k; };
      const con = {};
      for (const w of this.wires) { par[find(w.a)] = find(w.b); con[w.a] = con[w.b] = 1; }
      for (const q of this.parts) { q.con = {}; for (const t of q.d.terms) if (con[q.id + '.' + t[0]]) q.con[t[0]] = 1; }
      this.idx = {}; this.n = 0;
      this.volt = [];
    }
    node(part, name) {
      if (name === '#e') return -1;
      const k = this.find(part.id + '.' + name);
      return k in this.idx ? this.idx[k] : (this.idx[k] = this.n++);
    }
    V(part, name) { if (name === '#e' || !this.idx) return 0; return this.volt[this.node(part, name)] || 0; }

    step(dt) {
      if (!this.idx) this.build();
      const els = [];
      for (const q of this.parts) for (const e of q.d.els ? q.d.els(q, this) : []) {
        e.q = q;
        if (e.k === 'M') e.ports = e.ports.map(([a, b]) => [this.node(q, a), this.node(q, b)]);
        else { e.na = this.node(q, e.a); e.nb = this.node(q, e.b); }
        els.push(e);
      }
      const n = this.n;
      if (!n) { this.t += dt; return; }
      const hasD = els.some(e => e.k === 'D');
      let x;
      for (let it = 0; it < (hasD ? 60 : 1); it++) {
        const A = Array.from({ length: n }, () => new Float64Array(n + 1));
        for (let i = 0; i < n; i++) A[i][i] = GMIN;
        const g = (a, b, y) => { if (a >= 0) A[a][a] += y; if (b >= 0) A[b][b] += y; if (a >= 0 && b >= 0) { A[a][b] -= y; A[b][a] -= y; } };
        const src = (a, b, i) => { if (a >= 0) A[a][n] -= i; if (b >= 0) A[b][n] += i; }; // i 从 a 经元件流向 b
        for (const e of els) {
          const s = e.q.s;
          switch (e.k) {
            case 'R': e.g = 1 / Math.max(e.r, 1e-4); e.h = 0; break;
            case 'E': e.g = 1 / Math.max(e.r, 1e-3); e.h = -e.e * e.g; break;
            case 'C': e.g = e.c / (TH * dt); e.h = -e.g * (s[e.key + 'v'] || 0) - (1 - TH) / TH * (s[e.key + 'i'] || 0); break;
            case 'L': e.g = TH * dt / e.l; e.h = (s[e.key + 'i'] || 0) + dt / e.l * (1 - TH) * (s[e.key + 'v'] || 0); break;
            case 'D': {
              if (e.x === undefined) e.x = s[e.key + 'v'] || 0;
              const ex = Math.exp(Math.min(e.x / e.n, 80)), i = e.is * (ex - 1);
              e.g = e.is * ex / e.n + 1e-9; e.h = i - e.g * e.x; break;
            }
            case 'M': {
              const si = s[e.key + 'i'] || (s[e.key + 'i'] = e.ports.map(() => 0));
              const sv = s[e.key + 'v'] || (s[e.key + 'v'] = e.ports.map(() => 0));
              e.H = e.ports.map((p, j) => si[j] + dt * (1 - TH) * e.G[j].reduce((t, y, k) => t + y * sv[k], 0));
              e.ports.forEach(([a, b], j) => {
                src(a, b, e.H[j]);
                e.ports.forEach(([c, d], k) => {
                  const y = TH * dt * e.G[j][k];
                  if (a >= 0) { if (c >= 0) A[a][c] += y; if (d >= 0) A[a][d] -= y; }
                  if (b >= 0) { if (c >= 0) A[b][c] -= y; if (d >= 0) A[b][d] += y; }
                });
              });
              continue;
            }
          }
          g(e.na, e.nb, e.g); if (e.h) src(e.na, e.nb, e.h);
        }
        x = solve(A, n);
        const at = i => i < 0 ? 0 : x[i];
        if (!hasD) break;
        let ok = true;
        for (const e of els) if (e.k === 'D') {
          let v = at(e.na) - at(e.nb); const old = e.x, vc = e.n * Math.log(e.n / (1.414 * e.is));
          if (v > vc && Math.abs(v - old) > 2 * e.n) {
            if (old > 0) { const a = 1 + (v - old) / e.n; v = a > 0 ? old + e.n * Math.log(a) : vc; }
            else v = e.n * Math.log(v / e.n);
          }
          if (Math.abs(v - old) > 1e-6) ok = false;
          e.x = v;
        }
        if (ok) break;
      }
      const at = i => i < 0 ? 0 : x[i];
      this.volt = x;
      for (const e of els) {
        const s = e.q.s;
        if (e.k === 'M') {
          const vs = e.ports.map(([a, b]) => at(a) - at(b));
          s[e.key + 'i'] = e.H.map((h, j) => h + TH * dt * e.G[j].reduce((t, y, k) => t + y * vs[k], 0));
          s[e.key + 'v'] = vs; continue;
        }
        const v = at(e.na) - at(e.nb), i = e.g * v + e.h;
        if (e.k === 'C' || e.k === 'L') { s[e.key + 'v'] = v; s[e.key + 'i'] = i; }
        if (e.k === 'D') s[e.key + 'v'] = e.x;
        if (e.key) { e.q.i[e.key] = i; e.q.v[e.key] = v; }
        e.cur = i;
      }
      this.els = els;
      this.t += dt;
      for (const q of this.parts) if (q.d.step) q.d.step(q, dt, this);
    }

    /* 每根导线上的电流：同一节点内的导线按等电阻网络分配，用来画电流方向 */
    wireCurrents() {
      const id = {}, k = []; const at = t => t in id ? id[t] : (id[t] = k.push(t) - 1);
      for (const w of this.wires) { at(w.a); at(w.b); }
      const n = k.length; if (!n || !this.els) return [];
      const A = Array.from({ length: n }, () => new Float64Array(n + 1));
      for (let i = 0; i < n; i++) A[i][i] = 1e-9;
      for (const w of this.wires) { const a = id[w.a], b = id[w.b]; A[a][a]++; A[b][b]++; A[a][b]--; A[b][a]--; }
      for (const e of this.els) if (e.cur) { const a = id[e.q.id + '.' + e.a], b = id[e.q.id + '.' + e.b]; if (a !== undefined) A[a][n] -= e.cur; if (b !== undefined) A[b][n] += e.cur; }
      const x = solve(A, n);
      return this.wires.map(w => x[id[w.a]] - x[id[w.b]]);
    }

    /* 按实际经过时间推进。交流电路用小步长，纯直流一步即可 */
    advance(real) {
      real = Math.min(real, 0.05);
      const T = real * this.speed;
      let h = T, max = 1;
      if (this.parts.some(q => q.d.ac && q.d.ac(q))) { h = 2e-4; max = 120; }
      else if (this.parts.some(q => q.d.dyn)) { h = 1e-3; max = 50; }
      const n = Math.max(1, Math.min(max, Math.round(T / h)));
      for (let i = 0; i < n; i++) this.step(max === 1 ? T : h);
    }
    settle(T = 1.5) { for (let t = 0; t < T; t += 0.02) this.advance(0.02); return this; }
    warns() {
      const r = [];
      for (const q of this.parts) { const w = q.d.warn && q.d.warn(q); if (w) r.push({ q, w }); }
      return r;
    }
    clone() {
      const s = new Sim(); s.speed = this.speed;
      for (const q of this.parts) s.add(q.type, q.id, q.x, q.y, JSON.parse(JSON.stringify(q.p)));
      for (const w of this.wires) s.wire(w.a, w.b, w.c);
      return s;
    }
  }

  function solve(A, n) {
    for (let c = 0; c < n; c++) {
      let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
      if (p !== c) { const t = A[p]; A[p] = A[c]; A[c] = t; }
      const pr = A[c], d = pr[c]; if (!d) continue;
      for (let r = c + 1; r < n; r++) {
        const f = A[r][c] / d; if (!f) continue;
        const rr = A[r]; for (let k = c; k <= n; k++) rr[k] -= f * pr[k];
      }
    }
    const x = new Float64Array(n);
    for (let r = n - 1; r >= 0; r--) { let s = A[r][n]; for (let k = r + 1; k < n; k++) s -= A[r][k] * x[k]; x[r] = A[r][r] ? s / A[r][r] : 0; }
    return x;
  }
  function inverse(M) {
    const n = M.length, A = M.map((r, i) => [...r, ...r.map((_, j) => +(i === j))]);
    for (let c = 0; c < n; c++) {
      let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
      [A[p], A[c]] = [A[c], A[p]];
      const d = A[c][c]; for (let k = 0; k < 2 * n; k++) A[c][k] /= d;
      for (let r = 0; r < n; r++) if (r !== c) { const f = A[r][c]; for (let k = 0; k < 2 * n; k++) A[r][k] -= f * A[c][k]; }
    }
    return A.map(r => r.slice(n));
  }

  /* 接线检查：不比较画法，只比较电路行为。两份电路取相同元件状态，比较所有可观察量 */
  function compare(ref, user) {
    const flips = ref.parts.filter(q => q.type === 'rheo').map(q => q.id);
    let best = null;
    for (let m = 0; m < 1 << flips.length; m++) {
      const bad = {};
      const a = ref.clone(), b = user.clone();
      /* 三个阶段：开关掷 1、掷 2、异常状态（高温、黑暗、漏电），电容和继电器的状态在阶段间延续 */
      for (const [ph, pos, T] of [[0, .3, .8], [1, .75, .3], [2, .75, .5]]) {
        for (const s of [a, b]) {
          let n = 0;
          for (const q of s.parts) {
            if (q.d.close && !q.s.why) q.d.close(q);
            if (q.type === 'rheo') { const f = flips.indexOf(q.id); q.p.pos = s === b && f >= 0 && (m >> f & 1) ? 1 - pos : pos; }
            if (q.type === 'spdt') q.p.s = ph === 0 ? 1 : ph === 1 ? 2 : n++ ? 2 : 1;
            if (ph === 2) { if (q.type === 'ntc') q.p.T = 95; if (q.type === 'ldr') q.p.x = 5; if (q.type === 'appl') q.p.leak = true; }
          }
          s.settle(T);
        }
        for (const q of a.parts) {
          if (!q.d.obs) continue;
          const u = b.get(q.id); if (!u) { bad[q.id] = '缺少该器材'; continue; }
          const x = q.d.obs(q), y = u.d.obs(u);
          if (Math.abs(x - y) > 0.03 * Math.max(Math.abs(x), Math.abs(y)) + (q.d.eps || 2e-3)) {
            bad[q.id] = Math.abs(y) < (q.d.eps || 2e-3) ? '没有电流通过或没有接入' : Math.abs(x + y) < 0.03 * Math.abs(x) + 1e-3 ? '正负接线柱接反了' : '量程或连接位置与要求不同';
          }
        }
      }
      const k = Object.keys(bad).length;
      if (!best || k < Object.keys(best).length) best = bad;
      if (!k) break;
    }
    return best;
  }

  root.Lab = Object.assign(root.Lab || {}, { Sim, DEFS, inverse, compare });
})(typeof window !== 'undefined' ? window : globalThis);
