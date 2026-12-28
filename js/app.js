/* 页面：目录、实验页、自由实验台、仪器图鉴、读数练习 */
(function () {
  const { EXPS, DEFS, Sim, Bench, Scene, util, esc, compare, F, fit } = Lab, $ = (s, r = document) => r.querySelector(s), app = $('#app');
  const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('dxlab-' + k)) ?? d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('dxlab-' + k, JSON.stringify(v)); } catch (e) { } } };
  const done = store.get('done', {}), rowsOf = {}; let live = [];
  const ORDER = ['电流和电路', '电压 电阻', '欧姆定律', '电功率', '生活用电', '电与磁', '静电场', '恒定电流', '电能 能量守恒定律', '磁场', '电磁感应', '交变电流', '电磁振荡与传感器', '原子物理中的电学'];
  const list = [...EXPS].sort((a, b) => (a.st === b.st ? 0 : a.st === '初中' ? -1 : 1) || ORDER.indexOf(a.ch) - ORDER.indexOf(b.ch));

  /* ---------- 图像：数据点 + 拟合线 ---------- */
  function plot(host, rows, cols, P) {
    const lab = k => (cols.find(c => c[0] === k) || [])[1] || k, pts = rows.map(r => ({ x: r[P.x], y: r[P.y], g: P.g ? r[P.g] : '' })).filter(p => Number.isFinite(p.x) && Number.isFinite(p.y));
    const W = Math.max(300, host.clientWidth || 480), H = 320, m = { l: 58, r: 18, t: 34, b: 46 };
    const rg = (a, z) => { let lo = Math.min(...a, z ? 0 : Infinity), hi = Math.max(...a, z ? 0 : -Infinity); if (!a.length) [lo, hi] = [0, 1]; if (lo === hi) { hi += Math.abs(hi) * .5 || 1; lo -= z ? 0 : Math.abs(lo) * .5 || 1; } const st0 = (hi - lo) / 5, e = 10 ** Math.floor(Math.log10(st0)), st = [1, 2, 2.5, 5, 10].map(k => k * e).find(k => k >= st0 * .99); return [Math.floor(lo / st + 1e-9) * st, Math.ceil(hi / st - 1e-9) * st, st]; };
    let ln = null; if (P.fit === 'line') ln = fit(pts, 'x', 'y');
    const X = rg(pts.map(p => p.x), true), Y = rg(ln ? [...pts.map(p => p.y), ln.b] : pts.map(p => p.y), P.fit !== 'line' || !ln || Math.min(...pts.map(p => p.y)) < .5 * Math.max(...pts.map(p => p.y)));
    const sx = v => m.l + (v - X[0]) / (X[1] - X[0]) * (W - m.l - m.r), sy = v => H - m.b - (v - Y[0]) / (Y[1] - Y[0]) * (H - m.t - m.b), nf = (v, s) => +v.toFixed(Math.max(0, Math.min(5, 1 - Math.floor(Math.log10(s))))) + '';
    let g = ''; for (let v = X[0]; v <= X[1] + X[2] / 2; v += X[2]) g += `<path class="gr" d="M${sx(v)} ${m.t}V${H - m.b}"/><text x="${sx(v)}" y="${H - m.b + 18}" text-anchor="middle">${nf(v, X[2])}</text>`; for (let v = Y[0]; v <= Y[1] + Y[2] / 2; v += Y[2]) g += `<path class="gr" d="M${m.l} ${sy(v)}H${W - m.r}"/><text x="${m.l - 8}" y="${sy(v) + 4}" text-anchor="end">${nf(v, Y[2])}</text>`;
    const gs = [...new Set(pts.map(p => p.g))].slice(-3); let f = '', d = '';
    gs.forEach((k, i) => {
      const q = pts.filter(p => p.g === k), c = `s${i + 1}`;
      if (P.fit === 'prop' && q.length > 1) { const b = q.reduce((s, p) => s + p.x * p.y, 0) / q.reduce((s, p) => s + p.x * p.x, 0); const ex = Math.max(...q.map(p => p.x)), en = Math.min(0, ...q.map(p => p.x)); f += `<path class="ln ${c}" d="M${sx(en)} ${sy(b * en)}L${sx(ex)} ${sy(b * ex)}"/>`; }
      if (P.fit === 'join' && q.length > 1) { const o = [...q, ...(P.zero ? [{ x: 0, y: 0 }] : [])].sort((a, b) => a.x - b.x); let s = `M${sx(o[0].x)} ${sy(o[0].y)}`; for (let j = 1; j < o.length; j++) { const a = o[j - 1], b = o[j], sl = u => { const p = o[u - 1], n = o[u + 1]; return p && n && n.x > p.x ? (n.y - p.y) / (n.x - p.x) : b.x > a.x ? (b.y - a.y) / (b.x - a.x) : 0; }, h = (b.x - a.x) / 3; s += `C${sx(a.x + h)} ${sy(a.y + sl(j - 1) * h)} ${sx(b.x - h)} ${sy(b.y - sl(j) * h)} ${sx(b.x)} ${sy(b.y)}`; } f += `<path class="ln ${c}" d="${s}"/>`; }
      q.forEach(p => { const x = sx(p.x), y = sy(p.y), t = `${lab(P.x)} = ${+p.x.toPrecision(4)}，${lab(P.y)} = ${+p.y.toPrecision(4)}`; d += `<g class="pt ${c}" data-t="${esc(t)}" data-x="${x}" data-y="${y}" tabindex="0" role="img" aria-label="${esc(t)}"><circle cx="${x}" cy="${y}" r="14" fill="transparent"/>${i === 0 ? `<circle cx="${x}" cy="${y}" r="5"/>` : i === 1 ? `<rect x="${x - 4.6}" y="${y - 4.6}" width="9.2" height="9.2"/>` : `<path d="M${x} ${y - 6}l6 10.5h-12z"/>`}</g>`; });
    });
    if (ln) f += `<path class="ln s1" d="M${sx(X[0])} ${sy(ln.k * X[0] + ln.b)}L${sx(X[1])} ${sy(ln.k * X[1] + ln.b)}"/>`;
    host.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(lab(P.y))} 随 ${esc(lab(P.x))} 变化的图像"><defs><clipPath id="pc"><rect x="${m.l}" y="${m.t - 4}" width="${W - m.l - m.r}" height="${H - m.t - m.b + 8}"/></clipPath></defs>${g}<path class="ax" d="M${m.l} ${m.t - 8}V${H - m.b}H${W - m.r}"/><text class="al" x="${m.l}" y="16" text-anchor="middle">${esc(lab(P.y))}</text><text class="al" x="${W - m.r}" y="${H - 8}" text-anchor="end">${esc(lab(P.x))}</text><g clip-path="url(#pc)">${f}</g>${d}${pts.length ? '' : `<text class="al" x="${W / 2}" y="${H / 2}" text-anchor="middle">记录数据后自动描点</text>`}</svg>${P.g && gs.length > 1 ? `<div class="lg">${gs.map((k, i) => `<span class="s${i + 1}"><i></i>${esc(lab(P.g))}：${esc(k)}</span>`).join('')}</div>` : ''}<div class="tip2" hidden></div>`;
    const tp = $('.tip2', host), sh = e => { const p = e.target.closest('.pt'); tp.hidden = !p; if (p) { tp.textContent = p.dataset.t; tp.style.left = Math.min(W - 190, Math.max(4, +p.dataset.x - 90)) + 'px'; tp.style.top = (+p.dataset.y > 90 ? +p.dataset.y - 48 : +p.dataset.y + 16) + 'px'; } }; host.onpointerover = sh; host.onfocusin = sh;
  }
  const fmt = (c, r) => { const v = r[c[0]]; return typeof v === 'number' ? Number.isFinite(v) ? v.toFixed(c[3] ?? 2) : v === Infinity ? '∞' : '—' : v == null ? '—' : v; };

  /* ---------- 目录缩略图 ---------- */
  const PIC = { conductor: 'clip', 'series-parallel': 'lamp', 'current-rule': 'am', 'voltage-rule': 'vm', fruit: 'fruit', resistance: 'rwire', rheostat: 'rheo', 'ohm-iu': 'res', 'ohm-ir': 'res', 'measure-r': 'vm', 'lamp-power': 'lamp', kwh: 'kwh', joule: 'heater', house: 'bulb', safety: 'rcd', oersted: 'oersted', solenoid: 'solen', electromagnet: 'emag', relay: 'relay', 'capacitor-charge': 'cap', resistivity: 'rwire', 'lamp-curve': 'lamp', 'inner-outer': 'am', 'meter-refit': 'head', 'half-deflection': 'rbox', emf: 'cell', multimeter: 'mm', bridge: 'galv', 'motor-power': 'motor', 'diode-curve': 'diode', 'self-induction': 'ind', transformer: 'xfmr', transmission: 'xfmr', 'ac-lc': 'gen', 'lc-osc': 'sensor', 'sensor-r': 'ntc', 'auto-control': 'ldr' };
  function posed(t, p) {
    const s = new Sim(), q = s.add(t, 'a', 0, 0, Object.assign({}, { lamp: { label: '' }, sw: { on: true }, emag: {}, solen: { core: true } }[t], p)); q.con = { lo: 1 };
    Object.assign(q.s, { am: { f: .62 }, vm: { f: .55 }, galv: { f: .4 }, head: { f: .5 }, lamp: { pw: q.p.u * q.p.i }, bulb: { pw: q.p.u * q.p.i }, led: { ia: .012 }, oersted: { f: .8 }, solen: { f: .9 }, emag: { ni: 50 }, mm: { f: .55 }, heater: { T: 46 }, dmm: { f: 4.52, f2: 20 }, pen: { lit: true }, kwh: { n: .45 } }[t]);
    if (t === 'emag') q.i = { a: .5, b: .5 }; if (t === 'sensor') { for (let i = 0; i < 250; i++) q.s.h.push(q.p.fs * .85 * Math.exp(-i / 180) * Math.cos(i / 16)); } if (t === 'scope') { for (let i = 0; i < 540; i++) q.s.a.push(12 * Math.sin(i / 21.3)); } if (t === 'mm' && !(p && p.m)) q.p.m = 'o10';
    return q;
  }
  function partSvg(q, cls = '') { const d = q.d, b = 26; return `<svg class="${cls}" viewBox="${-b} ${-b} ${d.w + 2 * b} ${d.h + 2 * b}" aria-hidden="true">${d.draw(q)}${d.live ? d.live(q) : ''}${d.terms.map(t => `<g transform="translate(${t[1]} ${t[2]})"><circle r="8" fill="${t[5]}" stroke="#0007"/><circle r="4.2" fill="#fff" opacity=".38"/></g>`).join('')}</svg>`; }

  /* ---------- 目录页 ---------- */
  let flt = store.get('flt', 'all'), kw = '';
  function home() {
    app.innerHTML = `<section class="hero"><div class="wrap"><div class="ht"><h1>电学实验室</h1><p>初中、高中的电学实验都能在这里动手接线、测量、画图线。拖动滑片 P 试试。</p><p><a class="btn" href="#bench">打开自由实验台</a> <a class="btn ghost" href="#reading">练习读数</a></p></div><div class="hb"></div></div></section>
      <section class="wrap"><div class="filter"><div class="seg" role="group" aria-label="筛选">${[['all', '全部'], ['初中', '初中'], ['高中', '高中'], ['must', '课标必做'], ['todo', '未完成']].map(([k, n]) => `<button data-f="${k}" aria-pressed="${flt === k}">${n}</button>`).join('')}</div><input type="search" id="kw" placeholder="搜索实验或仪器" aria-label="搜索实验或仪器"><span class="cnt"></span></div><div class="cat"></div></section>`;
    const b = new Bench($('.hb'), { H: 560, hint: true, load: Object.assign({}, EXPS.find(e => e.id === 'rheostat'), { parts: [['cell', 'e', 60, 50, { n: 2 }], ['sw', 'k', 330, 55, { on: true }], ['rheo', 'r', 620, 40, { pos: .82, r: 20 }], ['lamp', 'l', 900, 300], ['am', 'a', 420, 280]] }) }); b.flow = true; b.rebuild(); live.push(b); b.el.classList.add('mini');
    const draw = () => {
      const L = list.filter(e => (flt === 'all' || flt === e.st || flt === 'must' && e.must || flt === 'todo' && !done[e.id]) && (!kw || (e.t + e.tools + e.ch + e.goal).toLowerCase().includes(kw.toLowerCase()))), g = {};
      L.forEach(e => (g[e.st] = g[e.st] || []).push(e)); $('.cnt').textContent = `${L.length} 个实验，已完成 ${EXPS.filter(e => done[e.id]).length} 个`;
      $('.cat').innerHTML = Object.keys(g).map(k => `<h2>${k}　${g[k].length} 个</h2><div class="grid">${g[k].map(e => `<a class="card" href="#${e.id}"><div class="pic" data-e="${e.id}">${PIC[e.id] ? partSvg(posed(PIC[e.id])) : '<canvas width="480" height="250"></canvas>'}</div><b>${e.t}</b><span>${e.must ? '<em>课标必做</em>' : ''}${done[e.id] ? '<em class="ok">已完成</em>' : ''}${e.ch}</span></a>`).join('')}</div>`).join('') || '<p class="empty">没有找到匹配的实验，换个关键词试试。</p>';
      document.querySelectorAll('.pic canvas').forEach(c => { const e = EXPS.find(x => x.id === c.parentNode.dataset.e), s = Object.assign({}, e.scene.s, { t: .8 }); if (e.scene.init) e.scene.init(s); if (e.id === 'rail') s.on = true; const g2 = c.getContext('2d'); for (let i = 0; i < 24; i++) { g2.setTransform(.5, 0, 0, .5, 0, 0); g2.clearRect(0, 0, 960, 500); g2.lineCap = 'round'; s.t += .016; e.scene.draw(g2, s, .016); } });
    };
    draw(); $('.filter').onclick = e => { const k = e.target.dataset.f; if (!k) return; flt = k; store.set('flt', k); document.querySelectorAll('[data-f]').forEach(x => x.setAttribute('aria-pressed', x.dataset.f === k)); draw(); }; $('#kw').oninput = e => { kw = e.target.value.trim(); draw(); }; $('#kw').value = kw;
  }

  /* ---------- 实验页 ---------- */
  function exp(e) {
    const i = list.indexOf(e), pv = list[i - 1], nx = list[i + 1]; let vi = 0, obj; const has = !!(e.table || e.vs && e.vs[0].table);
    app.innerHTML = `<div class="wrap exp"><header><p class="crumb"><a href="#home">全部实验</a>　${e.st}　${e.ch}${e.must ? '　<em>课标必做</em>' : ''}</p><h1>${e.t}</h1><p class="goal">${e.goal}</p></header>
      <div class="stage"><div class="host"></div><aside>${e.kind ? '' : `<section class="dia"><div class="h"><h2>电路图</h2><div class="seg"><button data-d="std">标准电路图</button><button data-d="mine">我的接线</button><button data-d="big" aria-pressed="false">放大</button></div></div><div class="dv"></div><p class="dn"></p></section>`}<h2>实验步骤</h2><ol>${e.steps.map(s => `<li>${s}</li>`).join('')}</ol><p class="tl2"><b>器材</b>　${e.tools}</p></aside></div>
      <div class="cols"><section class="data">${has ? `<div class="h"><h2>数据记录</h2><div><button class="btn" data-r="rec">记录数据</button> <button data-r="pop">删除末行</button> <button data-r="clr">清空</button> <button data-r="cp">复制表格</button></div></div><div class="scroll tb"></div><div class="pl"></div><div class="con" hidden></div>` : ''}</section>
      <section><h2>实验原理</h2><p>${e.why}</p><h2>注意事项</h2><ul>${e.note.map(s => `<li>${s}</li>`).join('')}</ul></section></div>
      <section class="quiz"><h2>想一想</h2><div class="qs">${e.quiz.map((q, k) => `<fieldset data-q="${k}"><legend>${q[0]}（　　）</legend>${q[1].map((o, j) => `<button data-o="${j}">${o}</button>`).join('')}<p class="why" hidden></p></fieldset>`).join('')}</div></section>
      <nav class="pn">${pv ? `<a href="#${pv.id}">上一个：${pv.t}</a>` : '<span></span>'}${nx ? `<a href="#${nx.id}">下一个：${nx.t}</a>` : ''}</nav></div>`;
    const cur = () => e.vs ? e.vs[vi] : e, T = () => cur().table || e.table, key = () => e.id + (cur().table && e.vs ? '-' + vi : ''), rows = () => rowsOf[key()] || (rowsOf[key()] = store.get('d-' + key(), []));
    const say = (t, c = '') => { const s = $('.say'); if (s) { s.textContent = t; s.className = 'say ' + c; clearTimeout(say.t); if (c !== 'bad') say.t = setTimeout(() => { s.textContent = ''; }, 4000); } };
    const show = () => {
      if (!has) return; const t = T(), R = rows(); $('.tb').innerHTML = `<table><thead><tr><th>次数</th>${t.map(c => `<th>${c[1]}</th>`).join('')}</tr></thead><tbody>${R.map((r, k) => `<tr><td>${k + 1}</td>${t.map(c => `<td>${esc(fmt(c, r))}</td>`).join('')}</tr>`).join('') || `<tr><td colspan="${t.length + 1}" class="empty">操作实验后点“记录数据”，读数会填到这里。</td></tr>`}</tbody></table>`;
      const P = cur().plot || e.plot; $('.pl').hidden = !P; if (P) plot($('.pl'), R, t, P); const S = R.length ? (cur().sum || e.sum)(R) : ''; $('.con').hidden = !S; $('.con').innerHTML = S ? `<b>实验结论</b>${esc(S)}` : '';
    };
    const rec = () => { const r = {}, c = obj.sim || obj.s; /* 等指针稳定再读数；含动态过程的电路按当时的示数记录 */ if (obj.sim && !c.idx) c.build(); if (obj.sim && !c.parts.some(q => q.d.dyn || ['heater', 'kwh', 'motor'].includes(q.type))) c.settle(.6); for (const [k, , g, , f] of T()) r[k] = g ? g(c) : f(r); for (const k in r) if (typeof r[k] === 'number' && !Number.isFinite(r[k])) r[k] = r[k] === Infinity ? '∞' : null; const R = rows(); R.push(r); if (R.length > 60) R.shift(); store.set('d-' + key(), R); show(); say(`已记录第 ${R.length} 组数据`, 'ok'); };
    const barHtml = () => (e.vs ? `<div class="seg" role="group" aria-label="实验方案">${e.vs.map((v, k) => `<button data-v="${k}" aria-pressed="${k === vi}">${v.n}</button>`).join('')}</div>` : '') + (e.kind ? '' : `<button data-x="self">拆线自己接</button><button data-x="chk">检查接线</button><button data-x="re">恢复原样</button>`) + (has ? `<button class="btn" data-x="rec">记录数据</button>` : '') + '<span class="say" role="status"></span>';
    /* 电路图面板：与实物图实时对应，悬停或点选任一边，另一边同步高亮 */
    let dm = 'std', dk = '', nk = '', same = true, dt = 0; const D = [];
    const dia = force => {
      if (e.kind || !obj) return; const now = performance.now(); if (!force && now - dt < 90) return; dt = now; const s = obj.sim;
      const nets = s.wires.map(w => w.a + w.b).join(); if (nets !== nk) { nk = nets; const d = D[vi] || (D[vi] = Lab.diagramOf(e.id, vi)); same = JSON.stringify(Lab.simNets(s)) === JSON.stringify(Lab.diagramNets(d, stdTypes())); $('.dn').textContent = same ? '实物接线与标准电路图一致。点图上的元件，实物图会同步选中。' : '当前实物接线与标准电路图的连接不同。画法不同但等效的接法，可以点“检查接线”确认。'; $('.dn').classList.toggle('diff', !same); }
      const html = dm === 'std' ? Lab.drawDiagram(D[vi], refSim(), obj.sel && obj.sel.q && obj.sel.q.id) : obj.autoSvg(); if (html !== dk) { dk = html; $('.dv').innerHTML = html; }
      document.querySelectorAll('[data-d]').forEach(b => b.setAttribute('aria-pressed', b.dataset.d === 'big' ? $('.stage').classList.contains('wide') : b.dataset.d === dm));
    };
    const std = []; const stdSim = () => std[vi] || (std[vi] = (() => { const s = new Sim(); for (const p of cur().parts) s.add(...p); for (const w of cur().wires) s.wire(...w.split(' ')); s.build(); return s; })());
    const stdTypes = () => Object.fromEntries(stdSim().parts.map(q => [q.id, q.type]));
    /* 标准图取实验台上同名元件的实时状态；元件被删掉时退回初始状态 */
    const refSim = () => ({ get: id => { const a = obj.sim.get(id), b = stdSim().get(id); return a && b && a.type === b.type ? (same ? a : Object.assign({}, a, { con: b.con })) : b; } });
    if (!e.kind) {
      const hl = id => { document.querySelectorAll('.hl').forEach(x => x.classList.remove('hl')); if (id) document.querySelectorAll(`.part[data-id="${id}"],.ds[data-p="${id}"]`).forEach(x => x.classList.add('hl')); };
      $('.stage').addEventListener('pointerover', ev => { const p = ev.target.closest('.part'), d = ev.target.closest('.ds'); hl(p ? p.dataset.id : d ? d.dataset.p : ''); });
      $('.dia').onclick = ev => { const b = ev.target.closest('[data-d]'), d = ev.target.closest('.ds'); if (b) { if (b.dataset.d === 'big') $('.stage').classList.toggle('wide'); else dm = b.dataset.d; dia(true); } else if (d) { const q = obj.sim.get(d.dataset.p); if (!q) return; if (q.type === 'sw' || q.type === 'spdt') { obj.push(); q.d.act(q, 't'); obj.sim.idx = null; } obj.sel = { q }; obj.place(); obj.inspect(); dia(true); } };
    }
    const mount = () => { if (obj) { obj.destroy(); live = live.filter(x => x !== obj); } obj = e.kind ? new Scene($('.host'), e.scene, { bar: barHtml() }) : new Bench($('.host'), { bar: barHtml(), load: cur(), tick: () => dia() }); live.push(obj); Lab.cur = obj; nk = ''; dia(true); show(); };
    const check = () => {
      const ref = new Bench(document.createElement('div'), { load: cur() }); ref.destroy();
      const bad = compare(ref.sim, obj.sim); const k = Object.keys(bad); if (!k.length) say('接线正确，可以开始实验', 'ok'); else { const id = k[0], q = ref.sim.get(id); say(`${q.p.label ? q.p.label + ' ' : ''}${q.d.name}：${bad[id]}${k.length > 1 ? `（另有 ${k.length - 1} 处不同）` : ''}`, 'bad'); }
    };
    $('.host').onclick = ev => { const x = ev.target.closest('[data-x]'), v = ev.target.closest('[data-v]'); if (v) { vi = +v.dataset.v; mount(); } if (!x) return; const k = x.dataset.x; if (k === 'rec') rec(); if (k === 're') mount(); if (k === 'self') { obj.clearWires(); say('导线已拆下，从接线柱拖线开始连接'); } if (k === 'chk') check(); };
    if (has) $('.data').onclick = ev => { const k = ev.target.dataset.r, R = rows(); if (k === 'rec') rec(); if (k === 'pop') { R.pop(); store.set('d-' + key(), R); show(); } if (k === 'clr') { R.length = 0; store.set('d-' + key(), R); show(); } if (k === 'cp') { const t = [T().map(c => c[1]).join('\t'), ...R.map(r => T().map(c => fmt(c, r)).join('\t'))].join('\n'); const ok = () => ev.target.textContent = '已复制'; try { navigator.clipboard.writeText(t).then(ok, () => ev.target.textContent = '无法复制'); } catch (x) { ev.target.textContent = '无法复制'; } } };
    const right = new Set(); $('.quiz').onclick = ev => { const b = ev.target.closest('[data-o]'); if (!b) return; const fs = b.closest('fieldset'), q = e.quiz[+fs.dataset.q], ok = +b.dataset.o === q[2]; fs.querySelectorAll('button').forEach(x => x.className = ''); b.className = ok ? 'yes' : 'no'; const w = $('.why', fs); w.hidden = false; w.textContent = ok ? '正确。' + q[3] : '再想想。回到实验里试一试。'; if (ok) { right.add(fs.dataset.q); if (right.size === e.quiz.length) { done[e.id] = 1; store.set('done', done); } } };
    mount(); onresize = () => show();
  }

  /* ---------- 自由实验台 ---------- */
  function free() {
    app.innerHTML = `<div class="wrap exp"><header><h1>自由实验台</h1><p class="goal">从“添加器材”里选仪器，自己设计电路。接线会保存在这台设备的浏览器里。</p></header><div class="host"></div><section class="dia free"><h2>对应的电路图</h2><div class="dv"></div><p class="dn">按上面的接线实时生成，元件位置与实物相同。</p></section></div>`;
    let fk = '', ft = 0; const fd = () => { const n = performance.now(); if (n - ft < 120 || !b) return; ft = n; const h = b.autoSvg(); if (h !== fk) { fk = h; $('.dv').innerHTML = h || '<p>先放几件器材。</p>'; } };
    let b; const sv = store.get('bench', null); b = new Bench($('.host'), { W: 1400, H: 800, hint: true, tick: () => fd(), bar: `<label class="ld">载入电路 <select id="ld"><option value="">选择一个实验</option>${list.filter(e => !e.kind).map(e => (e.vs || [0]).map((v, k) => `<option value="${e.id}/${k}">${e.t}${v ? '：' + v.n : ''}</option>`).join('')).join('')}</select></label><button data-x="clr">清空</button>` }); live.push(b); Lab.cur = b;
    if (sv) try { b.restore(sv); } catch (e) { } if (!b.sim.parts.length) b.load({ parts: [['cell', 'e', 120, 100, { n: 2 }], ['sw', 'k', 420, 105], ['lamp', 'l', 720, 160]], wires: ['e.+ k.a', 'k.b l.b', 'l.a e.-'] });
    b.cmd('add', $('[data-b="add"]')); $('.dv').onclick = ev => { const d = ev.target.closest('.ds'); if (d) { b.sel = { q: b.sim.get(d.dataset.p) }; b.place(); b.inspect(); } }; const t = setInterval(() => { if (b.dead) clearInterval(t); else store.set('bench', b.snap()); }, 1500);
    $('#ld').onchange = ev => { if (!ev.target.value) return; const [id, k] = ev.target.value.split('/'), e = EXPS.find(x => x.id === id); b.push(); b.load(e.vs ? e.vs[+k] : e); ev.target.value = ''; }; $('[data-x="clr"]').onclick = () => { b.push(); b.load({ parts: [], wires: [] }); };
  }

  /* ---------- 仪器图鉴 ---------- */
  function tools() {
    const cs = {}; for (const t in DEFS) (cs[DEFS[t].cat] = cs[DEFS[t].cat] || []).push(t);
    const extra = [['游标卡尺', c => Lab.vernier(c, 12.35, 20, 20), '测长度、内径、外径和深度。读数 = 主尺毫米数 + 对齐格数 × 精度，不估读。', '先看清是 10、20 还是 50 分度。'], ['螺旋测微器', c => Lab.micrometer(c, 6.728, 125), '精密测量小长度，如金属丝直径。读数 = 固定刻度 + 可动刻度 × 0.01 mm，估读到 0.001 mm。', '注意半毫米刻线是否露出。快接触时改用微调旋钮。']];
    app.innerHTML = `<div class="wrap exp"><header><h1>仪器图鉴</h1><p class="goal">${Object.keys(DEFS).length + 2} 种常用仪器和元件的外形、用途与使用要点。</p></header><div class="chips">${[...Object.keys(cs), '量具'].map(c => `<button data-c="${c}">${c}</button>`).join('')}</div>${Object.keys(cs).map(c => `<h2 id="c-${c}">${c}</h2><div class="tgrid">${cs[c].map(t => { const d = DEFS[t], q = posed(t); return `<article><div class="pic">${partSvg(q)}</div><svg class="symb" viewBox="0 0 ${d.w} ${d.h}" aria-label="电路符号">${(q.con = Object.fromEntries(d.terms.map(z => [z[0], 1])), d.sym(q))}</svg><h3>${d.name}</h3><p>${d.use}</p>${d.care ? `<p class="care">${d.care}</p>` : ''}</article>`; }).join('')}</div>`).join('')}<h2 id="c-量具">量具</h2><div class="tgrid two">${extra.map(x => `<article><div class="pic"><canvas width="1920" height="500"></canvas></div><h3>${x[0]}</h3><p>${x[2]}</p><p class="care">${x[3]}</p></article>`).join('')}</div></div>`;
    app.querySelectorAll('.two canvas').forEach((c, i) => { const g = c.getContext('2d'); g.scale(2, 2); extra[i][1](g); }); $('.chips').onclick = e => { const c = e.target.dataset.c; if (c) document.getElementById('c-' + c).scrollIntoView({ behavior: 'smooth' }); };
  }

  /* ---------- 读数练习 ---------- */
  const rnd = (a, b, s) => Math.round((a + Math.random() * (b - a)) / s) * s;
  const QS = {
    am: ['电流表', () => { const hi = Math.random() < .5, v = hi ? rnd(.3, 2.9, .05) : rnd(.06, .58, .01); return { p: ['am', v / (hi ? 3 : .6)], n: `接“−”和“${hi ? 3 : .6}”接线柱`, v, u: 'A', tol: hi ? .051 : .0101, d: 2, w: hi ? '每小格 0.1 A' : '每小格 0.02 A' }; }],
    vm: ['电压表', () => { const hi = Math.random() < .5, v = hi ? rnd(1.5, 14, .25) : rnd(.3, 2.9, .05); return { p: ['vm', v / (hi ? 15 : 3)], n: `接“−”和“${hi ? 15 : 3}”接线柱`, v, u: 'V', tol: hi ? .26 : .051, d: hi ? 1 : 2, w: hi ? '每小格 0.5 V' : '每小格 0.1 V' }; }],
    mm: ['多用电表', () => { const m = ['o1', 'o10', 'o100', 'v2.5', 'v10', 'v50', 'm10', 'm100'][Math.floor(Math.random() * 8)], k = +m.slice(1); if (m[0] === 'o') { const x = [3, 5, 6, 8, 10, 12, 14, 16, 18, 20, 25, 30, 40][Math.floor(Math.random() * 13)]; return { p: ['mm', 15 / (15 + x), { m }], n: `欧姆 ×${k} 挡`, v: x * k, u: 'Ω', tol: x * k * .06, d: 0, w: `读最上面的刻度 ${x}，再乘以 ${k}` }; } const f = rnd(.1, .94, .02); return { p: ['mm', f, { m }], n: m[0] === 'v' ? `直流电压 ${k} V 挡` : `直流电流 ${k} mA 挡`, v: f * k, u: m[0] === 'v' ? 'V' : 'mA', tol: k * .0105, d: 2, w: `满刻度代表 ${k}，每小格 ${+(k / 50).toFixed(3)}` }; }],
    rbox: ['电阻箱', () => { const v = rnd(10, 9999, .1); return { p: ['rbox', 0, { v: +v.toFixed(1) }], n: '各旋钮数字 × 倍率，再相加', v, u: 'Ω', tol: .05, d: 1, w: '从 ×1000 依次读到 ×0.1' }; }],
    v10: ['10 分度卡尺', () => { const v = rnd(3, 40, .1); return { c: g => Lab.vernier(g, v, 10, 20), v, u: 'mm', tol: .05, d: 1, w: '主尺整毫米数 + 对齐格数 × 0.1 mm', n: '以毫米为单位' }; }],
    v20: ['20 分度卡尺', () => { const v = rnd(3, 40, .05); return { c: g => Lab.vernier(g, v, 20, 20), v, u: 'mm', tol: .026, d: 2, w: '主尺整毫米数 + 对齐格数 × 0.05 mm', n: '以毫米为单位' }; }],
    v50: ['50 分度卡尺', () => { const v = rnd(3, 40, .02); return { c: g => Lab.vernier(g, v, 50, 20), v, u: 'mm', tol: .021, d: 2, w: '主尺整毫米数 + 对齐格数 × 0.02 mm', n: '以毫米为单位' }; }],
    mic: ['螺旋测微器', () => { const v = rnd(.4, 14, .001); return { c: g => Lab.micrometer(g, v, 125), v, u: 'mm', tol: .0031, d: 3, w: '固定刻度（看半毫米线）+ 可动刻度 × 0.01 mm，估读一位', n: '以毫米为单位' }; }]
  };
  function reading() {
    let k = store.get('rk', 'am'), q, ok = 0, all = 0; if (!QS[k]) k = 'am';
    app.innerHTML = `<div class="wrap exp"><header><h1>读数练习</h1><p class="goal">题目随机生成，按每种仪器的估读规则批改。</p></header><div class="chips">${Object.keys(QS).map(x => `<button data-k="${x}" aria-pressed="${x === k}">${QS[x][0]}</button>`).join('')}</div><div class="rd"><div class="face"></div><form><p class="ask"></p><label for="ans">读数 <span class="u"></span></label><input id="ans" inputmode="decimal" autocomplete="off"><div><button class="btn">提交</button> <button type="button" data-n>下一题</button></div><p class="res" role="status"></p><p class="score"></p></form></div></div>`;
    const next = () => { q = QS[k][1](); const f = $('.face'); f.className = 'face' + (q.c ? ' wide' : ''); if (q.c) { f.innerHTML = '<div class="scroll"><canvas width="1920" height="500" aria-label="量具刻度"></canvas></div>'; const g = $('canvas', f).getContext('2d'); g.scale(2, 2); q.c(g); } else { const x = posed(q.p[0], q.p[2]); x.s.f = q.p[1]; f.innerHTML = partSvg(x); } $('.ask').textContent = q.n; $('.u').textContent = '（' + q.u + '）'; $('#ans').value = ''; $('.res').textContent = ''; $('.res').className = 'res'; q.done = false; };
    $('.chips').onclick = e => { if (!e.target.dataset.k) return; k = e.target.dataset.k; store.set('rk', k); document.querySelectorAll('[data-k]').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === k)); next(); }; $('[data-n]').onclick = next;
    $('form').onsubmit = e => { e.preventDefault(); const s = $('#ans').value.trim().replace('，', '.').replace('。', '.'), v = parseFloat(s), r = $('.res'); if (!Number.isFinite(v)) { r.textContent = '请先填一个数字。'; return; } const y = Math.abs(v - q.v) <= q.tol + 1e-9; if (!q.done) { all++; if (y) ok++; q.done = true; } r.className = 'res ' + (y ? 'ok' : 'bad'); r.textContent = `${y ? '正确' : '不对'}，参考读数 ${q.v.toFixed(q.d)} ${q.u}。${q.w}。`; $('.score').textContent = `本次答对 ${ok} / ${all}`; }; next();
  }

  /* ---------- 路由 ---------- */
  function go() {
    live.forEach(x => x.destroy()); live = []; onresize = null; const h = decodeURIComponent(location.hash.slice(1)) || 'home', e = EXPS.find(x => x.id === h);
    e ? exp(e) : h === 'bench' ? free() : h === 'tools' ? tools() : h === 'reading' ? reading() : home();
    document.querySelectorAll('.top nav a').forEach(a => a.toggleAttribute('aria-current', a.getAttribute('href') === '#' + (e ? 'home' : h))); document.title = '电学实验室'; scrollTo(0, 0);
  }
  $('#defs').innerHTML = Lab.svgDefs; addEventListener('hashchange', go); go();
})();
