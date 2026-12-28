/* 实验台：拖器材、接导线、拨开关、调旋钮。物理量全部来自 Sim */
(function () {
  const { Sim, DEFS, util } = Lab, { txt, f1 } = util;
  const NS = 'http://www.w3.org/2000/svg', COL = ['#e5554a', '#f2c14e', '#62b3ee', '#eef3f2', '#6fcf86'];
  const mk = (t, a = {}, p) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* 属性表单，实验台和情景实验共用 */
  function field(f, v, id) {
    const n = `f-${id}-${f.k}`, show = x => f.pct ? Math.round(x * 100) + ' %' : x + (f.u || '');
    if (f.t === 'r') return `<label class="fld" for="${n}"><span>${f.l}</span><output>${show(v)}</output><input type="range" id="${n}" data-k="${f.k}" min="${f.min}" max="${f.max}" step="${f.st}" value="${v}"></label>`;
    if (f.t === 'n') return `<label class="fld" for="${n}"><span>${f.l}（${f.u}）</span><input type="number" id="${n}" data-k="${f.k}" min="${f.min}" max="${f.max}" step="${f.st}" value="${v}"></label>`;
    if (f.t === 'v') return `<div class="fld num"><label for="${n}">${f.l}</label><input type="text" inputmode="decimal" autocomplete="off" id="${n}" data-k="${f.k}" value="${v}"><select data-pre="${f.k}" aria-label="常用值"><option value="">常用值</option>${f.o.map(([a, b]) => `<option value="${a}">${b}</option>`).join('')}</select></div>`;
    if (f.t === 'b') return `<label class="fld chk" for="${n}"><input type="checkbox" id="${n}" data-k="${f.k}" ${v ? 'checked' : ''}><span>${f.l}</span></label>`;
    return `<label class="fld" for="${n}"><span>${f.l}</span><select id="${n}" data-k="${f.k}">${f.o.map(([a, b]) => `<option value="${esc(a)}" ${String(a) === String(v) ? 'selected' : ''}>${b}</option>`).join('')}</select></label>`;
  }
  /* 数值框支持 4.7k、2M 这类写法；无效输入返回 undefined，保留原值 */
  const parseVal = s => { const m = /^\s*(\d*\.?\d+)\s*(k|千|M|兆)?/i.exec(String(s).replace(/[。，,]/g, '.')); return m ? +m[1] * (m[2] ? /k|千/i.test(m[2]) ? 1e3 : 1e6 : 1) : NaN; };
  function readField(f, el) { if (f.t === 'v') { const x = parseVal(el.value); return x > 0 ? Math.max(f.min, Math.min(f.max, x)) : undefined; } return f.t === 'b' ? el.checked : f.t === 's' ? f.o.find(o => String(o[0]) === el.value)[0] : Math.max(f.min, Math.min(f.max, +el.value || 0)); }
  const showVal = (f, v) => f.pct ? Math.round(v * 100) + ' %' : v + (f.u || '');

  class Bench {
    constructor(host, o = {}) {
      this.o = o; this.W = o.W || 1200; this.H = o.H || 640; this.sim = new Sim(); this.sel = null; this.undo = []; this.nodes = new Map(); this.hint = !!o.hint; this.flow = false;
      host.innerHTML = `<div class="bench"><div class="bar">${o.bar || ''}<span class="grow"></span>
        <button data-b="undo">撤销</button><button data-b="del">删除选中</button>
        <button data-b="flow" aria-pressed="false">电流方向</button><button data-b="hint" aria-pressed="${this.hint}">读数提示</button><button data-b="add" aria-expanded="false">添加器材</button></div>
        <div class="shelf" hidden></div>
        <div class="board"><svg viewBox="0 0 ${this.W} ${this.H}" tabindex="0" role="application" aria-label="电学实验台"><g class="gp"></g><g class="gw"></g><g class="gf"></g><g class="gt"></g><path class="ghost"/></svg></div>
        <div class="msg" role="status"></div><div class="insp"></div></div>`;
      this.el = host.firstChild; const $ = s => this.el.querySelector(s);
      this.svg = $('svg'); this.gp = $('.gp'); this.gw = $('.gw'); this.gf = $('.gf'); this.gt = $('.gt'); this.ghost = $('.ghost'); this.msg = $('.msg'); this.insp = $('.insp'); this.shelf = $('.shelf');
      this.el.addEventListener('click', e => { const b = e.target.closest('[data-b]'); if (b) this.cmd(b.dataset.b, b); const a = e.target.closest('[data-new]'); if (a) this.addNew(a.dataset.new); });
      this.svg.addEventListener('pointerdown', e => this.down(e)); this.svg.addEventListener('pointermove', e => this.move(e)); this.svg.addEventListener('pointerup', e => this.up(e)); this.svg.addEventListener('pointercancel', () => { this.d = null; });
      this.svg.addEventListener('keydown', e => this.key(e));
      this.insp.addEventListener('input', e => this.edit(e)); this.insp.addEventListener('change', e => this.edit(e, 1));
      if (o.load) this.load(o.load);
      this.last = 0; this.run = t => { if (this.dead) return; const dt = this.last ? (t - this.last) / 1000 : .016; this.last = t; if (dt > 0) { let h = Math.min(dt, .3); const n = Math.ceil(h / .05); for (let i = 0; i < n; i++) this.sim.advance(h / n); this.paint(Math.min(dt, .1)); if (o.tick) o.tick(this.sim); } requestAnimationFrame(this.run); }; requestAnimationFrame(this.run);
    }
    destroy() { this.dead = true; }

    /* ---- 载入与保存 ---- */
    load(c, wired = true) {
      this.sim = new Sim(); this.sim.speed = c.speed || 1;
      for (const [t, id, x, y, p] of c.parts) this.sim.add(t, id, x, y, p);
      if (wired) (c.wires || []).forEach((w, i) => this.link(...w.split(' ')));
      this.sel = null; this.rebuild(); this.inspect();
    }
    link(a, b, c) {
      const red = t => { const q = this.sim.get(t.split('.')[0]); const d = q && q.d.terms.find(k => k[0] === t.split('.')[1]); if (!d) throw new Error('没有接线柱 ' + t); return d[5]; };
      const x = red(a), y = red(b), n = this.sim.wires.length;
      return this.sim.wire(a, b, c || (x === util.RED || y === util.RED ? COL[0] : x === util.BLU || y === util.BLU ? COL[2] : COL[[1, 4, 3, 2][n % 4]]));
    }
    snap() { return JSON.stringify({ p: this.sim.parts.map(q => [q.type, q.id, q.x, q.y, q.p]), w: this.sim.wires.map(w => [w.a, w.b, w.c]), v: this.sim.speed }); }
    push() { this.undo.push(this.snap()); if (this.undo.length > 60) this.undo.shift(); }
    restore(j) { const d = JSON.parse(j); this.sim = new Sim(); this.sim.speed = d.v || 1; for (const [t, i, x, y, p] of d.p) this.sim.add(t, i, x, y, p); for (const [a, b, c] of d.w) this.sim.wire(a, b, c); this.sel = null; this.rebuild(); this.inspect(); }
    cmd(k, b) {
      if (k === 'undo') { if (this.undo.length) this.restore(this.undo.pop()); }
      else if (k === 'del') this.del();
      else if (k === 'add') { this.shelf.hidden = !this.shelf.hidden; b.setAttribute('aria-expanded', !this.shelf.hidden); if (!this.shelf.hidden) this.fillShelf(); }
      else if (['hint', 'flow'].includes(k)) { this[k] = !this[k]; b.setAttribute('aria-pressed', this[k]); this.rebuild(); }
    }
    fillShelf() {
      const g = {}; for (const t in DEFS) (g[DEFS[t].cat] = g[DEFS[t].cat] || []).push(t);
      this.shelf.innerHTML = Object.keys(g).map(c => `<div><b>${c}</b>${g[c].map(t => `<button data-new="${t}">${DEFS[t].name}</button>`).join('')}</div>`).join('');
    }
    addNew(t) {
      this.push(); let n = 1; while (this.sim.get(t + n)) n++;
      const d = DEFS[t]; let x = 40, y = 40, hit = 1;
      for (y = 40; y < this.H - d.h && hit; y += 40) for (x = 40; x < this.W - d.w; x += 40) { hit = this.sim.parts.some(q => x < q.x + q.d.w + 14 && x + d.w + 14 > q.x && y < q.y + q.d.h + 14 && y + d.h + 14 > q.y); if (!hit) { y -= 40; break; } }
      const q = this.sim.add(t, t + n, x, Math.max(20, y)); this.sel = { q }; this.rebuild(); this.inspect();
    }
    del() { if (!this.sel) return; this.push(); if (this.sel.w) this.sim.unwire(this.sel.w); else this.sim.remove(this.sel.q.id); this.sel = null; this.rebuild(); this.inspect(); }
    clearWires() { this.push(); this.sim.wires = []; this.sim.idx = null; this.rebuild(); }

    /* ---- 绘制 ---- */
    rebuild() {
      this.gp.innerHTML = this.gt.innerHTML = ''; this.nodes.clear();
      for (const q of this.sim.parts) {
        const g = mk('g', { class: 'part', 'data-id': q.id }, this.gp);
        const n = { g, s: mk('g', {}, g), l: mk('g', {}, g), t: mk('g', { 'data-id': q.id }, this.gt), sk: null, lk: null };
        n.t.innerHTML = q.d.terms.map(t => `<g class="term" data-t="${q.id}.${t[0]}" transform="translate(${t[1]} ${t[2]})"><circle r="15" fill="transparent"/><circle r="8" fill="#0006" cy="2"/><circle r="8" fill="${t[5]}"/><circle r="4.2" fill="#fff" opacity=".38"/><circle r="8" fill="none" stroke="#0007"/></g>${t[6] ? txt(t[1] + (t[3] && q.d.w > 200 ? -t[3] * 24 : 0), t[2] + (t[4] < 0 || /^(am|vm|galv|head)$/.test(q.type) ? -13 : t[3] && q.d.w > 200 ? 5 : t[3] ? -13 : 21), t[6], 11.5, '#fff', 'font-weight="700" pointer-events="none" class="tl"') : ''}`).join('');
        this.nodes.set(q.id, n);
      }
      this.place(); this.paint(0);
    }
    place() { for (const q of this.sim.parts) { const n = this.nodes.get(q.id), t = `translate(${q.x} ${q.y})`; n.g.setAttribute('transform', t); n.t.setAttribute('transform', t); n.g.classList.toggle('sel', !!(this.sel && this.sel.q === q)); } this.drawWires(); }
    pos(t) { const [i, k] = t.split('.'), q = this.sim.get(i), d = q.d.terms.find(z => z[0] === k); return [q.x + d[1], q.y + d[2], d[3], d[4]]; }
    /* 实物导线：先试直接连，如果压到表盘或器材，就从旁边绕过去 */
    path(a, b, i) {
      const k = Math.max(24, Math.min(95, Math.hypot(a[0] - b[0], a[1] - b[1]) * .38)) + i % 4 * 5, P = [];
      const obs = this.sim.parts.map(q => /^(am|vm|galv|head|mm|dmm|sensor|scope|kwh|psu)$/.test(q.type) ? [q.x + 4, q.y + 4, q.x + q.d.w - 4, q.y + q.d.h - (q.type === 'mm' ? 34 : 40), 9] : [q.x + 10, q.y + 8, q.x + q.d.w - 10, q.y + q.d.h - 8, 3.4]);
      const cub = (p, c1, c2, q) => { const o = []; for (let t = 1; t <= 14; t++) { const u = t / 14, v = 1 - u; o.push([v * v * v * p[0] + 3 * v * v * u * c1[0] + 3 * v * u * u * c2[0] + u * u * u * q[0], v * v * v * p[1] + 3 * v * v * u * c1[1] + 3 * v * u * u * c2[1] + u * u * u * q[1]]); } return o; };
      const mk2 = via => {
        const n = via.length, pts = [a, ...via, b]; let d = `M${a[0]} ${a[1]}`, s = 0, len = 0, last = a, pd = null; const hit = new Set();
        const tan = j => { if (j === 0) return [a[2] * k, a[3] * k]; if (j === n + 1) return [-b[2] * k, -b[3] * k]; const u = pts[j + 1][0] - pts[j - 1][0], v = pts[j + 1][1] - pts[j - 1][1], L = Math.hypot(u, v) || 1, m = Math.min(80, .4 * Math.hypot(pts[j + 1][0] - pts[j][0], pts[j + 1][1] - pts[j][1]), .4 * Math.hypot(pts[j - 1][0] - pts[j][0], pts[j - 1][1] - pts[j][1]) + 14); return [u / L * m, v / L * m]; };
        for (let j = 0; j <= n; j++) { const p = pts[j], q = pts[j + 1], t1 = tan(j), t2 = tan(j + 1), c1 = [p[0] + t1[0], p[1] + t1[1]], c2 = [q[0] - t2[0], q[1] - t2[1]]; d += `C${c1.map(z => z.toFixed(1)).join(' ')} ${c2.map(z => z.toFixed(1)).join(' ')} ${q[0].toFixed(1)} ${q[1].toFixed(1)}`; for (const z of cub(p, c1, c2, q)) { const ex = z[0] - last[0], ey = z[1] - last[1], el = Math.hypot(ex, ey) || 1; if (pd && (ex * pd[0] + ey * pd[1]) / el < .55) s += 7; pd = [ex / el, ey / el]; len += el; last = z; const nr = Math.min(Math.hypot(z[0] - a[0], z[1] - a[1]), Math.hypot(z[0] - b[0], z[1] - b[1])) < 46; obs.forEach((o, m) => { if (!(nr && o[4] < 9) && z[0] > o[0] && z[0] < o[2] && z[1] > o[1] && z[1] < o[3]) { s += o[4]; hit.add(m); } }); if (z[0] < 4 || z[0] > this.W - 4 || z[1] < 4 || z[1] > this.H - 4) s += 6; } }
        return { d, s: s + len * .012 + n * 5, hit };
      };
      let best = mk2([]); if (best.hit.size) {
        const sides = m => { const o = obs[m], y = (o[1] + o[3]) / 2, e = 20 + i % 3 * 7; return [[o[0] - e, y], [o[2] + e, y]]; };
        const own = [a, b].map(t => this.sim.parts.findIndex(q => t[0] >= q.x && t[0] <= q.x + q.d.w && t[1] >= q.y && t[1] <= q.y + q.d.h)).filter(m => m >= 0), cand = [...new Set([...best.hit, ...own])];
        for (const m of cand) for (const v of sides(m)) { const c = mk2([v]); if (c.s < best.s) best = c; for (const m2 of new Set([...c.hit, ...own])) if (m2 !== m) for (const v2 of sides(m2)) for (const vv of [[v, v2], [v2, v]]) { const c2 = mk2(vv); if (c2.s < best.s) best = c2; } }
      }
      return best.d;
    }
    /* 自动电路图的直角走线：列出若干候选路线，选穿过器材最少、与其他导线重叠最少、最短的一条 */
    route(a, b) {
      const o = 16, A = [a[0] + a[2] * o, a[1] + a[3] * o], B = [b[0] + b[2] * o, b[1] + b[3] * o], box = this.sim.parts.map(q => [q.x + 6, q.y + 4, q.x + q.d.w - 6, q.y + q.d.h - 8]), segs = this.segs;
      const xs = new Set([A[0], B[0], (A[0] + B[0]) / 2, 14, this.W - 14]), ys = new Set([A[1], B[1], (A[1] + B[1]) / 2, 14, this.H - 12]);
      for (const r of box) { xs.add(r[0] - 22); xs.add(r[2] + 22); ys.add(r[1] - 20); ys.add(r[3] + 24); ys.add(r[3] + 38); }
      const C = [[A, [B[0], A[1]], B], [A, [A[0], B[1]], B]];
      for (const x of xs) C.push([A, [x, A[1]], [x, B[1]], B]); for (const y of ys) C.push([A, [A[0], y], [B[0], y], B]);
      for (const x of xs) for (const y of ys) { C.push([A, [x, A[1]], [x, y], [B[0], y], B]); C.push([A, [A[0], y], [x, y], [x, B[1]], B]); }
      let best = null, bs = Infinity;
      for (const c of C) {
        const p = [[a[0], a[1]], ...c, [b[0], b[1]]]; let s = 0, dx0 = a[2], dy0 = a[3];
        for (let i = 1; i < p.length && s < bs; i++) {
          const [x1, y1] = p[i - 1], [x2, y2] = p[i], L = Math.abs(x2 - x1) + Math.abs(y2 - y1); if (L < .5) continue; const h = y1 === y2, ux = Math.sign(x2 - x1), uy = Math.sign(y2 - y1);
          if (ux === -dx0 && uy === -dy0) s += 900; else if (ux !== dx0 || uy !== dy0) s += 26; dx0 = ux; dy0 = uy; s += L;
          const l = Math.min(x1, x2), r = Math.max(x1, x2), t = Math.min(y1, y2), m = Math.max(y1, y2); if (l < 4 || t < 4 || r > this.W - 4 || m > this.H - 4) s += 500;
          if (i > 1 && i < p.length - 1) for (const k of box) if (l < k[2] && r > k[0] && t < k[3] && m > k[1]) s += 700;
          for (const g of segs) { if (h === g.h) { if (h ? Math.abs(y1 - g.t) < 7 && l < g.r - 3 && r > g.l + 3 : Math.abs(x1 - g.l) < 7 && t < g.m - 3 && m > g.t + 3) s += 260; } else if (h ? g.l > l && g.l < r && g.t < y1 && g.m > y1 : x1 > g.l && x1 < g.r && g.t > t && g.t < m) s += 34; }
        }
        if (s < bs) { bs = s; best = p; }
      }
      for (let i = 1; i < best.length; i++) { const [x1, y1] = best[i - 1], [x2, y2] = best[i]; if (Math.abs(x1 - x2) + Math.abs(y1 - y2) > .5) segs.push({ h: y1 === y2, l: Math.min(x1, x2), r: Math.max(x1, x2), t: Math.min(y1, y2), m: Math.max(y1, y2) }); }
      return 'M' + best.map(q => q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('L');
    }
    /* 按当前接线自动画出的电路图，元件位置与实验台一致 */
    autoSvg() {
      const k = JSON.stringify([this.sim.parts.map(q => [q.id, q.x, q.y]), this.sim.wires.map(w => [w.a, w.b])]);
      if (k !== this.ak) { this.ak = k; this.segs = []; this.aw = this.sim.wires.map(w => `<path class="k" d="${this.route(this.pos(w.a), this.pos(w.b))}"/>`).join(''); }
      const on = new Set(this.sim.wires.flatMap(w => [w.a.split('.')[0], w.b.split('.')[0]])), P = on.size ? this.sim.parts.filter(q => on.has(q.id)) : this.sim.parts; if (!P.length) return '';
      const x0 = Math.min(...P.map(q => q.x), ...this.segs.map(g => g.l)) - 16, y0 = Math.min(...P.map(q => q.y), ...this.segs.map(g => g.t)) - 24, x1 = Math.max(...P.map(q => q.x + q.d.w), ...this.segs.map(g => g.r)) + 16, y1 = Math.max(...P.map(q => q.y + q.d.h), ...this.segs.map(g => g.m)) + 16;
      const used = {}; this.sim.wires.forEach(w => { used[w.a] = (used[w.a] || 0) + 1; used[w.b] = (used[w.b] || 0) + 1; });
      return `<svg viewBox="${x0} ${y0} ${x1 - x0} ${y1 - y0}" role="img" aria-label="按当前接线生成的电路图">${this.aw}${P.map(q => `<g class="ds${this.sel && this.sel.q === q ? ' on' : ''}" data-p="${q.id}" transform="translate(${q.x} ${q.y})"><title>${q.d.name}</title><rect class="hitbox" width="${q.d.w}" height="${q.d.h}" rx="8"/>${q.d.sym(q).replace(/ data-(act|drag)="[^"]*"/g, '')}${q.d.terms.map(t => used[q.id + '.' + t[0]] ? `<circle class="dot" cx="${t[1]}" cy="${t[2]}" r="${used[q.id + '.' + t[0]] > 1 ? 4.5 : 2.5}"/>` : '').join('')}</g>`).join('')}</svg>`.replace(/#eef4f2/g, 'currentColor').replace(/#12393f/g, 'var(--bg)');
    }
    drawWires() {
      let s = '', f = '';
      this.sim.wires.forEach((w, i) => { const d = this.path(this.pos(w.a), this.pos(w.b), i), on = this.sel && this.sel.w === w; s += `<g data-w="${i}" class="wire ${on ? 'on' : ''}"><path d="${d}" stroke="transparent" stroke-width="18"/><path d="${d}" stroke="#0007" stroke-width="6" transform="translate(1.5 3)"/><path d="${d}" stroke="${w.c}" stroke-width="4.6"/></g>`; f += `<path d="${d}"/>`; });
      this.gw.innerHTML = s; this.gf.innerHTML = this.flow ? f : ''; this.fo = this.sim.wires.map((_, i) => (this.fo || [])[i] || 0);
    }
    paint(dt) {
      for (const q of this.sim.parts) {
        const n = this.nodes.get(q.id); if (!n) continue;
        const k = JSON.stringify(q.p);
        if (k !== n.sk) { n.sk = k; n.s.innerHTML = q.d.draw(q); if (this.sel && this.sel.q === q) this.syncInsp(); }
        let l = q.d.live ? q.d.live(q) : '';
        if (this.hint && q.d.info && !q.p.secret) { const t = q.d.info(q); if (t) { const w = [...t].reduce((s, c) => s + (c.charCodeAt(0) > 255 ? 13 : 7.4), 14); l += `<g pointer-events="none" transform="translate(${q.d.w / 2} -14)"><rect x="${-w / 2}" y="-13" width="${w}" height="19" rx="9" fill="#ffe9a6"/>${txt(0, 1, t, 12.5, '#3a2a00', 'font-weight="700"')}</g>`; } }
        if (l !== n.lk) { n.lk = l; n.l.innerHTML = l; }
      }
      if (this.flow && this.gf.children.length) {
        const ac = this.sim.parts.some(q => q.d.ac && q.d.ac(q)), c = ac ? [] : this.sim.wireCurrents();
        [...this.gf.children].forEach((p, i) => { const x = c[i] || 0, m = Math.abs(x); if (m < 1e-6) { p.style.opacity = 0; return; } this.fo[i] -= Math.sign(x) * Math.min(130, 90 * Math.pow(m, .35)) * dt; p.style.opacity = 1; p.setAttribute('stroke-dashoffset', this.fo[i].toFixed(1)); });
      }
      const w = this.sim.warns(), t = w.length ? w.map(x => (x.q.p.label ? x.q.p.label + '：' : '') + x.w).join('；') : ''; if (t !== this.mt) { this.mt = t; this.msg.textContent = t; this.msg.classList.toggle('bad', !!t); }
      if (this.big && this.sel && this.sel.q) { const q = this.sel.q, l = q.d.live(q); if (l !== this.bk) { this.bk = l; this.big.innerHTML = l; } }
    }

    /* ---- 指针操作 ---- */
    pt(e) { const r = this.svg.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * this.W, (e.clientY - r.top) / r.height * this.H]; }
    down(e) {
      if (e.button) return; const [x, y] = this.pt(e), t = e.target.closest('.term'), pg = e.target.closest('.part'), w = e.target.closest('.wire'); this.svg.focus({ preventScroll: true });
      if (t) { e.preventDefault(); if (this.from && this.from !== t.dataset.t) { this.join(this.from, t.dataset.t); this.from = null; this.d = null; return; } this.from = t.dataset.t; this.d = { m: 'wire', x, y }; this.svg.setPointerCapture(e.pointerId); return; }
      this.from = null; this.ghost.removeAttribute('d');
      if (pg) {
        e.preventDefault(); const q = this.sim.get(pg.dataset.id), c = e.target.closest('[data-drag]'), a = e.target.closest('[data-act]');
        const was = this.sel && this.sel.q === q; this.sel = { q }; this.d = { m: c ? 'ctl' : 'move', q, k: c && c.dataset.drag, a: a && a.dataset.act, x, y, ox: q.x, oy: q.y, before: this.snap() };
        this.svg.setPointerCapture(e.pointerId); this.place(); if (!was) this.inspect();
      } else if (w) { this.sel = { w: this.sim.wires[+w.dataset.w] }; this.place(); this.inspect(); }
      else if (this.sel) { this.sel = null; this.place(); this.inspect(); }
    }
    move(e) {
      const [x, y] = this.pt(e);
      if (this.from) { const a = this.pos(this.from); this.ghost.setAttribute('d', `M${a[0]} ${a[1]}L${x} ${y}`); }
      const d = this.d; if (!d || d.m === 'wire') { if (d && Math.hypot(x - d.x, y - d.y) > 12) d.moved = 1; return; }
      const dx = x - d.x, dy = y - d.y; if (!d.moved && Math.hypot(dx, dy) < 5) return; d.moved = 1;
      if (d.m === 'ctl') { d.dx = dx; d.dy = dy; d.q.d.drag(d.q, x - d.q.x, y - d.q.y, d.k, d); this.syncInsp(); }
      else { d.q.x = Math.round(Math.max(-10, Math.min(this.W - d.q.d.w + 10, d.ox + dx)) / 5) * 5; d.q.y = Math.round(Math.max(0, Math.min(this.H - d.q.d.h, d.oy + dy)) / 5) * 5; this.place(); }
    }
    up(e) {
      const d = this.d; this.d = null; if (!d) return;
      if (d.m === 'wire') { if (d.moved) { const r = document.elementFromPoint(e.clientX, e.clientY), t = r && r.closest && r.closest('.term'); if (t && t.dataset.t !== this.from && this.svg.contains(t)) this.join(this.from, t.dataset.t); this.from = null; this.ghost.removeAttribute('d'); } return; }
      if (d.moved) { this.undo.push(d.before); return; }
      if (d.a) { this.undo.push(d.before); d.q.d.act(d.q, d.a); this.sim.idx = null; this.syncInsp(); }
    }
    join(a, b) { this.push(); this.link(a, b); this.ghost.removeAttribute('d'); this.sim.idx = null; this.drawWires(); }
    key(e) {
      if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); this.del(); }
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); this.cmd('undo'); }
      else if (e.key === 'Escape') { this.from = null; this.ghost.removeAttribute('d'); }
      else if (this.sel && this.sel.q) { const q = this.sel.q, m = { ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, -5], ArrowDown: [0, 5] }[e.key]; if (m) { e.preventDefault(); q.x += m[0]; q.y += m[1]; this.place(); } else if (e.key === ' ' && q.d.act && ['sw', 'spdt', 'appl', 'rcd', 'pen'].includes(q.type)) { e.preventDefault(); q.d.act(q, 't'); this.syncInsp(); } }
    }

    /* ---- 属性面板 ---- */
    inspect() {
      const s = this.sel; this.big = null; this.bk = null;
      if (!s) { this.insp.innerHTML = `<p class="tip">从一个接线柱拖到另一个接线柱就能连导线，也可以先后点两个接线柱。点选器材可以调节参数，点选电表会显示放大的表盘，点导线后按“删除选中”。</p>`; return; }
      if (s.w) { this.insp.innerHTML = `<p class="tip">已选中一根导线。</p>`; return; }
      const q = s.q, d = q.d, f = d.f.filter(z => !(z.secret && q.p.secret)), m = d.cat === '电表' && d.live;
      this.insp.innerHTML = (m ? `<svg class="big" viewBox="-4 -4 ${d.w + 10} ${d.h + 12}">${d.draw(q)}<g></g></svg>` : '') + `<div><h4>${d.name}${q.p.label ? '　' + esc(q.p.label) : ''}</h4><p>${d.use}</p>${d.care ? `<p class="care">${d.care}</p>` : ''}</div><div class="flds">${f.map(z => field(z, q.p[z.k], q.id)).join('')}${q.p.secret ? '<p class="tip">这个器材的部分参数未知，需要通过实验测出来。</p>' : ''}</div>`;
      if (m) { this.big = this.insp.querySelector('.big g'); }
    }
    syncInsp() {
      const q = this.sel && this.sel.q; if (!q) return;
      if (this.big) { const s = this.insp.querySelector('.big'); const k = JSON.stringify(q.p); if (s.dataset.k !== k) { s.dataset.k = k; s.innerHTML = q.d.draw(q) + '<g></g>'; this.big = s.querySelector(':scope > g:last-child'); this.bk = null; } }
      for (const z of q.d.f) { const i = this.insp.querySelector(`[data-k="${z.k}"]`); if (!i || i === document.activeElement && (z.t === 'n' || z.t === 'v')) continue; const v = q.p[z.k]; if (z.t === 'b') i.checked = v; else i.value = v; const o = i.parentNode.querySelector('output'); if (o) o.textContent = showVal(z, z.pct ? v : +(+v).toFixed(3)); }
    }
    edit(e, done) {
      if (e.target.dataset.pre) { if (!done || !e.target.value) return; const i = this.insp.querySelector(`[data-k="${e.target.dataset.pre}"]`); i.value = e.target.value; e.target.value = ''; return this.edit({ target: i }, 1); }
      const q = this.sel && this.sel.q, k = e.target.dataset.k; if (!q || !k) return; const z = q.d.f.find(t => t.k === k);
      if (!this.ed) { this.push(); this.ed = 1; } if (done) this.ed = 0;
      const nv = readField(z, e.target); if (nv !== undefined) q.p[k] = nv; if (z.t === 'v') { e.target.toggleAttribute('aria-invalid', nv === undefined); if (done) { e.target.value = q.p[k]; e.target.removeAttribute('aria-invalid'); } }
      const o = e.target.parentNode.querySelector('output'); if (o) o.textContent = showVal(z, q.p[k]);
      if (q.type === 'sensor' && done) q.d.act(q); this.sim.idx = null;
    }
  }

  /* ---- 情景实验：画布 + 控件 ---- */
  class Scene {
    constructor(host, d, o = {}) {
      this.d = d; const s = this.s = Object.assign({}, d.s, { t: 0 }); if (d.init) d.init(s);
      this.W = 960; this.H = d.h || 500; const ctl = typeof d.ctl === 'function' ? d.ctl(s) : d.ctl || [];
      host.innerHTML = `<div class="bench"><div class="bar">${o.bar || ''}</div><div class="board"><canvas tabindex="0" style="aspect-ratio:${this.W}/${this.H}" aria-label="${esc(d.alt || '实验情景')}"></canvas></div><div class="msg" role="status"></div><div class="insp"><div class="flds wide">${ctl.map(c => c.t === 'a' ? `<button data-a="${c.k}">${c.l}</button>` : field(c, s[c.k], 'sc')).join('')}</div></div></div>`;
      this.el = host.firstChild; const cv = this.cv = this.el.querySelector('canvas'), g = this.g = cv.getContext('2d'), m = this.el.querySelector('.msg');
      const inp = e => { const c = ctl.find(z => z.k === e.target.dataset.k); if (!c) return; s[c.k] = readField(c, e.target); const u = e.target.parentNode.querySelector('output'); if (u) u.textContent = showVal(c, s[c.k]); if (d.change) d.change(s, c.k); };
      this.el.addEventListener('input', inp); this.el.addEventListener('change', inp);
      this.el.addEventListener('click', e => { const a = e.target.closest('[data-a]'); if (a) { d.act(s, a.dataset.a); this.sync(ctl); } });
      const pt = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * this.W, (e.clientY - r.top) / r.height * this.H]; };
      if (d.drag) { cv.style.touchAction = 'none'; cv.style.cursor = 'grab'; cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); this.on = 1; d.drag(s, ...pt(e), 0); this.sync(ctl); }); cv.addEventListener('pointermove', e => { if (this.on) { d.drag(s, ...pt(e), 1); this.sync(ctl); } }); const off = () => { if (this.on) { this.on = 0; d.drag(s, 0, 0, 2); } }; cv.addEventListener('pointerup', off); cv.addEventListener('pointercancel', off); }
      this.last = 0; this.run = t => {
        if (this.dead) return; const dt = this.last ? Math.min(.05, (t - this.last) / 1000) : .016; this.last = t; s.t += dt;
        const w = cv.clientWidth, r = Math.min(2, devicePixelRatio || 1), k = w * r / this.W; if (cv.width !== Math.round(w * r)) { cv.width = Math.round(w * r); cv.height = Math.round(this.H * k); }
        g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, this.W, this.H); g.globalAlpha = 1; g.lineCap = 'round'; g.lineJoin = 'round'; g.setLineDash([]);
        d.draw(g, s, dt); const x = s.msg || ''; if (m.textContent !== x) m.textContent = x; if (o.tick) o.tick(s); requestAnimationFrame(this.run);
      }; requestAnimationFrame(this.run);
    }
    sync(ctl) { for (const c of ctl) if (c.t !== 'a') { const i = this.el.querySelector(`[data-k="${c.k}"]`); if (c.t === 'b') i.checked = this.s[c.k]; else i.value = this.s[c.k]; const o = i.parentNode.querySelector('output'); if (o) o.textContent = showVal(c, +(+this.s[c.k]).toFixed(3)); } }
    destroy() { this.dead = true; }
  }
  Object.assign(Lab, { Bench, Scene, esc, field, readField });
})();
