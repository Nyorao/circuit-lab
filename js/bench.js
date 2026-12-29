/* 实验台：拖器材、接导线、拨开关、调旋钮。物理量全部来自 Sim */
(function () {
  const { Sim, DEFS, util } = Lab, { txt, f1 } = util;
  const NS = 'http://www.w3.org/2000/svg', COL = ['#d8433a', '#e0a21b', '#3f8fd2', '#565d60', '#3fa45c'];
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

  /* 工具栏图标，18×18 线条 */
  const ICON = { undo: 'M4 7h7a4 4 0 0 1 0 8H6M4 7l3-3M4 7l3 3', del: 'M4 5h10M7 5V3h4v2M5.500 5l.7 10h5.600l.7-10M8 8v4M10 8v4', flow: 'M2 9h12M10 5l4 4-4 4', hint: 'M3 4h12v8H9l-3 3v-3H3zM6 7h6M6 9.500h4', add: 'M9 3v12M3 9h12', self: 'M2 12c4 0 2-7 7-7M12 3h3M12 7h3M12 2v6M9 5h3', chk: 'M3 9l4 4 8-9', re: 'M14 9a5 5 0 1 1-1.500-3.600M14 3v3h-3', rec: 'M3 3h12v12H3zM3 7h12M8 7v8', full: 'M3 7V3h4M11 3h4v4M15 11v4h-4M7 15H3v-4', exit: 'M7 3v4H3M15 7h-4V3M11 15v-4h4M3 11h4v4', out: 'M4 9h10', in: 'M9 4v10M4 9h10', menu: 'M3 5h12M3 9h12M3 13h12' };
  const ic = k => `<svg class="ic" viewBox="0 0 18 18" aria-hidden="true"><path d="${ICON[k]}"/></svg>`, tool = (at, k, t, s = t) => `<button ${at} title="${t}">${ic(k)}<span>${s}</span></button>`;
  /* 宽屏上整页是一个固定窗口，画面按剩余空间铺满 */
  const wide = () => matchMedia('(min-width:1200px)').matches;

  /* 画面缩放、双指缩放和全屏，实验台与情景画布共用。手机上画面默认比屏幕宽，单指在空白处滑动可以平移 */
  const coarse = () => matchMedia('(pointer:coarse)').matches;
  const VIEW = `<span class="vw"><button data-z="-1" title="缩小画面" aria-label="缩小画面">${ic('out')}</button><button data-z="1" title="放大画面" aria-label="放大画面">${ic('in')}</button><button data-z="f"></button></span>`;
  class View {
    constructor(o, t) {
      this.o = o; this.t = t; this.box = o.el.querySelector('.board'); this.z = 1; const say = o.el.querySelector('.say');
      if (say) { const w = document.createElement('div'); w.className = 'sayw'; w.append(say); this.box.before(w); }
      o.el.addEventListener('click', e => { const b = e.target.closest('[data-z]'); if (!b) return; if (b.dataset.z === 'f') this.full(!Lab.full); else this.zoom(this.z * (b.dataset.z > 0 ? 1.3 : 1 / 1.3)); });
      this.ro = new ResizeObserver(() => this.fit()); this.ro.observe(this.box);
      this.esc = e => { if (e.key === 'Escape' && Lab.full) this.full(false); }; this.fsc = () => { if (!document.fullscreenElement && Lab.native) { Lab.native = false; this.full(false); } };
      document.addEventListener('keydown', this.esc); document.addEventListener('fullscreenchange', this.fsc);
      let p = null; const two = e => { const [a, b] = e.touches; return [Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), (a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2]; };
      this.box.addEventListener('touchstart', e => { if (e.touches.length === 2) { if (o.abort) o.abort(); const [d, x, y] = two(e); p = { d, z: this.z, x, y }; if (e.cancelable) e.preventDefault(); } else p = null; }, { passive: false });
      this.box.addEventListener('touchmove', e => { if (!p || e.touches.length !== 2) return; if (e.cancelable) e.preventDefault(); const [d, x, y] = two(e); this.zoom(p.z * d / p.d, x, y); this.box.scrollLeft -= x - p.x; this.box.scrollTop -= y - p.y; p.x = x; p.y = y; }, { passive: false });
      this.box.addEventListener('touchend', () => { p = null; });
      this.show(); this.fit();
    }
    fit() {
      const b = this.box, w = b.clientWidth, h = b.clientHeight, f = Lab.full || wide(), r = this.o.W / this.o.H; if (!w || !h) return;
      const base = f ? Math.max(Math.min(w, h * r) - 1, coarse() && Lab.full ? this.o.W * .55 : 480) : Math.max(w, Math.min(h * r, this.o.W * .75)); /* 窄屏按高度铺满，左右滑动 */ if (Math.abs(base - (this.base || 0)) > 1) { this.base = base; this.size(); }
    }
    size() { this.t.style.width = Math.floor(this.base * this.z) + 'px'; }
    zoom(z, cx, cy) {
      z = Math.max(Math.min(1, this.box.clientWidth / this.base), Math.min(4, z)); const b = this.box, r = b.getBoundingClientRect(), t = this.t.getBoundingClientRect(); if (cx == null) { cx = r.left + b.clientWidth / 2; cy = Math.max(r.top, 0) + Math.min(b.clientHeight, innerHeight) / 2; }
      const u = (cx - t.left) / t.width, v = (cy - t.top) / t.height; this.z = z; this.size(); const n = this.t.getBoundingClientRect(); b.scrollLeft += n.left + u * n.width - cx; b.scrollTop += n.top + v * n.height - cy;
    }
    show() { const f = !!Lab.full; this.o.el.classList.toggle('full', f); document.documentElement.classList.toggle('lock', f); const b = this.o.el.querySelector('[data-z="f"]'), t = f ? '退出全屏' : '全屏'; b.innerHTML = ic(f ? 'exit' : 'full') + `<span>${t}</span>`; b.title = t; if (this.o.o && this.o.o.onfull) this.o.o.onfull(); }
    full(f) {
      if (!!Lab.full === f) return; Lab.full = f; this.z = 1; this.base = 0; this.show(); this.fit(); this.box.scrollTo(0, 0); const d = document.documentElement;
      /* 系统全屏能隐藏地址栏；iPhone 不支持时，页面内全屏照样可用 */
      if (f && d.requestFullscreen) d.requestFullscreen().then(() => { Lab.native = true; }, () => { }); else if (!f && document.fullscreenElement) { Lab.native = false; document.exitFullscreen().catch(() => { }); }
    }
    destroy() { this.ro.disconnect(); document.removeEventListener('keydown', this.esc); document.removeEventListener('fullscreenchange', this.fsc); }
  }

  class Bench {
    constructor(host, o = {}) {
      this.o = o; this.W = o.W || 1200; this.H = o.H || 640; this.sim = new Sim(); this.sel = null; this.undo = []; this.nodes = new Map(); this.hint = !!o.hint; this.flow = false;
      host.innerHTML = `<div class="bench"><div class="bar"><div class="g1">${o.bar || ''}</div><div class="g2">
        ${tool('data-b="undo"', 'undo', '撤销')}${tool('data-b="del"', 'del', '删除选中', '删除')}
        ${tool('data-b="flow" aria-pressed="false"', 'flow', '显示电流方向', '电流方向')}${tool(`data-b="hint" aria-pressed="${this.hint}"`, 'hint', '显示读数', '读数')}${o.tray ? '' : tool('data-b="add" aria-expanded="false"', 'add', '添加器材', '器材')}${VIEW}</div></div>
        <div class="shelf" hidden></div>
        <div class="board"><svg viewBox="0 0 ${this.W} ${this.H}" tabindex="0" role="application" aria-label="电学实验台"><g class="gp"></g><g class="gw"></g><g class="gf"></g><g class="gt"></g><path class="ghost"/></svg></div>
        <div class="msg" role="status"></div><p class="line">从接线柱拖到另一个接线柱连线。点选器材调参数，点电表看放大的表盘。选中后按 Delete 删除。</p><div class="insp"></div></div>`;
      this.el = host.firstChild; const $ = s => this.el.querySelector(s);
      this.svg = $('.board svg'); this.gp = $('.gp'); this.gw = $('.gw'); this.gf = $('.gf'); this.gt = $('.gt'); this.ghost = $('.ghost'); this.msg = $('.msg'); this.insp = $('.insp'); this.shelf = $('.shelf');
      this.el.addEventListener('click', e => { const b = e.target.closest('[data-b]'); if (b) this.cmd(b.dataset.b, b); const a = e.target.closest('[data-new]'); if (a) this.addNew(a.dataset.new); });
      this.svg.addEventListener('pointerdown', e => this.down(e)); this.svg.addEventListener('pointermove', e => this.move(e)); this.svg.addEventListener('pointerup', e => this.up(e)); this.svg.addEventListener('pointercancel', () => { this.d = null; });
      if (o.mini) this.el.classList.add('mini'); else this.view = new View(this, this.svg);
      /* 手指落在接线柱或器材上时不滚动页面，落在空白处照常滚动 */
      this.svg.addEventListener('touchstart', e => { if (e.touches.length > 1) return; const t = e.touches[0], h = this.aim(e.target, t.clientX, t.clientY); if (h.t || h.pg && (!o.mini || h.c || h.a)) e.preventDefault(); }, { passive: false });
      this.svg.addEventListener('keydown', e => this.key(e));
      this.insp.addEventListener('input', e => this.edit(e)); this.insp.addEventListener('change', e => this.edit(e, 1));
      if (o.load) this.load(o.load);
      this.last = 0; this.run = t => { if (this.dead) return; const dt = this.last ? (t - this.last) / 1000 : .016; this.last = t; this.edge(); if (dt > 0) { let h = Math.min(dt, .3); const n = Math.ceil(h / .05); for (let i = 0; i < n; i++) this.sim.advance(h / n); this.paint(Math.min(dt, .1)); if (o.tick) o.tick(this.sim); } requestAnimationFrame(this.run); }; requestAnimationFrame(this.run);
    }
    destroy() { this.dead = true; if (this.view) this.view.destroy(); }

    /* ---- 载入与保存 ---- */
    load(c, wired = true) {
      this.sim = new Sim(); this.sim.speed = c.speed || 1;
      for (const [t, id, x, y, p] of c.parts) this.sim.add(t, id, x, y, p);
      if (wired) (c.wires || []).forEach((w, i) => this.link(...w.split(' ')));
      this.align(); this.sel = null; this.rebuild(); this.inspect();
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
      this.shelf.innerHTML = '<div class="sc">' + Object.keys(g).map(c => `<div><b>${c}</b>${g[c].map(t => `<button data-new="${t}">${Lab.icon ? Lab.icon(t) : ''}<span>${DEFS[t].name}</span></button>`).join('')}</div>`).join('') + '</div>';
    }
    addNew(t, px, py) {
      this.push(); let n = 1; while (this.sim.get(t + n)) n++;
      const d = DEFS[t]; let x = 40, y = 40, hit = 1;
      for (y = 40; y < this.H - d.h && hit; y += 40) for (x = 40; x < this.W - d.w; x += 40) { hit = this.sim.parts.some(q => x < q.x + q.d.w + 14 && x + d.w + 14 > q.x && y < q.y + q.d.h + 14 && y + d.h + 14 > q.y); if (!hit) { y -= 40; break; } }
      if (px != null) { x = Math.round(Math.max(0, Math.min(this.W - d.w, px - d.w / 2)) / 5) * 5; y = Math.round(Math.max(20, Math.min(this.H - d.h, py - d.h / 2)) / 5) * 5; }
      const q = this.sim.add(t, t + n, x, Math.max(20, y)); this.sel = { q }; this.rebuild(); this.inspect();
      const b = this.svg.parentNode, k = this.svg.clientWidth / this.W; if (this.view && b.scrollWidth > b.clientWidth + 4) b.scrollTo({ left: (q.x + d.w / 2) * k - b.clientWidth / 2, top: (q.y + d.h / 2) * k - b.clientHeight / 2, behavior: 'smooth' });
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
    /* 各接点的颜色：同一个接点上的导线同色。正极红、负极黑；家庭电路按火线红、零线蓝、地线绿 */
    tints() {
      const par = {}, f = k => { if (!(k in par)) par[k] = k; while (par[k] !== k) k = par[k]; return k; }; for (const w of this.sim.wires) par[f(w.a)] = f(w.b);
      const c = {}, set = (t, v) => { if (t in par && !c[f(t)]) c[f(t)] = v; }, P = this.sim.parts, HOME = { L: 0, L1: 0, L2: 0, N: 2, N1: 2, N2: 2, E: 4 };
      for (const q of P) if (['mains', 'rcd', 'kwh', 'appl'].includes(q.type)) for (const t of q.d.terms) if (t[0] in HOME) set(q.id + '.' + t[0], COL[HOME[t[0]]]);
      /* 几个电源串联时，中间的接点既接正极又接负极，不算正负极 */
      const S = P.filter(q => ['cell', 'psu', 'fruit'].includes(q.type)), neg = new Set(S.map(q => f(q.id + '.-'))), pos = new Set(S.map(q => f(q.id + '.+'))); for (const q of S) { if (!neg.has(f(q.id + '.+'))) set(q.id + '.+', COL[0]); if (!pos.has(f(q.id + '.-'))) set(q.id + '.-', COL[3]); }
      /* 其余接点轮流用蓝、黄、绿；家庭电路避开蓝和绿，免得和零线、地线混淆 */
      const more = P.some(q => q.type === 'mains') ? [COL[1], '#a3582a', '#8a63c4'] : [COL[2], COL[1], COL[4]]; let n = 0; for (const w of this.sim.wires) { const k = f(w.a); if (!c[k]) c[k] = more[n++ % 3]; } return w => ({ net: f(w.a), c: c[f(w.a)] });
    }
    /* 算出每根导线的走线。位置没变、也没被器材压住的沿用原来的，拖动时只重算受影响的几根 */
    lay(tint) {
      const P = this.sim.parts, at = new Map(P.map((q, i) => [q.id, i])), old = this.rt || new Map(), rt = new Map(), jobs = this.sim.wires.map(w => {
        const a = this.pos(w.a), b = this.pos(w.b), qa = at.get(w.a.split('.')[0]), qb = at.get(w.b.split('.')[0]), k = a + '|' + b, o = old.get(w);
        const j = { a, b, qa, qb, k, net: tint(w).net, pts: o && o.k === k && !Lab.wireHits(o.pts, P, [qa, qb]) ? o.pts : null }; rt.set(w, j); return j;
      });
      Lab.wirePlan(P, jobs, this.W, this.H, !!(this.d && this.d.m === 'move')); this.rt = rt; return rt;
    }
    /* 载入实验时把首尾相接的器材对齐，导线就能拉直 */
    align() {
      const ok = new Set(), P = this.sim.parts, side = t => this.pos(t);
      for (const w of this.sim.wires) {
        const a = side(w.a), b = side(w.b), p = this.sim.get(w.a.split('.')[0]), q = this.sim.get(w.b.split('.')[0]); if (p === q || !a[2] || a[2] !== -b[2] || (b[0] - a[0]) * a[2] <= 0) continue; const d = a[1] - b[1]; if (!d || Math.abs(d) > 30) { if (!d) { ok.add(p); ok.add(q); } continue; }
        const m = !ok.has(q) ? q : !ok.has(p) ? p : null; if (!m) continue; const y = m.y + (m === q ? d : -d); if (y < 4 || y + m.d.h > this.H - 4 || P.some(o => o !== m && m.x < o.x + o.d.w + 6 && m.x + m.d.w + 6 > o.x && y < o.y + o.d.h + 6 && y + m.d.h + 6 > o.y)) continue; m.y = y; ok.add(p); ok.add(q);
      }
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
    /* 按当前接线自动画出的电路图，画法见 diagram.js */
    autoSvg() {
      const s = this.sim, k = JSON.stringify([s.parts.map(q => [q.id, q.type, q.x, q.y]), s.wires.map(w => [w.a, w.b])]);
      if (k !== this.ak) { this.ak = k; this.ad = Lab.diagramFor(s); }
      return Lab.drawDiagram(this.ad, s, this.sel && this.sel.q && this.sel.q.id);
    }
    drawWires() {
      let s = '', f = ''; const tint = this.tints(), rt = this.lay(tint);
      this.sim.wires.forEach((w, i) => { const d = Lab.wirePath(rt.get(w).pts), on = this.sel && this.sel.w === w; s += `<g data-w="${i}" class="wire ${on ? 'on' : ''}"><path d="${d}" stroke="transparent" stroke-width="18"/><path d="${d}" stroke="#0003" stroke-width="5" transform="translate(1.5 2.5)"/><path d="${d}" stroke="${tint(w).c}" stroke-width="4.6"/></g>`; f += `<path d="${d}"/>`; });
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
    /* 离触点最近的接线柱，px 为屏幕上的允许距离 */
    near(cx, cy, px, not) {
      const [x, y] = this.pt({ clientX: cx, clientY: cy }), k = this.W / this.svg.getBoundingClientRect().width; let best = null, bd = px * k;
      for (const q of this.sim.parts) for (const t of q.d.terms) { const n = q.id + '.' + t[0], d = Math.hypot(q.x + t[1] - x, q.y + t[2] - y); if (d < bd && n !== not) { bd = d; best = n; } }
      return best;
    }
    /* 判断手指按到了什么：手指比鼠标粗，接线柱和滑片、旋钮按最近的算 */
    aim(el, cx, cy) {
      const pg = el.closest('.part'); let c = el.closest('[data-drag]'), a = el.closest('[data-act]'), hit = c || a;
      if (pg && !hit) { let bd = 14; pg.querySelectorAll('[data-drag],[data-act]').forEach(z => { const r = z.getBoundingClientRect(), d = Math.hypot(Math.max(r.left - cx, 0, cx - r.right), Math.max(r.top - cy, 0, cy - r.bottom)); if (d < bd) { bd = d; hit = z; c = z.closest('[data-drag]'); a = z.closest('[data-act]'); } }); }
      /* 画面缩小后开关、滑片会贴近接线柱，两个都够得着时取离触点近的 */
      const t = this.near(cx, cy, 24); if (!t) return { pg, c, a }; if (!hit) return { t };
      const [n, k] = t.split('.'), q = this.sim.get(n), z = q.d.terms.find(z => z[0] === k), s = this.svg.getBoundingClientRect(), f = s.width / this.W, r = hit.getBoundingClientRect();
      if (Math.hypot(s.left + (q.x + z[1]) * f - cx, s.top + (q.y + z[2]) * f - cy) < Math.min(13, Math.abs(r.left + r.width / 2 - cx))) return { t };
      return { pg, c, a };
    }
    start(t) { this.from = t; if (!t) this.ghost.removeAttribute('d'); this.gt.querySelectorAll('.from').forEach(n => n.classList.remove('from')); const n = t && this.gt.querySelector(`[data-t="${t}"]`); if (n) n.classList.add('from'); }
    abort() { const d = this.d; this.d = null; if (d && d.m === 'move' && d.moved) { d.q.x = d.ox; d.q.y = d.oy; this.place(); } if (d && d.m === 'wire') this.start(null); }
    /* 手指拖到画面边缘时自动平移 */
    edge() {
      const d = this.d, e = this.le; if (!d || !d.moved || !d.touch || !e || d.m === 'ctl') return; const b = this.svg.parentNode, r = b.getBoundingClientRect(), m = 34, sp = (v, lo, hi) => v < lo + m ? -Math.min(9, (lo + m - v) / 3) : v > hi - m ? Math.min(9, (v - hi + m) / 3) : 0, l = b.scrollLeft, t = b.scrollTop;
      b.scrollLeft += sp(e.clientX, r.left, r.right); b.scrollTop += sp(e.clientY, r.top, r.bottom); if (b.scrollLeft !== l || b.scrollTop !== t) this.move(e);
    }
    down(e) {
      if (e.button || !e.isPrimary) return; const touch = e.pointerType === 'touch' || e.pointerType === 'pen', h = touch ? this.aim(e.target, e.clientX, e.clientY) : { t: (e.target.closest('.term') || { dataset: {} }).dataset.t, pg: e.target.closest('.part'), c: e.target.closest('[data-drag]'), a: e.target.closest('[data-act]') };
      const [x, y] = this.pt(e), { t, pg } = h, w = e.target.closest('.wire'); this.le = null; this.svg.focus({ preventScroll: true });
      if (t) { e.preventDefault(); if (this.from && this.from !== t) { this.join(this.from, t); this.start(null); this.d = null; return; } if (this.from) { this.start(null); this.d = null; return; } this.start(t); this.d = { m: 'wire', x, y, touch }; this.svg.setPointerCapture(e.pointerId); return; }
      if (this.o.mini && touch && !h.c && !h.a) return;
      /* 触屏上按住空白处多半是要平移画面，等确认是点按再取消选择 */
      if (touch && !pg && !w) { this.d = { m: 'blank', x, y }; return; }
      this.start(null);
      if (pg) {
        e.preventDefault(); const q = this.sim.get(pg.dataset.id), { c, a } = h;
        const was = this.sel && this.sel.q === q; this.sel = { q }; this.d = { m: c ? 'ctl' : 'move', q, k: c && c.dataset.drag, a: a && a.dataset.act, touch, x, y, ox: q.x, oy: q.y, before: this.snap() };
        this.svg.setPointerCapture(e.pointerId); this.place(); if (!was) { this.inspect(); if (this.o.onsel) this.o.onsel(); }
      } else if (w) { this.sel = { w: this.sim.wires[+w.dataset.w] }; this.place(); this.inspect(); }
      else if (this.sel) { this.sel = null; this.place(); this.inspect(); }
    }
    move(e) {
      if (!e.isPrimary) return; const [x, y] = this.pt(e), k = this.W / this.svg.getBoundingClientRect().width; if (this.d && this.d.touch) this.le = { clientX: e.clientX, clientY: e.clientY, isPrimary: true };
      if (this.from) { const a = this.pos(this.from); this.ghost.setAttribute('d', `M${a[0]} ${a[1]}L${x} ${y}`); }
      const d = this.d; if (!d || d.m === 'wire' || d.m === 'blank') { if (d && Math.hypot(x - d.x, y - d.y) > 12 * Math.max(1, k * .8)) d.moved = 1; return; }
      const dx = x - d.x, dy = y - d.y; if (!d.moved && Math.hypot(dx, dy) < (d.touch ? 7 * k : 5)) return; d.moved = 1;
      if (d.m === 'ctl') { d.dx = dx; d.dy = dy; d.q.d.drag(d.q, x - d.q.x, y - d.q.y, d.k, d); this.syncInsp(); }
      else { d.q.x = Math.round(Math.max(-10, Math.min(this.W - d.q.d.w + 10, d.ox + dx)) / 5) * 5; d.q.y = Math.round(Math.max(0, Math.min(this.H - d.q.d.h, d.oy + dy)) / 5) * 5; this.snapTo(d.q); this.place(); }
    }
    up(e) {
      if (!e.isPrimary) return; const d = this.d; this.d = null; if (!d) return;
      if (d.m === 'blank') { if (!d.moved) { this.start(null); if (this.sel) { this.sel = null; this.place(); this.inspect(); } } return; }
      if (d.m === 'wire') { if (d.moved) { const r = document.elementFromPoint(e.clientX, e.clientY), n = r && r.closest && r.closest('.term'), t = d.touch ? this.near(e.clientX, e.clientY, 30, this.from) : n && this.svg.contains(n) && n.dataset.t; if (t && t !== this.from) this.join(this.from, t); this.start(null); } return; }
      if (d.moved) { this.undo.push(d.before); if (d.m === 'move') { for (const w of this.sim.wires) if ([w.a, w.b].some(t => t.split('.')[0] === d.q.id)) this.rt.delete(w); this.drawWires(); } return; }
      if (d.a) { this.undo.push(d.before); d.q.d.act(d.q, d.a); this.sim.idx = null; this.syncInsp(); }
    }
    /* 拖动时，和所连器材差一点就对齐的，自动吸附成一条直线 */
    snapTo(q) { for (const w of this.sim.wires) { const m = w.a.split('.')[0] === q.id ? [w.a, w.b] : w.b.split('.')[0] === q.id ? [w.b, w.a] : null; if (!m || m[1].split('.')[0] === q.id) continue; const a = this.pos(m[0]), b = this.pos(m[1]); if (a[2] && b[2] && Math.abs(a[1] - b[1]) < 9) { q.y += b[1] - a[1]; return; } if (a[3] && b[3] && Math.abs(a[0] - b[0]) < 9) { q.x += b[0] - a[0]; return; } } }
    join(a, b) { this.push(); this.link(a, b); this.ghost.removeAttribute('d'); this.sim.idx = null; this.drawWires(); }
    key(e) {
      if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); this.del(); }
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); this.cmd('undo'); }
      else if (e.key === 'Escape') this.start(null);
      else if (this.sel && this.sel.q) { const q = this.sel.q, m = { ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, -5], ArrowDown: [0, 5] }[e.key]; if (m) { e.preventDefault(); q.x += m[0]; q.y += m[1]; this.place(); } else if (e.key === ' ' && q.d.act && ['sw', 'spdt', 'appl', 'rcd', 'pen'].includes(q.type)) { e.preventDefault(); q.d.act(q, 't'); this.syncInsp(); } }
    }

    /* ---- 属性面板 ---- */
    inspect() {
      const s = this.sel; this.big = null; this.bk = null; this.insp.classList.toggle('idle', !s);
      if (!s) { this.insp.innerHTML = `<p class="tip">从一个接线柱拖到另一个接线柱就能连导线，也可以先后点两个接线柱。点选器材可以调节参数，点选电表会显示放大的表盘，选中后按“删除”可以去掉。${coarse() ? '单指滑动空白处平移画面，双指缩放。' : ''}</p>`; return; }
      if (s.w) { this.insp.innerHTML = `<p class="tip">已选中一根导线，按“删除”去掉。</p>`; return; }
      const q = s.q, d = q.d, f = d.f.filter(z => !(z.secret && q.p.secret)), m = d.cat === '电表' && d.live;
      this.insp.innerHTML = (m ? `<svg class="big" viewBox="-4 -4 ${d.w + 10} ${d.h + 12}">${d.draw(q)}<g></g></svg>` : '') + `<div><h4>${d.name}${q.p.label ? '　' + esc(q.p.label) : ''}</h4><p>${d.use}</p>${d.care ? `<p class="care">${d.care}</p>` : ''}</div><div class="flds">${f.map(z => field(z, q.p[z.k], q.id)).join('')}${q.p.secret ? '<p class="tip">这个器材的部分参数未知，需要通过实验测出来。</p>' : ''}</div>`;
      if (m) this.big = this.insp.querySelector('.big').lastElementChild;
    }
    syncInsp() {
      const q = this.sel && this.sel.q; if (!q) return;
      if (this.big) { const s = this.insp.querySelector('.big'); const k = JSON.stringify(q.p); if (s.dataset.k !== k) { s.dataset.k = k; s.innerHTML = q.d.draw(q) + '<g></g>'; this.big = s.lastElementChild; this.bk = null; } }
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
      host.innerHTML = `<div class="bench"><div class="bar"><div class="g1">${o.bar || ''}</div><div class="g2">${VIEW}</div></div><div class="board"><canvas tabindex="0" style="aspect-ratio:${this.W}/${this.H}" aria-label="${esc(d.alt || '实验情景')}"></canvas></div><div class="msg" role="status"></div><div class="insp"><div class="flds wide">${ctl.map(c => c.t === 'a' ? `<button data-a="${c.k}">${c.l}</button>` : field(c, s[c.k], 'sc')).join('')}</div></div></div>`;
      this.el = host.firstChild; const cv = this.cv = this.el.querySelector('canvas'), g = this.g = cv.getContext('2d'), m = this.el.querySelector('.msg');
      const inp = e => { const c = ctl.find(z => z.k === e.target.dataset.k); if (!c) return; s[c.k] = readField(c, e.target); const u = e.target.parentNode.querySelector('output'); if (u) u.textContent = showVal(c, s[c.k]); if (d.change) d.change(s, c.k); };
      const box = this.insp = this.el.querySelector('.insp'); this.o = o; box.addEventListener('input', inp); box.addEventListener('change', inp);
      box.addEventListener('click', e => { const a = e.target.closest('[data-a]'); if (a) { d.act(s, a.dataset.a); this.sync(ctl); } });
      const pt = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * this.W, (e.clientY - r.top) / r.height * this.H]; };
      this.view = new View(this, cv); this.view.box.scrollLeft = (this.view.box.scrollWidth - this.view.box.clientWidth) / 2;
      /* 触屏上只有按到可拖动的物体才算拖动，其余位置留给滚动 */
      const grip = e => { const [x, y] = pt(e), m = 18 * this.W / cv.clientWidth; return (d.grip ? d.grip(s) : []).some(r => x > r[0] - m && x < r[0] + r[2] + m && y > r[1] - m && y < r[1] + r[3] + m); };
      if (d.drag) { cv.addEventListener('touchstart', e => { if (e.touches.length === 1 && grip(e.touches[0])) e.preventDefault(); }, { passive: false }); cv.style.cursor = 'grab'; cv.addEventListener('pointerdown', e => { if (!e.isPrimary || e.pointerType !== 'mouse' && !grip(e)) return; cv.setPointerCapture(e.pointerId); this.on = 1; d.drag(s, ...pt(e), 0); this.sync(ctl); }); cv.addEventListener('pointermove', e => { if (this.on && e.isPrimary) { d.drag(s, ...pt(e), 1); this.sync(ctl); } }); const off = () => { if (this.on) { this.on = 0; d.drag(s, 0, 0, 2); } }; cv.addEventListener('pointerup', off); cv.addEventListener('pointercancel', off); this.abort = off; }
      this.last = 0; this.run = t => {
        if (this.dead) return; const dt = this.last ? Math.min(.05, (t - this.last) / 1000) : .016; this.last = t; s.t += dt;
        const w = cv.clientWidth, r = Math.min(2, devicePixelRatio || 1), k = w * r / this.W; if (cv.width !== Math.round(w * r)) { cv.width = Math.round(w * r); cv.height = Math.round(this.H * k); }
        g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, this.W, this.H); g.globalAlpha = 1; g.lineCap = 'round'; g.lineJoin = 'round'; g.setLineDash([]);
        d.draw(g, s, dt); const x = s.msg || ''; if (m.textContent !== x) m.textContent = x; if (o.tick) o.tick(s); requestAnimationFrame(this.run);
      }; requestAnimationFrame(this.run);
    }
    sync(ctl) { for (const c of ctl) if (c.t !== 'a') { const i = this.insp.querySelector(`[data-k="${c.k}"]`); if (c.t === 'b') i.checked = this.s[c.k]; else i.value = this.s[c.k]; const o = i.parentNode.querySelector('output'); if (o) o.textContent = showVal(c, +(+this.s[c.k]).toFixed(3)); } }
    destroy() { this.dead = true; this.view.destroy(); }
  }
  Object.assign(Lab, { ic, tool, wide, Bench, Scene, esc, field, readField });
})();
