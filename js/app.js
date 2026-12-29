/* 页面：首页、实验目录、实验页、自由实验台、仪器图鉴、读数练习 */
(function () {
  const { EXPS, DEFS, Sim, Bench, Scene, util, esc, compare, F, fit, ic, tool, wide } = Lab, $ = (s, r = document) => r.querySelector(s), app = $('#app');
  const store = { get(k, d) { try { const v = JSON.parse(localStorage.getItem('dxlab-' + k)); return v == null ? d : v; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('dxlab-' + k, JSON.stringify(v)); } catch (e) { } } };
  const done = store.get('done', {}), rowsOf = {}; let live = [];
  const ORDER = ['电流和电路', '电压 电阻', '欧姆定律', '电功率', '生活用电', '电与磁', '静电场', '恒定电流', '电能 能量守恒定律', '磁场', '电磁感应', '交变电流', '电磁振荡与传感器', '原子物理中的电学'];
  const list = [...EXPS].sort((a, b) => (a.st === b.st ? 0 : a.st === '初中' ? -1 : 1) || ORDER.indexOf(a.ch) - ORDER.indexOf(b.ch));

  /* ---------- 图像：数据点 + 拟合线 ---------- */
  function plot(host, rows, cols, P) {
    const lab = k => (cols.find(c => c[0] === k) || [])[1] || k, pts = rows.map(r => ({ x: r[P.x], y: r[P.y], g: P.g ? r[P.g] : '' })).filter(p => Number.isFinite(p.x) && Number.isFinite(p.y));
    const W = Math.max(260, host.clientWidth || 340), H = host.clientHeight > 120 ? host.clientHeight : 240, m = { l: 48, r: 14, t: 26, b: 38 };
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
      q.forEach(p => { const x = sx(p.x), y = sy(p.y), t = `${lab(P.x)} = ${+p.x.toPrecision(4)}，${lab(P.y)} = ${+p.y.toPrecision(4)}`; d += `<g class="pt ${c}" data-t="${esc(t)}" data-x="${x}" data-y="${y}" tabindex="0" role="img" aria-label="${esc(t)}"><circle cx="${x}" cy="${y}" r="14" fill="transparent" stroke="none"/>${i === 0 ? `<circle cx="${x}" cy="${y}" r="5"/>` : i === 1 ? `<rect x="${x - 4.6}" y="${y - 4.6}" width="9.2" height="9.2"/>` : `<path d="M${x} ${y - 6}l6 10.5h-12z"/>`}</g>`; });
    });
    if (ln) f += `<path class="ln s1" d="M${sx(X[0])} ${sy(ln.k * X[0] + ln.b)}L${sx(X[1])} ${sy(ln.k * X[1] + ln.b)}"/>`;
    host.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(lab(P.y))} 随 ${esc(lab(P.x))} 变化的图像"><defs><clipPath id="pc"><rect x="${m.l}" y="${m.t - 4}" width="${W - m.l - m.r}" height="${H - m.t - m.b + 8}"/></clipPath></defs>${g}<path class="ax" d="M${m.l} ${m.t - 8}V${H - m.b}H${W - m.r}"/><text class="al" x="${m.l}" y="13" text-anchor="middle">${esc(lab(P.y))}</text><text class="al" x="${W - m.r}" y="${H - 5}" text-anchor="end">${esc(lab(P.x))}</text><g clip-path="url(#pc)">${f}</g>${d}${pts.length ? '' : `<text class="no" x="${W / 2}" y="${H / 2 - 12}" text-anchor="middle">记录数据后自动描点</text>`}</svg>${P.g && gs.length > 1 ? `<div class="lg">${gs.map((k, i) => `<span class="s${i + 1}"><i></i>${esc(lab(P.g))}：${esc(k)}</span>`).join('')}</div>` : ''}<div class="tip2" hidden></div>`;
    const tp = $('.tip2', host), sh = e => { const p = e.target.closest('.pt'); tp.hidden = !p; if (p) { tp.textContent = p.dataset.t; tp.style.left = Math.min(W - 190, Math.max(4, +p.dataset.x - 90)) + 'px'; tp.style.top = (+p.dataset.y > 90 ? +p.dataset.y - 48 : +p.dataset.y + 16) + 'px'; } }; host.onpointerover = sh; host.onfocusin = sh;
  }
  const fmt = (c, r) => { const v = r[c[0]]; return typeof v === 'number' ? Number.isFinite(v) ? v.toFixed(c[3] == null ? 2 : c[3]) : v === Infinity ? '∞' : '—' : v == null ? '—' : v; };

  /* 数字和单位之间不换行 */
  const nb = s => String(s).replace(/(\d) (?=[A-Za-zΩμ℃])/g, '$1\u00a0');

  /* ---------- 器材图 ---------- */
  function posed(t, p) {
    const s = new Sim(), q = s.add(t, 'a', 0, 0, Object.assign({}, { lamp: { label: '' }, sw: { on: true }, emag: {}, solen: { core: true } }[t], p)); q.con = { lo: 1 };
    Object.assign(q.s, { am: { f: .62 }, vm: { f: .55 }, galv: { f: .4 }, head: { f: .5 }, lamp: { pw: q.p.u * q.p.i }, bulb: { pw: q.p.u * q.p.i }, led: { ia: .012 }, oersted: { f: .8 }, solen: { f: .9 }, emag: { ni: 50 }, mm: { f: .55 }, heater: { T: 46 }, dmm: { f: 4.52, f2: 20 }, pen: { lit: true }, kwh: { n: .45 } }[t]);
    if (t === 'emag') q.i = { a: .5, b: .5 }; if (t === 'sensor') { for (let i = 0; i < 250; i++) q.s.h.push(q.p.fs * .85 * Math.exp(-i / 180) * Math.cos(i / 16)); } if (t === 'scope') { for (let i = 0; i < 540; i++) q.s.a.push(12 * Math.sin(i / 21.3)); } if (t === 'mm' && !(p && p.m)) q.p.m = 'o10';
    return q;
  }
  function partSvg(q, b = 26) { const d = q.d; return `<svg viewBox="${-b} ${-b} ${d.w + 2 * b} ${d.h + 2 * b}" aria-hidden="true">${d.draw(q)}${d.live ? d.live(q) : ''}${d.terms.map(t => `<g transform="translate(${t[1]} ${t[2]})"><circle r="8" fill="${t[5]}" stroke="#0007"/><circle r="4.2" fill="#fff" opacity=".38"/></g>`).join('')}</svg>`; }

  const ICONS = {}; Lab.icon = t => ICONS[t] || (ICONS[t] = partSvg(posed(t, t === 'sw' ? { on: false } : {}), 12));

  /* ---------- 实验目录：宽屏常驻左侧，手机上是抽屉 ---------- */
  const navEl = $('#nav'), B = document.body, shown = new Set(); let flt = store.get('flt', 'all'), kw = '';
  const MARK = '<svg class="ok" viewBox="0 0 12 12" role="img" aria-label="已完成"><path d="M2 6.500l2.600 2.600L10 3.500"/></svg>';
  function count() { $('.cnt').textContent = `已完成 ${EXPS.filter(e => done[e.id]).length} / ${EXPS.length}`; }
  const picked = () => list.filter(e => (flt === 'all' || flt === e.st || flt === 'must' && e.must || flt === 'todo' && !done[e.id]) && (!kw || (e.t + e.tools + e.ch + e.goal).toLowerCase().includes(kw.toLowerCase())));
  const FIND = () => `<input type="search" placeholder="查找实验或仪器" aria-label="查找实验或仪器" value="${esc(kw)}"><select aria-label="筛选实验">${[['all', '全部'], ['初中', '初中'], ['高中', '高中'], ['must', '必做'], ['todo', '未完成']].map(([k, n]) => `<option value="${k}"${flt === k ? ' selected' : ''}>${n}</option>`).join('')}</select>`;
  const finder = (box, draw) => { box.innerHTML = FIND(); $('input', box).oninput = e => { kw = e.target.value.trim(); draw(); }; $('select', box).onchange = e => { flt = e.target.value; store.set('flt', flt); draw(); }; };
  function tree() {
    const L = picked(), all = !!kw || flt === 'must' || flt === 'todo';
    let h = ''; for (const st of ['初中', '高中']) { const S = L.filter(e => e.st === st); if (!S.length) continue; h += `<h2>${st}</h2>`; for (const ch of ORDER) { const C = S.filter(e => e.ch === ch); if (C.length) h += `<details data-ch="${st + ch}"${all || shown.has(st + ch) ? ' open' : ''}><summary>${ch}<small>${C.length}</small></summary>${C.map(e => `<a href="#${e.id}"${e.id === cid ? ' aria-current="page"' : ''}><span>${e.t}${e.must ? '<em>必做</em>' : ''}</span>${done[e.id] ? MARK : ''}</a>`).join('')}</details>`; } }
    $('.tree').innerHTML = h || '<p class="none">没有匹配的实验，换个词试试。</p>'; count();
  }
  navEl.innerHTML = '<div class="find"></div><div class="tree"></div>';
  navEl.addEventListener('toggle', e => { const c = e.target.dataset.ch; if (!c || kw || flt === 'must' || flt === 'todo') return; if (e.target.open) shown.add(c); else shown.delete(c); }, true);
  const drawer = o => { B.classList.toggle('open', o); $('.mn').setAttribute('aria-expanded', o); };
  $('.mn').onclick = () => drawer(!B.classList.contains('open')); $('.shade').onclick = () => drawer(false); addEventListener('keydown', e => { if (e.key === 'Escape') drawer(false); });

  /* ---------- 首页：全部实验按章节列出，指到哪个就在旁边显示它的电路图 ---------- */
  const PV = {};
  /* 一个实验的预览图：接线实验用标准电路图，情景实验画一帧画面 */
  function preview(e) {
    if (PV[e.id]) return PV[e.id]; const d = document.createElement('div');
    if (e.kind) { d.className = 'sc1'; d.innerHTML = '<canvas width="960" height="500"></canvas>'; const s = Object.assign({}, e.scene.s, { t: .8 }), g = d.firstChild.getContext('2d'); if (e.scene.init) e.scene.init(s); if (e.id === 'rail') s.on = true; g.lineCap = g.lineJoin = 'round'; for (let i = 0; i < 24; i++) { g.clearRect(0, 0, 960, 500); s.t += .016; e.scene.draw(g, s, .016); } }
    else { d.className = 'dv'; const v = (e.vs || [e])[0], s = new Sim(); for (const p of v.parts) s.add(...p); for (const w of v.wires) s.wire(...w.split(' ')); s.build(); d.innerHTML = Lab.drawDiagram(Lab.diagramOf(e.id, 0), s); }
    return PV[e.id] = d;
  }
  function home() {
    const last = EXPS.find(e => e.id === store.get('last', '')), sets = e => (e.vs || [0]).reduce((n, v, i) => n + store.get('d-' + e.id + (e.vs && e.vs[i].table ? '-' + i : ''), []).length, 0);
    app.innerHTML = `<div class="home"><div class="toc"><div class="find"></div><div class="lst"></div></div><aside><section class="pv"></section><nav class="ent">${[['bench', 'lamp', '自由实验台', '自己选器材，搭任意电路'], ['tools', 'mm', '仪器图鉴', '44 种仪器的用途和用法'], ['reading', 'am', '读数练习', '电表、电阻箱、卡尺、测微器']].map(([h, p, t, s]) => `<a href="#${h}">${Lab.icon(p)}<span><b>${t}</b><small>${s}</small></span></a>`).join('')}</nav></aside></div>`;
    const pv = $('.pv'), roomy = () => matchMedia('(min-width:700px)').matches; let on = null, tm = 0;
    const show = e => { if (!e || e === on) return; on = e; const go = e === last, n = go ? sets(e) : 0; pv.innerHTML = `<h2><small>${go ? '上次做到' : e.st + '　' + e.ch}</small>${e.t}</h2><div class="pic"></div><p>${nb(e.goal)}</p><p class="tl2">${e.vs ? '包含：' + e.vs.map(v => v.n).join('、') + '<br>' : ''}器材：${e.tools}</p><a class="btn" href="#${e.id}">${go ? '继续做' : '开始实验'}</a>${n ? `<span class="had">已记录 ${n} 组数据</span>` : ''}`; $('.pic', pv).append(preview(e)); };
    const draw = () => {
      const L = picked(), open = !!kw || flt === 'must' || flt === 'todo'; let h = '';
      for (const st of ['初中', '高中']) { const S = L.filter(e => e.st === st); if (!S.length) continue; h += `<h2>${st}<small>${S.length} 个实验</small></h2>`; for (const ch of ORDER) { const C = S.filter(e => e.ch === ch); if (C.length) h += `<section class="ch${open || shown.has(st + ch) || last && last.st === st && last.ch === ch ? ' open' : ''}" data-ch="${st + ch}"><h3><button aria-expanded="false">${ch}<small>${C.length}</small></button></h3><div>${C.map(e => `<a href="#${e.id}" data-e="${e.id}"><span>${e.t}${e.must ? '<em>必做</em>' : ''}</span>${done[e.id] ? MARK : ''}</a>`).join('')}</div></section>`; } }
      $('.lst').innerHTML = h || '<p class="none">没有匹配的实验，换个词试试。</p>'; fold();
    };
    const fold = () => document.querySelectorAll('.ch').forEach(c => $('button', c).setAttribute('aria-expanded', roomy() || c.classList.contains('open')));
    finder($('.home .find'), draw); draw(); show(last || list[0]); count();
    $('.lst').onclick = e => { const b = e.target.closest('h3 button'); if (!b || roomy()) return; const c = b.closest('.ch'), o = c.classList.toggle('open'); if (o) shown.add(c.dataset.ch); else shown.delete(c.dataset.ch); fold(); };
    /* 稍停一下再换预览，免得鼠标划过时闪来闪去 */
    const at = e => { const a = e.target.closest('[data-e]'); clearTimeout(tm); if (a) tm = setTimeout(() => show(EXPS.find(x => x.id === a.dataset.e)), e.type === 'focusin' ? 0 : 90); }; let was = null; $('.lst').addEventListener('pointermove', e => { /* 页面刚打开时鼠标恰好停在列表上不算 */ const a = e.target.closest('[data-e]'); if (e.pointerType === 'mouse' && (e.movementX || e.movementY) && a !== was) { was = a; at(e); } }); $('.lst').addEventListener('focusin', at); onresize = fold; live.push({ destroy() { clearTimeout(tm); } });
  }

  /* ---------- 双栏：窄屏上半是实验台，下半用标签切换；宽屏各块同时显示 ---------- */
  const TABS = { prop: '参数', step: '步骤', dia: '电路图', data: '数据', why: '原理', quiz: '习题', tray: '器材' };
  function panes(root, keys, first) {
    const bar = $('.tabs', root); let ratio = store.get('split', .5); bar.innerHTML = keys.map(k => `<button role="tab" data-t="${k}">${TABS[k]}</button>`).join('');
    const pick = k => { root.dataset.tab = k; bar.querySelectorAll('button').forEach(b => b.setAttribute('aria-selected', b.dataset.t === k)); $('.side', root).scrollTop = 0; }; bar.onclick = e => { const b = e.target.closest('[data-t]'); if (b) pick(b.dataset.t); }; pick(first);
    /* 分界线可以上下拖（横屏左右拖），比例会记住 */
    const g = $('.grip', root), set = r => { ratio = Math.max(.28, Math.min(.75, r)); root.style.setProperty('--sp', (ratio * 100).toFixed(1) + '%'); }; set(ratio); let on = false;
    g.onpointerdown = e => { on = true; g.setPointerCapture(e.pointerId); e.preventDefault(); }; g.onpointermove = e => { if (!on) return; const r = root.getBoundingClientRect(); set(innerWidth > innerHeight ? (e.clientX - r.left) / r.width : (e.clientY - r.top) / r.height); }; g.onpointerup = g.onpointercancel = () => { on = false; store.set('split', ratio); };
    g.onkeydown = e => { const d = { ArrowUp: -.04, ArrowLeft: -.04, ArrowDown: .04, ArrowRight: .04 }[e.key]; if (d) { e.preventDefault(); set(ratio + d); store.set('split', ratio); } };
    return pick;
  }
  const SPLIT = '<div class="grip" role="separator" tabindex="0" aria-label="拖动调整上下两栏的大小"></div><div class="tabs" role="tablist"></div>';

  /* ---------- 实验页 ---------- */
  function exp(e) {
    const i = list.indexOf(e), pv = list[i - 1], nx = list[i + 1]; let vi = 0, obj; const has = !!(e.table || e.vs && e.vs[0].table);
    app.innerHTML = `<div class="lab"><div class="mid"><header class="ttl"><h1>${e.t}</h1><p>${nb(e.goal)}</p><nav>${pv ? `<a href="#${pv.id}" title="${pv.t}">上一个</a>` : ''}${nx ? `<a href="#${nx.id}" title="${nx.t}">下一个</a>` : ''}</nav></header><div class="host"></div></div>${SPLIT}
      <div class="side"><section class="prop" data-s="prop"></section>
      ${e.kind ? '' : `<section class="dia" data-s="dia"><div class="h"><h2>电路图</h2><div class="seg" role="group" aria-label="电路图类型"><button data-d="std">标准</button><button data-d="mine">我的接线</button></div><button class="wd" data-d="big" aria-pressed="false">放大</button></div><div class="dv"></div><p class="dn"></p></section>`}
      <section class="step" data-s="step"><h2>实验步骤</h2><ol>${e.steps.map(s => `<li>${nb(s)}</li>`).join('')}</ol><p class="tl2">器材：${e.tools}</p></section>
      <section class="why" data-s="why"><h2>实验原理</h2><p>${nb(e.why)}</p><h2>注意事项</h2><ul>${e.note.map(s => `<li>${nb(s)}</li>`).join('')}</ul></section>
      <section class="quiz" data-s="quiz"><h2>习题</h2>${e.quiz.map((q, k) => `<fieldset data-q="${k}"><legend>${k + 1}. ${nb(q[0])}（　　）</legend>${q[1].map((o, j) => `<button data-o="${j}"><i>${'ABCDEF'[j]}</i><span>${nb(o)}</span></button>`).join('')}<p class="ans" hidden></p></fieldset>`).join('')}</section></div></div>`;
    const lab = $('.lab'), dock = document.createElement('section'); dock.className = 'data'; dock.dataset.s = 'data'; if (has) dock.innerHTML = `<div class="h"><h2>数据记录</h2><div><button data-r="rec">记录数据</button><button data-r="pop">删除末行</button><button data-r="clr">清空</button><button data-r="cp">复制表格</button></div></div><div class="tb"></div><div class="pl"></div><div class="con" hidden></div>`;
    const pick = panes(lab, ['prop', 'step', ...(e.kind ? [] : ['dia']), ...(has ? ['data'] : []), 'why', 'quiz'], e.kind ? 'prop' : 'step');
    /* 数据区宽屏放在实验台下方，窄屏归到标签里；参数面板平时在侧栏，全屏时回到实验台里 */
    const arrange = () => { if (has) (wide() ? $('.mid') : $('.side')).append(dock); if (obj) (Lab.full ? obj.el : $('.prop')).append(obj.insp); };
    arrange();
    const cur = () => e.vs ? e.vs[vi] : e, T = () => cur().table || e.table, key = () => e.id + (cur().table && e.vs ? '-' + vi : ''), rows = () => rowsOf[key()] || (rowsOf[key()] = store.get('d-' + key(), []));
    const say = (t, c = '') => { const s = $('.say'); if (s) { s.textContent = t; s.className = 'say ' + c; clearTimeout(say.t); if (c !== 'bad') say.t = setTimeout(() => { s.textContent = ''; }, 4000); } };
    const show = () => {
      if (!has) return; const t = T(), R = rows(); $('.tb').innerHTML = `<table><thead><tr><th>次数</th>${t.map(c => `<th>${c[1]}</th>`).join('')}</tr></thead><tbody>${R.map((r, k) => `<tr><td>${k + 1}</td>${t.map(c => `<td>${esc(fmt(c, r))}</td>`).join('')}</tr>`).join('') || `<tr><td colspan="${t.length + 1}" class="empty">还没有数据。操作实验后点“记录数据”。</td></tr>`}</tbody></table>`;
      const P = cur().plot || e.plot; $('.pl').hidden = !P; dock.classList.toggle('np', !P); $('.tb').scrollTop = 1e6; if (P) plot($('.pl'), R, t, P); const S = R.length ? (cur().sum || e.sum)(R) : ''; $('.con').hidden = !S; $('.con').innerHTML = S ? `<b>结论</b>${esc(S)}` : '';
    };
    const rec = () => { const r = {}, c = obj.sim || obj.s; /* 等指针稳定再读数；含动态过程的电路按当时的示数记录 */ if (obj.sim && !c.idx) c.build(); if (obj.sim && !c.parts.some(q => q.d.dyn || ['heater', 'kwh', 'motor'].includes(q.type))) c.settle(.6); for (const [k, , g, , f] of T()) r[k] = g ? g(c) : f(r); for (const k in r) if (typeof r[k] === 'number' && !Number.isFinite(r[k])) r[k] = r[k] === Infinity ? '∞' : null; const R = rows(); R.push(r); if (R.length > 60) R.shift(); store.set('d-' + key(), R); show(); say(`已记录第 ${R.length} 组数据`, 'ok'); };
    const barHtml = () => (e.vs ? `<div class="seg" role="group" aria-label="实验方案">${e.vs.map((v, k) => `<button data-v="${k}" aria-pressed="${k === vi}">${v.n}</button>`).join('')}</div>` : '') + (e.kind ? '' : tool('data-x="self"', 'self', '拆掉导线自己接', '自己接线') + tool('data-x="chk"', 'chk', '检查接线') + tool('data-x="re"', 're', '恢复原样')) + (has ? tool('data-x="rec"', 'rec', '记录数据') : '') + '<span class="say" role="status"></span>';
    /* 电路图面板：与实物图实时对应，悬停或点选任一边，另一边同步高亮 */
    let dm = 'std', dk = '', nk = '', same = true, dt = 0; const D = [];
    const dia = force => {
      if (e.kind || !obj) return; const now = performance.now(); if (!force && now - dt < 90) return; dt = now; const s = obj.sim;
      const nets = s.wires.map(w => w.a + w.b).join(); if (nets !== nk) { nk = nets; const d = D[vi] || (D[vi] = Lab.diagramOf(e.id, vi)); same = JSON.stringify(Lab.simNets(s)) === JSON.stringify(Lab.diagramNets(d, stdTypes())); $('.dn').textContent = same ? '与实物接线一致。点元件可在实物上选中。' : '实物接线和标准图不同。等效的接法可以点“检查接线”确认。'; $('.dn').classList.toggle('diff', !same); }
      const html = dm === 'std' ? Lab.drawDiagram(D[vi], refSim(), obj.sel && obj.sel.q && obj.sel.q.id) : obj.autoSvg(); if (html !== dk) { dk = html; $('.dv').innerHTML = html; }
      document.querySelectorAll('[data-d]').forEach(b => b.setAttribute('aria-pressed', b.dataset.d === 'big' ? lab.classList.contains('big') : b.dataset.d === dm));
    };
    const std = []; const stdSim = () => std[vi] || (std[vi] = (() => { const s = new Sim(); for (const p of cur().parts) s.add(...p); for (const w of cur().wires) s.wire(...w.split(' ')); s.build(); return s; })());
    const stdTypes = () => Object.fromEntries(stdSim().parts.map(q => [q.id, q.type]));
    /* 标准图取实验台上同名元件的实时状态；元件被删掉时退回初始状态 */
    const refSim = () => ({ get: id => { const a = obj.sim.get(id), b = stdSim().get(id); return a && b && a.type === b.type ? (same ? a : Object.assign({}, a, { con: b.con })) : b; } });
    if (!e.kind) {
      const hl = id => { document.querySelectorAll('.hl').forEach(x => x.classList.remove('hl')); if (id) document.querySelectorAll(`.part[data-id="${id}"],.ds[data-p="${id}"]`).forEach(x => x.classList.add('hl')); };
      lab.addEventListener('pointerover', ev => { const p = ev.target.closest('.part'), d = ev.target.closest('.ds'); hl(p ? p.dataset.id : d ? d.dataset.p : ''); });
      $('.dia').onclick = ev => { const b = ev.target.closest('[data-d]'), d = ev.target.closest('.ds'); if (b) { if (b.dataset.d === 'big') lab.classList.toggle('big'); else dm = b.dataset.d; dia(true); } else if (d) { const q = obj.sim.get(d.dataset.p); if (!q) return; if (q.type === 'sw' || q.type === 'spdt') { obj.push(); q.d.act(q, 't'); obj.sim.idx = null; } obj.sel = { q }; obj.place(); obj.inspect(); dia(true); } };
    }
    const opt = { bar: '', onfull: () => arrange(), onsel: () => { if (!wide() && !Lab.full) pick('prop'); } };
    const mount = () => { if (obj) { obj.insp.remove(); obj.destroy(); live = live.filter(x => x !== obj); } obj = e.kind ? new Scene($('.host'), e.scene, Object.assign({}, opt, { bar: barHtml() })) : new Bench($('.host'), Object.assign({}, opt, { bar: barHtml(), load: cur(), tick: () => dia() })); live.push(obj); Lab.cur = obj; nk = ''; arrange(); dia(true); show(); };
    const check = () => {
      const ref = new Bench(document.createElement('div'), { load: cur(), mini: true }); ref.destroy();
      const bad = compare(ref.sim, obj.sim); const k = Object.keys(bad); if (!k.length) say('接线正确，可以开始实验', 'ok'); else { const id = k[0], q = ref.sim.get(id); say(`${q.p.label ? q.p.label + ' ' : ''}${q.d.name}：${bad[id]}${k.length > 1 ? `（另有 ${k.length - 1} 处不同）` : ''}`, 'bad'); }
    };
    $('.host').onclick = ev => { const x = ev.target.closest('[data-x]'), v = ev.target.closest('[data-v]'); if (v) { vi = +v.dataset.v; mount(); } if (!x) return; const k = x.dataset.x; if (k === 'rec') rec(); if (k === 're') mount(); if (k === 'self') { obj.clearWires(); say('导线已拆下，从接线柱拖线开始连接'); if (!wide()) pick('dia'); } if (k === 'chk') check(); };
    if (has) dock.onclick = ev => { const k = ev.target.dataset.r, R = rows(); if (k === 'rec') rec(); if (k === 'pop') { R.pop(); store.set('d-' + key(), R); show(); } if (k === 'clr') { R.length = 0; store.set('d-' + key(), R); show(); } if (k === 'cp') { const t = [T().map(c => c[1]).join('\t'), ...R.map(r => T().map(c => fmt(c, r)).join('\t'))].join('\n'); const say2 = ok => ev.target.textContent = ok ? '已复制' : '无法复制', old = () => { const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;top:0;opacity:0'; document.body.append(a); a.select(); let r = false; try { r = document.execCommand('copy'); } catch (x) { } a.remove(); say2(r); }; /* 局域网和本地文件里没有新式剪贴板接口，用旧办法 */ if (navigator.clipboard && isSecureContext) navigator.clipboard.writeText(t).then(() => say2(true), old); else old(); } };
    const right = new Set(); $('.quiz').onclick = ev => { const b = ev.target.closest('[data-o]'); if (!b) return; const fs = b.closest('fieldset'), q = e.quiz[+fs.dataset.q], ok = +b.dataset.o === q[2]; fs.querySelectorAll('button').forEach(x => x.className = ''); b.className = ok ? 'yes' : 'no'; const w = $('.ans', fs); w.hidden = false; w.textContent = ok ? '正确。' + q[3] : '再想想。回到实验里试一试。'; if (ok) { right.add(fs.dataset.q); if (right.size === e.quiz.length) { done[e.id] = 1; store.set('done', done); tree(); } } };
    let ww = ''; mount(); onresize = () => { const k = innerWidth + (wide() ? 'x' + innerHeight : ''); if (k !== ww) { ww = k; arrange(); show(); } };
  }

  /* ---------- 自由实验台 ---------- */
  function free() {
    const g = {}; for (const t in DEFS) (g[DEFS[t].cat] = g[DEFS[t].cat] || []).push(t);
    app.innerHTML = `<div class="lab free"><div class="mid"><div class="host"></div></div>${SPLIT}<div class="side"><section class="prop" data-s="prop"></section><section class="dia" data-s="dia"><h2>电路图</h2><div class="dv"></div></section><section class="tray" data-s="tray" aria-label="器材">${Object.keys(g).map(c => `<h2>${c}</h2><div>${g[c].map(t => `<button data-new="${t}" title="${DEFS[t].name}">${Lab.icon(t)}<span>${DEFS[t].name.replace(/（.*/, '')}</span></button>`).join('')}</div>`).join('')}</section></div></div>`;
    const lab = $('.lab'), pick = panes(lab, ['tray', 'prop', 'dia'], 'tray'), tray = $('.tray'), arrange = () => { (wide() ? lab : $('.side')).append(tray); if (b) (Lab.full ? b.el : $('.prop')).append(b.insp); };
    let fk = '', ft = 0; const fd = () => { const n = performance.now(); if (n - ft < 120 || !b) return; ft = n; const h = b.autoSvg(); if (h !== fk) { fk = h; $('.dv').innerHTML = h || '<p>先放几件器材。</p>'; } };
    /* 点一下器材放到空位；用鼠标可以直接拖到想要的位置 */
    let dg = null; tray.addEventListener('click', e => { const t = e.target.closest('[data-new]'); if (t && !(dg && dg.moved)) b.addNew(t.dataset.new); dg = null; });
    tray.addEventListener('pointerdown', e => { const t = e.target.closest('[data-new]'); dg = null; if (t && e.pointerType === 'mouse' && !e.button) { dg = { t: t.dataset.new, x: e.clientX, y: e.clientY, el: t }; e.preventDefault(); } });
    const mv = e => { if (!dg) return; if (!dg.moved && Math.hypot(e.clientX - dg.x, e.clientY - dg.y) < 6) return; if (!dg.moved) { dg.moved = true; dg.g = dg.el.querySelector('svg').cloneNode(true); dg.g.classList.add('fly'); const k = b.svg.getBoundingClientRect().width / b.W; dg.g.style.width = (DEFS[dg.t].w + 24) * k + 'px'; document.body.append(dg.g); } dg.g.style.left = e.clientX + 'px'; dg.g.style.top = e.clientY + 'px'; };
    const dp = e => { if (!dg || !dg.moved) return; dg.g.remove(); const r = $('.board').getBoundingClientRect(); if (e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom) b.addNew(dg.t, ...b.pt(e)); setTimeout(() => { dg = null; }); };
    addEventListener('pointermove', mv); addEventListener('pointerup', dp); live.push({ destroy() { removeEventListener('pointermove', mv); removeEventListener('pointerup', dp); } });
    var b; const sv = store.get('bench', null); b = new Bench($('.host'), { W: 1400, H: 800, hint: true, tray: true, onfull: () => arrange(), onsel: () => { if (!wide() && !Lab.full) pick('prop'); }, tick: () => fd(), bar: `<label class="ld"><select id="ld" aria-label="载入实验电路"><option value="">载入实验电路…</option>${list.filter(e => !e.kind).map(e => (e.vs || [0]).map((v, k) => `<option value="${e.id}/${k}">${e.t}${v ? '：' + v.n : ''}</option>`).join('')).join('')}</select></label>${tool('data-x="clr"', 're', '清空实验台', '清空')}` }); arrange(); live.push(b); Lab.cur = b;
    if (sv) try { b.restore(sv); } catch (e) { } if (!b.sim.parts.length) b.load({ parts: [['cell', 'e', 120, 100, { n: 2 }], ['sw', 'k', 420, 105], ['lamp', 'l', 720, 160]], wires: ['e.+ k.a', 'k.b l.b', 'l.a e.-'] });
    let wd = wide(); onresize = () => { if (wide() !== wd) { wd = wide(); arrange(); } }; $('.dv').onclick = ev => { const d = ev.target.closest('.ds'); if (d) { b.sel = { q: b.sim.get(d.dataset.p) }; b.place(); b.inspect(); } }; const t = setInterval(() => { if (b.dead) clearInterval(t); else store.set('bench', b.snap()); }, 1500);
    $('#ld').onchange = ev => { if (!ev.target.value) return; const [id, k] = ev.target.value.split('/'), e = EXPS.find(x => x.id === id); b.push(); b.load(e.vs ? e.vs[+k] : e); ev.target.value = ''; }; $('[data-x="clr"]').onclick = () => { b.push(); b.load({ parts: [], wires: [] }); };
  }

  /* ---------- 仪器图鉴 ---------- */
  function tools() {
    const cs = {}; for (const t in DEFS) (cs[DEFS[t].cat] = cs[DEFS[t].cat] || []).push(t);
    const extra = [['游标卡尺', c => Lab.vernier(c, 12.35, 20, 20), '测长度、内径、外径和深度。读数 = 主尺毫米数 + 对齐格数 × 精度，不估读。', '先看清是 10、20 还是 50 分度。'], ['螺旋测微器', c => Lab.micrometer(c, 6.728, 125), '精密测量小长度，如金属丝直径。读数 = 固定刻度 + 可动刻度 × 0.01 mm，估读到 0.001 mm。', '注意半毫米刻线是否露出。快接触时改用微调旋钮。']];
    app.innerHTML = `<div class="page"><header><h1>仪器图鉴</h1></header><div class="chips">${[...Object.keys(cs), '量具'].map(c => `<button data-c="${c}">${c}</button>`).join('')}</div>${Object.keys(cs).map(c => `<h2 id="c-${c}">${c}</h2><div class="tgrid">${cs[c].map(t => { const d = DEFS[t], q = posed(t); return `<article><div class="pic">${partSvg(q)}</div><div class="symb dv">${(q.con = Object.fromEntries(d.terms.map(z => [z[0], 1])), Lab.drawDiagram({ s: [{ id: 'a', x: 0, y: 0, o: 'h', n: 1 }], w: [], raw: true, bare: true }, { get: () => q }))}</div><h3>${d.name}</h3><p>${d.use}</p>${d.care ? `<p class="care">${d.care}</p>` : ''}</article>`; }).join('')}</div>`).join('')}<h2 id="c-量具">量具</h2><div class="tgrid two">${extra.map(x => `<article><div class="pic"><canvas width="1920" height="500"></canvas></div><h3>${x[0]}</h3><p>${x[2]}</p><p class="care">${x[3]}</p></article>`).join('')}</div></div>`;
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
    app.innerHTML = `<div class="page read"><header><h1>读数练习</h1></header><div class="chips">${Object.keys(QS).map(x => `<button data-k="${x}" aria-pressed="${x === k}">${QS[x][0]}</button>`).join('')}</div><div class="rd"><div class="face"></div><form><p class="ask"></p><label for="ans">读数 <span class="u"></span></label><input id="ans" inputmode="decimal" autocomplete="off"><div><button class="btn">提交</button><button type="button" data-n>下一题</button></div><p class="res" role="status"></p><p class="score"></p></form></div></div>`;
    const next = () => { q = QS[k][1](); const f = $('.face'); f.className = 'face' + (q.c ? ' wide' : ''); if (q.c) { f.innerHTML = '<div class="scroll"><canvas width="1920" height="500" aria-label="量具刻度"></canvas></div>'; const g = $('canvas', f).getContext('2d'); g.scale(2, 2); q.c(g); } else { const x = posed(q.p[0], q.p[2]); x.s.f = q.p[1]; f.innerHTML = partSvg(x); } $('.ask').textContent = q.n; $('.u').textContent = '（' + q.u + '）'; $('#ans').value = ''; $('.res').textContent = ''; $('.res').className = 'res'; q.done = false; };
    $('.chips').onclick = e => { if (!e.target.dataset.k) return; k = e.target.dataset.k; store.set('rk', k); document.querySelectorAll('[data-k]').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === k)); next(); }; $('[data-n]').onclick = next;
    $('form').onsubmit = e => { e.preventDefault(); const s = $('#ans').value.trim().replace('，', '.').replace('。', '.'), v = parseFloat(s), r = $('.res'); if (!Number.isFinite(v)) { r.textContent = '请先填一个数字。'; return; } const y = Math.abs(v - q.v) <= q.tol + 1e-9; if (!q.done) { all++; if (y) ok++; q.done = true; } r.className = 'res ' + (y ? 'ok' : 'bad'); r.textContent = `${y ? '正确' : '不对'}，参考读数 ${q.v.toFixed(q.d)} ${q.u}。${q.w}。`; $('.score').textContent = `本次答对 ${ok} / ${all}`; }; next();
  }

  /* ---------- 路由 ---------- */
  let at = null, homeY = 0; var cid = '';
  function go(to) {
    if (B.className.includes('pg-home')) homeY = app.scrollTop;
    live.forEach(x => x.destroy()); live = []; Lab.full = Lab.native = false; document.documentElement.classList.remove('lock'); if (document.fullscreenElement) document.exitFullscreen().catch(() => { }); onresize = null; drawer(false);
    const h = at = to, page = { home, bench: free, tools, reading }[h] || (h === 'exp' || EXPS.some(x => x.id === h) ? null : home), e = page ? null : EXPS.find(x => x.id === h) || EXPS.find(x => x.id === store.get('last', '')) || list[0]; kw = '';
    if (e) { store.set('last', e.id); shown.add(e.st + e.ch); } cid = e ? e.id : ''; B.className = e ? 'pg-exp' : page === home ? 'pg-home' : 'pg-' + h; finder($('.find', navEl), tree); tree(); app.innerHTML = ''; $('.here').textContent = e ? e.t : { bench: '自由实验台', tools: '仪器图鉴', reading: '读数练习' }[h] || '电学实验室';
    if (page) page(); else exp(e); const c = $('.tree [aria-current]'); if (c && navEl.offsetParent) { const r = c.getBoundingClientRect(), n = navEl.getBoundingClientRect(); if (r.top < n.top || r.bottom > n.bottom) c.scrollIntoView({ block: 'center' }); }
    document.querySelectorAll('.top nav a').forEach(a => a.toggleAttribute('aria-current', a.getAttribute('href') === '#' + (e ? 'exp' : page === home ? 'home' : h))); document.title = (e ? e.t + ' - ' : page === home ? '' : $('.here').textContent + ' - ') + '电学实验室'; app.scrollTop = page === home ? homeY : 0; /* 回到首页时停在原来的位置 */
  }
  $('#defs').innerHTML = Lab.svgDefs; 
  /* 页内跳转自己处理：有些手机浏览器打开本地文件时，点 # 链接不会触发跳转事件 */
  const here = () => { try { return decodeURIComponent(location.hash.slice(1)) || 'home'; } catch (e) { return 'home'; } }, sync = () => { if (here() !== at) go(here()); };
  document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); const id = a.getAttribute('href').slice(1); if (id === at) return scrollTo(0, 0); try { history.pushState(null, '', '#' + id); } catch (x) { } go(id); });
  addEventListener('hashchange', sync); addEventListener('popstate', sync); go(here()); Lab.ready = true;
})();
