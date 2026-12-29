/* 元件库：每个元件自带外观、电路符号、物理模型、可调属性和警告 */
(function (root) {
  const { DEFS, inverse } = root.Lab;
  const RED = '#d8342b', BLK = '#23292b', BRS = '#d2a24a', BLU = '#2f7fc1';
  const f1 = (x, n = 2) => (Math.abs(x) < 1e-9 ? 0 : x).toFixed(n);
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const lp = (s, k, x, dt, tau) => s[k] = (s[k] || 0) + (x - (s[k] || 0)) * (1 - Math.exp(-dt / tau));
  const rad = d => d * Math.PI / 180;
  const txt = (x, y, s, z = 12, c = '#23292b', o = '') => `<text x="${x}" y="${y}" font-size="${z}" fill="${c}" text-anchor="middle" ${o}>${s}</text>`;
  const rect = (x, y, w, h, r, f, o = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${o}/>`;
  const shade = (x, y, w, h, r) => rect(x + 3, y + 5, w, h, r, '#000', 'opacity=".28"');
  const box = (w, h, f = 'url(#g-cream)', r = 10) => shade(0, 0, w, h, r) + rect(0, 0, w, h, r, f, 'stroke="#0004"') + `<path d="M${r} 1.5H${w - r}" stroke="#fff8" stroke-width="2"/>`;
  const wood = (w, h, y = 0) => shade(0, y, w, h, 6) + rect(0, y, w, h, 6, 'url(#g-wood)', 'stroke="#6b4320"') + `<path d="M6 ${y + 2}H${w - 6}" stroke="#fff6" stroke-width="2"/>`;
  const eng = (x, u) => { const a = Math.abs(x); if (a < 5e-7) x = 0; return a >= .1 || !x ? f1(x) + ' ' + u : a >= 1e-3 ? f1(x * 1e3, 1) + ' m' + u : f1(x * 1e6, 1) + ' μ' + u; };
  const ohm = r => r >= 1e6 ? +(r / 1e6).toPrecision(4) + ' MΩ' : r >= 1e3 ? +(r / 1e3).toPrecision(4) + ' kΩ' : +(+r).toPrecision(4) + ' Ω';
  const val = q => (q.p.label ? q.p.label + (q.p.secret ? '' : ' ') : '') + (q.p.secret ? '' : ohm(q.p.r));

  /* 符号：从接线柱引线到中心图形 */
  const S = c => `fill="none" stroke="${c}" stroke-width="2.4" stroke-linejoin="round"`;
  const INK = '#eef4f2';
  const lead = (d, t, x, y) => { const [, a, b, dx] = d.terms.find(q => q[0] === t); return dx ? `M${a} ${b}H${(a + x) / 2}V${y}H${x}` : `M${a} ${b}V${y}H${x}`; };
  const two = (hw, g, A, B) => q => { const d = q.d, cx = d.w / 2, cy = d.sy || d.h / 2; return `<path d="${lead(d, A || d.terms[0][0], cx - hw, cy)}${lead(d, B || d.terms[1][0], cx + hw, cy)}" ${S(INK)}/><g transform="translate(${cx} ${cy})">${typeof g === 'function' ? g(q) : g}</g>`; };
  const RB = `<rect x="-24" y="-9" width="48" height="18" ${S(INK)}/>`;
  const circ = s => `<circle r="19" fill="#12393f" stroke="${INK}" stroke-width="2.4"/>${txt(0, 7, s, 20, INK, 'font-weight="700"')}`;

  /* 指针式表头 */
  function dial(cx, cy, r, n, rows, big, span = 46) {
    let s = '';
    const at = (f, q) => { const a = rad(-span + 2 * span * f); return [cx + q * Math.sin(a), cy - q * Math.cos(a)]; };
    const p = (a, b) => `M${a[0].toFixed(1)} ${a[1].toFixed(1)}L${b[0].toFixed(1)} ${b[1].toFixed(1)}`;
    let d = '', D = '';
    for (let i = 0; i <= n; i++) { const L = i % big === 0 ? 9 : i % (big / 2) === 0 ? 7 : 5; (i % big === 0 ? D += p(at(i / n, r), at(i / n, r - L)) : d += p(at(i / n, r), at(i / n, r - L))); }
    const a = at(0, r), b = at(1, r);
    s += `<path d="M${a}A${r} ${r} 0 0 1 ${b}" fill="none" stroke="#222"/><path d="${d}" stroke="#222" stroke-width=".8"/><path d="${D}" stroke="#111" stroke-width="1.6"/>`;
    rows.forEach((row, k) => row.forEach((v, i) => { const q = at(i / (row.length - 1), k ? r - 18 : r + 7); s += txt(q[0].toFixed(1), (q[1] + 3).toFixed(1), v, 9.5, k ? '#a3251d' : '#111', 'font-weight="600"'); }));
    return s;
  }
  const needle = (cx, cy, r, f, span = 46, r0 = 0) => {
    const a = rad(-span + 2 * span * clamp(f, -0.07, 1.07)), x = Math.sin(a), y = -Math.cos(a);
    return `<path d="M${(cx + r0 * x).toFixed(1)} ${(cy + r0 * y).toFixed(1)}L${(cx + r * x).toFixed(1)} ${(cy + r * y).toFixed(1)}" stroke="${RED}" stroke-width="1.8" stroke-linecap="round"/>`;
  };
  const meterBody = (letter, rows, n, big, sub = '') => box(150, 164) + rect(9, 9, 132, 90, 6, '#fdfdf9', 'stroke="#0003"') +
    `<g clip-path="url(#c-dial)">${dial(75, 104, 68, n, rows, big)}</g>` + txt(75, 78, letter, 19, '#111', 'font-weight="700"') + txt(116, 92, sub, 9, '#555') + rect(9, 99, 132, 12, 0, '#2b3133');
  const meterLive = f => `<g clip-path="url(#c-dial)">${needle(75, 104, 64, f, 46, 12)}</g><circle cx="75" cy="105" r="5" fill="#111"/>`;

  const def = (t, d) => { d.type = t; d.p = d.p || {}; d.f = d.f || []; DEFS[t] = d; };

  /* ============ 电源 ============ */
  def('cell', {
    name: '干电池组', cat: '电源', w: 176, h: 64, terms: [['-', 6, 32, -1, 0, BLK, '−'], ['+', 170, 32, 1, 0, RED, '+']],
    p: { n: 2, e: 1.5, r: 0.25 },
    f: [{ k: 'n', l: '电池节数', t: 'r', min: 1, max: 6, st: 1, u: ' 节' }, { k: 'e', l: '每节电动势', t: 'r', min: 1, max: 2, st: .01, u: ' V', secret: 1 }, { k: 'r', l: '每节内阻', t: 'r', min: .05, max: 3, st: .05, u: ' Ω', secret: 1 }],
    draw(q) {
      const n = q.p.n, w = 148 / n, h = clamp(w * .55, 26, 42); let s = shade(8, 8, 160, 48, 6) + rect(8, 8, 160, 48, 6, '#2c3537', 'stroke="#000"');
      for (let i = 0; i < n; i++) { const x = 13 + i * w; s += rect(x, 32 - h / 2, w * .36, h, 3, 'url(#g-cellm)') + rect(x + w * .34, 32 - h / 2, w * .57, h, 3, 'url(#g-cell)') + rect(x + w * .91, 26, w * .06, 12, 1, 'url(#g-metal)'); if (n < 4) s += txt(x + w * .62, 37, '1.5V', 13, '#fff', 'font-weight="700"'); }
      return s;
    },
    sym: q => two(6 + 5 * Math.min(q.p.n, 3), () => { let s = '', n = Math.min(q.p.n, 3), x = -5 * n; for (let i = 0; i < n; i++) { s += `M${x} -8V8M${x + 7} -17V17`; x += 12; } return `<path d="${s}" ${S(INK)}/>`; })(q),
    els: q => [{ k: 'E', a: '+', b: '-', e: q.p.e * q.p.n, r: q.p.r * q.p.n, key: 'e' }],
    warn: q => Math.abs(q.i.e || 0) > 3.5 ? '电池被短路，电流过大' : '',
    info: q => `路端电压 ${eng(q.v.e || 0, 'V')}`,
    use: '把化学能转化为电能。多节串联时，总电动势和总内阻都相加。', care: '严禁用导线直接把两极连起来（短路）。用旧的电池电动势略降，内阻明显变大。'
  });
  def('psu', {
    name: '学生电源', cat: '电源', w: 200, h: 128, terms: [['-', 60, 112, 0, 1, BLK, '−'], ['+', 140, 112, 0, 1, RED, '+']],
    p: { u: 6, ac: false }, ac: q => q.p.ac,
    f: [{ k: 'u', l: '输出电压', t: 'r', min: 0, max: 16, st: .5, u: ' V' }, { k: 'ac', l: '交流输出（50 Hz）', t: 'b' }],
    draw: q => box(200, 128, 'url(#g-enamel)') + rect(14, 14, 96, 44, 4, '#101719') + txt(150, 78, q.p.ac ? '交流 ～' : '直流 ⎓', 12, '#fff') +
      `<g data-drag="u" class="hot"><circle cx="150" cy="38" r="24" fill="url(#g-metal)" stroke="#0006"/><path d="M150 38L${150 + 19 * Math.sin(rad(-135 + q.p.u / 16 * 270))} ${38 - 19 * Math.cos(rad(-135 + q.p.u / 16 * 270))}" stroke="${RED}" stroke-width="3.5"/></g>`,
    live: q => txt(62, 45, q.s.trip ? '过载' : q.p.u.toFixed(1), 27, q.s.trip ? '#ff6a5e' : '#7fe3c3', 'font-weight="700" font-family="Consolas,monospace"') + (q.s.trip ? `<g data-act="reset" class="hot">${rect(20, 66, 84, 22, 4, RED)}${txt(62, 81, '按此复位', 12, '#fff')}</g>` : ''),
    drag(q, x, y, k, m) { q.p.u = clamp(Math.round((m.u0 = (m.u0 == null ? q.p.u : m.u0)) * 2 + (m.dx - m.dy) / 6) / 2, 0, 16); },
    act: q => { q.s.trip = false; q.s.o = 0; },
    sym: two(20, q => q.p.ac ? `<circle cx="-16" r="4" ${S(INK)}/><circle cx="16" r="4" ${S(INK)}/>` + txt(0, 6, '~', 20, INK) : `<circle cx="-16" r="4" ${S(INK)}/><circle cx="16" r="4" ${S(INK)}/>` + txt(0, 5, '⎓', 15, INK)),
    els: q => q.s.trip ? [] : [{ k: 'E', a: '+', b: '-', e: q.p.ac ? q.p.u * Math.SQRT2 * Math.sin(2 * Math.PI * 50 * (q.s.t || 0)) : q.p.u, r: .05, key: 'e' }],
    step(q, dt) { q.s.t = ((q.s.t || 0) + dt) % 1; if (lp(q.s, 'o', q.s.trip ? 0 : Math.abs(q.i.e || 0), dt, .06) > 6) q.s.trip = true; },
    warn: q => q.s.trip ? '学生电源过载保护，请排除短路后按面板上的复位' : '',
    info: q => `${q.p.ac ? '交流' : '直流'} ${q.p.u} V`,
    use: '把市电变成实验用的低压直流或交流。先调到零，再接电路，最后慢慢升压。', care: '不要让两个输出端短接。改接线路之前先断电。'
  });
  def('fruit', {
    name: '水果电池', cat: '电源', w: 130, h: 92, terms: [['-', 38, 8, 0, -1, BLK, 'Zn'], ['+', 92, 8, 0, -1, RED, 'Cu']],
    p: { d: 3 }, f: [{ k: 'd', l: '极板插入深度', t: 'r', min: 1, max: 5, st: .5, u: ' cm' }],
    draw: q => `<ellipse cx="68" cy="60" rx="56" ry="30" fill="#0004"/>` + rect(33, 8, 10, 34 + q.p.d * 3, 1, 'url(#g-metal)') + rect(87, 8, 10, 34 + q.p.d * 3, 1, '#c26a35') + `<path d="M4 58C14 22 46 28 65 28s51-6 61 30c-12 34-42 30-61 30S14 90 4 58z" fill="url(#g-lemon)" stroke="#b98a12"/><path d="M34 40h8M88 40h8" stroke="#5d4506" stroke-width="3"/>`,
    sym: two(6, `<path d="M-5 -8V8M5 -17V17" ${S(INK)}/>`),
    els: q => [{ k: 'E', a: '+', b: '-', e: .95, r: 2400 / q.p.d, key: 'e' }], info: q => `路端电压 ${eng(q.v.e || 0, 'V')}`,
    use: '铜片和锌片插进酸性水果就成了原电池，铜片是正极。', care: '内阻有几百到上千欧，带不动小灯泡，只能点亮 LED。'
  });
  def('gen', {
    name: '信号发生器', cat: '电源', w: 176, h: 118, terms: [['a', 56, 104, 0, 1, RED, '~'], ['b', 120, 104, 0, 1, BLK, '⏊']],
    p: { f: 50, u: 5, w: 'sin' }, ac: q => q.p.f > 5, dyn: 1,
    f: [{ k: 'f', l: '频率', t: 'r', min: 1, max: 500, st: 1, u: ' Hz' }, { k: 'u', l: '电压有效值', t: 'r', min: 0, max: 12, st: .5, u: ' V' }, { k: 'w', l: '波形', t: 's', o: [['sin', '正弦'], ['sq', '方波']] }],
    draw: q => box(176, 118, 'url(#g-enamel)') + rect(12, 12, 152, 40, 4, '#101719') + txt(88, 40, `${q.p.f} Hz  ${q.p.u} V`, 19, '#7fe3c3', 'font-weight="700" font-family="Consolas,monospace"') + txt(88, 74, q.p.w === 'sin' ? '正弦波' : '方波', 12, '#fff'),
    sym: two(19, `<circle r="19" ${S(INK)}/>` + txt(0, 8, '~', 26, INK)),
    els: q => { const x = Math.sin(2 * Math.PI * (q.s.ph || 0)); return [{ k: 'E', a: 'a', b: 'b', e: q.p.u * (q.p.w === 'sin' ? Math.SQRT2 * x : Math.sign(x)), r: .5, key: 'e' }]; },
    step(q, dt) { q.s.ph = ((q.s.ph || 0) + dt * q.p.f) % 1; },
    use: '输出频率和幅度可调的交流信号，用来研究电容、电感对交流的影响。', care: '输出端不要短路。'
  });
  def('mains', {
    name: '家庭进户线', cat: '家庭电路', w: 150, h: 120, terms: [['L', 30, 104, 0, 1, RED, '火线'], ['N', 75, 104, 0, 1, BLU, '零线'], ['E', 120, 104, 0, 1, '#4c9a3a', '地线']],
    ac: () => true, draw: () => box(150, 120, 'url(#g-enamel)') + txt(75, 34, '220 V  50 Hz', 16, '#fff', 'font-weight="700"') + `<path d="M80 42l-16 24h12l-6 18 18-25H76z" fill="#ffd23f"/>`,
    sym: q => `<path d="M30 104V60M75 104V60M120 104V60M108 60h24M112 54h16M116 48h8" ${S(INK)}/>` + txt(30, 52, 'L', 15, INK) + txt(75, 52, 'N', 15, INK),
    els: q => [{ k: 'E', a: 'L', b: '#e', e: 220 * Math.SQRT2 * Math.sin(2 * Math.PI * 50 * (q.s.t || 0)), r: .3, key: 'e' }, { k: 'R', a: 'N', b: '#e', r: .1, key: 'n' }, { k: 'R', a: 'E', b: '#e', r: .5, key: 'pe' }],
    step(q, dt) { q.s.t = ((q.s.t || 0) + dt) % 1; lp(q.s, 'o', Math.abs(q.i.e || 0), dt, .05); },
    warn: q => q.s.o > 60 ? '火线与零线（或地线）短路！' : '',
    use: '家庭电路由火线、零线和地线进户，火线与零线间电压 220 V。', care: '这里只供模拟。真实的 220 V 线路学生不得自行操作。'
  });

  /* ============ 开关与导体 ============ */
  def('sw', {
    name: '单刀开关', cat: '控制', w: 116, h: 56, terms: [['a', 14, 34, -1, 0, BRS], ['b', 102, 34, 1, 0, BRS]], p: { on: false }, f: [{ k: 'on', l: '闭合', t: 'b' }],
    close: q => q.p.on = true, act: q => q.p.on = !q.p.on,
    draw: q => wood(116, 34, 18) + txt(58, 48, q.p.label || (/^k\d?$/.test(q.id) ? q.id.replace('k', 'S') : ''), 11.5, '#fff', 'font-weight="700"') + rect(28, 24, 8, 16, 2, 'url(#g-brass)') + rect(78, 22, 10, 18, 2, 'url(#g-brass)') +
      `<g data-act="t" class="hot"><rect x="20" y="-6" width="80" height="46" fill="transparent"/><g transform="rotate(${q.p.on ? 0 : -32} 32 28)">${rect(30, 25, 54, 6, 2, 'url(#g-brass)')}${rect(82, 21, 22, 13, 5, '#1f2426')}</g></g>`,
    sym: q => `<path d="M14 34H34M82 34H102" ${S(INK)}/><path d="M36 34L${q.p.on ? '80 34' : '76 12'}" ${S(INK)}/><circle cx="35" cy="34" r="3.5" fill="${INK}"/><circle cx="82" cy="34" r="3.5" fill="${INK}"/><rect x="26" y="4" width="64" height="40" fill="transparent" data-act="t" class="hot"/>`,
    els: q => q.p.on ? [{ k: 'R', a: 'a', b: 'b', r: 2e-3, key: 'r' }] : [], info: q => q.p.on ? '闭合' : '断开',
    use: '控制电路通断，要和被控制的用电器串联。', care: '连接电路和拆电路时，开关都必须断开。'
  });
  def('spdt', {
    name: '单刀双掷开关', cat: '控制', w: 130, h: 82, terms: [['c', 14, 44, -1, 0, BRS, ''], ['a', 116, 20, 1, 0, BRS, '1'], ['b', 116, 66, 1, 0, BRS, '2']], p: { s: 1 },
    f: [{ k: 's', l: '刀的位置', t: 's', o: [[1, '接 1'], [0, '断开'], [2, '接 2']] }],
    act: q => q.p.s = q.p.s === 1 ? 2 : 1,
    draw: q => wood(130, 82) + rect(94, 12, 9, 16, 2, 'url(#g-brass)') + rect(94, 58, 9, 16, 2, 'url(#g-brass)') + `<g data-act="t" class="hot"><rect x="24" y="4" width="84" height="74" fill="transparent"/><g transform="rotate(${q.p.s === 1 ? -20 : q.p.s === 2 ? 18 : 0} 34 44)">${rect(30, 41, 66, 6, 2, 'url(#g-brass)')}${rect(72, 37, 20, 13, 5, '#1f2426')}</g><circle cx="34" cy="44" r="6" fill="url(#g-brass)"/></g>`,
    sym: q => `<path d="M14 44H36M116 20H92M116 66H92M36 44L${q.p.s === 1 ? '90 21' : q.p.s === 2 ? '90 65' : '84 43'}" ${S(INK)}/><circle cx="36" cy="44" r="3.5" fill="${INK}"/><circle cx="92" cy="20" r="3.5" fill="${INK}"/><circle cx="92" cy="66" r="3.5" fill="${INK}"/><rect x="30" y="10" width="66" height="64" fill="transparent" data-act="t" class="hot"/>`,
    els: q => q.p.s ? [{ k: 'R', a: 'c', b: q.p.s === 1 ? 'a' : 'b', r: 2e-3, key: 'r' }] : [], info: q => q.p.s ? '接 ' + q.p.s : '断开',
    use: '把公共端 c 接到 1 或 2。电容充放电、楼道双控灯都用它。', care: '切换瞬间两边都不接通。'
  });
  const MAT = { 铜丝: .01, 铁丝: .05, 铅笔芯: 6, 食盐水: 25, 人体: 2e5, 塑料尺: 1e12, 橡皮: 1e12, 玻璃棒: 1e13, 干木条: 1e10 };
  def('clip', {
    name: '待测物体夹', cat: '控制', w: 150, h: 66, terms: [['a', 14, 48, -1, 0, BRS], ['b', 136, 48, 1, 0, BRS]], p: { m: '铜丝' }, f: [{ k: 'm', l: '接入的物体', t: 's', o: Object.keys(MAT).map(x => [x, x]) }],
    draw: q => wood(150, 32, 32) + rect(30, 20, 90, 9, 4, { 铜丝: '#c26a35', 铁丝: '#9aa5a8', 铅笔芯: '#33383a', 食盐水: '#a9d8e8', 人体: '#e8b38f', 塑料尺: '#f0d86a', 橡皮: '#f3f0ea', 玻璃棒: '#cfeef0', 干木条: '#c79a5c' }[q.p.m], 'stroke="#0005"') + `<path d="M28 40V16h10v24zM112 40V16h10v24z" fill="url(#g-metal)" stroke="#0005"/>` + txt(75, 54, q.p.m, 13, '#fff', 'font-weight="600"'),
    sym: two(24, q => RB + txt(0, -15, q.p.m, 12, INK)), els: q => [{ k: 'R', a: 'a', b: 'b', r: MAT[q.p.m], key: 'r' }], obs: q => q.i.r || 0,
    use: '夹住不同物体，看灯泡是否发光、电流表是否偏转，判断它是导体还是绝缘体。', care: '导体和绝缘体没有绝对界限，潮湿的木条、烧红的玻璃也能导电。'
  });
  def('tie', { name: '接线柱', cat: '控制', w: 28, h: 28, terms: [['a', 14, 14, 0, 1, BRS]], draw: () => `<circle cx="14" cy="14" r="13" fill="#2b3133" stroke="#0008"/>`, sym: () => `<circle cx="14" cy="14" r="4" fill="${INK}"/>`, els: () => [], use: '把几根导线汇到一点，也可以当作开路测量的触点。', care: '' });

  /* ============ 电阻类 ============ */
  def('res', {
    name: '定值电阻', cat: '电阻', w: 112, h: 52, terms: [['a', 12, 32, -1, 0, BRS], ['b', 100, 32, 1, 0, BRS]], p: { r: 10, label: '' },
    f: [{ k: 'r', l: '阻值（Ω，可以写 4.7k）', t: 'v', min: .1, max: 1e7, u: ' Ω', o: [1, 2, 3, 5, 10, 15, 20, 25, 30, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 100000].map(x => [x, ohm(x)]), secret: 1 }],
    draw: q => wood(112, 32, 18) + `<path d="M12 32H34M78 32H100" stroke="#cfd6d6" stroke-width="3"/>` + rect(30, 14, 52, 22, 8, 'url(#g-res)', 'stroke="#0005"') + `<path d="M40 14v22M48 14v22M56 14v22" stroke="#8a2d1c" stroke-width="3"/><path d="M71 14v22" stroke="#c99a33" stroke-width="3"/>` + txt(56, 47, val(q), 11.5, '#fff', 'font-weight="700"'),
    sym: two(24, q => RB + txt(0, -15, val(q), 13, INK)), els: q => [{ k: 'R', a: 'a', b: 'b', r: q.p.r, key: 'r' }], obs: q => q.i.r || 0,
    info: q => `${eng(q.v.r || 0, 'V')}  ${eng(q.i.r || 0, 'A')}`, use: '阻值固定。探究欧姆定律时，用它做研究对象。', care: '通电时间不宜过长，发热会使阻值改变。'
  });
  def('rheo', {
    name: '滑动变阻器', cat: '电阻', w: 280, h: 92, terms: [['A', 18, 76, 0, 1, BRS, 'A'], ['B', 262, 76, 0, 1, BRS, 'B'], ['C', 18, 16, 0, -1, BRS, 'C'], ['D', 262, 16, 0, -1, BRS, 'D']], p: { r: 20, i: 2, pos: 1 },
    f: [{ k: 'pos', l: '滑片位置（从 A 到 B）', t: 'r', min: 0, max: 1, st: .005, pct: 1 }, { k: 'r', l: '最大阻值（Ω）', t: 'v', min: 1, max: 1e6, u: ' Ω', o: [[5, '5 Ω 3 A'], [10, '10 Ω 2 A'], [20, '20 Ω 2 A'], [50, '50 Ω 1 A'], [100, '100 Ω 0.5 A'], [1000, '1 kΩ 0.1 A'], [10000, '10 kΩ 30 mA']] }],
    draw(q) {
      let w = ''; for (let x = 44; x < 238; x += 4) w += `M${x} 37l2 28`;
      return shade(6, 8, 268, 78, 6) + rect(6, 8, 20, 78, 5, 'url(#g-metal)') + rect(254, 8, 20, 78, 5, 'url(#g-metal)') + rect(24, 14, 232, 5, 2, 'url(#g-metal)') + rect(30, 36, 220, 30, 10, 'url(#g-tube)') + `<path d="${w}" stroke="#7a4a26" stroke-width="2.2"/>` + txt(140, 82, `${ohm(q.p.r)}`, 12, '#fff', 'font-weight="700"');
    },
    live(q) { const x = 42 + 196 * q.p.pos; return `<g data-drag="pos" class="hot" transform="translate(${x.toFixed(1)} 0)">${rect(-20, 0, 40, 46, 4, 'transparent')}${rect(-13, 8, 26, 17, 4, '#23292b', 'stroke="#000"')}<path d="M-5 25h10l-2 13h-6z" fill="url(#g-brass)"/>${txt(0, 21, 'P', 12, '#fff', 'font-weight="700"')}</g>`; },
    drag(q, x) { q.p.pos = clamp((x - 42) / 196, 0, 1); },
    sym(q) { const x = 90 + 100 * q.p.pos; return `<path d="M18 76V52H90M262 76V52H190M18 16H262M${x} 16V38" ${S(INK)}/><path d="M${x - 6} 32h12l-6 10z" fill="${INK}"/><rect x="90" y="43" width="100" height="18" ${S(INK)}/><rect x="80" y="10" width="120" height="56" fill="transparent" data-drag="pos" class="hot"/>`; },
    els: q => [{ k: 'R', a: 'A', b: 'p', r: Math.max(q.p.r * q.p.pos, .02), key: 'a' }, { k: 'R', a: 'p', b: 'B', r: Math.max(q.p.r * (1 - q.p.pos), .02), key: 'b' }, { k: 'R', a: 'p', b: 'C', r: 1e-2, key: 'c' }, { k: 'R', a: 'C', b: 'D', r: 1e-2 }],
    warn: q => { const m = { 5: 3, 10: 2, 20: 2, 50: 1, 100: .5, 1000: .1, 10000: .03 }[q.p.r] || Math.min(3, 45 / q.p.r); return Math.max(Math.abs(q.i.a || 0), Math.abs(q.i.b || 0)) > m * 1.1 ? '滑动变阻器超过允许最大电流' : ''; },
    info: q => `AP 段 ${ohm(q.p.r * q.p.pos)}，PB 段 ${ohm(q.p.r * (1 - q.p.pos))}`,
    use: '靠移动滑片 P 改变接入电路的电阻丝长度。限流接法要“一上一下”，分压接法用 A、B 两端加一个上端。', care: '限流接法闭合开关前，滑片应在阻值最大处；分压接法闭合前，应使输出电压为零。'
  });
  def('rbox', {
    name: '旋钮式电阻箱', cat: '电阻', w: 262, h: 122, terms: [['a', 60, 106, 0, 1, BRS], ['b', 202, 106, 0, 1, BRS]], p: { v: 100 },
    f: [{ k: 'v', l: '阻值', t: 'n', min: 0, max: 9999.9, st: .1, u: 'Ω' }],
    draw(q) {
      const t = Math.round(q.p.v * 10); let s = box(262, 122, 'url(#g-enamel)');
      ['×1000', '×100', '×10', '×1', '×0.1'].forEach((m, i) => { const dg = Math.floor(t / 10 ** (4 - i)) % 10, x = 31 + i * 50; s += `<circle cx="${x}" cy="44" r="21" fill="url(#g-metal)" stroke="#0007"/><circle cx="${x}" cy="44" r="13" fill="#23292b"/>${txt(x, 50, dg, 17, '#fff', 'font-weight="700"')}${txt(x, 80, m, 11, '#fff')}<path d="M${x - 5} 18l5-7 5 7zM${x - 5} 70l5 -0z" fill="#fff"/><rect x="${x - 23}" y="4" width="46" height="40" fill="transparent" data-act="u${4 - i}" class="hot"/><rect x="${x - 23}" y="44" width="46" height="42" fill="transparent" data-act="d${4 - i}" class="hot"/>`; });
      return s;
    },
    act(q, k) { const e = 10 ** +k[1], t = Math.round(q.p.v * 10), dg = Math.floor(t / e) % 10; q.p.v = (t + ((k[0] === 'u' ? (dg + 1) % 10 : (dg + 9) % 10) - dg) * e) / 10; },
    sym: two(26, q => RB + `<path d="M-20 16L20 -18M20 -18l-9 2M20 -18l-3 9" ${S(INK)}/>` + txt(0, 32, f1(q.p.v, 1) + 'Ω', 12, INK)), sy: 44, els: q => [{ k: 'R', a: 'a', b: 'b', r: Math.max(q.p.v, .01), key: 'r' }], obs: q => q.i.r || 0,
    info: q => f1(q.p.v, 1) + ' Ω', use: '能直接读出阻值的可变电阻。读数是各旋钮数字乘倍率后相加。点旋钮上半部分加一，下半部分减一。', care: '由大到小调节时，先调低一档再减高档，避免阻值突然变为零。'
  });
  const RHO = { 锰铜: 4.4e-7, 镍铬合金: 1.1e-6, 康铜: 4.9e-7, 铁: 1e-7, 铜: 1.7e-8 };
  def('rwire', {
    name: '电阻丝板', cat: '电阻', w: 340, h: 76, terms: [['a', 14, 30, -1, 0, BRS], ['p', 170, 62, 0, 1, RED, '夹 P'], ['b', 326, 30, 1, 0, BRS]], p: { m: '镍铬合金', d: .4, pos: 1, L: 1 },
    f: [{ k: 'm', l: '材料', t: 's', o: Object.keys(RHO).map(x => [x, x]) }, { k: 'd', l: '直径', t: 'r', min: .2, max: 1, st: .01, u: ' mm', secret: 1 }, { k: 'pos', l: '夹子位置（接入长度）', t: 'r', min: .05, max: 1, st: .01, u: ' m' }],
    draw(q) { let t = '', n = ''; for (let i = 0; i <= 50; i++) t += `M${28 + i * 5.68} 40v${i % 5 ? 4 : 8}`; for (let i = 0; i <= 10; i += 2) n += txt(28 + i * 28.4, 58, i * 10, 9, '#4a2f14'); return wood(340, 64) + rect(24, 38, 292, 24, 2, '#f1d9a8') + `<path d="${t}" stroke="#4a2f14" stroke-width=".8"/>${n}<path d="M14 30H326" stroke="${{ 铜: '#c26a35', 铁: '#6f7a7d', 锰铜: '#b98a55', 康铜: '#c9b27a', 镍铬合金: '#d8dcdc' }[q.p.m]}" stroke-width="${1.5 + q.p.d * 4}"/>` + txt(170, 17, `${q.p.m}${q.p.secret ? '' : '  d = ' + f1(q.p.d) + ' mm'}`, 12, '#fff', 'font-weight="700"'); },
    live(q) { const x = 28 + 284 * q.p.pos; return `<g data-drag="pos" class="hot">${rect(x - 16, 10, 32, 40, 3, 'transparent')}<path d="M${x - 5} 14h10v14l-5 8-5-8z" fill="url(#g-metal)" stroke="#0007"/></g><path d="M${x} 14C${x} -8 ${(x + 170) / 2} 90 170 62" stroke="${RED}" stroke-width="2.5" fill="none"/>`; },
    drag(q, x) { q.p.pos = Math.round(clamp((x - 28) / 284, .05, 1) * 100) / 100; },
    sym: q => `<path d="M14 30H110M230 30H326M170 62V44" ${S(INK)}/><path d="M164 48h12l-6 -9z" fill="${INK}"/><rect x="110" y="21" width="120" height="18" ${S(INK)}/>` + txt(170, 14, q.p.m, 12, INK),
    ohm: q => RHO[q.p.m] * q.p.L / (Math.PI * (q.p.d / 2000) ** 2),
    els: q => { const R = q.d.ohm(q); return [{ k: 'R', a: 'a', b: 'p', r: R * q.p.pos, key: 'r' }, { k: 'R', a: 'p', b: 'b', r: Math.max(R * (1 - q.p.pos), 1e-3), key: 'q' }]; }, obs: q => q.i.r || 0,
    info: q => `接入长度 ${f1(q.p.pos * 100, 0)} cm`, use: '夹子 P 决定接入电路的电阻丝长度。换材料、换粗细可以研究电阻的决定因素，也用来测电阻率。', care: '测有效长度时量的是两个接线点之间的长度，不是全长。电流不宜过大。'
  });
  def('ntc', {
    name: '热敏电阻（NTC）', cat: '传感器', w: 120, h: 104, terms: [['a', 14, 86, -1, 0, BRS], ['b', 106, 86, 1, 0, BRS]], p: { T: 25, r: 1000 }, f: [{ k: 'T', l: '水温', t: 'r', min: 0, max: 100, st: 1, u: ' ℃' }],
    R: q => q.p.r * Math.exp(3500 * (1 / (q.p.T + 273.15) - 1 / 298.15)),
    draw: q => wood(120, 30, 72) + `<path d="M32 8v58a6 6 0 0 0 6 6h44a6 6 0 0 0 6-6V8" fill="#cdeef322" stroke="#d9f1f3" stroke-width="2.5"/><path d="M33 26v40a5 5 0 0 0 5 5h44a5 5 0 0 0 5-5V26z" fill="hsl(${200 - q.p.T * 1.9} 70% 60%)" opacity=".75"/><path d="M14 86L50 74V52M106 86L60 74V52" stroke="#eee" stroke-width="2" fill="none"/><circle cx="55" cy="50" r="9" fill="#2a5c43" stroke="#0006"/>` + txt(60, 97, q.p.T + ' ℃', 13, '#fff', 'font-weight="700"'),
    sym: two(24, RB + `<path d="M-22 16h8L16 -18" ${S(INK)}/>` + txt(24, -12, 't', 14, INK)), els: q => [{ k: 'R', a: 'a', b: 'b', r: q.d.R(q), key: 'r' }], obs: q => q.i.r || 0,
    info: q => `${q.p.T} ℃`, use: '负温度系数热敏电阻，温度升高时阻值明显减小。', care: '金属热电阻则相反，温度升高时阻值增大。测量电流要小，防止自身发热。'
  });
  def('ldr', {
    name: '光敏电阻', cat: '传感器', w: 120, h: 96, terms: [['a', 14, 78, -1, 0, BRS], ['b', 106, 78, 1, 0, BRS]], p: { x: 200 }, f: [{ k: 'x', l: '光照强度', t: 'r', min: 1, max: 1000, st: 1, u: ' lx' }],
    R: q => 60000 * Math.pow(q.p.x, -.8),
    draw: q => wood(120, 30, 64) + `<path d="M36 0h48l22 62H14z" fill="#ffe27a" opacity="${(Math.log10(q.p.x) / 3 * .6).toFixed(2)}"/><circle cx="60" cy="48" r="17" fill="#f0e3c8" stroke="#8b6c3b" stroke-width="2"/><path d="M50 40h18v5H52v6h16v5H52" fill="none" stroke="#b5412c" stroke-width="2.4"/>` + txt(60, 89, q.p.x + ' lx', 13, '#fff', 'font-weight="700"'),
    sym: two(24, RB + `<path d="M-14 -30l10 14M0 -30l10 14" ${S(INK)}/>`), els: q => [{ k: 'R', a: 'a', b: 'b', r: q.d.R(q), key: 'r' }], obs: q => q.i.r || 0, info: q => q.p.x + ' lx',
    use: '半导体光敏元件，光照越强，载流子越多，阻值越小。', care: '在黑暗中阻值可达几十千欧以上。'
  });

  /* ============ 用电器 ============ */
  const T0 = 300, TH = 2400;
  const lampPhys = {
    dynT: 1,
    init: q => { q.s.T = T0; },
    ohm: q => q.p.u / q.p.i * Math.pow(q.s.T / TH, 1.2),
    els: q => q.s.burnt ? [] : [{ k: 'R', a: 'a', b: 'b', r: q.d.ohm(q), key: 'r' }],
    step(q, dt) {
      const s = q.s, P0 = q.p.u * q.p.i, P = s.burnt ? 0 : (q.i.r || 0) * (q.v.r || 0); if (s.burnt) q.i.r = q.v.r = 0;
      const n = Math.ceil(dt / .004), h = dt / n;
      for (let k = 0; k < n; k++) { const x = s.T; s.T = clamp(x + (P / P0 - .96 * (x ** 4 - T0 ** 4) / (TH ** 4 - T0 ** 4) - .04 * (x - T0) / (TH - T0)) * TH / .1 * h, T0, 4500); }
      lp(s, 'pw', P, dt, .08); lp(s, 'ia', q.i.r || 0, dt, .08); lp(s, 'i2', (q.i.r || 0) ** 2, dt, .08); lp(s, 'u2', (q.v.r || 0) ** 2, dt, .08);
      if (s.pw > P0 * 2.3) { s.hot = (s.hot || 0) + dt; if (s.hot > .5) { s.burnt = true; } } else s.hot = 0;
    },
    obs: q => Math.sign(q.i.r || 0) * Math.sqrt(q.s.i2 || 0), act: q => { q.s.burnt = false; q.s.T = T0; q.s.pw = 0; },
    glow: q => clamp((q.s.pw || 0) / (q.p.u * q.p.i), 0, 1.8),
    warn: q => q.s.burnt ? '灯丝烧断了，点一下灯泡可以更换' : q.d.glow(q) > 1.45 ? '灯泡电压明显高于额定电压' : '',
    info: q => `${eng(Math.sqrt(q.s.u2 || 0), 'V')}  ${eng(Math.sqrt(q.s.i2 || 0), 'A')}  ${eng(q.s.pw || 0, 'W')}`
  };
  const LSYM = two(17, `<circle r="17" ${S(INK)}/><path d="M-12 -12L12 12M-12 12L12 -12" ${S(INK)}/>`);
  const symLamp = q => { const g = clamp((q.s.pw || 0) / (q.p.u * q.p.i), 0, 1.4); return `<circle cx="${q.d.w / 2}" cy="${q.d.sy || q.d.h / 2}" r="17" fill="#ffd54a" opacity="${(g * .7).toFixed(2)}"/>` + LSYM(q); };
  def('lamp', Object.assign({
    name: '小灯泡', cat: '用电器', w: 104, h: 104, terms: [['a', 14, 86, -1, 0, BRS], ['b', 90, 86, 1, 0, BRS]], p: { u: 2.5, i: .3, label: '' },
    f: [{ k: 'u', l: '额定电压（V）', t: 'v', min: .5, max: 36, u: ' V', o: [1.5, 2.5, 3.8, 6, 12].map(x => [x, x + ' V']) }, { k: 'i', l: '额定电流（A）', t: 'v', min: .02, max: 5, u: ' A', o: [.1, .2, .3, .5, 1].map(x => [x, x + ' A']) }],
    draw: q => wood(104, 32, 72) + rect(37, 58, 30, 20, 3, 'url(#g-brass)') + `<path d="M37 63h30M37 68h30M37 73h30" stroke="#8a6420"/>` + (q.p.label ? txt(52, 98, q.p.label, 12.5, '#fff', 'font-weight="700"') + txt(52, 119, `${q.p.u}V ${q.p.i}A`, 11.5, '#cfe2e2', 'font-weight="600"') : txt(52, 98, `${q.p.u}V ${q.p.i}A`, 11.5, '#fff', 'font-weight="700"')),
    live(q) {
      const g = q.d.glow(q), a = clamp(Math.pow(g, .7), 0, 1), b = q.s.burnt;
      return (a > .02 ? `<circle cx="52" cy="34" r="${(30 + 34 * a).toFixed(0)}" fill="url(#g-glow)" opacity="${a.toFixed(2)}"/>` : '') + `<g ${b ? 'data-act="fix" class="hot"' : ''}><path d="M42 58c0-9-13-13-13-27a23 23 0 0 1 46 0c0 14-13 18-13 27z" fill="${b ? '#5d6466' : `rgba(${(225 + 30 * a).toFixed(0)},${(235 - 20 * a).toFixed(0)},${(238 - 143 * a).toFixed(0)},${(.35 + .6 * a).toFixed(2)})`}" stroke="#8b9698" stroke-width="1.4"/><path d="M47 58V36M57 58V36" stroke="#667"/>${b ? '<path d="M47 36l3-5M57 36l-2-7" stroke="#222" stroke-width="2"/>' : `<path d="M47 36q2.5-9 5 0t5 0" fill="none" stroke="${a > .03 ? '#ff7a1a' : '#556'}" stroke-width="2.2"/>`}<path d="M36 22q4-8 11-9" stroke="#fff" stroke-width="3" fill="none" opacity=".7" stroke-linecap="round"/></g>`;
    },
    sym: symLamp, use: '电流流过钨丝，发热发光。灯丝温度越高，电阻越大，所以它的 I-U 图线是曲线。', care: '实际电压不要长时间超过额定电压。灯的亮度由实际功率决定。'
  }, lampPhys));
  def('bulb', Object.assign({
    name: '家用灯泡 220 V', cat: '家庭电路', w: 104, h: 116, terms: [['a', 14, 98, -1, 0, BRS, 'L'], ['b', 90, 98, 1, 0, BRS, 'N']], p: { u: 220, i: 60 / 220 },
    f: [{ k: 'i', l: '规格', t: 's', o: [15, 40, 60, 100].map(x => [x / 220, x + ' W']) }],
    draw: q => wood(104, 32, 84) + rect(36, 66, 32, 24, 4, '#f4f1ea', 'stroke="#0004"') + txt(52, 110, `220V ${Math.round(q.p.i * 220)}W`, 11.5, '#fff', 'font-weight="700"'),
    live(q) { const a = clamp(Math.pow(q.d.glow(q), .7), 0, 1); return (a > .02 ? `<circle cx="52" cy="36" r="${(36 + 34 * a).toFixed(0)}" fill="url(#g-glow)" opacity="${a.toFixed(2)}"/>` : '') + `<g ${q.s.burnt ? 'data-act="fix" class="hot"' : ''}><path d="M41 66c0-10-15-14-15-31a26 26 0 0 1 52 0c0 17-15 21-15 31z" fill="${q.s.burnt ? '#5d6466' : `rgba(${(228 + 27 * a).toFixed(0)},${(236 - 16 * a).toFixed(0)},${(238 - 128 * a).toFixed(0)},${(.45 + .5 * a).toFixed(2)})`}" stroke="#8b9698" stroke-width="1.4"/></g>`; },
    sym: symLamp, use: '并联在火线与零线之间，开关接在火线上。', care: '螺口灯座的螺旋套只能接零线。'
  }, lampPhys));
  def('motor', {
    name: '小电动机', cat: '用电器', w: 116, h: 104, terms: [['a', 14, 86, -1, 0, RED], ['b', 102, 86, 1, 0, BLK]], p: { r: 2, lock: false }, f: [{ k: 'r', l: '线圈电阻', t: 'r', min: .5, max: 10, st: .5, u: ' Ω' }, { k: 'lock', l: '卡住转子', t: 'b' }],
    draw: () => wood(116, 32, 72) + rect(32, 26, 52, 50, 12, 'url(#g-metal)', 'stroke="#0006"'),
    live: q => { const a = (q.s.a || 0) * 57.3 % 360; return `<g transform="translate(58 48) rotate(${a.toFixed(0)})">${[0, 120, 240].map(k => `<path d="M0 0C-14 -14 -10 -36 4 -38 14 -30 10 -10 0 0" fill="#e9a23b" stroke="#8a5a12" transform="rotate(${k})"/>`).join('')}<circle r="6" fill="#23292b"/></g>`; },
    sym: two(19, circ('M')), els: q => [{ k: 'E', a: 'a', b: 'b', e: .05 * (q.s.w || 0), r: q.p.r, key: 'e' }],
    step(q, dt) { const s = q.s, i = q.i.e || 0; s.w = s.w || 0; if (q.p.lock) s.w = 0; else { const n = Math.ceil(dt / .002), h = dt / n; for (let k = 0; k < n; k++) { const T = .05 * i; let w = s.w + (T - 6e-5 * s.w) / 2e-4 * h * .3; const fr = .004 / 2e-4 * h * .3; w = Math.abs(w) < fr ? 0 : w - Math.sign(w) * fr; s.w = w; } } s.a = (s.a || 0) + s.w * dt * .35; },
    obs: q => q.i.e || 0, warn: q => q.p.lock && Math.abs(q.i.e || 0) > .5 ? '电动机卡住不转，电流很大，电能全部变成内能，容易烧坏' : '',
    info: q => `${eng(q.v.e || 0, 'V')}  ${eng(q.i.e || 0, 'A')}`, use: '把电能转化为机械能，是非纯电阻用电器，U > IR。', care: '转子卡住时电流急剧增大，应立即断电。'
  });
  def('led', {
    name: '发光二极管', cat: '用电器', w: 104, h: 96, terms: [['a', 14, 78, -1, 0, RED, '+'], ['b', 90, 78, 1, 0, BLK, '−']], p: { c: 'red' }, f: [{ k: 'c', l: '颜色', t: 's', o: [['red', '红光'], ['green', '绿光'], ['blue', '蓝光']] }],
    draw: () => wood(104, 32, 64) + `<path d="M46 66V52M58 66V52" stroke="#ddd" stroke-width="3"/>`,
    live: q => { const c = { red: '255,70,50', green: '70,225,110', blue: '80,150,255' }[q.p.c], a = clamp(Math.pow(Math.max(q.s.ia || 0, 0) / .01, .5), 0, 1); return (a > .02 ? `<circle cx="52" cy="36" r="${30 + 20 * a}" fill="rgba(${c},${(a * .35).toFixed(2)})"/>` : '') + `<path d="M38 54V34a14 14 0 0 1 28 0v20z" fill="rgba(${c},${(.35 + .6 * a).toFixed(2)})" stroke="#fff8"/>${rect(35, 52, 34, 6, 2, `rgb(${c})`)}`; },
    sym: two(12, `<path d="M-12 -13V13L12 0zM12 -13V13M4 -18l8 -11M12 -16l8 -11" ${S(INK)}/>`),
    els: q => [{ k: 'D', a: 'a', b: 'm', is: { red: 2e-18, green: 5e-21, blue: 1e-27 }[q.p.c], n: .05, key: 'd' }, { k: 'R', a: 'm', b: 'b', r: 8, key: 'r' }],
    step(q, dt) { lp(q.s, 'ia', q.i.r || 0, dt, .05); }, obs: q => q.i.r || 0, eps: 2e-4, warn: q => q.s.ia > .04 ? 'LED 电流过大，请串联限流电阻' : '',
    info: q => eng(q.s.ia || 0, 'A'), use: '具有单向导电性，长脚接正极时发光，把电能直接转化为光能。', care: '必须串联限流电阻。'
  });
  def('diode', {
    name: '晶体二极管', cat: '用电器', w: 112, h: 52, terms: [['a', 12, 32, -1, 0, RED, '+'], ['b', 100, 32, 1, 0, BLK, '−']], draw: () => wood(112, 32, 18) + `<path d="M12 32H34M78 32H100" stroke="#ddd" stroke-width="3"/>` + rect(32, 20, 48, 20, 4, '#23292b') + rect(68, 20, 6, 20, 0, '#e6e9e9'),
    sym: two(12, `<path d="M-12 -13V13L12 0zM12 -13V13" ${S(INK)}/>`), els: () => [{ k: 'D', a: 'a', b: 'm', is: 5.6e-9, n: .045, key: 'd' }, { k: 'R', a: 'm', b: 'b', r: .6, key: 'r' }], step(q, dt) { lp(q.s, 'ia', q.i.r || 0, dt, .05); }, obs: q => q.i.r || 0, eps: 2e-4,
    warn: q => Math.abs(q.s.ia || 0) > 1 ? '二极管电流过大' : '', info: q => `${eng((q.v.d || 0) + (q.v.r || 0), 'V')}  ${eng(q.i.r || 0, 'A')}`, use: '正向电压超过约 0.6 V 才明显导通，加反向电压时几乎不导电。有白环的一端是负极。', care: '反向电压不能超过击穿电压。'
  });
  def('heater', {
    name: '焦耳定律实验瓶', cat: '用电器', w: 124, h: 178, terms: [['a', 34, 20, 0, -1, BRS], ['b', 90, 20, 0, -1, BRS]], p: { r: 5, k: 30, c: 105 }, f: [{ k: 'r', l: '电热丝阻值（Ω）', t: 'v', min: 1, max: 100, u: ' Ω', o: [5, 10, 15, 20].map(x => [x, x + ' Ω']) }],
    init: q => { q.s.T = 20; q.s.Q = 0; q.s.time = 0; },
    draw: q => `<ellipse cx="65" cy="172" rx="56" ry="7" fill="#0005"/><path d="M42 34v34L8 152a14 14 0 0 0 13 20h82a14 14 0 0 0 13-20L82 68V34z" fill="#d8f2f526" stroke="#dff5f7" stroke-width="2.4"/><path d="M28 104L9 153a13 13 0 0 0 12 18h82a13 13 0 0 0 12-18L96 104z" fill="#e8b84a" opacity=".72"/>` + rect(38, 26, 48, 14, 4, '#3a2a20') + `<path d="M34 20V44L46 118M90 20V44L78 118" stroke="#ddd" stroke-width="2.4" fill="none"/>` + txt(62, 164, `煤油  R = ${q.p.r} Ω`, 11, '#33240a', 'font-weight="700"'),
    live: q => { const h = clamp((q.s.T - 10) * 1.05, 2, 96), a = clamp(Math.abs(q.i.r || 0) * .7, 0, 1); let c = 'M46 118'; for (let i = 0; i < 6; i++) c += `q2.6 -12 5.3 0`; return `<path d="${c}" fill="none" stroke="rgb(${120 + 135 * a | 0},${70},${40})" stroke-width="3.4"/>${rect(58, -14, 8, 124, 4, '#fff', 'stroke="#889"')}${rect(60.5, 106 - h, 3, h, 1, RED)}<circle cx="62" cy="110" r="5" fill="${RED}"/>` + `<g transform="translate(96 72)">${rect(-4, -14, 60, 20, 4, '#101719')}${txt(26, 1, f1(q.s.T, 1) + '℃', 13, '#7fe3c3', 'font-weight="700"')}</g><g data-act="reset" class="hot">${rect(92, 84, 60, 20, 4, '#ffffff22')}${txt(122, 98, '冷却复位', 11, '#fff')}</g>`; },
    act: q => { q.s.T = 20; q.s.Q = 0; q.s.time = 0; }, sym: two(24, q => RB + txt(0, 28, q.p.r + ' Ω', 13, INK)), sy: 60,
    els: q => [{ k: 'R', a: 'a', b: 'b', r: q.p.r, key: 'r' }], step(q, dt) { const P = (q.i.r || 0) * (q.v.r || 0) * q.p.k; q.s.Q += P * dt; if (P > 1e-3) q.s.time += dt * q.p.k; q.s.T += (P / q.p.c - (q.s.T - 20) * 2e-4 * q.p.k) * dt; if (q.s.T > 110) q.s.T = 110; }, obs: q => q.i.r || 0,
    info: q => `通电 ${f1(q.s.time, 0)} s`, use: '电热丝浸在等量煤油中，用温度升高的多少比较产生热量的多少。', care: '煤油绝缘且比热容小，升温明显。实验时间加快了 30 倍。'
  });

  /* ============ 电表 ============ */
  const avg = (q, dt, a, b) => { lp(q.s, 'f', a, dt, .09); if (b !== undefined) lp(q.s, 'f2', b, dt, .09); };
  const mwarn = n => q => q.s.f > 1.04 ? `${n}超过量程，指针打到最右端，请换大量程` : q.s.f < -.03 ? `${n}指针反偏，正负接线柱接反了` : '';
  def('am', {
    name: '电流表', cat: '电表', w: 150, h: 164, terms: [['-', 28, 142, 0, 1, BLK, '−'], ['lo', 75, 142, 0, 1, RED, '0.6'], ['hi', 122, 142, 0, 1, RED, '3']], p: { label: 'A' }, sy: 80,
    draw: q => meterBody(q.p.label, [[0, 1, 2, 3], [0, .2, .4, .6]], 30, 5, '(A)'), live: q => meterLive(q.s.f || 0),
    els: () => [{ k: 'R', a: 'lo', b: '-', r: .12, key: 'lo' }, { k: 'R', a: 'hi', b: '-', r: .025, key: 'hi' }],
    step(q, dt) { avg(q, dt, (q.i.lo || 0) / .6 + (q.i.hi || 0) / 3); }, obs: q => q.s.f || 0, eps: 2e-3,
    rng: q => q.con && q.con.hi && !q.con.lo ? 3 : .6, read: q => Math.round(clamp(q.s.f || 0, 0, 1.05) * q.d.rng(q) * 100) / 100,
    sym: q => mSym(q, q.p.label), warn: mwarn('电流表'), info: q => f1(q.d.read(q)) + ' A',
    use: '测电流，串联在被测电路里，电流从正接线柱流进。0～0.6 A 量程每小格 0.02 A，0～3 A 量程每小格 0.1 A。', care: '绝对不允许不经过用电器直接接到电源两极。不能预估电流时，先用大量程试触。'
  });
  def('vm', {
    name: '电压表', cat: '电表', w: 150, h: 164, terms: [['-', 28, 142, 0, 1, BLK, '−'], ['lo', 75, 142, 0, 1, RED, '3'], ['hi', 122, 142, 0, 1, RED, '15']], p: { label: 'V' }, sy: 80,
    draw: q => meterBody(q.p.label, [[0, 5, 10, 15], [0, 1, 2, 3]], 30, 5, '(V)'), live: q => meterLive(q.s.f || 0),
    els: () => [{ k: 'R', a: 'lo', b: '-', r: 3000, key: 'lo' }, { k: 'R', a: 'hi', b: '-', r: 15000, key: 'hi' }],
    step(q, dt) { avg(q, dt, q.con && q.con.hi && !q.con.lo ? (q.v.hi || 0) / 15 : (q.v.lo || 0) / 3); }, obs: q => q.s.f || 0, eps: 4e-3,
    rng: q => q.con && q.con.hi && !q.con.lo ? 15 : 3, read: q => { const r = q.d.rng(q), d = r === 15 ? 10 : 100; return Math.round(clamp(q.s.f || 0, 0, 1.05) * r * d) / d; },
    sym: q => mSym(q, q.p.label), warn: mwarn('电压表'), info: q => f1(q.d.read(q), q.d.rng(q) === 15 ? 1 : 2) + ' V',
    use: '测电压，并联在被测部分两端。0～3 V 量程每小格 0.1 V，0～15 V 量程每小格 0.5 V。', care: '可以直接接到电源两极，读出的约是电源电压。电阻很大，串联进电路时电流几乎为零。'
  });
  function mSym(q, L) { const con = q.con || {}, ts = q.d.terms.filter(t => con[t[0]]); return ts.map(t => `<path d="M${t[1]} ${t[2]}V${t[1] === 75 ? 98 : 80}H${t[1] < 75 ? 56 : t[1] > 75 ? 94 : 75}" ${S(INK)}/>` + txt(t[1] + (t[1] < 75 ? -10 : 13), 120, t[6], 12, INK)).join('') + `<g transform="translate(75 80)">${circ(L)}</g>`; }
  def('galv', {
    name: '灵敏电流计', cat: '电表', w: 150, h: 164, terms: [['a', 40, 142, 0, 1, RED, '+'], ['b', 110, 142, 0, 1, BLK, '−']], p: { r: 100, fs: 3e-4 }, sy: 80, f: [],
    draw: () => meterBody('G', [[-30, -20, -10, 0, 10, 20, 30]], 60, 10, '×10 μA'), live: q => meterLive((q.s.f || 0) / 2 + .5), els: q => [{ k: 'R', a: 'a', b: 'b', r: q.p.r, key: 'r' }],
    step(q, dt) { avg(q, dt, (q.i.r || 0) / q.p.fs); }, obs: q => q.s.f || 0, sym: q => mSym(q, 'G'), warn: q => Math.abs(q.s.f || 0) > 1.1 ? '灵敏电流计偏转过大，可能损坏' : '', read: q => Math.round(clamp(q.s.f || 0, -1.05, 1.05) * 60) / 2, info: q => f1(q.d.read(q) * 10, 0) + ' μA',
    use: '零点在正中央，既能检测微弱电流，又能判断方向：电流从红柱流入，指针向右偏。', care: '满偏电流只有几百微安，不能直接接电源。'
  });
  def('head', {
    name: '小量程表头', cat: '电表', w: 150, h: 164, terms: [['a', 40, 142, 0, 1, RED, '+'], ['b', 110, 142, 0, 1, BLK, '−']], p: { r: 100, fs: 3e-4 }, sy: 80, f: [{ k: 'r', l: '表头内阻', t: 'r', min: 50, max: 500, st: 1, u: ' Ω', secret: 1 }],
    draw: () => meterBody('G', [[0, 100, 200, 300]], 30, 5, 'μA'), live: q => meterLive(q.s.f || 0), els: q => [{ k: 'R', a: 'a', b: 'b', r: q.p.r, key: 'r' }], step(q, dt) { avg(q, dt, (q.i.r || 0) / q.p.fs); }, obs: q => q.s.f || 0, sym: q => mSym(q, 'G'), warn: mwarn('表头'),
    read: q => Math.round(clamp(q.s.f || 0, 0, 1.05) * 150) * 2, info: q => q.d.read(q) + ' μA', use: '满偏电流 Ig、内阻 Rg 都很小。串联大电阻改装成电压表，并联小电阻改装成电流表。', care: '满偏电压 Ug = Ig·Rg，只有几十毫伏。'
  });
  const MM = [['off', 'OFF'], ['v2.5', '2.5'], ['v10', '10'], ['v50', '50'], ['a10', '10'], ['a50', '50'], ['a250', '250'], ['m1', '1'], ['m10', '10'], ['m100', '100'], ['o1', '×1'], ['o10', '×10'], ['o100', '×100'], ['o1000', '×1k']];
  const REQ = { o1: .62, o10: .5, o100: .42, o1000: .3 };
  def('mm', {
    name: '指针式多用电表', cat: '电表', w: 220, h: 312, terms: [['r', 60, 296, 0, 1, RED, '红 +'], ['b', 160, 296, 0, 1, BLK, '黑 −']], p: { m: 'off', adj: .5 }, ac: () => false,
    f: [{ k: 'm', l: '选择开关', t: 's', o: MM.map(([k, n]) => [k, k === 'off' ? 'OFF' : { v: '直流电压 ', a: '交流电压 ', m: '直流电流 ', o: '欧姆 ' }[k[0]] + n + { v: ' V', a: ' V', m: ' mA', o: '' }[k[0]]]) }, { k: 'adj', l: '欧姆调零旋钮', t: 'r', min: 0, max: 1, st: .01, pct: 1 }],
    draw(q) {
      const cx = 110, cy = 132, r = 98, sp = 46, at = (f, k) => { const a = rad(-sp + 2 * sp * f); return [(cx + k * Math.sin(a)).toFixed(1), (cy - k * Math.cos(a)).toFixed(1)]; };
      let s = box(220, 312, '#2a3235', 14) + rect(10, 10, 200, 118, 8, '#fbfaf3'), d = '', n = '';
      for (const v of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 14, 16, 18, 20, 25, 30, 35, 40, 50, 60, 80, 100, 150, 200, 500]) { const f = 15 / (15 + v), big = [0, 5, 10, 15, 20, 30, 50, 100, 200, 500].includes(v); d += `M${at(f, r)}L${at(f, r + (big ? 8 : 5))}`; if ([0, 2, 5, 10, 15, 20, 30, 50, 100].includes(v)) { const p = at(f, r + 14); n += txt(p[0], +p[1] + 3, v, 8.5, '#111', 'font-weight="600"'); } }
      const e = at(0, r + 14); n += txt(e[0], +e[1] + 3, '∞', 11);
      s += `<path d="M${at(0, r)}A${r} ${r} 0 0 1 ${at(1, r)}M${at(0, 78)}A78 78 0 0 1 ${at(1, 78)}" fill="none" stroke="#222"/><path d="${d}" stroke="#222"/>${n}`; d = '';
      for (let i = 0; i <= 50; i++) d += `M${at(i / 50, 78)}L${at(i / 50, 78 - (i % 10 ? i % 5 ? 4 : 6 : 9))}`; s += `<path d="${d}" stroke="#222" stroke-width=".9"/>`;
      [0, 50, 100, 150, 200, 250].forEach((v, i) => { const p = at(i / 5, 88); s += txt(p[0], +p[1] + 3, v, 8, '#111'); const o = at(i / 5, 62); s += txt(o[0], +o[1] + 3, i * 10, 8, '#a3251d'); const w = at(i / 5, 52); s += txt(w[0], +w[1] + 3, i * 2, 8, BLU); });
      s += txt(24, 26, 'Ω', 13) + txt(110, 116, '～V  ⎓V  mA', 9, '#444');
      const K = [110, 208];
      s += `<circle cx="110" cy="208" r="66" fill="#1b2123"/>`;
      MM.forEach(([k, l], i) => { const a = i / 14 * 2 * Math.PI, x = K[0] + 53 * Math.sin(a), y = K[1] - 53 * Math.cos(a), c = { o: '#ffd36b', v: '#ff9b8f', a: '#8fd0ff', m: '#9be6b8' }[k === 'off' ? '' : k[0]] || '#fff'; s += `<g data-act="${k}" class="hot"><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="12" fill="${q.p.m === k ? '#fff3' : 'transparent'}"/>${txt(x.toFixed(1), (y + 4).toFixed(1), l, 10.5, c, 'font-weight="700"')}</g>`; if (q.p.m === k) s += `<g transform="rotate(${i / 14 * 360} 110 208)"><circle cx="110" cy="208" r="36" fill="url(#g-metal)" stroke="#000"/><path d="M110 174l7 14h-14z" fill="${RED}"/>${rect(103, 188, 14, 50, 6, '#2b3133')}</g>`; });
      s += txt(196, 158, 'V⎓', 11, '#ff9b8f') + txt(196, 268, 'V～', 11, '#8fd0ff') + txt(80, 288, 'mA', 11, '#9be6b8') + txt(24, 180, 'Ω', 14, '#ffd36b');
      s += `<g data-drag="adj" class="hot"><circle cx="24" cy="150" r="13" fill="url(#g-metal)" stroke="#000"/><path d="M24 150L${24 + 10 * Math.sin(rad(-140 + 280 * q.p.adj))} ${150 - 10 * Math.cos(rad(-140 + 280 * q.p.adj))}" stroke="${RED}" stroke-width="3"/></g>` + txt(58, 144, '欧姆调零', 9, '#fff');
      return s;
    },
    drag(q, x, y, k, m) { m.u0 = (m.u0 == null ? q.p.adj : m.u0); q.p.adj = clamp(Math.round((m.u0 + (m.dx - m.dy) / 200) * 100) / 100, 0, 1); },
    act: (q, k) => q.p.m = k, live: q => `<g clip-path="url(#c-mm)">${needle(110, 132, 104, q.s.f || 0, 46, 10)}</g>`,
    R: q => { const m = q.p.m, v = +m.slice(1); return m === 'off' ? 1e7 : m[0] === 'v' ? v * 2e4 : m[0] === 'a' ? v * 4e3 : m[0] === 'm' ? .25 / (v / 1e3) : 15 * v; },
    els: q => q.p.m[0] === 'o' && q.p.m !== 'off' ? [{ k: 'E', a: 'b', b: 'r', e: 1.5, r: q.d.R(q), key: 'x' }] : [{ k: 'R', a: 'r', b: 'b', r: q.d.R(q), key: 'x' }],
    step(q, dt) {
      const m = q.p.m, v = +m.slice(1), i = q.i.x || 0, u = q.v.x || 0;
      if (m === 'off') avg(q, dt, 0, 0); else if (m[0] === 'v') avg(q, dt, u / v, 0); else if (m[0] === 'm') avg(q, dt, i * 1e3 / v, 0);
      else if (m[0] === 'a') { avg(q, dt, q.s.f || 0, (u / v) ** 2); q.s.f = Math.sqrt(q.s.f2 || 0); }
      else avg(q, dt, -i / (1.5 / q.d.R(q)) * (1 + (q.p.adj - REQ[m]) * .5), 0);
    },
    sym: q => `<path d="M60 296V200H91M160 296V200H129" ${S(INK)}/><g transform="translate(110 200)">${circ({ v: 'V', a: 'V', m: 'mA', o: 'Ω' }[q.p.m === 'off' ? '' : q.p.m[0]] || '—')}</g>`, obs: q => q.s.f || 0,
    read(q) { const m = q.p.m, v = +m.slice(1), f = clamp(q.s.f || 0, 0, 1.05); if (m === 'off') return 0; if (m[0] === 'o') { if (f < .01) return Infinity; const x = 15 * (1 / f - 1), g = x < 10 ? .5 : x < 30 ? 1 : x < 100 ? 5 : 50; return Math.max(0, Math.round(x / g * 5) * g / 5) * v; } return Math.round(f * 250) / 250 * v; },
    warn: q => q.p.m !== 'off' && q.p.m[0] !== 'o' ? mwarn('多用电表')(q) : '',
    info(q) { const m = q.p.m; if (m === 'off') return 'OFF'; const x = q.d.read(q); return m[0] === 'o' ? (x === Infinity ? '∞' : ohm(x)) : f1(x) + (m[0] === 'm' ? ' mA' : ' V'); },
    use: '一表多用。欧姆挡先短接两表笔调零，再测量，读数乘以倍率；指针应尽量指在中央附近。红表笔始终插“+”孔，欧姆挡时黑表笔接内部电池正极。', care: '换欧姆挡位必须重新调零。测电阻时待测电阻要与电路断开。用完置 OFF 或交流电压最高挡。'
  });
  def('dmm', {
    name: '数字万用表', cat: '电表', w: 130, h: 190, terms: [['r', 40, 174, 0, 1, RED, 'VΩA'], ['b', 90, 174, 0, 1, BLK, 'COM']], p: { m: 'V' }, f: [{ k: 'm', l: '功能', t: 's', o: [['V', '直流电压'], ['V~', '交流电压'], ['A', '直流电流'], ['A~', '交流电流'], ['R', '电阻']] }],
    draw: q => box(130, 190, '#e0a21f', 14) + rect(8, 8, 114, 174, 9, '#2a3235') + rect(16, 16, 98, 46, 4, '#c5d3bd') + ['V', 'V~', 'A', 'A~', 'R'].map((k, i) => { const a = rad(-72 + 36 * i), x = 65 + 42 * Math.sin(a), y = 122 - 42 * Math.cos(a); return `<g data-act="${k}" class="hot"><circle cx="${x}" cy="${y}" r="12" fill="${q.p.m === k ? RED : '#0006'}"/>${txt(x, y + 4, k === 'R' ? 'Ω' : k, 11, '#fff', 'font-weight="700"')}</g>` + (q.p.m === k ? `<g transform="rotate(${-72 + 36 * i} 65 122)"><circle cx="65" cy="122" r="24" fill="url(#g-metal)"/>${rect(61, 98, 8, 40, 4, '#2b3133')}</g>` : ''); }).join(''),
    val(q) { const m = q.p.m; return m === 'R' ? (q.s.rx > 5e6 ? Infinity : q.s.rx) : m.includes('~') ? Math.sqrt(q.s.f2 || 0) : q.s.f || 0; }, read(q) { const v = q.d.val(q); return v === Infinity ? v : +v.toPrecision(4); },
    live: q => { const v = q.d.val(q), m = q.p.m; let t, u; if (m === 'R') [t, u] = v === Infinity || v === undefined ? ['OL', 'MΩ'] : v >= 1e3 ? [f1(v / 1e3, 3), 'kΩ'] : [f1(v, 1), 'Ω']; else { const a = Math.abs(v); [t, u] = m[0] === 'A' && a < .4 ? [f1(v * 1e3, 1), 'mA'] : [f1(v, a >= 100 ? 1 : a >= 10 ? 2 : 3), m[0]]; } return `<text x="96" y="48" font-size="24" text-anchor="end" fill="#1b2620" font-weight="700" font-family="Consolas,monospace">${t}</text>` + txt(105, 28, m.includes('~') ? 'AC' : m === 'R' ? '' : 'DC', 9) + txt(105, 58, u, 11, '#1b2620', 'font-weight="700"'); },
    act: (q, k) => q.p.m = k, els: q => q.p.m === 'R' ? [{ k: 'E', a: 'r', b: 'b', e: .5, r: 1000, key: 'x' }] : [{ k: 'R', a: 'r', b: 'b', r: q.p.m[0] === 'V' ? 1e7 : .02, key: 'x' }],
    step(q, dt) { const x = q.p.m[0] === 'V' ? q.v.x || 0 : q.i.x || 0; avg(q, dt, x, x * x); if (q.p.m === 'R') { const u = q.v.x || 0, i = (.5 - u) / 1000; q.s.rx = i < 5e-8 ? Infinity : Math.max(0, u / i); } }, obs: q => q.d.val(q) === Infinity ? 0 : q.d.val(q) || 0,
    sym: q => `<path d="M40 174V95H46M90 174V95H84" ${S(INK)}/><g transform="translate(65 95)">${circ(q.p.m === 'R' ? 'Ω' : q.p.m)}</g>`, info: () => '', use: '直接显示数值，电压挡内阻约 10 MΩ，对电路影响极小。', care: '电流挡内阻极小，不能并联到电源两端。与指针表不同，它在电阻挡时红表笔接内部电源正极。'
  });
  const GW = 250, GH = 110;
  def('sensor', {
    name: '电流/电压传感器', cat: '电表', w: 290, h: 196, terms: [['a', 100, 180, 0, 1, RED, '+'], ['b', 190, 180, 0, 1, BLK, '−']], p: { m: 'I', fs: .02, tw: 10 }, dyn: 1,
    f: [{ k: 'm', l: '类型', t: 's', o: [['I', '电流传感器'], ['U', '电压传感器']] }, { k: 'fs', l: '满刻度', t: 's', o: [.0005, .001, .002, .005, .01, .02, .05, .1, .5, 1, 3, 5, 10, 20].map(x => [x, x + '']) }, { k: 'tw', l: '时间轴全长', t: 's', o: [.1, .5, 1, 2, 5, 10, 20].map(x => [x, x + ' s']) }],
    init: q => { q.s.h = []; q.s.q = 0; q.s.c = 0; },
    draw: q => { let g = ''; for (let i = 0; i <= 10; i++) g += `M${20 + i * 25} 14v${GH}`; for (let i = 0; i <= 4; i++) g += `M20 ${14 + i * 27.5}h${GW}`; const u = q.p.m === 'I' ? (q.p.fs < 1 ? q.p.fs * 1e3 + ' mA' : q.p.fs + ' A') : q.p.fs + ' V'; return box(290, 196, 'url(#g-enamel)') + rect(20, 14, GW, GH, 3, '#0c1a1c') + `<path d="${g}" stroke="#2c4a4d"/><path d="M20 69h${GW}" stroke="#6a8f90"/>` + txt(48, 138, '±' + u, 11, '#fff') + txt(240, 138, q.p.tw + ' s', 11, '#fff') + `<g data-act="clr" class="hot">${rect(236, 150, 42, 24, 5, '#0004')}${txt(257, 166, '清零', 12, '#fff')}</g>` + txt(145, 160, q.p.m === 'I' ? '电流传感器' : '电压传感器', 12, '#fff', 'font-weight="700"'); },
    live(q) { const h = q.s.h, n = h.length, off = 250 - n; let d = ''; for (let i = 0; i < n; i++) d += (i ? 'L' : 'M') + (20 + off + i) + ' ' + (69 - 55 * clamp(h[i] / q.p.fs, -1, 1)).toFixed(1); return `<path d="${d}" fill="none" stroke="#ffd24a" stroke-width="1.8"/>` + txt(145, 138, q.p.m === 'I' ? `I = ${eng(h[n - 1] || 0, 'A')}　Q = ${eng(q.s.q, 'C')}` : `U = ${f1(h[n - 1] || 0, 3)} V`, 12, '#ffe9a6', 'font-weight="700"'); },
    act: q => { q.s.h = []; q.s.q = 0; }, els: q => [{ k: 'R', a: 'a', b: 'b', r: q.p.m === 'I' ? .5 : 1e7, key: 'x' }],
    step(q, dt) { const x = q.p.m === 'I' ? q.i.x || 0 : q.v.x || 0; q.s.now = x; q.s.q += x * dt; q.s.c += dt; const T = q.p.tw / 250; while (q.s.c >= T) { q.s.c -= T; q.s.h.push(x); if (q.s.h.length > 250) q.s.h.shift(); } },
    obs: q => (q.s.now || 0) / q.p.fs, read: q => q.s.now || 0, sym: q => `<path d="M100 180V94H126M190 180V94H164" ${S(INK)}/><g transform="translate(145 94)">${circ(q.p.m === 'I' ? 'A' : 'V')}</g>`,
    use: '把电流或电压变成随时间变化的图线，能看清电表来不及反应的快速变化。图线与时间轴围成的面积就是电荷量。', care: '测量前按“清零”，让电荷量从零开始累计。'
  });
  def('scope', {
    name: '示波器', cat: '电表', w: 300, h: 236, terms: [['1', 70, 220, 0, 1, '#ffd24a', 'CH1'], ['g', 150, 220, 0, 1, BLK, '地'], ['2', 230, 220, 0, 1, '#58c7ff', 'CH2']], p: { t: .005, v1: 5, v2: 5, xy: false }, dyn: 1,
    f: [{ k: 't', l: '扫描时间', t: 's', o: [.0005, .001, .002, .005, .01, .05, .1, .2, .5].map(x => [x, x * 1e3 + ' ms/格']) }, { k: 'v1', l: 'CH1 灵敏度', t: 's', o: [.1, .2, .5, 1, 2, 5, 10, 20, 100].map(x => [x, x + ' V/格']) }, { k: 'v2', l: 'CH2 灵敏度', t: 's', o: [.1, .2, .5, 1, 2, 5, 10, 20, 100].map(x => [x, x + ' V/格']) }],
    init: q => { q.s.a = []; q.s.b = []; q.s.c = 0; },
    draw: q => { let g = ''; for (let i = 0; i <= 10; i++) g += `M${16 + i * 26.8} 14v160`; for (let i = 0; i <= 8; i++) g += `M16 ${14 + i * 20}h268`; return box(300, 236, 'url(#g-enamel)') + rect(16, 14, 268, 160, 5, '#06201c') + `<path d="${g}" stroke="#1d5a4e" stroke-width=".8"/><path d="M16 94h268M150 14v160" stroke="#3c8b7b"/>` + txt(60, 192, `CH1 ${q.p.v1} V/格`, 11, '#ffd24a') + txt(150, 192, `${q.p.t * 1e3} ms/格`, 11, '#fff') + txt(240, 192, `CH2 ${q.p.v2} V/格`, 11, '#8fd9ff'); },
    live(q) {
      const { a, b } = q.s, W = 268; let k = Math.max(0, a.length - W); for (let i = a.length - W; i > 0; i--) if (a[i - 1] < 0 && a[i] >= 0) { k = i; break; }
      const P = (h, v, c) => { let d = ''; for (let i = 0; i < W && k + i < h.length; i++) d += (i ? 'L' : 'M') + (16 + i) + ' ' + (94 - 20 * clamp(h[k + i] / v, -4, 4)).toFixed(1); return d ? `<path d="${d}" fill="none" stroke="${c}" stroke-width="1.8"/>` : ''; };
      return (q.con && q.con['2'] ? P(b, q.p.v2, '#58c7ff') : '') + P(a, q.p.v1, '#ffd24a');
    },
    els: () => [{ k: 'R', a: '1', b: 'g', r: 1e6, key: 'x' }, { k: 'R', a: '2', b: 'g', r: 1e6, key: 'y' }],
    step(q, dt) { const T = q.p.t / 26.8; q.s.c += dt; if (q.s.c >= T) { let n = Math.min(40, Math.floor(q.s.c / T)); q.s.c -= n * T; while (n--) { q.s.a.push(q.v.x || 0); q.s.b.push(q.v.y || 0); } if (q.s.a.length > 700) { q.s.a.splice(0, q.s.a.length - 700); q.s.b.splice(0, q.s.b.length - 700); } } lp(q.s, 'f', (q.v.x || 0) ** 2, dt, .1); },
    obs: q => Math.sqrt(q.s.f || 0), eps: .05, sym: q => `<path d="M70 220V100H110M150 220V120M230 220V100H190" ${S(INK)}/><rect x="110" y="80" width="80" height="40" rx="5" fill="#12393f" stroke="${INK}" stroke-width="2.4"/>` + txt(150, 106, '示波器', 14, INK),
    use: '显示电压随时间变化的波形。横向每格代表时间，纵向每格代表电压。', care: '两个通道共用一个“地”，接地端要接在同一点。'
  });

  /* ============ 电容、电感、变压器 ============ */
  def('cap', {
    name: '电解电容器', cat: '储能与电磁', w: 96, h: 108, terms: [['+', 14, 90, -1, 0, RED, '+'], ['-', 82, 90, 1, 0, BLK, '−']], p: { c: 1000 }, dyn: 1, f: [{ k: 'c', l: '电容（μF）', t: 'v', min: .1, max: 1e5, u: ' μF', o: [1, 10, 47, 100, 220, 470, 1000, 2200, 4700].map(x => [x, x + ' μF']) }],
    draw: q => wood(96, 32, 76) + rect(24, 8, 48, 70, 7, 'url(#g-cap)', 'stroke="#0007"') + rect(58, 9, 9, 68, 0, '#dfe7ea') + txt(62.5, 46, '−', 12) + txt(41, 40, q.p.c, 13, '#fff', 'font-weight="700"') + txt(41, 55, 'μF', 11, '#fff'),
    sym: two(6, `<path d="M-6 -16V16M6 -16V16" ${S(INK)}/>`), els: q => [{ k: 'C', a: '+', b: '-', c: q.p.c * 1e-6, key: 'c' }, { k: 'R', a: '+', b: '-', r: 5e6 }], obs: q => (q.v.c || 0), eps: .05, info: q => f1(q.v.c || 0, 2) + ' V',
    use: '储存电荷。C = Q/U。隔直流、通交流，电容越大、频率越高，容抗越小。', care: '电解电容有正负极，不能接反。做完实验要放电。'
  });
  def('ind', {
    name: '带铁芯线圈', cat: '储能与电磁', w: 140, h: 100, terms: [['a', 14, 82, -1, 0, BRS], ['b', 126, 82, 1, 0, BRS]], p: { l: 1, r: 4, core: true }, dyn: 1, f: [{ k: 'l', l: '自感系数（有铁芯）', t: 'r', min: .01, max: 10, st: .01, u: ' H' }, { k: 'r', l: '线圈电阻', t: 'r', min: .5, max: 50, st: .5, u: ' Ω' }, { k: 'core', l: '插入铁芯', t: 'b' }],
    draw: q => { let c = ''; for (let i = 0; i < 13; i++) c += `<path d="M${34 + i * 6} 26v40" stroke="#c26a35" stroke-width="5" stroke-linecap="round"/><path d="M${33 + i * 6} 28v36" stroke="#f0b487" stroke-width="1.2"/>`; return wood(140, 32, 68) + (q.p.core ? rect(14, 36, 112, 20, 3, 'url(#g-iron)') : '') + rect(27, 20, 6, 52, 2, '#2b3133') + rect(109, 20, 6, 52, 2, '#2b3133') + c + txt(70, 92, `L`, 13, '#fff', 'font-weight="700"'); },
    L: q => q.p.l * (q.p.core ? 1 : .05), sym: two(28, q => `<path d="M-28 0a7 7 0 0 1 14 0a7 7 0 0 1 14 0a7 7 0 0 1 14 0a7 7 0 0 1 14 0" ${S(INK)}/>` + (q.p.core ? `<path d="M-28 -14H28" ${S(INK)}/>` : '')),
    els: q => [{ k: 'L', a: 'a', b: 'm', l: q.d.L(q), key: 'l' }, { k: 'R', a: 'a', b: 'm', r: 2000 }, { k: 'R', a: 'm', b: 'b', r: q.p.r, key: 'r' }], obs: q => q.i.r || 0, info: q => eng(q.i.r || 0, 'A'),
    use: '电流变化时产生自感电动势，阻碍电流变化。有铁芯时自感系数大得多。', care: '断电瞬间会产生高电压，不要用手接触线圈两端。'
  });
  const N1 = [200, 600, 600], N2 = [100, 300], NN = [...N1, ...N2];
  const xG = {}; const xfG = core => xG[core] || (xG[core] = inverse(NN.map((a, i) => NN.map((b, j) => (core ? 2e-5 : 4e-7) * a * b * (i === j ? 1 : core ? .996 : .55)))));
  def('xfmr', {
    name: '可拆变压器', cat: '储能与电磁', w: 300, h: 210, dyn: 1, p: { core: true },
    terms: [['p0', 14, 30, -1, 0, BRS, '0'], ['p2', 14, 76, -1, 0, BRS, '200'], ['p8', 14, 122, -1, 0, BRS, '800'], ['p14', 14, 168, -1, 0, BRS, '1400'], ['s0', 286, 40, 1, 0, BRS, '0'], ['s1', 286, 100, 1, 0, BRS, '100'], ['s4', 286, 160, 1, 0, BRS, '400']], f: [{ k: 'core', l: '铁芯闭合', t: 'b' }],
    draw: q => { let c = ''; for (let i = 0; i < 15; i++) c += `<path d="M60 ${36 + i * 9}h50" stroke="#c26a35" stroke-width="7" stroke-linecap="round"/><path d="M62 ${34.5 + i * 9}h46" stroke="#f0b487" stroke-width="1.3"/>`; for (let i = 0; i < 9; i++) c += `<path d="M192 ${50 + i * 13}h48" stroke="#2f7fc1" stroke-width="9" stroke-linecap="round"/><path d="M194 ${48 + i * 13}h44" stroke="#a5d3f5" stroke-width="1.5"/>`; return shade(4, 6, 292, 198, 8) + rect(4, 6, 292, 198, 8, '#2b3a3d') + (q.p.core ? `<path fill-rule="evenodd" d="M68 10H234V200H68zM104 46V164H198V46z" fill="url(#g-iron)" stroke="#0007"/>` : `<path d="M68 26H104V200H68zM198 26H234V200H198z" fill="url(#g-iron)"/>`) + rect(54, 26, 62, 146, 4, '#0005') + rect(186, 38, 60, 126, 4, '#0005') + c + txt(151, 188, '匝数', 11, '#fff') + `<g data-act="c" class="hot">${rect(116, 92, 70, 26, 5, '#ffffff1f')}${txt(151, 109, q.p.core ? '取下横铁芯' : '装上横铁芯', 11.5, '#fff')}</g>`; },
    act: q => q.p.core = !q.p.core,
    els: q => [{ k: 'M', key: 'm', G: xfG(q.p.core), ports: [['q2', 'p0'], ['q8', 'q2'], ['q14', 'q8'], ['t1', 's0'], ['t4', 't1']] }, { k: 'R', a: 'q2', b: 'p2', r: 1, key: 'a' }, { k: 'R', a: 'q8', b: 'p8', r: 3 }, { k: 'R', a: 'q14', b: 'p14', r: 5 }, { k: 'R', a: 't1', b: 's1', r: .3 }, { k: 'R', a: 't4', b: 's4', r: 1 }],
    sym: q => { const n = q.con || {}, col = (x, a, b, s) => { let d = `M${x} ${a}`; const k = Math.round((b - a) / 14); for (let i = 0; i < k; i++) d += `a7 7 0 0 ${s} 0 14`; return d; }; return `<path d="M14 30H110M14 168H110M286 40H190M286 160H190${n.p2 ? 'M14 76H110' : ''}${n.p8 ? 'M14 122H110' : ''}${n.s1 ? 'M286 100H190' : ''}${col(110, 30, 170, 1)}${col(190, 40, 166, 0)}M146 26V174M154 26V174" ${S(INK)}/>`; },
    use: '原线圈接交流电，副线圈的电压由匝数比决定。可以换用不同匝数的接线柱。', care: '只能用低压交流，一般不超过 12 V。不能接直流。先用电压表最大量程试测。'
  });
  def('relay', {
    name: '电磁继电器', cat: '储能与电磁', w: 200, h: 156, terms: [['a', 30, 140, 0, 1, RED, '线圈'], ['b', 80, 140, 0, 1, BLK, '线圈'], ['com', 186, 60, 1, 0, BRS, '动'], ['no', 186, 100, 1, 0, BRS, '常开'], ['nc', 186, 22, 1, 0, BRS, '常闭']], p: { r: 60, on: .03 }, f: [{ k: 'on', l: '吸合电流', t: 'r', min: .005, max: .1, st: .005, u: ' A' }, { k: 'r', l: '线圈电阻', t: 'r', min: 10, max: 300, st: 10, u: ' Ω' }],
    draw: () => { let c = ''; for (let i = 0; i < 7; i++) c += `<path d="M34 ${72 + i * 7}h42" stroke="#c26a35" stroke-width="6" stroke-linecap="round"/>`; return box(200, 156, '#e9efe9') + rect(46, 62, 18, 62, 2, 'url(#g-iron)') + c + rect(20, 124, 90, 6, 2, '#6d7a7d') + `<path d="M186 22H150V30M186 100H150V76" stroke="#8a6420" stroke-width="4" fill="none"/>`; },
    live: q => { const y = q.s.on ? 1 : 0; return `<path d="M20 ${44 + 2 * y}L160 ${34 + 34 * y}" stroke="url(#g-iron)" stroke-width="7"/><path d="M20 45L160 ${34 + 34 * y}" stroke="#7d8b8e" stroke-width="7" stroke-linecap="round"/><path d="M160 ${34 + 34 * y}Q172 ${50} 186 60" stroke="#8a6420" stroke-width="2.5" fill="none"/><path d="M20 45v60" stroke="#6d7a7d" stroke-width="7"/><path d="M96 ${43 + 12 * y}V110" stroke="#5a6668" stroke-width="2.4" stroke-dasharray="4 3"/>` + txt(118, 124, q.s.on ? '吸合' : '释放', 13, q.s.on ? RED : '#444', 'font-weight="700"'); },
    els: q => [{ k: 'R', a: 'a', b: 'b', r: q.p.r, key: 'r' }, { k: 'R', a: 'com', b: q.s.on ? 'no' : 'nc', r: .01, key: 'c' }], step(q, dt) { const i = Math.sqrt(lp(q.s, 'i2', (q.i.r || 0) ** 2, dt, .04)); q.s.on = i > (q.s.on ? q.p.on * .75 : q.p.on); }, obs: q => q.i.r || 0,
    sym: q => `<path d="M30 140V96H42M80 140V96H68M186 60H120M186 100H160V74M186 22H160V40M120 60L156 ${q.s.on ? 74 : 42}" ${S(INK)}/><rect x="42" y="84" width="26" height="24" ${S(INK)}/><path d="M55 84V60H120" ${S(INK)} stroke-dasharray="4 4"/>`,
    info: q => `线圈 ${eng(q.i.r || 0, 'A')}`, use: '利用电磁铁控制工作电路的通断，用低电压弱电流控制高电压强电流。', care: '分清控制电路（线圈）和工作电路（触点）。'
  });
  def('emag', {
    name: '电磁铁', cat: '储能与电磁', w: 150, h: 178, terms: [['0', 18, 30, -1, 0, BRS, '0'], ['1', 132, 30, 1, 0, BRS, '50匝'], ['2', 132, 86, 1, 0, BRS, '100匝']], p: { core: true }, f: [{ k: 'core', l: '插入铁芯', t: 'b' }],
    draw: q => { let c = ''; for (let i = 0; i < 12; i++) c += `<path d="M56 ${22 + i * 7}h38" stroke="${i < 6 ? '#c26a35' : '#a9542a'}" stroke-width="6" stroke-linecap="round"/>`; return rect(8, 4, 134, 10, 4, 'url(#g-metal)') + (q.p.core ? rect(64, 8, 22, 104, 3, 'url(#g-iron)') : '') + c + `<path d="M18 30H56M94 30H132M94 86H132" stroke="#c26a35" stroke-width="3"/>`; },
    NI: q => 50 * Math.abs((q.i.a || 0)) + 50 * Math.abs(q.i.b || 0), pins: q => Math.min(40, Math.round((q.p.core ? .42 : .012) * (q.s.ni || 0))),
    live: q => { const n = q.d.pins(q), y0 = q.p.core ? 113 : 106; let s = ''; for (let i = 0; i < n; i++) { const c = i % 8 - 3.5, r = Math.floor(i / 8); s += `<path d="M${75 + c * 3.4 * (1 + r * .18)} ${y0 + r * 10}l${c * 1.4} 13" stroke="#e8eef0" stroke-width="1.7"/><circle cx="${75 + c * 3.4 * (1 + r * .18)}" cy="${y0 + r * 10}" r="1.7" fill="#fff"/>`; } for (let i = 0; i < 40 - n; i++) s += `<path d="M${22 + (i * 37 % 104)} ${170 + i * 13 % 9}l${i % 2 ? 11 : 9} ${i % 3 - 1}" stroke="#cfd8da" stroke-width="1.6"/>`; return s + txt(30, 140, `吸 ${n} 枚`, 13, '#fff', 'font-weight="700"'); },
    els: () => [{ k: 'R', a: '0', b: '1', r: .4, key: 'a' }, { k: 'R', a: '1', b: '2', r: .4, key: 'b' }], step(q, dt) { lp(q.s, 'ni', q.d.NI(q), dt, .08); }, obs: q => (q.s.ni || 0) / 50, sym: q => `<path d="M18 30H60M132 30H90M60 30a8 8 0 0 0 0 16a8 8 0 0 0 0 16a8 8 0 0 0 0 16H132V86M75 20V96" ${S(INK)}/>`, read: q => q.d.pins(q),
    info: q => `安匝数 ${f1(q.s.ni || 0, 0)}`, use: '内部有铁芯的螺线管。磁性强弱用吸引大头针的数量来显示（转换法）。', care: '铁芯用软铁，不用钢，因为钢断电后仍保留磁性。'
  });
  const cmp = (x, y, a, r = 17) => `<g transform="translate(${x} ${y})"><circle r="${r}" fill="#f6f4ea" stroke="#5b6366" stroke-width="2.5"/><g transform="rotate(${a.toFixed(0)})"><path d="M0 ${-r + 4}L4.5 0H-4.5z" fill="${RED}"/><path d="M0 ${r - 4}L4.5 0H-4.5z" fill="#2e4e9e"/></g></g>`;
  def('oersted', {
    name: '直导线与小磁针', cat: '储能与电磁', w: 230, h: 116, terms: [['a', 14, 30, -1, 0, RED], ['b', 216, 30, 1, 0, BLK]], draw: () => wood(230, 26, 88) + `<path d="M115 92V70" stroke="url(#g-metal)" stroke-width="5"/>` + rect(20, 26, 6, 66, 2, 'url(#g-metal)') + rect(204, 26, 6, 66, 2, 'url(#g-metal)'),
    live: q => { const a = 90 - Math.atan((q.s.f || 0) * 2.2) * 57.3; return cmp(115, 66, a, 28) + `<path d="M14 30H216" stroke="#c26a35" stroke-width="5"/><path d="M14 28.5H216" stroke="#f0b487" stroke-width="1.2"/>` + (Math.abs(q.s.f || 0) > .02 ? txt(170, 20, q.s.f > 0 ? '电流 →' : '← 电流', 12, '#ffd24a', 'font-weight="700"') : ''); },
    els: () => [{ k: 'R', a: 'a', b: 'b', r: .1, key: 'r' }], step(q, dt) { lp(q.s, 'f', q.i.r || 0, dt, .25); }, obs: q => q.i.r || 0, sym: q => `<path d="M14 30H216" ${S(INK)}/>` + cmp(115, 66, 90 - Math.atan((q.s.f || 0) * 2.2) * 57.3, 24), info: q => `偏转 ${f1(Math.abs(Math.atan((q.s.f || 0) * 2.2) * 57.3), 0)}°`,
    use: '导线沿南北方向放在小磁针正上方。通电后磁针偏转，说明电流周围有磁场。', care: '导线若沿东西方向放置，磁针可能不偏转。'
  });
  def('solen', {
    name: '通电螺线管', cat: '储能与电磁', w: 330, h: 190, terms: [['a', 80, 174, 0, 1, RED], ['b', 250, 174, 0, 1, BLK]], p: { dir: 1, core: false }, f: [{ k: 'dir', l: '绕线方向', t: 's', o: [[1, '绕法甲'], [-1, '绕法乙']] }, { k: 'core', l: '插入铁芯', t: 'b' }],
    draw: q => shade(4, 6, 322, 176, 8) + rect(4, 6, 322, 176, 8, '#e9e3cf') + (q.p.core ? rect(70, 78, 190, 26, 3, 'url(#g-iron)') : rect(76, 72, 178, 40, 5, '#ffffffb0', 'stroke="#aaa"')) + `<path d="M80 174V110M250 174V${q.p.dir > 0 ? 74 : 110}" stroke="#c26a35" stroke-width="4"/>`,
    live(q) {
      const f = (q.s.f || 0) * q.p.dir, k = q.p.core ? 6 : 1.5, B = f * k; let s = '';
      for (let i = 0; i < 9; i++) { const x = 80 + i * 20; s += `<path d="M${x} 112C${x - 4} 90 ${x + 4} 90 ${x + 8} 70" stroke="#c26a35" stroke-width="5" fill="none" stroke-linecap="round"/>`; if (Math.abs(f) > .02) { const up = f > 0; s += `<path d="M${x + 1} ${up ? 86 : 96}l${up ? -3 : -5} ${up ? 9 : -8}h9z" fill="#ffe27a" stroke="#7a4a00" stroke-width=".7"/>`; } }
      const c = [[30, 92], [300, 92], [165, 32], [165, 150], [60, 36], [270, 36]];
      for (const [x, y] of c) { let bx = 0, by = 0; for (const [px, sg] of [[255, 1], [75, -1]]) { const dx = x - px, dy = y - 92, r = Math.hypot(dx, dy) + 14; bx += sg * dx / r ** 3; by += sg * dy / r ** 3; } bx *= -B * 4e4; by *= -B * 4e4; s += cmp(x, y, Math.atan2(bx, -(by - 1.2)) * 57.3, 15); }
      if (Math.abs(B) > .05) s += txt(62, 128, B > 0 ? 'N' : 'S', 20, B > 0 ? RED : '#2e4e9e', 'font-weight="800"') + txt(268, 128, B > 0 ? 'S' : 'N', 20, B > 0 ? '#2e4e9e' : RED, 'font-weight="800"');
      return s;
    },
    els: () => [{ k: 'R', a: 'a', b: 'b', r: 1.5, key: 'r' }], step(q, dt) { lp(q.s, 'f', q.i.r || 0, dt, .2); }, obs: q => q.i.r || 0, sym: q => `<path d="M80 174V92H120M250 174V92H210M120 92a11 11 0 0 1 22 0a11 11 0 0 1 22 0a11 11 0 0 1 22 0a12 12 0 0 1 24 0" ${S(INK)}/>`,
    use: '外部磁场和条形磁体相似。极性用右手螺旋定则判断：四指顺着电流方向，拇指指向 N 极。', care: '磁场方向由电流方向决定，画法里要先看清导线绕在前面还是后面。'
  });

  /* ============ 家庭电路 ============ */
  def('fuse', {
    name: '保险丝', cat: '家庭电路', w: 104, h: 50, terms: [['a', 12, 28, -1, 0, BRS], ['b', 92, 28, 1, 0, BRS]], p: { i: 10 }, f: [{ k: 'i', l: '额定电流', t: 's', o: [1, 5, 10, 16].map(x => [x, x + ' A']) }],
    draw: q => rect(3, 13, 104, 40, 6, '#000', 'opacity=".28"') + rect(0, 8, 104, 40, 6, '#f1efe8') + rect(24, 18, 56, 20, 9, '#d7eef2', 'stroke="#8aa"') + rect(20, 17, 12, 22, 3, 'url(#g-metal)') + rect(72, 17, 12, 22, 3, 'url(#g-metal)') + txt(52, 46, q.p.i + ' A', 9),
    live: q => q.s.blown ? `<g data-act="fix" class="hot"><rect x="24" y="12" width="56" height="30" fill="transparent"/><path d="M32 28h9M72 28h-9" stroke="#333" stroke-width="2"/><circle cx="52" cy="28" r="7" fill="#3338"/></g>` : '<path d="M32 28q10 -6 20 0t20 0" stroke="#8a8f90" fill="none" stroke-width="2"/>',
    act: q => { q.s.blown = false; q.s.h = 0; }, els: q => q.s.blown ? [] : [{ k: 'R', a: 'a', b: 'b', r: .02, key: 'r' }], step(q, dt) { if (!q.s.blown && lp(q.s, 'h', ((q.i.r || 0) / q.p.i) ** 2, dt, .25) > 1.45) q.s.blown = true; }, sym: two(24, RB + `<path d="M-24 0H24" ${S(INK)}/>`), warn: q => q.s.blown ? '保险丝熔断。排除故障后点一下保险丝更换' : '', obs: q => q.i.r || 0, eps: .02,
    use: '电流过大时先熔断，切断电路。用电阻率大、熔点低的合金制成。', care: '不能用铜丝、铁丝代替保险丝。'
  });
  def('rcd', {
    name: '漏电保护器', cat: '家庭电路', w: 130, h: 160, terms: [['L1', 40, 14, 0, -1, RED, 'L'], ['N1', 90, 14, 0, -1, BLU, 'N'], ['L2', 40, 146, 0, 1, RED, 'L'], ['N2', 90, 146, 0, 1, BLU, 'N']], p: { on: true, i: 16 }, f: [{ k: 'on', l: '合闸', t: 'b' }], close: q => q.p.on = true, act: q => { q.p.on = !q.p.on; q.s.h = q.s.d = 0; q.s.why = ''; },
    draw: q => box(130, 160, '#f3f3ee') + `<g data-act="t" class="hot">${rect(44, 48, 42, 60, 5, '#cdd4d4')}${rect(48, q.p.on ? 52 : 78, 34, 26, 4, q.p.on ? RED : '#23292b')}</g>` + txt(65, 124, '30 mA  C' + q.p.i, 11), live: q => q.s.why ? txt(65, 42, q.s.why, 12, RED, 'font-weight="700"') : '',
    els: q => q.p.on ? [{ k: 'R', a: 'L1', b: 'L2', r: .01, key: 'l' }, { k: 'R', a: 'N1', b: 'N2', r: .01, key: 'n' }] : [], step(q, dt) { if (!q.p.on) return; const l = q.i.l || 0, n = q.i.n || 0; if (Math.sqrt(lp(q.s, 'd', (l + n) ** 2, dt, .02)) > .03) { q.p.on = false; q.s.why = '漏电跳闸'; } else if (Math.sqrt(lp(q.s, 'h', l * l, dt, .05)) > q.p.i * 1.15) { q.p.on = false; q.s.why = '过流跳闸'; } if (!q.p.on) q.i = {}; },
    sym: q => `<path d="M40 14V60M90 14V60M40 146V100M90 146V100M40 100L${q.p.on ? 40 : 24} 62M90 100L${q.p.on ? 90 : 74} 62" ${S(INK)}/>`, warn: q => q.s.why ? '保护器' + q.s.why + '，请先排除故障再合闸' : '', obs: q => q.i.l || 0, eps: .02,
    use: '火线与零线电流不相等时，说明有电流漏向大地，立即切断电路。兼有空气开关的过流保护作用。', care: '跳闸后要先查明原因，不能强行合闸。人同时接触火线和零线时它不会因漏电动作。'
  });
  def('kwh', {
    name: '电能表', cat: '家庭电路', w: 170, h: 164, terms: [['L1', 26, 148, 0, 1, RED, 'L进'], ['L2', 65, 148, 0, 1, RED, 'L出'], ['N1', 105, 148, 0, 1, BLU, 'N进'], ['N2', 144, 148, 0, 1, BLU, 'N出']], p: { c: 2500 }, init: q => { q.s.e = 1234.5; q.s.n = 0; q.s.t = 0; },
    draw: q => box(170, 164, '#2f3a3d') + rect(14, 12, 142, 106, 8, '#f6f5ee') + rect(38, 24, 94, 26, 3, '#111') + txt(85, 66, 'kW·h', 10) + txt(85, 112, `220V 10(20)A  ${q.p.c}r/(kW·h)`, 9.5) + rect(30, 78, 110, 13, 6, '#c8cfcf', 'stroke="#667"'),
    live: q => { const s = f1(Math.floor(q.s.e * 10) / 10, 1).padStart(7, '0').replace('.', ''), x = (q.s.n % 1) * 220 - 55; return [...s].map((c, i) => txt(48 + i * 14.6, 43, c, 17, i === 5 ? '#ff6a5e' : '#fff', 'font-weight="700" font-family="Consolas,monospace"')).join('') + (x > 0 && x < 100 ? rect(30 + x, 79, 9, 11, 1, RED) : '') + txt(85, 102, `转了 ${f1(q.s.n, 1)} 圈，${f1(q.s.t, 0)} s`, 10, '#a3251d', 'font-weight="700"') + `<g data-act="clr" class="hot">${rect(116, 94, 34, 12, 3, '#dfe4e4')}${txt(133, 103, '清零', 9)}</g>`; },
    act: q => { q.s.n = 0; q.s.t = 0; }, els: () => [{ k: 'R', a: 'L1', b: 'L2', r: .02, key: 'l' }, { k: 'R', a: 'N1', b: 'N2', r: .02, key: 'n' }, { k: 'R', a: 'L1', b: 'N1', r: 2e5, key: 'u' }],
    step(q, dt) { const P = (q.v.u || 0) * (q.i.l || 0); lp(q.s, 'p', P, dt, .1); q.s.e += P * dt / 3.6e6; q.s.n += P * dt / 3.6e6 * q.p.c; if (q.s.p > 1) q.s.t += dt; }, obs: q => q.i.l || 0, eps: .02, info: q => `实际功率约 ${f1(q.s.p || 0, 0)} W`,
    sym: q => `<path d="M26 148V90H50M65 148V108M105 148V108M144 148V90H120" ${S(INK)}/><rect x="50" y="60" width="70" height="48" ${S(INK)}/>` + txt(85, 90, 'kWh', 16, INK), use: '测量消耗的电能。最右一位是小数。两次示数之差就是这段时间的用电量，1 kW·h = 3.6×10⁶ J。', care: '用转数求功率：P = n / (N·t) × 3.6×10⁶ W。'
  });
  def('appl', {
    name: '用电器（三脚插头）', cat: '家庭电路', w: 160, h: 150, terms: [['L', 116, 134, 0, 1, RED, 'L'], ['N', 44, 134, 0, 1, BLU, 'N'], ['E', 80, 134, 0, 1, '#4c9a3a', '外壳']], p: { w: 1000, on: false, leak: false },
    f: [{ k: 'w', l: '用电器', t: 's', o: [[100, '电视机 100 W'], [800, '电吹风 800 W'], [1000, '电水壶 1000 W'], [2000, '电暖器 2000 W'], [4400, '大功率 4400 W']] }, { k: 'on', l: '开机', t: 'b' }, { k: 'leak', l: '故障：火线碰到金属外壳', t: 'b' }],
    close: q => q.p.on = true, act: q => q.p.on = !q.p.on, draw: q => box(160, 150, 'url(#g-metal)') + txt(80, 40, { 100: '电视机', 800: '电吹风', 1000: '电水壶', 2000: '电暖器', 4400: '大功率电器' }[q.p.w], 19, '#1c2426', 'font-weight="700"') + txt(80, 60, '220V ' + q.p.w + 'W', 12) + `<g data-act="t" class="hot">${rect(52, 72, 56, 28, 14, q.p.on ? RED : '#8a9597')}<circle cx="${q.p.on ? 94 : 66}" cy="86" r="11" fill="#fff"/></g>` + (q.p.leak ? txt(80, 118, '漏电', 12, RED, 'font-weight="700"') : ''),
    els: q => { const r = []; if (q.p.on) r.push({ k: 'R', a: 'L', b: 'N', r: 48400 / q.p.w, key: 'r' }); if (q.p.leak) r.push({ k: 'R', a: 'L', b: 'E', r: 2, key: 'g' }); return r; }, obs: q => q.i.r || 0, step(q, dt) { if (!q.p.on) q.i.r = q.v.r = 0; lp(q.s, 'p', (q.i.r || 0) * (q.v.r || 0), dt, .1); }, info: q => `${f1(q.s.p || 0, 0)} W`,
    sym: two(24, q => RB + txt(0, -16, q.p.w + 'W', 12, INK), 'N', 'L'), sy: 86, use: '带金属外壳的用电器用三脚插头，最长的脚接外壳。', care: '外壳接地后，万一漏电，电流经地线流走并使保护器跳闸，人就不会触电。'
  });
  def('pen', {
    name: '测电笔', cat: '家庭电路', w: 176, h: 46, terms: [['a', 12, 23, -1, 0, BRS, '']], p: { touch: true }, f: [{ k: 'touch', l: '手接触笔尾金属体', t: 'b' }], act: q => q.p.touch = !q.p.touch,
    draw: q => rect(12, 20, 40, 6, 2, 'url(#g-metal)') + rect(50, 12, 96, 22, 8, '#ffb34d55', 'stroke="#e08a1d" stroke-width="2"') + rect(60, 18, 26, 10, 2, '#8a5a2c') + rect(146, 14, 14, 18, 4, 'url(#g-brass)') + `<g data-act="t" class="hot">${rect(140, 6, 36, 36, 6, 'transparent')}${q.p.touch ? '<path d="M160 14q14 -6 16 4v12q-6 8 -16 2z" fill="#e8b38f" stroke="#a8744f"/>' : ''}</g>`,
    live: q => q.s.lit ? `<circle cx="112" cy="23" r="17" fill="#ff7a3a" opacity=".45"/>${rect(98, 17, 28, 12, 6, '#ff9a3a', 'stroke="#fff6"')}` : rect(98, 17, 28, 12, 6, '#5a5048'),
    els: q => q.p.touch ? [{ k: 'R', a: 'a', b: '#e', r: 2e6, key: 'r' }] : [], step(q, dt) { q.s.lit = Math.sqrt(lp(q.s, 'u', q.p.touch ? (q.v.r || 0) ** 2 : 0, dt, .05)) > 65; }, obs: q => +!!q.s.lit, info: q => q.s.lit ? '氖管发光：接触的是火线' : '氖管不发光',
    sym: q => `<path d="M12 23H60" ${S(INK)}/><circle cx="76" cy="23" r="14" fill="${q.s.lit ? '#ff7a3a' : 'none'}" stroke="${INK}" stroke-width="2.4"/>`, use: '辨别火线和零线。手接触笔尾金属体，笔尖接触被测导线，氖管发光的是火线。', care: '绝不能用手接触笔尖金属。笔内有约 1 MΩ 以上的高电阻，保证通过人体的电流极小。'
  });
  def('body', {
    name: '人体触电模型', cat: '家庭电路', w: 90, h: 150, terms: [['h', 12, 52, -1, 0, BRS, '手']], p: { dry: false }, f: [{ k: 'dry', l: '站在干燥木凳上', t: 'b' }],
    draw: q => (q.p.dry ? rect(22, 132, 60, 14, 2, 'url(#g-wood)') : '') + `<circle cx="52" cy="24" r="16" fill="#e8b38f"/><path d="M36 44h32v46H36z" fill="#3f6ea5"/><path d="M36 50L12 52M68 48l12 34" stroke="#e8b38f" stroke-width="8" stroke-linecap="round"/><path d="M44 90v38M60 90v38" stroke="#2b3133" stroke-width="11"/>`,
    live: q => q.s.i > .0008 ? `<path d="M52 -4l-9 18h9l-5 16 16-21h-9l6 -13z" fill="#ffd23f" stroke="#b3261e"/>` + txt(52, 72, eng(q.s.i, 'A'), 12, '#fff', 'font-weight="700"') : '', els: q => [{ k: 'R', a: 'h', b: '#e', r: q.p.dry ? 1e9 : 2e3, key: 'r' }], step(q, dt) { q.s.i = Math.sqrt(lp(q.s, 'u', (q.i.r || 0) ** 2, dt, .05)); }, obs: q => (q.s.i || 0) * 50, warn: q => q.s.i > .01 ? '触电！通过人体的电流超过 10 mA，非常危险' : '',
    sym: () => `<path d="M12 52H52V120M36 120h32M42 126h20M48 132h8" ${S(INK)}/>`, use: '用 2 kΩ 电阻代表站在地上的人，观察单线触电和漏电保护。', care: '安全用电原则：不接触低压带电体，不靠近高压带电体。'
  });

  root.Lab.util = { f1, clamp, lp, rad, txt, rect, eng, ohm, dial, needle, box, wood, shade, cmp, RED, BLK, BRS, BLU, INK, S, RHO };
  root.Lab.svgDefs = (() => {
    const lg = (id, st, v = 1) => `<linearGradient id="${id}" x1="0" y1="0" x2="${v ? 0 : 1}" y2="${v ? 1 : 0}">${st.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`;
    return `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>` +
      lg('g-wood', [[0, '#b97a43'], [.5, '#a5662f'], [1, '#875022']]) + lg('g-brass', [[0, '#f6d98d'], [.5, '#d2a24a'], [1, '#93691f']]) + lg('g-metal', [[0, '#f2f6f6'], [.5, '#b9c4c6'], [1, '#849194']]) + lg('g-iron', [[0, '#9aa6a9'], [.5, '#6d7a7d'], [1, '#4b5659']]) +
      lg('g-cream', [[0, '#fbf8ee'], [1, '#ddd6c2']]) + lg('g-enamel', [[0, '#5d8d95'], [1, '#33626b']]) + lg('g-cell', [[0, '#f0574a'], [.35, '#d8342b'], [1, '#8d1a14']]) + lg('g-cellm', [[0, '#5a6466'], [.35, '#2f3638'], [1, '#101415']]) + lg('g-res', [[0, '#f3dcb1'], [.5, '#e0bd80'], [1, '#b28a4c']]) + lg('g-tube', [[0, '#d99a66'], [.4, '#b46c38'], [1, '#6e3b19']]) + lg('g-lemon', [[0, '#ffe976'], [1, '#e0a921']]) + lg('g-cap', [[0, '#3b67a8'], [.4, '#2a4d85'], [1, '#162c50']], 0) +
      `<radialGradient id="g-glow"><stop offset="0" stop-color="#fff3b0" stop-opacity=".95"/><stop offset=".4" stop-color="#ffd24a" stop-opacity=".5"/><stop offset="1" stop-color="#ffb02e" stop-opacity="0"/></radialGradient>` +
      `<clipPath id="c-dial"><rect x="9" y="9" width="132" height="90" rx="6"/></clipPath><clipPath id="c-mm"><rect x="10" y="10" width="200" height="118" rx="8"/></clipPath></defs></svg>`;
  })();
})(typeof window !== 'undefined' ? window : globalThis);
