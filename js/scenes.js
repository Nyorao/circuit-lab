/* 情景实验：静电、磁场、电磁感应、带电粒子等，用画布绘制 */
(function () {
  const E = Lab.EXPS, F = Lab.F, fit = Lab.fit, avg = Lab.avg, { clamp } = Lab.util, PI = Math.PI;
  const INK = '#23292b', RED = '#d8433a', BLU = '#2f7fc8', YEL = '#d98200', DIM = '#6d8488', COP = '#c9743c';
  const T = (g, x, y, s, z = 15, c = INK, a = 'left', w = 500) => { g.font = `${w} ${z}px system-ui,"Microsoft YaHei","PingFang SC",sans-serif`; g.fillStyle = c; g.textAlign = a; g.fillText(s, x, y); };
  const R = (g, x, y, w, h, r, f, st, lw = 2) => { g.beginPath(); g.roundRect(x, y, w, h, r); if (f) { g.fillStyle = f; g.fill(); } if (st) { g.strokeStyle = st; g.lineWidth = lw; g.stroke(); } };
  const C = (g, x, y, r, f, st, lw = 2) => { g.beginPath(); g.arc(x, y, r, 0, 2 * PI); if (f) { g.fillStyle = f; g.fill(); } if (st) { g.strokeStyle = st; g.lineWidth = lw; g.stroke(); } };
  const L = (g, p, c, w = 2) => { g.beginPath(); p.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.strokeStyle = c; g.lineWidth = w; g.stroke(); };
  const AR = (g, x, y, u, v, c, w = 3) => { const a = Math.atan2(v - y, u - x), d = Math.hypot(u - x, v - y); if (d < 3) return; const h = Math.min(12, d * .6); L(g, [[x, y], [u - h * .7 * Math.cos(a), v - h * .7 * Math.sin(a)]], c, w); g.beginPath(); g.moveTo(u, v); g.lineTo(u - h * Math.cos(a - .45), v - h * Math.sin(a - .45)); g.lineTo(u - h * Math.cos(a + .45), v - h * Math.sin(a + .45)); g.fillStyle = c; g.fill(); };
  const LG = (g, x, y, u, v, ...s) => { const q = g.createLinearGradient(x, y, u, v); s.forEach((c, i) => q.addColorStop(i / (s.length - 1), c)); return q; };
  const metal = (g, x, y, h) => LG(g, x, y, x, y + h, '#f2f6f6', '#b9c4c6', '#7f8d90');
  const ball = (g, x, y, r, c) => { const q = g.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r); q.addColorStop(0, '#fff'); q.addColorStop(.35, c); q.addColorStop(1, '#0008'); C(g, x, y, r, c); C(g, x, y, r, q); };
  const qball = (g, x, y, r, q) => { ball(g, x, y, r, q > 0 ? RED : q < 0 ? BLU : '#a9b5b7'); if (q) T(g, x, y + r * .38, q > 0 ? '+' : '−', r * 1.15, '#fff', 'center', 800); };
  const mag = (g, x, y, w, h, n = 1, vert) => { const c = n > 0 ? [RED, '#3c6fc4'] : ['#3c6fc4', RED], t = n > 0 ? ['N', 'S'] : ['S', 'N']; R(g, x + 4, y + 6, w, h, 5, '#0005'); if (vert) { R(g, x, y, w, h / 2, [5, 5, 0, 0], c[0]); R(g, x, y + h / 2, w, h / 2, [0, 0, 5, 5], c[1]); T(g, x + w / 2, y + h * .25 + 8, t[0], 22, '#fff', 'center', 800); T(g, x + w / 2, y + h * .75 + 8, t[1], 22, '#fff', 'center', 800); R(g, x + 3, y + 3, 5, h - 6, 2, '#fff4'); } else { R(g, x, y, w / 2, h, [5, 0, 0, 5], c[0]); R(g, x + w / 2, y, w / 2, h, [0, 5, 5, 0], c[1]); T(g, x + w * .25, y + h / 2 + 8, t[0], 22, '#fff', 'center', 800); T(g, x + w * .75, y + h / 2 + 8, t[1], 22, '#fff', 'center', 800); R(g, x + 3, y + 3, w - 6, 5, 2, '#fff4'); } };
  const pole = (g, x, y, w, h, n) => { R(g, x + 4, y + 6, w, h, 6, '#0005'); R(g, x, y, w, h, 6, n > 0 ? RED : '#3c6fc4'); T(g, x + w / 2, y + h / 2 + 12, n > 0 ? 'N' : 'S', 34, '#fff', 'center', 800); };
  const galv = (g, x, y, f, lab = 'G') => { R(g, x + 4, y + 6, 170, 120, 10, '#0005'); R(g, x, y, 170, 120, 10, LG(g, 0, y, 0, y + 120, '#fbf8ee', '#ddd6c2')); R(g, x + 10, y + 10, 150, 74, 5, '#fff', '#0003', 1); const cx = x + 85, cy = y + 96; for (let i = -10; i <= 10; i++) { const a = i / 10 * .75; L(g, [[cx + 76 * Math.sin(a), cy - 76 * Math.cos(a)], [cx + (i % 5 ? 70 : 66) * Math.sin(a), cy - (i % 5 ? 70 : 66) * Math.cos(a)]], '#222', i % 5 ? 1 : 2); } const a = clamp(f, -1.1, 1.1) * .75; L(g, [[cx + 14 * Math.sin(a), cy - 14 * Math.cos(a)], [cx + 72 * Math.sin(a), cy - 72 * Math.cos(a)]], RED, 2.4); R(g, x + 10, y + 82, 150, 14, 0, '#2b3133'); T(g, cx, y + 72, lab, 15, '#111', 'center', 700); };
  const graph = (g, x, y, w, h, xl, yl, mid) => { R(g, x, y, w, h, 3, '#fff', '#c4cbcd', 1); const o = mid ? y + h / 2 : y + h - 6; AR(g, x + 8, o, x + w - 4, o, DIM, 1.5); AR(g, x + 8, y + h - 4, x + 8, y + 6, DIM, 1.5); T(g, x + w - 6, o - 8, xl, 13, DIM, 'right'); T(g, x + 16, y + 18, yl, 13, DIM); return o; };
  const field = (g, x, y, w, h, o, st = 46) => { for (let i = x + st / 2; i < x + w; i += st) for (let j = y + st / 2; j < y + h; j += st) { if (o > 0) C(g, i, j, 2.6, DIM); else L(g, [[i - 5, j - 5], [i + 5, j + 5]], DIM, 1.6), L(g, [[i - 5, j + 5], [i + 5, j - 5]], DIM, 1.6); } };
  const rng = (k, l, min, max, st, u = '') => ({ k, l, t: 'r', min, max, st, u }), sel = (k, l, ...o) => ({ k, l, t: 's', o }), chk = (k, l) => ({ k, l, t: 'b' }), btn = (k, l) => ({ k, l, t: 'a' });
  const near = (a, b, dt, r = 6) => a + (b - a) * (1 - Math.exp(-dt * r));

  /* 点源场线追踪，src: [x,y,q] */
  const fld = (src, x, y) => { let u = 0, v = 0; for (const [a, b, q] of src) { const dx = x - a, dy = y - b, r = Math.max(6, Math.hypot(dx, dy)); u += q * dx / r ** 3; v += q * dy / r ** 3; } return [u, v]; };
  function lines(src, n, W, H, skip) {
    const out = []; for (const [a, b, q] of src) { if (skip && skip(q)) continue; const m = Math.round(n * Math.abs(q)); for (let i = 0; i < m; i++) { const t = (i + .5) / m * 2 * PI; let x = a + 13 * Math.cos(t), y = b + 13 * Math.sin(t); const p = [[x, y]], s = Math.sign(q); for (let k = 0; k < 900; k++) { const [u, v] = fld(src, x, y), r = Math.hypot(u, v); if (!r) break; x += s * u / r * 5; y += s * v / r * 5; p.push([x, y]); if (x < -300 || x > W + 300 || y < -300 || y > H + 300) break; if (src.some(c => Math.sign(c[2]) !== s && Math.hypot(x - c[0], y - c[1]) < 12)) break; } out.push([p, s]); } } return out;
  }
  const drawLines = (g, ls, c) => { for (const [p, s] of ls) { L(g, p, c, 1.6); for (let i = 26; i < p.length - 6; i += 60) { const a = p[i], b = p[i + 1], t = Math.atan2(b[1] - a[1], b[0] - a[0]) + (s < 0 ? PI : 0); g.beginPath(); g.moveTo(a[0] + 7 * Math.cos(t), a[1] + 7 * Math.sin(t)); g.lineTo(a[0] + 6 * Math.cos(t + 2.4), a[1] + 6 * Math.sin(t + 2.4)); g.lineTo(a[0] + 6 * Math.cos(t - 2.4), a[1] + 6 * Math.sin(t - 2.4)); g.fillStyle = c; g.fill(); } } };
  const needle = (g, x, y, a, r = 20) => { C(g, x, y, r, '#f6f4ea', '#5b6366', 2); g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = RED; g.beginPath(); g.moveTo(r - 4, 0); g.lineTo(0, 5); g.lineTo(0, -5); g.fill(); g.fillStyle = '#2e4e9e'; g.beginPath(); g.moveTo(4 - r, 0); g.lineTo(0, 5); g.lineTo(0, -5); g.fill(); g.restore(); };

  /* 量具：供实验和读数练习共用 */
  const vern = Lab.vernier = (g, v, n, y0 = 190) => {
    const k = 15, m0 = Math.max(0, Math.floor(v) - 4), x0 = 70, X = m => x0 + (m - m0) * k, Lm = n === 10 ? 9 : n === 20 ? 19 : 49, st = Lm / n;
    R(g, 30, y0, 900, 92, 4, LG(g, 0, y0, 0, y0 + 92, '#eef2f2', '#c4ced0')); const z = X(v);
    R(g, z - 16, y0 + 92, Lm * k + 40, 84, 4, LG(g, 0, y0 + 92, 0, y0 + 176, '#dfe6e6', '#aab6b9'));
    for (let m = m0; X(m) < 925; m++) { const h = m % 10 === 0 ? 40 : m % 5 === 0 ? 31 : 22; L(g, [[X(m), y0 + 92], [X(m), y0 + 92 - h]], '#111', 1.5); if (m % 10 === 0) T(g, X(m), y0 + 44, m / 10, 18, '#111', 'center', 700); }
    for (let i = 0; i <= n; i++) { const big = n === 10 ? i % 5 === 0 : n === 20 ? i % 5 === 0 : i % 5 === 0; const x = X(v + i * st); L(g, [[x, y0 + 92], [x, y0 + 92 + (big ? 30 : 20)]], '#111', 1.4); if (big) T(g, x, y0 + 140, n === 50 ? i / 5 : i, 14, '#111', 'center', 700); }
    T(g, 890, y0 + 22, 'cm', 15, '#111', 'center'); T(g, z + 6, y0 + 166, `精度 ${n === 10 ? '0.1' : n === 20 ? '0.05' : '0.02'} mm`, 13, '#333');
  };
  const micro = Lab.micrometer = (g, v, y = 250) => {
    const k = 34, m0 = Math.max(0, Math.floor(v) - 8), x0 = 180, end = x0 + (v - m0) * k;
    R(g, 60, y - 52, end - 60 + 20, 104, 4, LG(g, 0, y - 52, 0, y + 52, '#8f9b9e', '#eef2f2', '#8f9b9e')); L(g, [[x0 - (m0 ? 60 : 0), y], [end, y]], '#111', 2);
    for (let h = m0 * 2; h / 2 <= v + 1e-9; h++) { const x = x0 + (h / 2 - m0) * k; if (h % 2 === 0) { L(g, [[x, y], [x, y - 20]], '#111', 1.8); if (h / 2 % 5 === 0) T(g, x, y - 27, h / 2, 16, '#111', 'center', 700); } else L(g, [[x, y], [x, y + 16]], '#111', 1.8); }
    g.save(); g.beginPath(); g.rect(end, y - 110, 300, 220); g.clip(); g.fillStyle = LG(g, 0, y - 110, 0, y + 110, '#6d7a7d', '#eef2f2', '#6d7a7d'); g.beginPath(); g.moveTo(end, y - 78); g.lineTo(end + 60, y - 108); g.lineTo(end + 300, y - 108); g.lineTo(end + 300, y + 108); g.lineTo(end + 60, y + 108); g.lineTo(end, y + 78); g.fill();
    const f = (v % .5) / .01; for (let j = Math.floor(f) - 7; j <= f + 8; j++) { const yy = y - (j - f) * 10; if (Math.abs(yy - y) > 72) continue; const n = (j % 50 + 50) % 50; L(g, [[end, yy], [end + (n % 5 ? 16 : 28), yy]], '#111', 1.6); if (n % 5 === 0) T(g, end + 34, yy + 5, n, 15, '#111', 'left', 700); }
    for (let i = 0; i < 9; i++) L(g, [[end + 110 + i * 20, y - 106], [end + 110 + i * 20, y + 106]], '#0002', 4); g.restore();
  };

  E.push(
    {
      id: 'charge', st: '初中', ch: '电流和电路', t: '两种电荷与验电器', tools: '玻璃棒、丝绸、橡胶棒、毛皮、验电器', kind: 'scene',
      goal: '认识正、负电荷，研究电荷间的相互作用，学会使用验电器。',
      why: '用丝绸摩擦过的玻璃棒带正电，用毛皮摩擦过的橡胶棒带负电。摩擦起电的实质是电子转移。同种电荷互相排斥，异种电荷互相吸引。验电器利用同种电荷互相排斥的原理工作。',
      steps: ['点“摩擦手中的棒”使它带电。', '把棒拖近左边悬挂的带电棒，观察吸引还是排斥。', '把棒拖近验电器金属球但不接触，箔片张开；移走后又合拢。', '让棒接触金属球再移走，箔片保持张开。', '换另一种棒重复。'],
      scene: {
        s: { rod: 1, hang: 1, q: 0, x: 470, y: 380, qe: 0, a: 0, lf: 0, w: 0 }, ctl: [sel('rod', '手中的棒', [1, '玻璃棒（丝绸摩擦）'], [-1, '橡胶棒（毛皮摩擦）']), sel('hang', '悬挂的带电棒', [1, '玻璃棒（+）'], [-1, '橡胶棒（−）']), btn('rub', '摩擦手中的棒'), btn('gnd', '用手接触验电器金属球')],
        act(s, k) { if (k === 'rub') s.q = s.rod; else s.qe = 0; }, change(s, k) { if (k === 'rod') s.q = 0; }, drag(s, x, y, m) { if (m < 2) { s.x = clamp(x, 120, 860); s.y = clamp(y, 60, 450); } }, grip: s => [[s.x - 16, s.y - 16, 180, 118]],
        draw(g, s, dt) {
          const hx = 230, tip = [hx + 95 * Math.cos(s.a), 250 + 95 * Math.sin(s.a) * .5], d1 = Math.hypot(s.x - tip[0], s.y - tip[1]), Fq = s.q * s.hang / Math.max(.25, (d1 / 90) ** 2); s.force = d1 < 210 ? Fq : 0; s.w += (-(s.y > tip[1] ? 1 : -1) * s.force * 5 - s.a * 3 - s.w * 1.8) * dt; s.a = clamp(s.a + s.w * dt, -1.1, 1.1);
          L(g, [[hx, 40], [hx, 236]], '#8e9b9e', 1.5); R(g, hx - 60, 30, 120, 10, 3, metal(g, 0, 30, 10)); g.save(); g.translate(hx, 250); g.scale(1, .75); g.rotate(s.a); R(g, -110, -9, 220, 18, 9, s.hang > 0 ? '#bfe9ee' : '#3a3f42', '#0005', 1); T(g, 88, 7, s.hang > 0 ? '+ +' : '− −', 18, s.hang > 0 ? RED : BLU, 'center', 800); g.restore();
          const ex = 740, ey = 150, d = Math.hypot(s.x - ex, s.y - ey); if (d < 40 && s.q) { if (Math.abs(s.qe - s.q * .8) > .01) s.qe = near(s.qe, s.q * .8, dt, 8); } const ind = d < 240 && d >= 40 ? s.q * (1 - d / 240) : 0; s.lf = near(s.lf, clamp(Math.abs(s.qe + ind), 0, 1.3), dt, 8);
          R(g, ex - 90, 230, 180, 180, 90, '#9fd3df1f', '#9ccad3', 3); R(g, ex - 60, 410, 120, 14, 4, '#3a3f42'); R(g, ex - 16, 214, 32, 34, 4, '#3a2a20'); L(g, [[ex, ey], [ex, 300]], '#d7dfe0', 5); ball(g, ex, ey, 20, '#c3cdcf'); const a = s.lf * .75; for (const k of [-1, 1]) L(g, [[ex, 298], [ex + k * 78 * Math.sin(a + .03), 298 + 78 * Math.cos(a)]], '#dcae3c', 5);
          if (Math.abs(s.qe) > .05) T(g, ex + 28, ey + 6, s.qe > 0 ? '带正电' : '带负电', 15, s.qe > 0 ? RED : BLU); else if (Math.abs(ind) > .05) T(g, ex + 28, ey + 6, '静电感应', 15, YEL);
          g.save(); g.translate(s.x, s.y); g.rotate(.5); R(g, -10, -10, 190, 20, 10, s.rod > 0 ? '#c9f0f4' : '#33383a', '#0007', 1); if (s.q) for (let i = 0; i < 4; i++) T(g, 6 + i * 20, 7, s.q > 0 ? '+' : '−', 18, s.q > 0 ? RED : BLU, 'center', 800); g.restore();
          T(g, hx, 470, Math.abs(s.force) > .15 ? s.force > 0 ? '同种电荷互相排斥' : '异种电荷互相吸引' : '把带电的棒拖近试试', 17, INK, 'center', 700); T(g, ex, 470, '验电器', 17, INK, 'center', 700);
        }
      },
      table: [['a', '手中的棒', s => s.q ? s.q > 0 ? '玻璃棒 +' : '橡胶棒 −' : '不带电'], ['b', '悬挂的棒', s => s.hang > 0 ? '玻璃棒 +' : '橡胶棒 −'], ['c', '相互作用', s => Math.abs(s.force) > .15 ? s.force > 0 ? '排斥' : '吸引' : '无明显现象'], ['d', '验电器箔片', s => s.lf > .1 ? '张开' : '合拢']],
      sum: () => '同种电荷互相排斥，异种电荷互相吸引。接触带电和感应起电都能使箔片张开，但移走带电棒后，只有接触过的才保持张开。', note: ['空气潮湿时静电实验不容易成功。', '毛皮摩擦橡胶棒时，电子从毛皮转移到橡胶棒。'],
      quiz: [['两个轻质小球互相吸引，它们', ['一定带异种电荷', '可能一个带电一个不带电'], 1, '带电体能吸引不带电的轻小物体。'], ['摩擦起电的过程中', ['创造了电荷', '电子从一个物体转移到另一个物体'], 1, '电荷总量守恒。']]
    },
    {
      id: 'magnet-field', st: '初中', ch: '电与磁', t: '磁体周围的磁场与磁感线', tools: '条形磁体、蹄形磁体、铁屑、小磁针', kind: 'scene',
      goal: '用铁屑和小磁针认识磁场的分布，会画磁感线。',
      why: '磁场看不见，铁屑在磁场中被磁化后排列成线。小磁针静止时 N 极所指方向规定为该点磁场方向。磁感线在磁体外部从 N 极出发回到 S 极。',
      steps: ['选择不同磁体，观察铁屑的排列。', '勾选磁感线，与铁屑比较。', '拖动小磁针，观察 N 极（红色）指向。'],
      scene: {
        s: { m: 'bar', fe: true, li: false, x: 700, y: 120 }, ctl: [sel('m', '磁体', ['bar', '条形磁体'], ['u', '蹄形磁体'], ['ns', '异名磁极相对'], ['nn', '同名磁极相对']), chk('fe', '撒铁屑'), chk('li', '画磁感线')],
        drag(s, x, y, m) { if (m < 2) { s.x = clamp(x, 25, 935); s.y = clamp(y, 25, 475); } }, grip: s => [[s.x - 26, s.y - 26, 52, 52]],
        draw(g, s) {
          const P = { bar: [[350, 250, 1], [610, 250, -1]], u: [[400, 170, 1], [560, 170, -1]], ns: [[390, 250, 1], [570, 250, -1], [110, 250, -.6], [850, 250, .6]], nn: [[390, 250, 1], [570, 250, 1], [110, 250, -1], [850, 250, -1]] }[s.m];
          if (s.key !== s.m) { s.key = s.m; s.ls = lines(P, 16, 960, 500, q => q < 0); let r = 7; const rn = () => (r = (r * 16807) % 2147483647) / 2147483647; s.pts = Array.from({ length: 2600 }, () => { const x = rn() * 960, y = rn() * 500, [u, v] = fld(P, x, y), m = Math.hypot(u, v); return [x, y, Math.atan2(v, u) + (rn() - .5) * .35 / (1 + m * 3e4), clamp(m * 9e4, .12, 1)]; }); }
          if (s.fe) { for (const [a, b] of [[.12, .3], [.3, .6], [.6, 1.1]]) { g.beginPath(); for (const [x, y, t, m] of s.pts) if (m >= a && m < b) { const c = 6 * Math.cos(t), d = 6 * Math.sin(t); g.moveTo(x - c, y - d); g.lineTo(x + c, y + d); } g.strokeStyle = `rgba(70,84,88,${a * .7 + .2})`; g.lineWidth = 1.6; g.stroke(); } }
          if (s.li) drawLines(g, s.ls, YEL);
          if (s.m === 'bar') mag(g, 330, 222, 300, 56); else if (s.m === 'u') { g.lineWidth = 50; g.lineCap = 'butt'; g.beginPath(); g.moveTo(400, 160); g.lineTo(400, 330); g.arc(480, 330, 80, PI, PI / 2, true); g.strokeStyle = RED; g.stroke(); g.beginPath(); g.moveTo(480, 410); g.arc(480, 330, 80, PI / 2, 0, true); g.lineTo(560, 160); g.strokeStyle = '#3c6fc4'; g.stroke(); T(g, 400, 200, 'N', 24, '#fff', 'center', 800); T(g, 560, 200, 'S', 24, '#fff', 'center', 800); } else { mag(g, 100, 222, 300, 56, -1); mag(g, 560, 222, 300, 56, s.m === 'ns' ? -1 : 1); }
          const [u, v] = fld(P, s.x, s.y); needle(g, s.x, s.y, Math.atan2(v, u), 24);
        }
      },
      sum: () => '', note: ['磁感线是人为画出的假想曲线，磁场是真实存在的。', '磁感线不相交，越密的地方磁场越强。地磁场的 N 极在地理南极附近。'],
      quiz: [['小磁针静止时，N 极所指方向是', ['该点磁场方向', '该点磁场的反方向'], 0, '这是磁场方向的规定。'], ['磁体外部的磁感线', ['从 N 极到 S 极', '从 S 极到 N 极'], 0, '内部则从 S 极回到 N 极，形成闭合曲线。']]
    },
    {
      id: 'rail', st: '初中', ch: '电与磁', t: '磁场对通电导线的作用', tools: '蹄形磁体、导轨、导体棒、电源', kind: 'scene',
      goal: '观察通电导线在磁场中受力，研究受力方向与电流、磁场方向的关系。',
      why: '通电导线在磁场中受到力的作用，力的方向与电流方向和磁场方向都有关。高中阶段用左手定则判断：磁感线穿过掌心，四指指电流方向，拇指指受力方向。',
      steps: ['闭合开关，观察导体棒的运动方向。', '只改变电流方向，再观察。', '只改变磁场方向，再观察。', '两者同时改变，观察结果。'],
      scene: {
        s: { on: false, i: 1, b: 1, A: 2, x: 480, v: 0 }, ctl: [chk('on', '闭合开关'), sel('i', '棒中电流方向', [1, '向上'], [-1, '向下']), sel('b', '磁场方向（俯视）', [1, '垂直纸面向外'], [-1, '垂直纸面向里']), rng('A', '电流大小', .5, 3, .1, ' A'), btn('re', '把棒放回中间')],
        act(s) { s.x = 480; s.v = 0; }, change(s, k) { if (k !== 'A') { s.x = 480; s.v = 0; } },
        draw(g, s, dt) {
          R(g, 250, 70, 460, 330, 8, s.b > 0 ? '#e5554a22' : '#3c6fc433', DIM, 1); field(g, 250, 70, 460, 330, s.b); s.F = s.on ? s.i * s.b * s.A : 0; s.v += (s.F * 90 - s.v * .8) * dt; if (!s.on) s.v *= Math.exp(-dt * 4); s.x += s.v * dt; if (s.x < 215 || s.x > 745) { s.x = clamp(s.x, 215, 745); s.v = 0; }
          for (const y of [130, 340]) { R(g, 130, y - 6, 680, 12, 3, metal(g, 0, y - 6, 12)); } L(g, [[130, 130], [70, 130], [70, 200]], RED, 4); L(g, [[130, 340], [70, 340], [70, 270]], BLU, 4); R(g, 40, 200, 60, 70, 6, '#2c3537', '#000'); T(g, 70, 225, s.i > 0 ? '−' : '+', 22, '#fff', 'center', 800); T(g, 70, 262, s.i > 0 ? '+' : '−', 22, '#fff', 'center', 800);
          R(g, s.x - 9, 105, 18, 262, 9, LG(g, s.x - 9, 0, s.x + 9, 0, '#f0b487', '#c26a35', '#7a3d18')); if (s.on) { AR(g, s.x + 26, s.i > 0 ? 270 : 200, s.x + 26, s.i > 0 ? 200 : 270, YEL, 4); T(g, s.x + 36, 242, 'I', 20, YEL, 'left', 700); AR(g, s.x, 90, s.x + Math.sign(s.F) * (40 + 25 * s.A), 90, RED, 5); T(g, s.x + Math.sign(s.F) * 60, 78, 'F', 20, RED, 'center', 700); }
          T(g, 480, 450, s.on ? `导体棒受力向${s.F > 0 ? '右' : '左'}` : '开关断开，导体棒不受磁场力', 18, INK, 'center', 700);
        }
      },
      table: [['i', '电流方向', s => s.on ? s.i > 0 ? '向上' : '向下' : '无'], ['b', '磁场方向', s => s.b > 0 ? '向外' : '向里'], ['f', '受力方向', s => s.F ? s.F > 0 ? '向右' : '向左' : '不受力']],
      sum: () => '电流方向或磁场方向改变一个，受力方向改变；两个同时改变，受力方向不变。此过程电能转化为机械能，是电动机的原理。', note: ['导线与磁场方向平行时不受力。'],
      quiz: [['同时改变电流方向和磁场方向，导线受力方向', ['改变', '不变'], 1, '改变两次等于没有改变。'], ['这个实验说明的原理应用于', ['发电机', '电动机'], 1, '发电机利用的是电磁感应。']]
    },
    {
      id: 'dc-motor', st: '初中', ch: '电与磁', t: '直流电动机的转动与换向器', tools: '线圈、磁体、换向器、电刷', kind: 'scene',
      goal: '理解线圈为什么能转动，换向器起什么作用。',
      why: '线圈两边电流方向相反，受力方向相反，使线圈转动。线圈转过平衡位置（线圈平面与磁感线垂直）时，换向器自动改变线圈中的电流方向，使线圈持续转动。',
      steps: ['闭合开关，观察线圈转动，注意线圈两边的受力箭头。', '取消“安装换向器”，观察线圈在平衡位置附近摆动后停下。', '增大电流或换强磁体，观察转速。', '改变电流方向，观察转动方向。'],
      scene: {
        s: { on: true, com: true, I: 1.5, B: 1, dir: 1, a: .3, w: 0 }, ctl: [chk('on', '闭合开关'), chk('com', '安装换向器'), rng('I', '电流', .2, 3, .1, ' A'), rng('B', '磁场强弱', .3, 2, .1), sel('dir', '电流方向', [1, '正向'], [-1, '反向']), btn('p', '推一下线圈')], act(s) { s.w += 4; },
        draw(g, s, dt) {
          const X = 480, Y = 230, r = 130; pole(g, 130, 90, 150, 280, 1); pole(g, 680, 90, 150, 280, -1); for (let i = 0; i < 6; i++) AR(g, 290, 110 + i * 48, 670, 110 + i * 48, '#6d848877', 1.5);
          const cur = s.on ? s.dir * s.I * (s.com ? Math.sign(Math.cos(s.a)) || 1 : 1) : 0; const n = 8; for (let k = 0; k < n; k++) { const c = s.on ? s.dir * s.I * (s.com ? Math.sign(Math.cos(s.a)) || 1 : 1) : 0; s.w += (c * s.B * 14 * Math.cos(s.a) - s.w * (s.com ? .9 : 1.6)) * dt / n; s.a += s.w * dt / n; }
          const p = [[X + r * Math.cos(s.a), Y - r * Math.sin(s.a)], [X - r * Math.cos(s.a), Y + r * Math.sin(s.a)]]; L(g, p, COP, 9); p.forEach(([x, y], j) => { const c = cur * (j ? -1 : 1); C(g, x, y, 19, '#c26a35', '#f0b487', 3); if (c > 0) C(g, x, y, 5, '#fff'); else if (c < 0) { L(g, [[x - 7, y - 7], [x + 7, y + 7]], '#fff', 3); L(g, [[x - 7, y + 7], [x + 7, y - 7]], '#fff', 3); } if (c) AR(g, x, y - Math.sign(c) * 24, x, y - Math.sign(c) * (38 + 22 * s.I * s.B), RED, 5); });
          g.lineCap = 'butt'; for (const k of s.com ? [0, 1] : [0]) { g.beginPath(); g.arc(X, Y, 30, -s.a + k * PI - PI / 2 + .16 + PI / 2 - PI / 2, -s.a + k * PI + PI / 2 - .16 + (s.com ? 0 : PI)); g.strokeStyle = k ? '#d2a24a' : '#dcae3c'; g.lineWidth = 12; g.stroke(); } g.lineCap = 'round'; C(g, X, Y, 10, '#23292b'); R(g, X - 56, Y - 12, 20, 24, 3, '#4b5659', '#000'); R(g, X + 36, Y - 12, 20, 24, 3, '#4b5659', '#000');
          s.rpm = near(s.rpm || 0, s.w * 60 / 2 / PI, dt, 2); T(g, X, 440, `转速 ${F(Math.abs(s.rpm), 0)} 转/分　${s.w > .3 ? '逆时针' : s.w < -.3 ? '顺时针' : ''}`, 18, INK, 'center', 700); T(g, X, 468, '⊙ 电流流出屏幕　⊗ 电流流入屏幕　红箭头为受力方向', 14, DIM, 'center');
          if (Math.abs(Math.cos(s.a)) < .15) T(g, X, 60, '平衡位置', 16, YEL, 'center', 700);
        }
      },
      table: [['c', '换向器', s => s.com ? '有' : '无'], ['I', '电流/A', s => s.on ? s.I : 0, 1], ['B', '磁场强弱', s => s.B, 1], ['n', '转速/(转/分)', s => Math.abs(s.rpm || 0), 0]], sum: () => '有换向器时线圈持续转动，电流越大、磁场越强，转速越快。没有换向器时，线圈最终停在平衡位置。', note: ['电动机不转而电路完好时，可能是线圈正好处在平衡位置，拨动一下即可。'],
      quiz: [['直流电动机换向器的作用是', ['改变磁场方向', '每当线圈转过平衡位置时改变线圈中的电流方向', '增大电流'], 1, '使线圈始终受到同方向的转动作用。'], ['只改变电源正负极，电动机', ['转速变快', '转动方向改变'], 1, '受力方向相反。']]
    },
    {
      id: 'cut-line', st: '初中', ch: '电与磁', t: '导体在磁场中运动时产生感应电流的条件', must: 1, tools: '蹄形磁体、导体棒、灵敏电流计、开关', kind: 'scene',
      goal: '探究什么情况下磁场能产生电流。',
      why: '闭合电路的一部分导体在磁场中做切割磁感线运动时，导体中就产生感应电流。感应电流的方向与导体运动方向和磁场方向有关。',
      steps: ['用鼠标或手指左右拖动导体棒，观察电流计。', '上下拖动（平行于磁感线），观察电流计。', '断开开关，再左右拖动。', '对调磁极，或加快速度，观察指针。'],
      scene: {
        s: { on: true, n: 1, auto: false, x: 420, y: 230, f: 0, u: 0, px: 420, m: '静止', pk: 0 }, ctl: [chk('on', '闭合开关'), sel('n', '磁极', [1, '上 N 下 S'], [-1, '上 S 下 N']), chk('auto', '自动左右往复')],
        drag(s, x, y, m) { if (m === 0) { s.gx = s.x - x; s.gy = s.y - y; } if (m < 2) { s.x = clamp(x + s.gx, 230, 610); s.y = clamp(y + s.gy, 165, 325); } }, grip: () => [[230, 130, 380, 230]],
        draw(g, s, dt) {
          if (s.auto) { s.x = 420 + 150 * Math.sin(s.t * 3); s.y = 245; } L(g, [[s.x, s.y], [s.x - 40, 480], [700, 480], [700, 330]], '#7c898c', 2.5); pole(g, 280, 30, 280, 100, s.n); pole(g, 280, 360, 280, 100, -s.n); for (let i = 0; i < 7; i++) AR(g, 300 + i * 40, s.n > 0 ? 140 : 350, 300 + i * 40, s.n > 0 ? 350 : 140, DIM, 2);
          const vx = (s.x - ((s.ox == null ? s.x : s.ox))) / Math.max(dt, .004), vy = (s.y - ((s.oy == null ? s.y : s.oy))) / Math.max(dt, .004); s.ox = s.x; s.oy = s.y; s.v = near(s.v || 0, vx, dt, 14); s.vy = near(s.vy || 0, vy, dt, 14); const inn = clamp((170 - Math.abs(s.x - 420)) / 40, 0, 1); const e = s.v * s.n * inn / 700; s.f = near(s.f, s.on ? e : 0, dt, 12);
          if (Math.abs(s.v) > 60 || Math.abs(s.vy) > 60) s.m = Math.abs(s.v) > Math.abs(s.vy) ? s.v > 0 ? '向右' : '向左' : '上下'; if (Math.abs(s.v) > 60 && Math.abs(s.f) > .05) s.pk = s.f; else if (Math.abs(s.vy) > 60 && Math.abs(s.f) < .05) s.pk = 0; if (!s.on) s.pk = 0;
          L(g, [[s.x, s.y], [s.x + 60, 200], [s.on ? 640 : 640, 200]], '#7c898c', 2.5); L(g, [[640, 200], s.on ? [690, 200] : [682, 172]], '#dcae3c', 5); L(g, [[690, 200], [870, 200], [870, 330]], '#7c898c', 2.5); C(g, 640, 200, 5, '#fff'); C(g, 690, 200, 5, '#fff');
          C(g, s.x, s.y, 18, '#c26a35', '#f0b487', 4); if (Math.abs(s.f) > .04) { if (s.f < 0) C(g, s.x, s.y, 5, '#fff'); else { L(g, [[s.x - 7, s.y - 7], [s.x + 7, s.y + 7]], '#fff', 3); L(g, [[s.x + 7, s.y - 7], [s.x - 7, s.y + 7]], '#fff', 3); } } if (Math.abs(s.v) > 40) AR(g, s.x + Math.sign(s.v) * 24, s.y, s.x + Math.sign(s.v) * 74, s.y, YEL, 4);
          galv(g, 700, 260, s.f); T(g, 785, 420, Math.abs(s.f) > .04 ? '有感应电流' : '没有感应电流', 18, Math.abs(s.f) > .04 ? YEL : INK, 'center', 700); T(g, 120, 250, '拖动导体棒', 16, DIM, 'center'); T(g, 120, 274, '（从截面看）', 14, DIM, 'center');
        }
      },
      table: [['k', '开关', s => s.on ? '闭合' : '断开'], ['n', '磁极', s => s.n > 0 ? '上N下S' : '上S下N'], ['m', '最近的运动', s => s.m], ['f', '指针偏转', s => Math.abs(s.pk) > .04 ? s.pk > 0 ? '向右' : '向左' : '不偏转']],
      sum: () => '只有电路闭合、且导体做切割磁感线运动时才有感应电流。运动方向或磁场方向改变一个，电流方向改变。', note: ['闭合、一部分导体、切割磁感线三个条件缺一不可。', '此过程机械能转化为电能，是发电机的原理。'],
      quiz: [['闭合电路的导体棒沿磁感线方向运动，电路中', ['有感应电流', '没有感应电流'], 1, '没有切割磁感线。'], ['发现电磁感应现象的科学家是', ['奥斯特', '法拉第'], 1, '1831 年，法拉第。']]
    },
    {
      id: 'induction-charge', st: '高中', ch: '静电场', t: '静电感应与感应起电', tools: '带电球 C、枕形导体 A 和 B、金属箔', kind: 'scene',
      goal: '观察静电感应，学会用感应起电使两个导体带上等量异种电荷。',
      why: '带电体靠近导体时，导体中的自由电子重新分布，近端出现异种电荷，远端出现同种电荷。先分开 A、B，再移走 C，A、B 就带上等量异种电荷。',
      steps: ['A、B 接触，把带电球 C 拖近 A，观察两端箔片。', '保持 C 不动，点“分开 A 和 B”。', '移走 C，A、B 的箔片仍张开，说明带了电。', '再让 A、B 接触，箔片合拢，说明两者电荷等量异种。', '试一下先移走 C 再分开，结果有何不同。'],
      scene: {
        s: { q: 1, x: 90, y: 200, sep: 0, g: 0, A: 0, l: [0, 0] }, ctl: [sel('q', '球 C 带电', [1, '正电'], [-1, '负电']), btn('sep', '分开 A 和 B'), btn('join', '使 A 和 B 接触')], act(s, k) { s.sep = k === 'sep' ? 1 : 0; }, drag(s, x, y, m) { if (m < 2) { s.x = clamp(x, 60, 300); s.y = clamp(y, 100, 300); } }, grip: s => [[s.x - 46, s.y - 46, 92, 240]],
        draw(g, s, dt) {
          s.g = near(s.g, s.sep * 130, dt, 5); const k = clamp((260 - Math.hypot(370 - s.x, 200 - s.y)) / 200, 0, 1); if (!s.sep && s.g < 5) s.A = near(s.A, -s.q * k, dt, 8); const A = s.A, xa = 370, xb = 550 + s.g; R(g, xa, 165, 180, 70, [35, 0, 0, 35], metal(g, 0, 165, 70)); R(g, xb, 165, 180, 70, [0, 35, 35, 0], metal(g, 0, 165, 70)); for (const x of [xa + 90, xb + 90]) { R(g, x - 5, 235, 10, 170, 2, '#bcdde3'); R(g, x - 45, 400, 90, 14, 4, '#3a2a20'); }
          T(g, xa + 90, 208, 'A', 26, '#23292b', 'center', 800); T(g, xb + 90, 208, 'B', 26, '#23292b', 'center', 800); [[xa + 30, A], [xb + 150, -A]].forEach(([x, q], j) => { s.l[j] = near(s.l[j], Math.abs(q), dt, 8); const a = s.l[j] * .7; for (const t of [-1, 1]) L(g, [[x, 235], [x + t * 60 * Math.sin(a + .03), 235 + 60 * Math.cos(a)]], '#dcae3c', 4); const n = Math.round(Math.abs(q) * 5); for (let i = 0; i < n; i++) T(g, x - 18 + (j ? i * 9 - 10 : i * 9), 158 - 0, q > 0 ? '+' : '−', 19, q > 0 ? RED : BLU, 'center', 800); });
          L(g, [[s.x, s.y], [s.x, 400]], '#bcdde3', 8); R(g, s.x - 40, 400, 80, 14, 4, '#3a2a20'); qball(g, s.x, s.y, 44, s.q); T(g, s.x, s.y - 54, 'C', 20, INK, 'center', 700); T(g, 480, 465, Math.abs(A) < .06 ? 'A、B 都不带电' : s.sep ? `A 带${A > 0 ? '正' : '负'}电，B 带${A > 0 ? '负' : '正'}电` : 'A、B 两端出现感应电荷，总电荷为零', 18, INK, 'center', 700);
        }
      },
      table: [['c', 'C 的电性', s => s.q > 0 ? '正' : '负'], ['d', 'C 与 A', s => Math.hypot(370 - s.x, 200 - s.y) < 240 ? '靠近' : '远离'], ['s', 'A、B', s => s.sep ? '分开' : '接触'], ['a', 'A 端', s => Math.abs(s.A) < .06 ? '0' : s.A > 0 ? '+' : '−'], ['b', 'B 端', s => Math.abs(s.A) < .06 ? '0' : s.A > 0 ? '−' : '+']], sum: () => '静电感应的实质是导体内自由电子的转移，电荷总量守恒。近端感应出异种电荷，远端感应出同种电荷。', note: ['分开 A、B 要用绝缘柄。'],
      quiz: [['带正电的 C 靠近导体 A 端，A 端感应出', ['正电荷', '负电荷'], 1, '异种电荷被吸引到近端。'], ['先移走 C，再分开 A、B，则 A、B', ['带等量异种电荷', '都不带电'], 1, '移走 C 后电荷已经中和。']]
    },
    {
      id: 'coulomb', st: '高中', ch: '静电场', t: '探究库仑力与距离、电荷量的关系', tools: '带电小球、绝缘丝线、刻度尺', kind: 'scene',
      goal: '通过悬挂小球的偏角比较库仑力大小，探究 F 与 r、q 的关系。',
      why: '小球平衡时 F = mg tanθ。库仑定律：F = k·q₁q₂/r²。小球质量 0.20 g，重力 1.96×10⁻³ N。',
      steps: ['拖动带电球 A 改变距离，记录 r 和 θ。', '观察 F 与 1/r² 的图线。', '保持 r 相近，点“电荷量减半”，比较 F。库仑就是用接触平分的方法改变电荷量的。'],
      scene: {
        s: { q1: 40, q2: 40, x: 440, th: .3 }, ctl: [rng('q1', 'A 球电荷量', 5, 80, 5, ' nC'), rng('q2', 'B 球电荷量', 5, 80, 5, ' nC'), btn('h', 'A 球电荷量减半（与相同小球接触）')], act(s) { s.q1 = Math.max(5, s.q1 / 2); }, drag(s, x, y, m) { if (m < 2) s.x = clamp(x, 90, 520); }, grip: s => [[s.x - 24, 330, 48, 110]],
        draw(g, s, dt) {
          const px = 600, py = 60, len = 300, k = 1000; let bx = px + len * Math.sin(s.th), by = py + len * Math.cos(s.th); const ay = 360; s.r = Math.hypot(bx - s.x, by - ay) / k; s.F = 9e9 * s.q1 * s.q2 * 1e-18 / s.r ** 2; const Fx = s.F * (bx - s.x) / k / s.r, Fy = s.F * (by - ay) / k / s.r; const t = Math.atan2(Fx, 1.96e-3 + Fy); s.th = near(s.th, clamp(t, 0, 1.3), dt, 4);
          R(g, 500, 48, 200, 12, 3, metal(g, 0, 48, 12)); g.setLineDash([6, 6]); L(g, [[px, py], [px, py + len + 40]], DIM, 1.5); g.setLineDash([]); L(g, [[px, py], [bx, by]], '#8e9b9e', 1.8); for (let i = 0; i <= 80; i++) L(g, [[60 + i * 10, 440], [60 + i * 10, i % 10 ? i % 5 ? 446 : 450 : 456]], DIM, 1.2); for (let i = 0; i <= 8; i++) T(g, 60 + i * 100, 474, i * 10 + '', 13, DIM, 'center'); T(g, 890, 474, 'cm', 13, DIM);
          L(g, [[s.x, ay], [s.x, 436]], '#bcdde3', 7); qball(g, s.x, ay, 20, 1); qball(g, bx, by, 16, 1); T(g, s.x, ay - 28, 'A', 16, INK, 'center', 700); T(g, bx + 22, by - 10, 'B', 16, INK, 'left', 700); AR(g, bx + 18, by, bx + 18 + clamp(s.F * 5e4, 10, 180), by, RED, 4); T(g, px + 14, py + 90, `θ = ${F(s.th * 57.3, 1)}°`, 17, YEL); T(g, 720, 150, `r = ${F(s.r * 100, 1)} cm`, 18); T(g, 720, 178, `F = ${F(1.96 * Math.tan(s.th), 2)} ×10⁻³ N`, 18);
        }
      },
      table: [['p', 'q₁q₂/nC²', s => s.q1 * s.q2, 0], ['r', 'r/cm', s => s.r * 100, 1], ['h', 'θ/°', s => s.th * 57.3, 1], ['F', 'F/10⁻³ N', null, 2, r => 1.96 * Math.tan(r.h / 57.3)], ['x', '1/r² /m⁻²', null, 1, r => 1e4 / r.r ** 2]], plot: { x: 'x', y: 'F', fit: 'prop', g: 'p' },
      sum: () => '电荷量不变时，F 与 1/r² 成正比；距离不变时，F 与 q₁q₂ 成正比。', note: ['库仑定律适用于真空中静止的点电荷。', '实际实验受空气湿度影响漏电，只能定性研究。'],
      quiz: [['两点电荷距离变为 2 倍，库仑力变为', ['1/2', '1/4', '2 倍'], 1, '与距离的平方成反比。'], ['库仑扭秤实验中改变电荷量的方法是', ['用静电计测量', '用相同的不带电小球接触平分'], 1, '当时还没有测量电荷量的方法。']]
    },
    {
      id: 'e-field', st: '高中', ch: '静电场', t: '电场线与等势线', tools: '点电荷、导电纸、探针', kind: 'scene',
      goal: '认识几种典型电场的电场线和等势线分布。',
      why: '电场线上某点切线方向为该点场强方向，疏密表示强弱。等势线与电场线处处垂直，沿电场线方向电势降低。课本用导电纸和灵敏电流计描绘等势线。',
      steps: ['选择不同电荷组合，观察电场线。', '拖动电荷改变位置。', '勾选等势线，验证它与电场线垂直。', '拖动黄色探针，读取场强方向和电势。'],
      scene: {
        s: { m: 'dip', li: true, eq: true, px: 480, py: 120, c: [], d: null }, ctl: [sel('m', '电荷分布', ['one', '单个正电荷'], ['neg', '单个负电荷'], ['dip', '等量异种电荷'], ['same', '等量同种电荷'], ['un', '不等量异种 +2 −1'], ['pl', '平行金属板']), chk('li', '电场线'), chk('eq', '等势线')],
        init(s) { this.change(s, 'm'); }, change(s, k) { if (k !== 'm') return; s.c = { one: [[480, 250, 1]], neg: [[480, 250, -1]], dip: [[340, 250, 1], [620, 250, -1]], same: [[340, 250, 1], [620, 250, 1]], un: [[340, 250, 2], [620, 250, -1]], pl: Array.from({ length: 26 }, (_, i) => [i < 13 ? 300 : 660, 70 + i % 13 * 30, i < 13 ? .2 : -.2]) }[s.m].map(x => [...x]); s.key = ''; },
        drag(s, x, y, m) { if (m === 0) { s.d = s.m === 'pl' ? -1 : s.c.findIndex(c => Math.hypot(c[0] - x, c[1] - y) < 34); } if (m < 2) { x = clamp(x, 30, 930); y = clamp(y, 30, 470); if (s.d >= 0) { s.c[s.d][0] = x; s.c[s.d][1] = y; } else { s.px = x; s.py = y; } } }, grip: s => [[s.px - 14, s.py - 14, 28, 28], ...(s.m === 'pl' ? [] : s.c.map(c => [c[0] - 26, c[1] - 26, 52, 52]))],
        draw(g, s) {
          const V = (x, y) => s.c.reduce((t, c) => t + 100 * 100 * c[2] / Math.max(9, Math.hypot(x - c[0], y - c[1])), 0), key = JSON.stringify(s.c);
          if (key !== s.key) {
            s.key = key; const has = s.c.some(c => c[2] > 0); s.ls = s.m === 'pl' ? Array.from({ length: 13 }, (_, i) => { let x = 306, y = 70 + i * 30, p = [[x, y]]; for (let k = 0; k < 200 && x < 652 && y > -50 && y < 550; k++) { const [u, v] = fld(s.c, x, y), r = Math.hypot(u, v); x += u / r * 5; y += v / r * 5; p.push([x, y]); } return [p, 1]; }) : lines(s.c, 16, 960, 500, q => has && q < 0);
            const st = 10, nx = 97, ny = 51, gr = Array.from({ length: ny }, (_, j) => Float64Array.from({ length: nx }, (_, i) => V(i * st, j * st))); s.seg = []; for (const lv of [-150, -100, -70, -50, -35, -25, -15, -7, 0, 7, 15, 25, 35, 50, 70, 100, 150]) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = gr[j][i], b = gr[j][i + 1], c = gr[j + 1][i + 1], d = gr[j + 1][i], p = []; const X = (u, v, x1, y1, x2, y2) => { if ((u < lv) !== (v < lv)) { const t = (lv - u) / (v - u); p.push([(x1 + (x2 - x1) * t) * st, (y1 + (y2 - y1) * t) * st]); } }; X(a, b, i, j, i + 1, j); X(b, c, i + 1, j, i + 1, j + 1); X(c, d, i + 1, j + 1, i, j + 1); X(d, a, i, j + 1, i, j); for (let k = 0; k + 1 < p.length; k += 2) s.seg.push([p[k], p[k + 1]]); }
          }
          if (s.eq) { g.beginPath(); for (const [a, b] of s.seg) { g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); } g.strokeStyle = '#3fa45c'; g.lineWidth = 1.5; g.setLineDash([]); g.stroke(); } if (s.li) drawLines(g, s.ls, '#dcae3c');
          if (s.m === 'pl') { R(g, 288, 60, 14, 380, 2, RED); R(g, 658, 60, 14, 380, 2, BLU); T(g, 276, 255, '+', 30, RED, 'right', 800); T(g, 684, 255, '−', 30, BLU, 'left', 800); } else for (const c of s.c) qball(g, c[0], c[1], 14 + 6 * Math.abs(c[2]), c[2]);
          const [u, v] = fld(s.c, s.px, s.py), r = Math.hypot(u, v); C(g, s.px, s.py, 8, YEL, '#5a4300'); const a = clamp(r * 4e6, 24, 90); s.E = r * 1e5; s.V = V(s.px, s.py); if (r) AR(g, s.px, s.py, s.px + u / r * a, s.py + v / r * a, RED, 4); R(g, 14, 14, 200, 58, 8, '#ffffffe8'); T(g, 28, 38, `相对场强 ${F(s.E, 2)}`, 15); T(g, 28, 60, `相对电势 ${F(s.V, 1)}`, 15);
        }
      },
      sum: () => '', note: ['电场线不相交、不闭合，起于正电荷或无穷远，止于负电荷或无穷远。', '等量同种电荷连线中点场强为零，电势不为零；等量异种电荷中垂线是电势为零的等势线。', '电场线不是带电粒子的运动轨迹。'],
      quiz: [['沿电场线方向，电势', ['升高', '降低', '不变'], 1, '电场线从高电势指向低电势。'], ['在等势面上移动电荷，静电力', ['做正功', '不做功'], 1, '电势差为零。']]
    },
    {
      id: 'plate-cap', st: '高中', ch: '静电场', t: '影响平行板电容器电容的因素', tools: '平行板电容器、静电计、介质板', kind: 'scene',
      goal: '研究电容与极板间距、正对面积、电介质的关系。',
      why: 'C = εᵣS/(4πkd)。电容器充电后断开电源，Q 不变，由 U = Q/C，静电计指针张角越大说明电容越小。',
      steps: ['先保持“与电源断开”，增大间距 d，看静电计张角。', '减小正对面积 S，看张角。', '插入介质板，看张角。', '改为“与电源相连”，重复操作，比较 U、Q、E 的变化。'],
      scene: {
        s: { d: 6, S: 100, e: 0, on: false, Q0: 1, U: 1 }, ctl: [rng('d', '极板间距 d', 2, 14, .5, ' mm'), rng('S', '正对面积', 30, 100, 1, ' %'), rng('e', '介质板插入', 0, 100, 1, ' %'), chk('on', '与电源相连（U 不变）'), btn('re', '重新充电')], act(s) { s.Q0 = this.C(s); }, C: s => 6 / s.d * s.S / 100 * (1 + 2.5 * s.e / 100),
        draw(g, s, dt) {
          const c = this.C(s); if (s.on) s.Q0 = c; const Q = s.Q0, U = Q / c; s.U = near(s.U, U, dt, 7); s.Cr = c; s.Q = Q; s.E = U / s.d * 6; const gap = 14 + s.d * 13, x1 = 300 - gap / 2, x2 = 300 + gap / 2, off = (100 - s.S) / 100 * 240; for (let i = 0; i < 9; i++) { const y = 100 + off + (240 - off) * (i + .5) / 9; if (y < 340) AR(g, x1 + 10, y, x2 - 8, y, `rgba(246,217,141,${clamp(s.E * .55, .12, 1)})`, 2); }
          if (s.e) R(g, x1 + 12, 100 - 270 + 2.7 * s.e, Math.max(8, x2 - x1 - 24), 240, 3, '#8fd3e055', '#8cc3cf'); R(g, x1 - 8, 100, 14, 240, 2, metal(g, 0, 100, 240)); R(g, x2 - 4, 100 + off, 14, 240, 2, metal(g, 0, 100, 240)); const n = clamp(Math.round(Q * 7), 1, 16); for (let i = 0; i < n; i++) { const y = 100 + off + (240 - off) * (i + .5) / n; T(g, x1 - 16, y + 6, '+', 19, RED, 'center', 800); T(g, x2 + 22, y + 6, '−', 19, BLU, 'center', 800); } R(g, x1 - 6, 340, 10, 90, 2, '#bcdde3'); R(g, x2 - 2, 340 + off, 10, Math.max(10, 90 - off), 2, '#bcdde3'); R(g, 150, 430, 300, 14, 4, '#3a2a20');
          L(g, [[x2 + 10, 220 + off / 2], [560, 180], [700, 180]], '#7c898c', 2.5); L(g, [[x1 - 8, 120], [120, 60], [860, 60], [860, 300], [816, 300]], '#7c898c', 2.5); if (s.on) { L(g, [[120, 60], [70, 180]], '#7c898c', 2.5); R(g, 40, 180, 60, 90, 6, '#2c3537', '#000'); T(g, 70, 206, '+', 22, RED, 'center', 800); T(g, 70, 258, '−', 22, BLU, 'center', 800); L(g, [[70, 270], [70, 470], [540, 470], [540, 186]], '#7c898c', 2.5); }
          C(g, 700, 300, 118, '#9fd3df1f', '#9ccad3', 4); ball(g, 700, 170, 13, '#c3cdcf'); L(g, [[700, 180], [700, 380]], '#d7dfe0', 5); for (let i = 0; i <= 8; i++) { const a = i / 8 * 1.3; L(g, [[700 + 100 * Math.sin(a), 300 - 100 * Math.cos(a) + 0], [700 + 110 * Math.sin(a), 300 - 110 * Math.cos(a)]], INK, 1.5); } const a = clamp(s.U * .42, 0, 1.35); L(g, [[700 - 70 * Math.sin(a), 300 + 70 * Math.cos(a)], [700 + 92 * Math.sin(a), 300 - 92 * Math.cos(a)]], RED, 4); T(g, 700, 450, '静电计', 16, INK, 'center', 700); T(g, 560, 484, `C = ${F(c)}C₀　Q = ${F(Q)}Q₀　U = ${F(U)}U₀　E = ${F(s.E)}E₀`, 17, YEL, 'center', 700);
        }
      },
      table: [['m', '条件', s => s.on ? 'U 不变' : 'Q 不变'], ['d', 'd/mm', s => s.d, 1], ['S', 'S/%', s => s.S, 0], ['e', '介质/%', s => s.e, 0], ['U', 'U/U₀', s => s.Q / s.Cr], ['C', 'C/C₀', s => s.Cr]], sum: () => '电容与正对面积成正比，与间距成反比，插入电介质后电容增大。断开电源时改变 d，板间场强不变；与电源相连时 d 减小，场强增大。', note: ['静电计测的是电势差，指针张角反映 U，不是反映 Q。'],
      quiz: [['充电后断开电源，增大极板间距，板间场强', ['增大', '减小', '不变'], 2, 'E = 4πkQ/(εᵣS)，与 d 无关。'], ['始终与电源相连，插入介质板，电荷量', ['增大', '减小', '不变'], 0, 'U 不变，C 增大，Q 增大。']]
    },
    {
      id: 'length-tools', st: '高中', ch: '恒定电流', t: '长度的测量及测量工具的选用', must: 1, tools: '游标卡尺、螺旋测微器', kind: 'scene',
      goal: '掌握游标卡尺和螺旋测微器的读数方法。',
      why: '游标卡尺读数 = 主尺毫米数 + 对齐格数 × 精度，不估读。螺旋测微器读数 = 固定刻度（注意半毫米线）+ 可动刻度 × 0.01 mm，要估读到 0.001 mm。',
      steps: ['选一种量具，拖动滑块改变被测长度，自己先读数。', '勾选“显示读数过程”核对。', '点“换一个随机长度”反复练习。', '到“读数练习”页可以做带批改的题目。'],
      scene: {
        s: { m: '20', v: 12.35, ans: false }, ctl: [sel('m', '量具', ['10', '10 分度游标卡尺'], ['20', '20 分度游标卡尺'], ['50', '50 分度游标卡尺'], ['mic', '螺旋测微器']), rng('v', '被测长度', 0, 24, .001, ' mm'), chk('ans', '显示读数过程'), btn('r', '换一个随机长度')], act(s) { s.v = Math.round((1 + Math.random() * 20) * 1000) / 1000; s.ans = false; }, drag(s, x, y, m) { if (m === 0) { s.x0 = x; s.v0 = s.v; } else if (m === 1) s.v = clamp(Math.round((s.v0 + (x - s.x0) / (s.m === 'mic' ? 160 : 30)) * 1000) / 1000, 0, 24); },
        val(s) { if (s.m === 'mic') return s.v; const n = +s.m; return Math.round(s.v * n) / n; },
        draw(g, s) {
          const v = this.val(s); if (s.m === 'mic') { micro(g, v, 230); const a = Math.floor(v * 2 + 1e-9) / 2, b = (v - a) / .01; T(g, 480, 420, s.ans ? `固定刻度 ${F(a, 1)} mm ＋ 可动刻度 ${F(b, 1)} × 0.01 mm ＝ ${F(v, 3)} mm` : '先自己读，再勾选“显示读数过程”', 19, s.ans ? YEL : INK, 'center', 700); } else {
            const n = +s.m, k = Math.round((v - Math.floor(v + 1e-9)) * n); R(g, 60, 60, 620, 18, 2, metal(g, 0, 60, 18)); R(g, 60, 60, 26, 66, 3, metal(g, 0, 60, 66)); const j = 90 + v * 9; R(g, j, 54, 90, 32, 3, '#c9d3d3'); R(g, j, 60, 22, 66, 3, metal(g, 0, 60, 66)); if (v > .5) C(g, 86 + (j - 86) / 2, 106, Math.max(2, (j - 88) / 2), COP); T(g, 800, 90, '下方为刻度放大图', 15, DIM, 'center'); vern(g, v, n, 180);
            if (s.ans) { const x = 70 + (v + k * (n === 10 ? 9 : n === 20 ? 19 : 49) / n - Math.max(0, Math.floor(v) - 4)) * 15; if (x < 930) L(g, [[x, 225], [x, 330]], RED, 3); } T(g, 480, 420, s.ans ? `主尺 ${Math.floor(v + 1e-9)} mm ＋ 第 ${k} 条线对齐 × ${n === 10 ? .1 : n === 20 ? .05 : .02} mm ＝ ${F(v, n === 10 ? 1 : 2)} mm` : '先自己读，再勾选“显示读数过程”', 19, s.ans ? YEL : INK, 'center', 700);
          }
        }
      },
      table: [['m', '量具', s => s.m === 'mic' ? '螺旋测微器' : s.m + ' 分度卡尺'], ['v', '读数/mm', s => F(s.m === 'mic' ? s.v : Math.round(s.v * +s.m) / +s.m, s.m === 'mic' ? 3 : s.m === '10' ? 1 : 2)]], sum: () => '毫米刻度尺估读到 0.1 mm，游标卡尺不估读，螺旋测微器估读到 0.001 mm。根据被测长度和要求的精度选择工具。', note: ['卡尺先看清分度，主尺读的是游标零刻线左边的整毫米数。', '螺旋测微器要看半毫米刻线是否露出，用完要留一点间隙。'],
      quiz: [['50 分度游标卡尺的读数，以毫米为单位末位', ['一定是偶数', '可以是任意数'], 0, '精度 0.02 mm，末位只能是 0、2、4、6、8。'], ['测金属丝直径，应选用', ['毫米刻度尺', '螺旋测微器'], 1, '直径约零点几毫米，需要更高精度。']]
    },
    {
      id: 'crt', st: '高中', ch: '静电场', t: '示波管：带电粒子在电场中的偏转', tools: '示波管、加速电源、偏转电源', kind: 'scene',
      goal: '观察电子束的加速和偏转，研究偏转量与电压的关系。',
      why: '电子经 U₁ 加速：eU₁ = ½mv²。在偏转极板间做类平抛运动，偏移 y = U₂l²/(4dU₁)，打到荧光屏上 Y = U₂l(l/2 + D)/(2dU₁)。偏转量与粒子的比荷无关。',
      steps: ['调节偏转电压 U₂，记录亮斑位置 Y。', '固定 U₂，改变加速电压 U₁，看偏转如何变化。', '改为正弦电压，观察竖直亮线。', '打开水平扫描，观察波形。'],
      scene: {
        s: { a: 1500, b: 40, ac: false, sw: false, tr: [] }, ctl: [rng('a', '加速电压 U₁', 800, 3000, 50, ' V'), rng('b', '偏转电压 U₂', -80, 80, 1, ' V'), chk('ac', 'U₂ 为正弦电压'), chk('sw', '加水平扫描')], Y: (s, u) => u * .04 * (.02 + .16) / (2 * .01 * s.a),
        draw(g, s) {
          const u = s.ac ? s.b * Math.sin(s.t * 5) : s.b, k = 1100; s.Y = this.Y(s, s.b); g.beginPath(); g.moveTo(60, 170); g.lineTo(420, 170); g.lineTo(600, 60); g.lineTo(640, 60); g.quadraticCurveTo(665, 230, 640, 400); g.lineTo(600, 400); g.lineTo(420, 290); g.lineTo(60, 290); g.closePath(); g.fillStyle = '#9fd3df18'; g.fill(); g.strokeStyle = '#9ccad3'; g.lineWidth = 3; g.stroke();
          R(g, 78, 205, 14, 50, 3, '#ff9a5a'); T(g, 85, 316, '阴极', 14, DIM, 'center'); for (const x of [150, 200]) { R(g, x, 185, 10, 36, 2, metal(g, 0, 185, 36)); R(g, x, 239, 10, 36, 2, metal(g, 0, 239, 36)); } T(g, 178, 316, `加速 ${s.a} V`, 14, DIM, 'center'); const top = u > 0; R(g, 280, 190, 110, 8, 2, top ? RED : BLU); R(g, 280, 262, 110, 8, 2, top ? BLU : RED); T(g, 335, 183, top ? '+' : '−', 20, INK, 'center', 800); T(g, 335, 290, top ? '−' : '+', 20, INK, 'center', 800); T(g, 335, 330, `偏转 ${F(u, 0)} V`, 14, DIM, 'center');
          const p = [[92, 230], [280, 230]], y1 = this.Y(s, u) * k * .11; for (let i = 0; i <= 10; i++) p.push([280 + i * 11, 230 - y1 * (i / 10) ** 2]); const Y = this.Y(s, u) * k; p.push([648 - Math.abs(Y) * .06, 230 - Y]); L(g, p, '#18a866', 3); C(g, 648 - Math.abs(Y) * .06, 230 - Y, 7, '#d8ffe6');
          R(g, 710, 90, 230, 280, 12, '#06201c', '#3c8b7b'); for (let i = 1; i < 8; i++) { L(g, [[710 + i * 28.75, 92], [710 + i * 28.75, 368]], '#1d5a4e', 1); L(g, [[712, 90 + i * 35], [938, 90 + i * 35]], '#1d5a4e', 1); } T(g, 825, 80, '荧光屏正面', 14, DIM, 'center');
          if (s.sw) { const q = []; for (let i = 0; i <= 220; i++) q.push([715 + i, 230 - this.Y(s, s.ac ? s.b * Math.sin(i / 220 * 4 * PI) : s.b) * k]); L(g, q, '#7dffb0', 3); } else if (s.ac) L(g, [[825, 230 - s.Y * k], [825, 230 + s.Y * k]], '#7dffb0', 4); else C(g, 825, 230 - s.Y * k, 7, '#d8ffe6'); T(g, 480, 460, `荧光屏上偏移 Y = ${F(s.Y * 1000, 1)} mm`, 18, YEL, 'center', 700);
        }
      },
      table: [['a', 'U₁/V', s => s.a, 0], ['b', 'U₂/V', s => s.b, 0], ['Y', 'Y/mm', s => s.Y * 1000, 1], ['x', 'U₂/U₁', null, 4, r => r.b / r.a]], plot: { x: 'x', y: 'Y', fit: 'prop' }, sum: () => 'Y 与 U₂ 成正比，与 U₁ 成反比，即 Y 与 U₂/U₁ 的图线过原点。加水平扫描电压后，竖直方向的变化展开成波形。', note: ['电子离开偏转电场后做匀速直线运动，好像从极板中点直线射出。'],
      quiz: [['只增大加速电压，亮斑偏移', ['增大', '减小'], 1, '电子通过偏转板的时间变短。'], ['质子和 α 粒子由静止经同一加速电场和偏转电场，偏移量', ['相同', '不同'], 0, 'Y 只与 U₁、U₂ 和几何尺寸有关。']]
    },
    {
      id: 'millikan', st: '高中', ch: '静电场', t: '密立根油滴实验：测元电荷', tools: '油滴仪、显微镜、可调电源', kind: 'scene',
      goal: '用平衡法测油滴的电荷量，发现电荷是量子化的。',
      why: '油滴静止时 qU/d = mg，得 q = mgd/U。大量测量发现 q 总是 e = 1.60×10⁻¹⁹ C 的整数倍。极板间距 d = 5.0 mm。',
      steps: ['调节电压，使选中的油滴（亮黄色）静止。', '记录数据，表格会算出 q。', '点“换一个油滴”，多测几个。', '看每个 q 是元电荷的几倍。'],
      scene: {
        s: { U: 0, y: 200, n: 3, m: 9.6e-15 }, init(s) { this.act(s); s.n = 3; s.m = 9.6e-15; }, ctl: [rng('U', '极板电压', 0, 600, 1, ' V'), btn('n', '换一个油滴')], act(s) { s.n = 1 + Math.floor(Math.random() * 6); s.m = s.n * 1.6e-19 * (150 + Math.random() * 330) / .005 / 9.8; s.y = 200; },
        draw(g, s, dt) {
          s.a = s.n * 1.6e-19 * s.U / .005 - s.m * 9.8; s.v = -s.a / (s.m * 9.8) * 60; s.y += s.v * dt; if (s.y > 385) s.y = 95; if (s.y < 90) s.y = 380; s.bal = Math.abs(s.v) < .9; R(g, 180, 60, 600, 20, 3, metal(g, 0, 60, 20)); R(g, 180, 400, 600, 20, 3, metal(g, 0, 400, 20)); T(g, 160, 78, '+', 26, RED, 'right', 800); T(g, 160, 418, '−', 26, BLU, 'right', 800); if (s.U) for (let i = 0; i < 9; i++) AR(g, 220 + i * 65, 90, 220 + i * 65, 390, '#dcae3c99', 1.5);
          for (let i = 0; i < 26; i++) C(g, 200 + (i * 137) % 560, 90 + (i * 71 + s.t * (18 + i % 5 * 8)) % 300, 2 + i % 3 * .6, '#9ccad399'); for (let i = 0; i <= 6; i++) L(g, [[430, 120 + i * 40], [530, 120 + i * 40]], '#3fa45c88', 1); C(g, 480, s.y, 7, YEL); T(g, 494, s.y - 8, '−', 18, BLU, 'left', 800); if (s.U) AR(g, 480, s.y - 10, 480, s.y - 10 - 45 * s.n * 1.6e-19 * s.U / .005 / (s.m * 9.8), RED, 3); AR(g, 480, s.y + 10, 480, s.y + 55, BLU, 3); T(g, 480, 462, s.bal ? `油滴静止，U = ${s.U} V，质量 m = ${F(s.m * 1e15)} ×10⁻¹⁵ kg` : s.v > 0 ? '油滴下落，增大电压' : '油滴上升，减小电压', 18, s.bal ? YEL : INK, 'center', 700);
        }
      },
      table: [['b', '状态', s => s.bal ? '平衡' : '未平衡'], ['m', 'm/10⁻¹⁵ kg', s => s.m * 1e15], ['U', 'U/V', s => s.U, 0], ['q', 'q/10⁻¹⁹ C', null, 2, r => r.m * 1e-15 * 9.8 * .005 / r.U * 1e19], ['n', 'q/e', null, 2, r => r.q / 1.6]], sum: r => { const z = r.filter(x => x.b === '平衡'); return z.length ? `平衡时各油滴的 q/e 约为 ${z.map(x => F(x.n, 1)).join('、')}，都接近整数。` : '请在油滴静止时记录。'; }, note: ['真实实验中油滴质量由它在空气中匀速下落的速度算出，这里直接给出。'],
      quiz: [['油滴带负电，要使它静止，上极板应接', ['正极', '负极'], 0, '静电力需要竖直向上。'], ['元电荷是', ['电子本身', '最小的电荷量'], 1, 'e = 1.60×10⁻¹⁹ C。']]
    },
    {
      id: 'ampere-force', st: '高中', ch: '磁场', t: '探究安培力的大小（电流天平）', tools: '电子秤、磁体、通电导线、电源', kind: 'scene',
      goal: '探究安培力与电流、导线长度的关系，测量磁感应强度。',
      why: '导线与磁场垂直时 F = BIL。导线固定，磁体放在电子秤上。根据牛顿第三定律，磁体受到大小相等、方向相反的力，秤的示数变化 Δm·g 等于安培力。',
      steps: ['把电流调到零，秤示数为零（已去皮）。', '逐渐增大电流，记录示数。', '改变磁场中导线的长度，再测。', '改变电流方向，观察示数变为负值。'],
      scene: {
        s: { I: 1, L: 4, B: .25 }, ctl: [rng('I', '电流', -3, 3, .1, ' A'), rng('L', '磁场中导线长度', 2, 8, 1, ' cm'), sel('B', '磁体', [.25, '磁体甲'], [.4, '磁体乙（更强）'])],
        draw(g, s, dt) {
          s.F = s.B * s.I * s.L / 100; s.sh = near(s.sh || 0, s.F / 9.8 * 1000, dt, 5); R(g, 280, 350, 400, 80, 12, LG(g, 0, 350, 0, 430, '#e9efef', '#a9b5b7')); R(g, 390, 372, 180, 40, 5, '#101719'); T(g, 555, 401, F(s.sh, 2) + ' g', 26, '#7fe3c3', 'right', 700); R(g, 320, 336, 320, 14, 4, metal(g, 0, 336, 14)); const w = 60 + s.L * 26; R(g, 480 - w / 2 + 14, 180, w, 130, 4, '#3c6fc4'); T(g, 480 + w / 2 + 2, 204, 'S 在后', 15, '#fff', 'right', 700); R(g, 480 - w / 2 - 10, 312, w + 24, 24, 3, '#6d7a7d'); T(g, 480, 34, '磁场水平，从前面的 N 极指向后面的 S 极（垂直屏幕向里）', 14, DIM, 'center'); L(g, [[480 - s.L * 13, 60], [480 - s.L * 13, 262], [480 + s.L * 13, 262], [480 + s.L * 13, 60]], COP, 7); R(g, 480 - w / 2 - 10, 200, w, 124, 4, '#e5554a66', '#ff9a90', 2); T(g, 480 - w / 2, 316, 'N 在前', 15, '#fff', 'left', 700); R(g, 440 - s.L * 13, 50, 80 + s.L * 26, 14, 4, '#3a3f42'); if (Math.abs(s.I) > .05) { const d = Math.sign(s.I); AR(g, 480 - d * 30, 250, 480 + d * 30, 250, YEL, 4); T(g, 480, 244, 'I', 17, YEL, 'center', 700); AR(g, 480, 262, 480, 262 - d * (30 + Math.abs(s.F) * 500), '#fff', 5); T(g, 490, 262 - d * 34, 'F', 18, '#fff', 'left', 700); } T(g, 480, 468, `F = Δm·g = ${F(s.sh * 9.8, 2)} mN`, 19, YEL, 'center', 700);
        }
      },
      table: [['L', 'L/cm', s => s.L, 0], ['I', 'I/A', s => s.I, 1], ['m', 'Δm/g', s => Math.round(s.sh * 100) / 100], ['F', 'F/mN', null, 2, r => r.m * 9.8], ['B', 'B = F/IL /T', null, 3, r => r.F / 1e3 / r.I / (r.L / 100)]], plot: { x: 'I', y: 'F', fit: 'prop', g: 'L' }, sum: r => `B 的测量平均值 ${F(avg(r.map(x => x.B).filter(isFinite)), 3)} T。L 一定时 F 与 I 成正比，I 一定时 F 与 L 成正比。`, note: ['电流方向与磁场平行时安培力为零。', '用左手定则判断方向。'],
      quiz: [['导线长 0.1 m，电流 2 A，B = 0.5 T，两者垂直，安培力', ['0.1 N', '1 N', '0.01 N'], 0, 'F = BIL = 0.1 N。'], ['导线受安培力向上，磁体受力', ['向上', '向下'], 1, '作用力与反作用力，所以电子秤示数增大。']]
    },
    {
      id: 'lorentz', st: '高中', ch: '磁场', t: '洛伦兹力演示仪与电子比荷', tools: '洛伦兹力演示仪、励磁线圈', kind: 'scene',
      goal: '观察电子在匀强磁场中的圆周运动，测量电子的比荷。',
      why: '洛伦兹力提供向心力：evB = mv²/r，又 eU = ½mv²，得 r = (1/B)·√(2mU/e)，e/m = 2U/(B²r²)。周期与速度无关。',
      steps: ['励磁电流为零时，电子束是直线。', '增大励磁电流，观察轨迹半径变化。', '改变加速电压，再观察。', '读出直径，记录数据，计算比荷。'],
      scene: {
        s: { U: 150, I: 1.2, dir: 1 }, ctl: [rng('U', '加速电压', 80, 250, 1, ' V'), rng('I', '励磁电流', 0, 2.5, .05, ' A'), sel('dir', '磁场方向', [1, '垂直屏幕向里'], [-1, '垂直屏幕向外'])],
        draw(g, s) {
          const X = 480, Y = 240, k = 1500, B = 7.8e-4 * s.I; s.B = B; s.r = B ? Math.sqrt(2 * 9.109e-31 * s.U / 1.602e-19) / B : Infinity; if (s.I) field(g, 260, 20, 440, 440, -s.dir, 44); C(g, X, Y, 200, '#9fd3df14', '#9ccad3', 4); C(g, X, Y, 226, null, COP, 12); const sx = X, sy = Y - s.dir * 120; g.save(); g.beginPath(); g.arc(X, Y, 197, 0, 2 * PI); g.clip(); g.shadowColor = '#7dffb0'; g.shadowBlur = 12; const r = s.r * k; if (!isFinite(r) || r > 5e4) L(g, [[sx, sy], [sx + 400, sy]], '#2db877', 4); else { const c = sy + s.dir * r; g.beginPath(); g.arc(sx, c, r, -s.dir * PI / 2, -s.dir * PI / 2 + s.dir * 2 * PI, s.dir < 0); g.strokeStyle = '#2db877'; g.lineWidth = 4; g.stroke(); const a = s.t * 4 * s.dir - s.dir * PI / 2; g.shadowBlur = 0; if (r < 200) C(g, sx + r * Math.cos(a), c + r * Math.sin(a), 6, '#fff'); } g.restore();
          R(g, sx - 46, sy - 9, 46, 18, 3, metal(g, 0, sy - 9, 18)); T(g, sx - 24, sy + 28, '电子枪', 13, DIM, 'center'); T(g, 770, 180, `B = ${F(B * 1e3)} mT`, 18); T(g, 770, 210, isFinite(s.r) ? `直径 2r = ${F(s.r * 200, 1)} cm` : '不偏转', 18, YEL); T(g, 770, 240, `v = ${F(Math.sqrt(2 * 1.602e-19 * s.U / 9.109e-31) / 1e6)} ×10⁶ m/s`, 18);
        }
      },
      table: [['U', 'U/V', s => s.U, 0], ['B', 'B/mT', s => s.B * 1e3, 3], ['D', '直径/cm', s => s.r * 200, 1], ['q', 'e/m /10¹¹ C·kg⁻¹', null, 2, r => 2 * r.U / ((r.B / 1e3) * (r.D / 200)) ** 2 / 1e11]], sum: r => `比荷平均值 ${F(avg(r.map(x => x.q).filter(isFinite)))} ×10¹¹ C/kg，公认值 1.76×10¹¹ C/kg。磁场越强半径越小，速度越大半径越大。`, note: ['判断电子受力时，左手四指要指向电子运动的反方向。', '洛伦兹力始终不做功。'],
      quiz: [['只增大加速电压，轨迹半径', ['增大', '减小', '不变'], 0, 'v 增大，r = mv/(eB) 增大。'], ['只增大加速电压，圆周运动的周期', ['增大', '减小', '不变'], 2, 'T = 2πm/(eB)，与速度无关。']]
    },
    {
      id: 'hall', st: '高中', ch: '磁场', t: '霍尔效应', tools: '霍尔元件、磁体、电压表', kind: 'scene',
      goal: '观察霍尔电压的产生，研究它与电流、磁感应强度的关系。',
      why: '载流子受洛伦兹力偏向一侧，形成横向电场。平衡时 qvB = qU/b，得 U = IB/(nqd)。d 为元件沿磁场方向的厚度。',
      steps: ['增大磁感应强度，观察霍尔电压。', '改变电流，再观察。', '把载流子改成正电荷（空穴），观察电压极性改变。'],
      scene: {
        s: { I: 2, B: .3, q: -1, u: 0 }, ctl: [rng('I', '电流', 0, 5, .1, ' mA'), rng('B', '磁感应强度（向里为正）', -.5, .5, .02, ' T'), sel('q', '载流子', [-1, '自由电子（N 型）'], [1, '空穴（P 型）'])],
        draw(g, s, dt) {
          s.U = s.I * s.B * 40; s.u = near(s.u, s.U, dt, 5); R(g, 170, 130, 460, 200, 4, '#e4ebeb', '#9db0b2', 2); if (Math.abs(s.B) > .01) field(g, 170, 130, 460, 200, -s.B, 46); AR(g, 80, 230, 160, 230, YEL, 5); AR(g, 640, 230, 720, 230, YEL, 5); T(g, 110, 215, 'I', 20, YEL, 'center', 700); const d = s.q > 0 ? 1 : -1, bias = clamp(s.u / 50, -1.2, 1.2); // I 向右、B 向里时，两种载流子都向上偏
          for (let i = 0; i < 34; i++) { const x = 180 + ((i * 97 + d * s.t * 22 * s.I) % 440 + 440) % 440, y0 = ((i * 53) % 180) / 180, y = 142 + 176 * Math.pow(y0, bias > 0 ? 1 + bias * 1.6 : 1 / (1 - bias * 1.6)); C(g, x, clamp(y, 140, 320), 6, s.q > 0 ? RED : BLU); }
          const top = Math.sign(s.u) * s.q; if (Math.abs(s.u) > 2) for (let i = 0; i < 9; i++) { T(g, 200 + i * 50, 124, top > 0 ? '+' : '−', 20, top > 0 ? RED : BLU, 'center', 800); T(g, 200 + i * 50, 352, top > 0 ? '−' : '+', 20, top > 0 ? BLU : RED, 'center', 800); }
          L(g, [[400, 130], [400, 80], [790, 80], [790, 170]], '#7c898c', 2.5); L(g, [[400, 330], [400, 390], [790, 390], [790, 290]], '#7c898c', 2.5); galv(g, 705, 170, s.u * s.q / 100, 'mV'); T(g, 400, 450, `霍尔电压 ${F(Math.abs(s.U), 1)} mV，${Math.abs(s.u) < 1 ? '上下表面电势相等' : top > 0 ? '上表面电势高' : '下表面电势高'}`, 18, INK, 'center', 700);
        }
      },
      table: [['q', '载流子', s => s.q > 0 ? '空穴' : '电子'], ['I', 'I/mA', s => s.I, 1], ['B', 'B/T', s => s.B], ['U', '上下电势差/mV', s => s.U * s.q, 1], ['x', 'I·B', null, 3, r => r.I * r.B]], plot: { x: 'x', y: 'U', fit: 'prop', g: 'q' }, sum: () => '霍尔电压与电流和磁感应强度的乘积成正比。电流和磁场方向相同时，电子导电和空穴导电的电压极性相反，由此可以判断半导体类型。', note: ['霍尔元件常用来测磁场、测转速和位置。'],
      quiz: [['金属导体（电子导电），电流向右、磁场向里，电势较高的是', ['上表面', '下表面'], 1, '电子受力向上，聚集在上表面，上表面电势低。'], ['霍尔元件的作用是把', ['磁学量转换为电学量', '电学量转换为磁学量'], 0, '所以能做磁传感器。']]
    },
    {
      id: 'lenz', st: '高中', ch: '电磁感应', t: '探究影响感应电流方向的因素', must: 1, tools: '条形磁体、螺线管、灵敏电流计', kind: 'scene',
      goal: '通过磁体插入、拔出线圈，归纳楞次定律。',
      why: '感应电流的磁场总要阻碍引起感应电流的磁通量的变化。磁通量增加时感应磁场与原磁场反向，减少时同向，即“增反减同”。也可表述为“来拒去留”。',
      steps: ['拖动磁体插入线圈，记录指针方向。', '让磁体停在线圈中，观察指针。', '拔出磁体，记录。', '换 S 极朝下，重复。', '对照表格归纳原磁场、磁通量变化、感应电流磁场三者的关系。'],
      scene: {
        s: { n: 1, y: 60, f: 0, N: 300, ev: null }, ctl: [sel('n', '朝下的磁极', [1, 'N 极朝下'], [-1, 'S 极朝下']), rng('N', '线圈匝数', 100, 600, 100, ' 匝'), btn('in', '匀速插入'), btn('out', '匀速拔出')], act(s, k) { s.go = k === 'in' ? 1 : -1; }, change(s, k) { if (k === 'n') { s.op = null; s.ev = null; } }, drag(s, x, y, m) { if (m === 0) { s.gy = s.y - y; s.go = 0; } if (m < 2) s.y = clamp(y + s.gy, 20, 220); }, grip: s => [[290, s.y, 80, 170]],
        draw(g, s, dt) {
          if (s.go) { s.y += s.go * 260 * dt; if (s.y > 220 || s.y < 20) { s.y = clamp(s.y, 20, 220); s.go = 0; } } const d = 340 - (s.y + 170), ph = s.n / Math.pow(1 + (Math.max(0, d) / 70) ** 2, 1.5); const e = s.op == null ? 0 : (ph - s.op) / Math.max(dt, .004); s.op = ph; s.f = near(s.f, e * s.N / 1500, dt, 12); if (Math.abs(s.f) > .06 && s.f * e > 0) s.ev = { n: s.n, up: Math.sign(e) * s.n, i: Math.sign(s.f) };
          const X = 330, i = Math.abs(s.f) > .04 ? Math.sign(s.f) : 0; R(g, X - 80, 262, 160, 170, 6, '#9fd3df22', '#9ccad3', 2); for (let k = 0; k < 9; k++) { g.beginPath(); g.ellipse(X, 275 + k * 18, 84, 13, 0, PI, 2 * PI); g.strokeStyle = '#8a4a22'; g.lineWidth = 6; g.stroke(); } mag(g, X - 26, s.y, 52, 170, -s.n, true); for (let k = 0; k < 9; k++) { g.beginPath(); g.ellipse(X, 275 + k * 18, 84, 13, 0, 0, PI); g.strokeStyle = COP; g.lineWidth = 6; g.stroke(); if (i && k % 2 === 0) AR(g, X - i * 24, 288 + k * 18, X + i * 24, 288 + k * 18, YEL, 4); }
          L(g, [[X + 84, 275], [560, 275], [560, 300], [640, 300]], '#7c898c', 2.5); L(g, [[X + 84, 419], [560, 419], [560, 380], [640, 380]], '#7c898c', 2.5); galv(g, 640, 280, s.f); if (Math.abs(ph) > .03) { AR(g, X - 130, s.n > 0 ? 300 : 400, X - 130, s.n > 0 ? 300 + 100 * Math.abs(ph) : 400 - 100 * Math.abs(ph), RED, 5); T(g, X - 146, 355, '原磁场', 14, RED, 'right', 700); } if (i) { AR(g, X + 130, i > 0 ? 400 : 300, X + 130, i > 0 ? 340 : 360, BLU, 5); T(g, X + 142, 355, '感应电流磁场', 14, BLU, 'left', 700); }
          T(g, 725, 120, `磁通量 ${Math.abs(e) * dt < 1e-4 ? '不变' : Math.sign(e) * s.n > 0 ? '增加' : '减少'}`, 20, YEL, 'center', 700); T(g, 725, 152, i ? `从上往下看，感应电流为${i > 0 ? '逆' : '顺'}时针` : '没有感应电流', 17, INK, 'center'); T(g, X, 470, '上下拖动磁体', 15, DIM, 'center');
        }
      },
      table: [['n', '磁极', s => s.n > 0 ? 'N 极朝下' : 'S 极朝下'], ['b', '原磁场方向', s => s.n > 0 ? '向下' : '向上'], ['c', '磁通量变化', s => s.ev ? s.ev.up > 0 ? '增加' : '减少' : '不变'], ['i', '感应电流（俯视）', s => s.ev ? s.ev.i > 0 ? '逆时针' : '顺时针' : '无'], ['g', '感应磁场方向', s => s.ev ? s.ev.i > 0 ? '向上' : '向下' : '无'], ['r', '两磁场关系', null, 0, r => r.g === '无' ? '—' : r.g === r.b ? '同向' : '反向']],
      sum: () => '磁通量增加时，感应电流的磁场与原磁场反向；磁通量减少时同向。这就是楞次定律。', note: ['实验前要先用电池查明电流方向与指针偏转方向的关系。', '产生感应电流的条件是穿过闭合回路的磁通量发生变化。'],
      quiz: [['N 极朝下插入线圈时，线圈上端相当于', ['N 极', 'S 极'], 0, '感应磁场阻碍磁体靠近，互相排斥。'], ['磁体静止在线圈中，指针', ['偏转', '不偏转'], 1, '磁通量不变，没有感应电流。']]
    },
    {
      id: 'faraday', st: '高中', ch: '电磁感应', t: '法拉第电磁感应定律', tools: '通电螺线管、感应线圈、电压传感器', kind: 'scene',
      goal: '研究感应电动势与匝数、磁通量变化率的关系。',
      why: 'E = n·ΔΦ/Δt。让磁感应强度随时间均匀变化，在 B-t 图中斜率不变，感应电动势也恒定。',
      steps: ['改变 ΔB/Δt，记录 E。', '改变匝数，记录 E。', '改变线圈面积，记录 E。', '观察 B 上升、不变、下降三段对应的 E。'],
      scene: {
        s: { n: 200, k: .2, S: 20 }, ctl: [rng('n', '匝数', 50, 500, 50, ' 匝'), rng('k', '磁场变化率 ΔB/Δt', .05, .5, .05, ' T/s'), rng('S', '线圈面积', 5, 40, 5, ' cm²')],
        draw(g, s) {
          const P = 6, B = t => { t = (t % P + P) % P; return t < 2 ? t : t < 3 ? 2 : t < 5 ? 5 - t : 0; }, D = t => { t = (t % P + P) % P; return t < 2 ? 1 : t < 3 ? 0 : t < 5 ? -1 : 0; }; s.E = s.n * s.k * s.S * 1e-4 * 1000; const b = B(s.t), e = D(s.t); C(g, 200, 240, 150, '#c26a3522', COP, 10); T(g, 200, 440, '变化的匀强磁场', 15, DIM, 'center'); for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) if (Math.hypot(i, j) < 3.4) { const z = 1 + b * 3; L(g, [[200 + i * 42 - z, 240 + j * 42 - z], [200 + i * 42 + z, 240 + j * 42 + z]], `rgba(255,255,255,${.12 + b * .4})`, 2); L(g, [[200 + i * 42 - z, 240 + j * 42 + z], [200 + i * 42 + z, 240 + j * 42 - z]], `rgba(255,255,255,${.12 + b * .4})`, 2); }
          const r = Math.sqrt(s.S) * 14; for (let i = 0; i < Math.min(5, s.n / 100 + 1); i++) C(g, 200, 240, r + i * 5, null, YEL, 2.5); if (e) { const a = -s.t * 2 * e; for (let i = 0; i < 4; i++) C(g, 200 + r * Math.cos(a + i * PI / 2), 240 + r * Math.sin(a + i * PI / 2), 5, '#fff'); T(g, 200, 245, e > 0 ? '逆时针' : '顺时针', 15, INK, 'center', 700); }
          const o1 = graph(g, 420, 40, 510, 170, 't', 'B'), o2 = graph(g, 420, 250, 510, 170, 't', 'E', true), q = [], w = []; for (let i = 0; i <= 480; i++) { const t = s.t - 8 + i / 60; q.push([430 + i, o1 - B(t) * s.k * 130]); w.push([430 + i, o2 - D(t) * Math.min(76, s.E / 4)]); } L(g, q, RED, 3); L(g, w, YEL, 3); T(g, 675, 462, `E = nSΔB/Δt = ${F(s.E, 1)} mV（现在 ${F(e * s.E, 1)} mV）`, 18, YEL, 'center', 700);
        }
      },
      table: [['n', 'n', s => s.n, 0], ['k', 'ΔB/Δt /T·s⁻¹', s => s.k], ['S', 'S/cm²', s => s.S, 0], ['E', 'E/mV', s => s.E, 1], ['x', 'n·ΔΦ/Δt /mV', null, 1, r => r.n * r.k * r.S * .1]], plot: { x: 'x', y: 'E', fit: 'prop' }, sum: () => '感应电动势与匝数成正比，与磁通量的变化率成正比，与磁通量本身的大小无关。', note: ['磁通量最大时变化率可能为零，磁通量为零时变化率可能最大。'],
      quiz: [['磁通量很大但不变化，感应电动势', ['很大', '为零'], 1, 'E 取决于变化率。'], ['100 匝线圈磁通量 0.1 s 内增加 0.02 Wb，E =', ['0.2 V', '20 V', '2 V'], 1, 'E = 100×0.02/0.1 = 20 V。']]
    },
    {
      id: 'generator', st: '高中', ch: '交变电流', t: '交变电流的产生', tools: '手摇发电机、示波器', kind: 'scene',
      goal: '观察线圈在匀强磁场中匀速转动时电动势的变化。',
      why: '从中性面开始计时，e = Em·sinωt，Em = nBSω。线圈平面与磁感线垂直的位置叫中性面，此时磁通量最大，电动势为零，电流方向改变。',
      steps: ['观察线圈转到中性面时电动势的大小。', '改变转速，观察峰值和周期。', '改变磁感应强度，观察峰值。', '勾选“暂停”并用滑块改变角度，逐点对照。'],
      scene: {
        s: { f: .4, B: .5, a: 0, st: false, h: 0 }, ctl: [rng('f', '转速', .1, 1.5, .1, ' 转/秒'), rng('B', '磁感应强度', .1, 1, .1, ' T'), chk('st', '暂停'), rng('h', '线圈转过的角度', 0, 360, 1, '°')], change(s, k) { if (k === 'h') { s.st = true; s.a = s.h / 57.2958; } },
        draw(g, s, dt) {
          if (!s.st) { s.a += 2 * PI * s.f * dt; } const X = 250, Y = 210, r = 105, a = s.a, w = 2 * PI * s.f; s.Em = 100 * s.B * .02 * w; const e = s.Em * Math.sin(a); s.e = e; pole(g, 30, 90, 90, 240, 1); pole(g, 380, 90, 90, 240, -1); for (let i = 0; i < 5; i++) AR(g, 126, 120 + i * 45, 374, 120 + i * 45, '#6d848877', 1.5);
          const p = [[X + r * Math.sin(a), Y - r * Math.cos(a)], [X - r * Math.sin(a), Y + r * Math.cos(a)]]; g.setLineDash([5, 6]); L(g, [[X, Y - 135], [X, Y + 135]], YEL, 1.5); g.setLineDash([]); T(g, X, Y - 145, '中性面', 14, YEL, 'center'); L(g, p, COP, 8); const c = Math.abs(Math.sin(a)) < .05 ? 0 : Math.sign(Math.sin(a)); p.forEach(([x, y], j) => { C(g, x, y, 17, '#c26a35', '#f0b487', 3); const k = c * (j ? -1 : 1); if (k > 0) C(g, x, y, 5, '#fff'); if (k < 0) { L(g, [[x - 6, y - 6], [x + 6, y + 6]], '#fff', 3); L(g, [[x + 6, y - 6], [x - 6, y + 6]], '#fff', 3); } }); C(g, X, Y, 8, '#23292b'); g.beginPath(); g.arc(X, Y, 40, -PI / 2, -PI / 2 + a % (2 * PI)); g.strokeStyle = YEL; g.lineWidth = 2; g.stroke();
          const o = graph(g, 510, 50, 430, 200, 't', 'e', true), k = clamp(s.Em * 14, 4, 92), q = [], tw = 5; const ph = a % (2 * PI), t0 = ph / w; for (let i = 0; i <= 400; i++) q.push([520 + i, o - k * Math.sin(w * i / 400 * tw)]); L(g, q, '#e5554a88', 3); const x = 520 + t0 / tw * 400; if (x < 920) { L(g, [[x, 60], [x, 240]], '#00000033', 1); C(g, x, o - k * Math.sin(ph), 7, YEL); } T(g, 725, 276, '横轴全长 5 s', 13, DIM, 'center'); galv(g, 640, 300, e / 8, 'V'); T(g, 250, 420, `转角 ${F(ph * 57.3, 0)}°　磁通量 ${F(Math.abs(Math.cos(a)) * 100, 0)}%`, 17, INK, 'center', 700); T(g, 480, 468, `e = ${F(e)} V　峰值 Em = ${F(s.Em)} V　有效值 ${F(s.Em / Math.SQRT2)} V　周期 ${F(1 / s.f)} s`, 17, YEL, 'center', 700);
        }
      },
      table: [['f', '转速/(r/s)', s => s.f, 1], ['B', 'B/T', s => s.B, 1], ['E', '峰值 Em/V', s => s.Em], ['T', '周期/s', s => 1 / s.f], ['x', 'nBSω /V', null, 2, r => 100 * r.B * .02 * 2 * PI * r.f]], plot: { x: 'f', y: 'E', fit: 'prop', g: 'B' }, sum: () => '电动势按正弦规律变化，峰值与转速、磁感应强度成正比。线圈每经过中性面一次，电流方向改变一次。正弦交流电有效值等于峰值除以 √2。', note: ['线圈 100 匝，面积 0.02 m²。', '家用交流电频率 50 Hz，电流方向每秒改变 100 次。'],
      quiz: [['线圈经过中性面时', ['磁通量最大，电动势为零', '磁通量为零，电动势最大'], 0, '此时磁通量变化率为零。'], ['转速加倍，电动势峰值', ['不变', '变为 2 倍', '变为 4 倍'], 1, 'Em = nBSω。']]
    },
    {
      id: 'eddy', st: '高中', ch: '电磁感应', t: '涡流与电磁阻尼', tools: '铜管、塑料管、强磁体', kind: 'scene',
      goal: '比较磁体在铜管和塑料管中下落的快慢，认识电磁阻尼。',
      why: '磁体下落时，铜管各处磁通量变化，产生环形感应电流（涡流），它的磁场阻碍磁体运动。阻力随速度增大，最终磁体几乎匀速下落。',
      steps: ['点“同时释放”，观察两管中磁体的位置。', '改变磁体强弱或管壁厚度，再释放。', '把铜管换成有竖直裂缝的铜管，比较时间。'],
      scene: {
        s: { B: 1, w: 3, cut: false, y1: 0, v1: 0, y2: 0, v2: 0, go: false, t1: 0, t2: 0 }, ctl: [rng('B', '磁体强弱', .4, 1.6, .1), rng('w', '铜管壁厚', 1, 5, .5, ' mm'), chk('cut', '铜管有竖直裂缝'), btn('go', '同时释放')], act(s) { s.y1 = s.y2 = s.v1 = s.v2 = s.t1 = s.t2 = 0; s.go = true; },
        draw(g, s, dt) {
          const H = 1, k = 14 * s.B ** 2 * s.w * (s.cut ? .12 : 1); if (s.go) for (let i = 0; i < 10; i++) { const h = dt / 10; if (s.y1 < H) { s.v1 += 9.8 * h; s.y1 += s.v1 * h; s.t1 += h; } if (s.y2 < H) { s.v2 = (s.v2 + 9.8 * h) / (1 + k * h); s.y2 += s.v2 * h; s.t2 += h; } } const Y = y => 50 + Math.min(y, 1.06) * 340;
          [[300, s.y1, '塑料管', '#9ccad333', '#9ccad3', s.t1], [620, s.y2, '铜管', '#c26a3555', COP, s.t2]].forEach(([x, y, n, f, c, t], j) => { R(g, x - 40, 60, 80, 340, 4, f, c, j ? 3 + s.w : 4); if (j && s.cut) L(g, [[x, 60], [x, 400]], '#12393f', 6); mag(g, x - 20, Y(y) - 20, 40, 60, 1, true); if (j && s.go && y < H && s.v2 > .02) for (const d of [-34, 60]) { g.beginPath(); g.ellipse(x, Y(y) + d, 38, 9, 0, 0, 2 * PI); g.strokeStyle = YEL; g.lineWidth = 3; g.stroke(); } T(g, x, 440, n, 18, INK, 'center', 700); T(g, x, 468, `${F(t, 2)} s`, 20, YEL, 'center', 700); }); T(g, 460, 230, '管长 1 m', 15, DIM, 'center'); if (s.v2) T(g, 760, 230, `v = ${F(s.v2)} m/s`, 17);
        }
      },
      table: [['B', '磁体强弱', s => s.B, 1], ['w', '壁厚/mm', s => s.w, 1], ['c', '裂缝', s => s.cut ? '有' : '无'], ['a', '塑料管/s', s => s.t1], ['b', '铜管/s', s => s.t2]], sum: () => '铜管中下落慢得多。磁体越强、管壁越厚，涡流越大，下落越慢。有裂缝时涡流回路被切断，阻尼明显减弱。', note: ['电磁炉、真空冶炼利用涡流；变压器铁芯用硅钢片叠成来减小涡流。', '电表运输时把两接线柱短接，也是利用电磁阻尼保护指针。'],
      quiz: [['磁体在铜管中下落，机械能的减少量转化为', ['电势能', '内能'], 1, '先转化为电能，再转化为铜管的内能。'], ['灵敏电流计运输时把正负接线柱用导线连起来，是利用', ['电磁阻尼', '电磁驱动'], 0, '线圈晃动时产生感应电流，阻碍晃动。']]
    },
    {
      id: 'photoelectric', st: '高中', ch: '原子物理中的电学', t: '光电效应', tools: '光电管、滤光片、微安表、可调电源', kind: 'scene',
      goal: '研究光电流与光强、频率、电压的关系，测普朗克常量。',
      why: 'Ek = hν − W₀，遏止电压满足 eUc = hν − W₀。只有入射光频率大于截止频率才能发生光电效应，与光强无关。',
      steps: ['选择不同颜色的光，看有无光电流。', '增大光强，观察饱和电流。', '加反向电压，使电流恰好为零，记录遏止电压 Uc。', '换频率再测，用 Uc-ν 图线斜率求 h。'],
      scene: {
        s: { l: 400, P: 60, U: 0, W: 2.14, e: [] }, ctl: [sel('l', '入射光', [700, '红光 700 nm'], [589, '黄光 589 nm'], [546, '绿光 546 nm'], [436, '蓝光 436 nm'], [405, '紫光 405 nm'], [365, '紫外 365 nm']), rng('P', '光强', 0, 100, 1, ' %'), rng('U', '极间电压', -3, 6, .02, ' V'), sel('W', '阴极材料', [2.14, '铯 2.14 eV'], [2.29, '钠 2.29 eV'], [3.34, '锌 3.34 eV'])], init(s) { s.l = 436; },
        draw(g, s, dt) {
          s.nu = 299.792 / s.l * 10; s.Ek = 1239.84 / s.l - s.W; const sat = s.Ek > 0 ? s.P * .4 : 0; s.I = sat * (s.Ek > 0 ? clamp((s.U + s.Ek) / (s.Ek + 1.2), 0, 1) ** .8 : 0); const col = { 700: '#ff4a3a', 589: '#ffd23f', 546: '#5ee06a', 436: '#5a8cff', 405: '#a466ff', 365: '#c9a6ff' }[s.l]; g.globalAlpha = .12 + s.P / 180; g.fillStyle = col; g.beginPath(); g.moveTo(120, 20); g.lineTo(180, 20); g.lineTo(275, 210); g.lineTo(265, 130); g.fill(); g.globalAlpha = 1; R(g, 90, 4, 110, 26, 6, '#3a3f42'); T(g, 145, 22, s.l + ' nm', 14, '#fff', 'center', 700);
          R(g, 220, 90, 380, 170, 85, '#9fd3df1c', '#9ccad3', 3); g.beginPath(); g.arc(320, 175, 60, 2.2, 4.1); g.strokeStyle = '#c3cdcf'; g.lineWidth = 9; g.stroke(); R(g, 520, 130, 8, 90, 3, '#c3cdcf'); T(g, 250, 285, '阴极 K', 14, DIM, 'center'); T(g, 530, 285, '阳极 A', 14, DIM, 'center'); if (s.Ek > 0 && Math.random() < s.P / 100 * .6 && s.e.length < 60) s.e.push([268, 150 + Math.random() * 50, Math.sqrt(s.Ek * Math.random()) * 130]); s.e = s.e.filter(q => { q[2] += s.U * 60 * dt; q[0] += q[2] * dt; if (q[0] > 260 && q[0] < 522) { C(g, q[0], q[1], 4, BLU); return true; } });
          L(g, [[235, 175], [180, 175], [180, 420], [330, 420]], '#7c898c', 2.5); L(g, [[528, 175], [650, 175], [650, 420], [430, 420]], '#7c898c', 2.5); R(g, 330, 395, 100, 50, 6, '#2c3537', '#000'); T(g, 380, 426, F(s.U) + ' V', 18, '#7fe3c3', 'center', 700); R(g, 600, 300, 100, 46, 6, '#101719', '#667'); T(g, 650, 330, F(s.I, 1) + ' μA', 18, '#7fe3c3', 'center', 700);
          const o = graph(g, 710, 60, 235, 200, 'U', 'I'); const X = u => 790 + u * 24; L(g, [[790, 64], [790, 256]], DIM, 1); const q = []; for (let u = -3; u <= 6; u += .1) q.push([X(u), o - (s.Ek > 0 ? sat * clamp((u + s.Ek) / (s.Ek + 1.2), 0, 1) ** .8 : 0) * 3.6]); L(g, q, col, 3); C(g, X(s.U), o - s.I * 3.6, 6, YEL); T(g, 825, 300, s.Ek > 0 ? `最大初动能 ${F(s.Ek)} eV` : '频率低于截止频率', 16, s.Ek > 0 ? INK : RED, 'center', 700); T(g, 480, 482, s.Ek > 0 ? s.I < .05 ? '光电流为零' : '有光电流' : '无论光多强都没有光电流', 17, YEL, 'center', 700);
        }
      },
      table: [['v', 'ν/10¹⁴ Hz', s => s.nu], ['P', '光强/%', s => s.P, 0], ['U', '电压/V', s => s.U], ['I', '光电流/μA', s => s.I, 1], ['c', '遏止电压/V（I≈0 时有效）', null, 2, r => r.I < .15 && r.U < 0 ? -r.U : NaN]], plot: { x: 'v', y: 'c', fit: 'line' }, sum: r => { const z = r.filter(x => isFinite(x.c)), f = fit(z, 'v', 'c'); return f ? `Uc-ν 图线斜率为 ${F(f.k, 3)} ×10⁻¹⁴ V·s，乘以元电荷得 h = ${F(f.k * 16.02, 2)} ×10⁻³⁴ J·s，公认值是 6.63×10⁻³⁴ J·s。` : '用至少两种不同频率的光，调到电流刚好为零时记录，就能求出 h。'; }, note: ['饱和电流与光强成正比，遏止电压只与频率有关。'],
      quiz: [['用红光照射某金属没有光电子，改用更强的红光', ['会产生光电子', '仍不产生光电子'], 1, '能否发生只取决于频率。'], ['只增大入射光强度，遏止电压', ['增大', '不变'], 1, '最大初动能只与频率有关。']]
    }
  );
})();
