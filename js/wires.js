/* 实物导线的走线：横平竖直、转角带圆弧，绕开器材，平行线留出间距，尽量少交叉 */
(function () {
  /* 器材轮廓，包括露在外面的文字：灯泡底下的规格、煤油瓶旁的温度 */
  const body = (q, m) => [q.x - m, q.y - m, q.x + q.d.w + m + (q.type === 'heater' ? 24 : 0), q.y + q.d.h + m + (q.type === 'lamp' && q.p.label ? 18 : 0)];
  const PAD = 8, GAP = 14, BEND = 34, NEAR = 10;

  /* 从接线柱引出一小段，走到器材轮廓外面。t = [x, y, dx, dy]，q 是所在器材 */
  function stub(t, q, W, H) {
    const c = (v, m) => Math.max(5, Math.min(m - 5, v)); return t[2] ? [c(t[2] < 0 ? Math.min(t[0], q.x) - GAP : Math.max(t[0], q.x + q.d.w) + GAP, W), t[1]] : [t[0], c(t[3] < 0 ? Math.min(t[1], q.y) - GAP : Math.max(t[1], q.y + q.d.h) + GAP, H)];
  }
  const segs = p => { const o = []; for (let i = 1; i < p.length; i++) { const [a, b] = [p[i - 1], p[i]]; if (a[0] !== b[0] || a[1] !== b[1]) o.push([a[1] === b[1] ? 0 : 1, a[1] === b[1] ? a[1] : a[0], a[1] === b[1] ? Math.min(a[0], b[0]) : Math.min(a[1], b[1]), a[1] === b[1] ? Math.max(a[0], b[0]) : Math.max(a[1], b[1])]); } return o; };
  const hits = (p, box, own) => box.some((b, i) => !own.includes(i) && segs(p).some(([v, c, l, h]) => v ? c > b[0] && c < b[2] && h > b[1] && l < b[3] : c > b[1] && c < b[3] && h > b[0] && l < b[2]));

  /* jobs：{ a, b, qa, qb, net, pts }，pts 已有的保持不动，其余求最省的路线；quick 用于拖动过程，只布一遍 */
  function plan(parts, jobs, W, H, quick) {
    const box = parts.map(q => body(q, PAD)), todo = [];
    for (const j of jobs) {
      const { a, b } = j; j.S = stub(a, parts[j.qa], W, H); j.G = stub(b, parts[j.qb], W, H); if (j.pts) continue;
      /* 两个接线柱正对着：对齐就直连，离得近就在中间转折 */
      const v = a[2] ? 0 : 1, f = a[2 + v], gap = (b[v] - a[v]) * f; if (f && f === -b[2 + v] && gap > 0) { if (Math.abs(a[1 - v] - b[1 - v]) < .5 && !hits([a, b].map(z => z.slice(0, 2)), box, [j.qa, j.qb])) { j.pts = [a.slice(0, 2), b.slice(0, 2)]; j.fix = true; continue; } if (gap < 2 * GAP + 20) { const m = (a[v] + b[v]) / 2; j.S = v ? [a[0], m] : [m, a[1]]; j.G = v ? [b[0], m] : [m, b[1]]; } }
      todo.push(j);
    }
    if (!todo.length) return;
    const axis = (k, max) => { const e = [...new Set(jobs.flatMap(j => [j.S[k], j.G[k]]))], o = e.slice(), add = v => { if (v >= 5 && v <= max - 5 && !o.some(x => Math.abs(x - v) < 5)) o.push(v); }; for (let n = 0; n < 3; n++) for (const q of parts) { const e = body(q, 0); add(e[k] - GAP - n * 12); add(e[k + 2] + GAP + n * 12); } add(8); add(max - 8); return o.sort((x, y) => x - y); };
    const X = axis(0, W), Y = axis(1, H), nx = X.length, ny = Y.length, N = nx * ny;
    /* 每一小段穿过器材的代价，和具体哪根线无关，只算一次 */
    const wall = [new Float32Array(N), new Float32Array(N)];
    for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) for (const b of box) { if (x + 1 < nx && Y[y] > b[1] && Y[y] < b[3] && X[x + 1] > b[0] && X[x] < b[2]) wall[0][y * nx + x] += 160 + 5 * (X[x + 1] - X[x]); if (y + 1 < ny && X[x] > b[0] && X[x] < b[2] && Y[y + 1] > b[1] && Y[y] < b[3]) wall[1][y * nx + x] += 160 + 5 * (Y[y + 1] - Y[y]); }
    const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1], dirOf = (x, y) => x > 0 ? 0 : y > 0 ? 1 : x < 0 ? 2 : 3;
    const one = j => {
      const use = [[], []]; for (const o of jobs) if (o !== j) { const p = o.pts || [o.a, o.S].map(z => z.slice(0, 2)); for (const s of segs(p)) use[s[0]].push([...s, o.net === j.net]); if (!o.pts) for (const s of segs([o.G, o.b.slice(0, 2)])) use[s[0]].push([...s, o.net === j.net]); }
      const extra = [new Float32Array(N).fill(-1), new Float32Array(N).fill(-1)];
      const cost = (v, i) => { let c = extra[v][i]; if (c >= 0) return c; const x = i % nx, y = (i - x) / nx, l = v ? Y[y] : X[x], h = v ? Y[y + 1] : X[x + 1], at = v ? X[x] : Y[y]; c = h - l + wall[v][i]; for (const s of use[v]) if (Math.abs(s[1] - at) < NEAR) { const ov = Math.min(h, s[3]) - Math.max(l, s[2]); if (ov > 0) c += s[4] ? 6 + ov * (s[1] === at ? 1.8 : 2.6) : 50 + ov * 5; } for (const s of use[1 - v]) if (s[1] > l && s[1] <= h && at >= s[2] - 3 && at <= s[3] + 3) c += s[4] ? 24 : 95; return extra[v][i] = c; };
      const s0 = Y.indexOf(j.S[1]) * nx + X.indexOf(j.S[0]), g0 = Y.indexOf(j.G[1]) * nx + X.indexOf(j.G[0]), gx = j.G[0], gy = j.G[1], gd = (dirOf(j.b[2], j.b[3]) + 2) % 4;
      const D = new Float64Array(N * 4).fill(Infinity), from = new Int32Array(N * 4).fill(-1), hv = [], hk = [];
      const push = (k, v) => { let i = hv.length; hv.push(v); hk.push(k); while (i) { const p = (i - 1) >> 1; if (hv[p] <= v) break; hv[i] = hv[p]; hk[i] = hk[p]; i = p; } hv[i] = v; hk[i] = k; };
      const pop = () => { const k = hk[0], v = hv.pop(), q = hk.pop(), n = hv.length; if (n) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && hv[c + 1] < hv[c]) c++; if (hv[c] >= v) break; hv[i] = hv[c]; hk[i] = hk[c]; i = c; } hv[i] = v; hk[i] = q; } return k; };
      const est = n => Math.abs(X[n % nx] - gx) + Math.abs(Y[(n - n % nx) / nx] - gy), st = s0 * 4 + dirOf(j.a[2], j.a[3]); D[st] = 0; push(st, est(s0)); const done = new Uint8Array(N * 4); let end = -1;
      while (hv.length) {
        const k = pop(); if (done[k]) continue; done[k] = 1; const n = k >> 2, d = k & 3; if (n === g0 && d === gd) { end = k; break; } const x = n % nx, y = (n - x) / nx;
        for (let e = 0; e < 4; e++) { if (e === (d + 2) % 4) continue; if (n === g0 && e !== d) { const m = n * 4 + e, c = D[k] + BEND; if (c < D[m]) { D[m] = c; from[m] = from[k] < 0 ? k : from[k]; from[m] = k; push(m, c + est(n)); } } const u = x + DX[e], w = y + DY[e]; if (u < 0 || w < 0 || u >= nx || w >= ny) continue; const m = (w * nx + u) * 4 + e, v = e & 1, i = e === 0 || e === 1 ? n : w * nx + u, c = D[k] + (e === d ? 0 : BEND) + cost(v, i); if (c < D[m]) { D[m] = c; from[m] = k; push(m, c + est(w * nx + u)); } }
      }
      const p = [j.b.slice(0, 2)]; for (let k = end; k >= 0; k = from[k]) { const n = k >> 2; p.push([X[n % nx], Y[(n - n % nx) / nx]]); } p.push(j.a.slice(0, 2)); p.reverse(); const o = [];
      for (const z of p) { const m = o.length, a = o[m - 1], b = o[m - 2]; if (a && a[0] === z[0] && a[1] === z[1]) continue; if (b && (b[0] === a[0] && a[0] === z[0] || b[1] === a[1] && a[1] === z[1])) o[m - 1] = z; else o.push(z); }
      j.cost = D[end]; return o;
    };
    /* 先后顺序会影响交叉的多少：换几种顺序各布一遍，每遍再逐根重布两轮，取总代价最小的 */
    const far = j => Math.abs(j.S[0] - j.G[0]) + Math.abs(j.S[1] - j.G[1]), order = todo.slice().sort((p, q) => far(p) - far(q)), tries = quick || todo.length < 3 ? 1 : todo.length < 5 ? 4 : 12; let best = Infinity, keep = null, seed = 7;
    const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    for (let n = 0; n < tries; n++) {
      const o = order.slice(); if (n === 1) o.reverse(); else if (n) for (let i = o.length - 1; i > 0; i--) { const k = Math.floor(rnd() * (i + 1)); [o[i], o[k]] = [o[k], o[i]]; }
      for (const j of todo) j.pts = null; for (const j of o) j.pts = one(j); let sum = 0; for (let m = 0; m < 2; m++) { sum = 0; for (const j of o) { j.pts = null; j.pts = one(j); sum += j.cost; } }
      if (sum < best - .5) { best = sum; keep = todo.map(j => j.pts); }
    }
    todo.forEach((j, i) => { j.pts = keep[i]; });
  }

  /* 折线转成带圆角的路径 */
  function path(p, r = 14) {
    let d = `M${p[0][0]} ${p[0][1]}`; for (let i = 1; i < p.length - 1; i++) { const [a, b, c] = [p[i - 1], p[i], p[i + 1]], u = Math.hypot(b[0] - a[0], b[1] - a[1]), v = Math.hypot(c[0] - b[0], c[1] - b[1]), k = Math.min(r, u / 2, v / 2), f = n => +n.toFixed(1); d += `L${f(b[0] - (b[0] - a[0]) / u * k)} ${f(b[1] - (b[1] - a[1]) / u * k)}Q${b[0]} ${b[1]} ${f(b[0] + (c[0] - b[0]) / v * k)} ${f(b[1] + (c[1] - b[1]) / v * k)}`; }
    const e = p[p.length - 1]; return d + `L${e[0]} ${e[1]}`;
  }
  Object.assign(Lab, { wirePlan: plan, wirePath: path, wireHits: (p, parts, own) => hits(p, parts.map(q => body(q, 2)), own) });
})();
