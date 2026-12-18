/* Projects: the text scrolls, the picture stays and changes with it.
   Bangla Compiler: one line goes from code to a tree to Python. TrashTrack: a small 3D town with a truck, and the map the citizen sees.
   MediCheck: a phone with a working BMI calculator. Below them, three small cards hang and swing. */
(() => {
'use strict';
const { still, clamp } = window.App, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const sec = $('#projects'), stage = $('.pj-stage', sec); if (!stage) return;
const lerp = (a, b, t) => a + (b - a) * t, ease = t => 1 - (1 - clamp(t)) ** 3, soft = t => (t = clamp(t), t * t * (3 - 2 * t)), INK = '#070A1A';
const fit = cv => { const s = { x: cv.getContext('2d'), w: 0, h: 0 }, go = () => { const d = Math.min(devicePixelRatio, 2), w = cv.clientWidth, h = cv.clientHeight; if (!w || !h || (w === s.w && h === s.h)) return; s.w = w; s.h = h; cv.width = w * d; cv.height = h * d; s.x.setTransform(d, 0, 0, d, 0, 0); }; new ResizeObserver(go).observe(cv); go(); return s; };
const box = (x, X, Y, W, H, r) => { x.beginPath(); x.roundRect(X, Y, W, H, r); x.fill(); };

/* ---------- Bangla Compiler ---------- */
const compiler = (() => {
  const s = fit($('[data-s=code] canvas', stage)), LOOP = 15000;
  const CODE = [[['ধরো', 'k'], ['ক', 'v'], ['=', 'o'], ['১০', 'n'], [';', 'o']], [['ধরো', 'k'], ['খ', 'v'], ['=', 'o'], ['৫', 'n'], [';', 'o']], [['ধরো', 'k'], ['যোগ', 'v'], ['=', 'o'], ['ক', 'v'], ['+', 'o'], ['খ', 'v'], [';', 'o']], [['দেখাও', 'k'], ['(', 'o'], ['যোগ', 'v'], [')', 'o'], [';', 'o']]];
  const PY = [[['ক', 'v'], ['=', 'o'], ['10', 'n']], [['খ', 'v'], ['=', 'o'], ['5', 'n']], [['যোগ', 'v'], ['=', 'o'], ['(ক + খ)', 'v']], [['print', 'k'], ['(', 'o'], ['যোগ', 'v'], [')', 'o']]];
  const COL = { k: '#FF7DB8', v: '#EDE7FF', o: '#A998D8', n: '#FFC93C' };
  /* word in line 3, place across, level, parent */
  const NODE = [[2, .5, 0, -1], [1, .24, 1, 0], [4, .7, 1, 0], [3, .52, 2, 2], [5, .88, 2, 2]];
  const SAY = [[0, 'Bangla code goes in'], [2500, 'Read every word'], [4300, 'Build a tree'], [6100, 'Work out the sum'], [8500, 'Write it again in Python'], [11300, 'Run it']];
  const font = k => `600 ${k}px Consolas,"Nirmala UI",monospace`, word = (wt, k) => `${wt} ${k}px Geologica,sans-serif`;
  return T => {
    const { x, w, h } = s, t = still ? 12500 : T % LOOP, f = Math.min(w / 21, h / 23), fade = t > LOOP - 600 ? (LOOP - t) / 600 : 1;
    x.clearRect(0, 0, w, h); x.textBaseline = 'middle'; x.textAlign = 'left'; x.globalAlpha = fade;
    const pane = (X, Y, W, H, name) => {
      x.save(); x.shadowColor = 'rgba(4,0,16,.55)'; x.shadowBlur = f * 1.6; x.shadowOffsetY = f * .8; x.fillStyle = '#150828'; box(x, X, Y, W, H, f * .45); x.restore();
      x.fillStyle = '#34195C'; box(x, X, Y, W, f * 1.45, [f * .45, f * .45, 0, 0]); x.fillStyle = '#D9CCF8'; x.font = word(600, f * .66); x.fillText(name, X + f * .8, Y + f * .76);
    };
    const lines = (rows, X, Y, n, size) => {
      x.font = font(size); const sp = x.measureText(' ').width; let k = 0;
      return rows.map((row, r) => { const yy = Y + r * size * 1.62; let xx = X + size * 1.7; if (k <= n) { x.fillStyle = 'rgba(217,204,248,.4)'; x.fillText(r + 1, X, yy); }
        return row.map(([v, kind], i) => { const W = x.measureText(v).width, tight = !i || ';()'.includes(v) || row[i - 1][0] === '('; xx += tight ? 0 : sp; if (k++ < n) { x.fillStyle = COL[kind]; x.fillText(v, xx, yy); } const p = { x: xx + W / 2, y: yy, w: W }; xx += W; return p; }); });
    };
    const eh = f * 8.3, ey = f * .4, px = f * .5, pw = w - f;
    pane(px, ey, pw, eh, 'input.bn');
    const code = lines(CODE, px + f * .9, ey + f * 2.5, still ? 99 : t / 100, f * .98);
    /* a bar of light reads the third line */
    const scan = (t - 2500) / 1300;
    if (scan > 0 && scan < 1.15) { const L = code[2], a = L[0].x - L[0].w / 2, X = lerp(a, L[6].x + f, clamp(scan)); x.fillStyle = 'rgba(255,201,60,.18)'; x.fillRect(a - 4, L[0].y - f * .75, X - a + 4, f * 1.5); x.fillStyle = '#FFC93C'; x.fillRect(X, L[0].y - f * .85, 3, f * 1.7); }
    /* what is happening, in plain words */
    const si = SAY.findLastIndex(q => t >= q[0]), sy = ey + eh + f * 1.15, sa = ease((t - SAY[si][0]) / 450);
    x.globalAlpha = fade * sa; x.fillStyle = '#FFC93C'; x.font = word(750, f * 1.02); x.fillText(SAY[si][1], px + (1 - sa) * f * 1.5, sy); x.globalAlpha = fade;
    for (let i = 0; i < 6; i++) { x.fillStyle = i <= si ? '#FFC93C' : 'rgba(237,231,255,.22)'; box(x, w - px - (6 - i) * f * 1.15, sy - f * .14, f * .95, f * .28, f * .14); }
    /* words leave the line and become a tree */
    const ty = sy + f * 1.9, lv = Math.max(f * 1.9, (h - ty - f * 8.6) / 2.1), at = NODE.map(([, u, d]) => [px + pw * (.06 + u * .88), ty + d * lv]), fold = soft((t - 7300) / 700);
    const pos = NODE.map(([tk], i) => { const p = code[2][tk], a = ease((t - 3500 - i * 260) / 800); return [lerp(p.x, at[i][0], a), lerp(p.y, at[i][1], a) - Math.sin(a * Math.PI) * f, a]; });
    [3, 4].forEach(i => { pos[i][0] = lerp(pos[i][0], pos[2][0], fold); pos[i][1] = lerp(pos[i][1], pos[2][1], fold); });
    if (t > 3500) {
      NODE.forEach(([, , , par], i) => { if (par < 0 || pos[i][2] < .7 || (i > 2 && fold >= 1)) return; const g = (pos[i][2] - .7) / .3, [ax, ay] = pos[par], [bx, by] = pos[i]; x.strokeStyle = 'rgba(237,231,255,.6)'; x.lineWidth = 2; x.beginPath(); x.moveTo(ax, ay); x.lineTo(lerp(ax, bx, g), lerp(ay, by, g)); x.stroke(); });
      [4, 3, 2, 1, 0].forEach(i => { const [X, Y, a] = pos[i], tk = NODE[i][0], leaf = i > 2; if (a <= 0 || (leaf && fold >= 1)) return;
        const known = leaf && t > 6900, sum = i === 2 && fold >= 1, txt = sum ? '১৫' : known ? (i === 3 ? '১০' : '৫') : CODE[2][tk][0], pop = sum ? 1 + .35 * clamp(1 - (t - 8000) / 400) : known ? 1 + .25 * clamp(1 - (t - 6900) / 300) : 1, size = f * 1.02 * pop;
        x.font = font(size); const W = Math.max(f * 2.1, x.measureText(txt).width + f * 1.2) * lerp(.8, 1, a), H = f * 1.65 * pop;
        x.save(); x.shadowColor = 'rgba(4,0,16,.5)'; x.shadowBlur = f * .7; x.shadowOffsetY = f * .3; x.fillStyle = sum || known ? '#FFC93C' : CODE[2][tk][1] === 'o' ? '#FF7DB8' : '#EDE7FF'; box(x, X - W / 2, Y - H / 2, W, H, f * .4); x.restore();
        x.fillStyle = '#1B0B33'; x.textAlign = 'center'; x.fillText(txt, X, Y + 1); x.textAlign = 'left'; });
      /* the known numbers travel down from lines 1 and 2 */
      [[0, 3, '১০'], [1, 4, '৫']].forEach(([ln, n, v], i) => { const a = (t - 6100 - i * 120) / 700; if (a <= 0 || a >= 1) return; const p = code[ln][3], e = soft(a); x.font = font(f * 1.2); x.fillStyle = '#FFC93C'; x.textAlign = 'center'; x.fillText(v, lerp(p.x, at[n][0], e) + Math.sin(a * Math.PI) * f * 2, lerp(p.y, at[n][1], e)); x.textAlign = 'left'; });
    }
    /* Python comes out, then runs */
    const up = ease((t - 8500) / 600);
    if (up > 0) {
      x.globalAlpha = fade * up; const Y = h - f * 7.6 + (1 - up) * f * 3; pane(px, Y, pw, f * 7, 'output.py'); lines(PY, px + f * .9, Y + f * 2.3, (t - 8900) / 130, f * .84);
      const run = ease((t - 11300) / 500);
      if (run > 0) { const bw = pw * .34, bx = px + pw - bw - f * .6, by = Y + f * 2 + (1 - run) * f; x.globalAlpha = fade * run; x.fillStyle = '#FFC93C'; box(x, bx, by, bw, f * 4.4, f * .35); x.fillStyle = '#1B0B33'; x.font = word(650, f * .64); x.fillText('Result', bx + f * .7, by + f * .9); x.font = word(800, f * 2.3); x.fillText('15', bx + f * .65, by + f * 2.75); }
    }
    x.globalAlpha = 1;
  };
})();

/* ---------- TrashTrack: the route, shared by the town and the phone ---------- */
const ROUTE = [[-6, -6], [0, -6], [0, 0], [6, 0], [6, 6], [-6, 6]], HALF = 8.6;
const road = (() => {
  const pts = [], un = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; }, R = .95;
  ROUTE.forEach((b, i) => { const u = un(b, ROUTE[(i + 5) % 6]), v = un(b, ROUTE[(i + 1) % 6]); for (let k = 0; k <= 8; k++) { const t = k / 8, m = (1 - t) ** 2 * R, n = t * t * R; pts.push([b[0] + u[0] * m + v[0] * n, b[1] + u[1] * m + v[1] * n]); } });
  pts.push(pts[0]); let L = 0; const acc = [0]; for (let i = 1; i < pts.length; i++) acc.push(L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const at = d => { d = (d % L + L) % L; let i = 1; while (acc[i] < d) i++; const t = (d - acc[i - 1]) / (acc[i] - acc[i - 1] || 1); return [lerp(pts[i - 1][0], pts[i][0], t), lerp(pts[i - 1][1], pts[i][1], t)]; };
  /* traffic keeps left, as in Bangladesh */
  return { L, pose: d => { const p = at(d), a = at(d - .35), b = at(d + .35), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, hx = (b[0] - a[0]) / l, hz = (b[1] - a[1]) / l; return { x: p[0] + hz * .36, z: p[1] - hx * .36, hx, hz }; } };
})();
const STOPS = [.2, .5, .8].map(u => { const d = u * road.L, p = road.pose(d); return { d, x: p.x + p.hz * .95, z: p.z - p.hx * .95, p }; }), LEGS = [], WAIT = 2.6;
let total = 0; [...STOPS.map(s => s.d), road.L].forEach((e, i, l) => { const a = i ? l[i - 1] : 0, T = (e - a) / 2.9 + .6; LEGS.push({ t: total, T, a, b: e, stop: i < 3 ? i : -1 }); total += T + (i < 3 ? WAIT : 0); });
const truckAt = time => { const t = time % total, g = LEGS.findLast(l => t >= l.t), stop = t > g.t + g.T ? g.stop : -1; return { d: lerp(g.a, g.b, soft((t - g.t) / g.T)), stop, k: stop < 0 ? 0 : clamp((t - g.t - g.T) / WAIT), done: LEGS.filter(l => l.stop >= 0 && t > l.t + l.T + WAIT * .6).length }; };

let town = null;
const buildTown = () => {
  const T3 = window.THREE, cv = $('[data-s=map] > canvas', stage); if (!T3) return null; let R; try { R = new T3.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); } catch { return null; }
  R.shadowMap.enabled = true; R.shadowMap.type = T3.PCFSoftShadowMap; R.outputEncoding = T3.sRGBEncoding; R.toneMapping = T3.ACESFilmicToneMapping; R.toneMappingExposure = 1.15;
  const scene = new T3.Scene(), cam = new T3.PerspectiveCamera(26, 1, 1, 160), all = new T3.Group(); scene.add(all);
  scene.add(new T3.HemisphereLight(0xCFF7EA, 0x0A3A3A, .75));
  const sun = new T3.DirectionalLight(0xFFE2B0, 2.1); sun.position.set(-11, 15, 7); sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536); Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 42 }); sun.shadow.normalBias = .03; scene.add(sun);
  const mat = (c, r = .85, o) => new T3.MeshStandardMaterial({ color: new T3.Color(c).convertSRGBToLinear(), roughness: r, ...o }), M = {}, m = c => M[c] ||= mat(c);
  const add = (g, mt, X, Y, Z, to = all, cast = true) => { const o = new T3.Mesh(g, typeof mt === 'string' ? m(mt) : mt); o.position.set(X, Y, Z); o.castShadow = cast; o.receiveShadow = true; to.add(o); return o; }, B = (a, b, c) => new T3.BoxGeometry(a, b, c);
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, LINES = [-6, 0, 6];
  add(B(HALF * 2, .9, HALF * 2), '#7BBF7A', 0, -.45, 0, all, false); add(B(HALF * 2 + .02, .5, HALF * 2 + .02), '#6B4A35', 0, -.72, 0, all, false);
  /* streets with kerbs and lane marks */
  LINES.forEach(q => { add(B(HALF * 2, .06, 1.9), '#C9CFC9', 0, .01, q, all, false); add(B(1.9, .062, HALF * 2), '#C9CFC9', q, .01, 0, all, false); });
  LINES.forEach(q => { add(B(HALF * 2, .06, 1.5), '#39434B', 0, .03, q, all, false); add(B(1.5, .062, HALF * 2), '#39434B', q, .031, 0, all, false); });
  const dash = new T3.InstancedMesh(B(.36, .01, .05), m('#F3F0DC'), 150), o3 = new T3.Object3D(); let di = 0;
  LINES.forEach(q => { for (let p = -8.2; p < 8.4; p += .8) { if (LINES.some(c => Math.abs(p - c) < 1)) continue; [[p, q, 0], [q, p, Math.PI / 2]].forEach(([a, b, r]) => { o3.rotation.y = r; o3.position.set(a, .07, b); o3.updateMatrix(); dash.setMatrixAt(di++, o3.matrix); }); } }); dash.count = di; all.add(dash);
  /* buildings: flats with windows, homes with tiled roofs */
  const wall = base => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = base; x.fillRect(0, 0, 128, 128); for (let i = 0; i < 16; i++) { const a = i % 4 * 32, b = (i >> 2) * 32; x.fillStyle = rnd() < .35 ? '#FFE3A1' : '#3C5663'; x.fillRect(a + 8, b + 7, 16, 18); x.fillStyle = 'rgba(255,255,255,.5)'; x.fillRect(a + 6, b + 26, 20, 2); } const t = new T3.CanvasTexture(c); t.encoding = T3.sRGBEncoding; return new T3.MeshStandardMaterial({ map: t, roughness: .8 }); };
  const WALL = ['#F2E6CF', '#E9A178', '#F4F1EA', '#8FC7C2'].map(wall), tall = [], group = (X, Z) => { const g = new T3.Group(); g.position.set(X, 0, Z); all.add(g); tall.push(g); return g; }; let wi = 0;
  const gs = new T3.Shape(); gs.moveTo(-.6, 0); gs.lineTo(.6, 0); gs.lineTo(0, .52); gs.closePath(); const gable = new T3.ExtrudeGeometry(gs, { depth: 1.32, bevelEnabled: false }); gable.translate(0, 0, -.66); gable.rotateY(Math.PI / 2);
  const flat = (X, Z, a, b, hh) => { const g = group(X, Z), wm = WALL[wi++ % 4], top = m('#D8D4C8'); add(B(a, hh, b), [wm, wm, top, top, wm, wm], 0, hh / 2, 0, g); add(B(a + .1, .1, b + .1), '#E8E4DA', 0, hh + .05, 0, g); add(B(.35, .28, .35), '#9AA7A5', a * .2, hh + .22, -b * .2, g); add(new T3.CylinderGeometry(.16, .16, .34, 12), '#2E7FA3', -a * .25, hh + .26, b * .2, g); };
  const home = (X, Z, c, r) => { const g = group(X, Z); g.rotation.y = r; add(B(1.15, .8, .95), c, 0, .4, 0, g); add(gable, '#B8452F', 0, .8, 0, g); add(B(.24, .44, .04), '#5B3A28', -.22, .22, .49, g); add(B(.28, .24, .04), '#FFE3A1', .25, .45, .49, g); };
  const trunk = new T3.CylinderGeometry(.05, .08, .5, 6), leaf = new T3.IcosahedronGeometry(1, 1);
  const tree = (X, Z, k = 1) => { const g = group(X, Z); g.scale.setScalar(k); add(trunk, '#6B4A35', 0, .25, 0, g); [[0, .75, 0, .38], [.18, .62, .1, .26], [-.17, .66, -.08, .28]].forEach(([a, b, c, r], i) => add(leaf, i ? '#3F9A5C' : '#2F8350', a, b, c, g).scale.setScalar(r)); };
  flat(-3.9, -3.9, 1.5, 1.5, 3.2); flat(-2, -2, 1.3, 1.6, 2.1); home(-3.9, -1.9, '#F4E3C3', 0); home(-2, -4, '#9FD3CB', Math.PI / 2); tree(-3, -3); tree(-3, -1.5, .8);
  home(2, -4.1, '#F6C9A6', 0); home(4, -4.1, '#F4F1EA', 0); home(2, -1.9, '#A9D5E6', 0); flat(4, -2, 1.4, 1.4, 2.6); tree(3, -3, 1.15); tree(3.05, -1.5, .8); tree(3, -4.5, .75);
  flat(-4, 2, 1.3, 1.5, 2.5); flat(-2.1, 3.9, 1.6, 1.4, 3.7); home(-4, 4.1, '#F6C9A6', 0); home(-2, 1.8, '#F4E3C3', Math.PI / 2); tree(-3, 3); tree(-3, 1.5, .8);
  /* a park with a pond */
  add(new T3.CylinderGeometry(1.05, 1.05, .05, 28), mat('#4FC3D9', .12, { metalness: .2 }), 3.1, .02, 3, all, false); [[1.7, 1.8], [4.4, 1.7], [1.6, 4.3], [4.3, 4.4], [1.5, 3], [4.6, 3.1], [3, 1.5], [3, 4.6]].forEach(([a, b], i) => tree(a, b, .8 + i % 3 * .2));
  for (let p = -7.8; p <= 8; p += 1.3) if (!LINES.some(c => Math.abs(p - c) < 1.2)) [[p, -7.8], [-7.8, p], [p, 7.8], [7.8, p]].forEach(([a, b]) => tree(a, b, .55 + rnd() * .5));
  /* the truck */
  const truck = new T3.Group(), body = new T3.Group(), glass = mat('#16303C', .15); all.add(truck); truck.add(body); truck.scale.setScalar(1.12);
  add(B(.62, .12, 1.75), '#252B33', 0, .24, 0, body); add(B(.7, .66, .5), '#F7F7F2', 0, .6, .62, body); add(B(.6, .28, .04), glass, 0, .74, .88, body); [-.355, .355].forEach(q => add(B(.02, .24, .28), glass, q, .74, .66, body));
  add(B(.74, .74, 1.12), '#1FA971', 0, .7, -.24, body); [-.5, -.24, .02].forEach(q => add(B(.78, .76, .05), '#178A5B', 0, .7, q, body)); add(B(.7, .6, .18), '#12694A', 0, .62, -.86, body); add(B(.5, .04, .7), '#0D3B2C', 0, 1.075, -.24, body);
  [-.22, .22].forEach(q => add(B(.13, .09, .03), mat('#FFF3C4', .4, { emissive: 0xFFD98A }), q, .4, .88, body)); const lamp = add(new T3.CylinderGeometry(.06, .06, .08, 10), mat('#FF9F2E', .4, { emissive: 0xFF8A00 }), 0, .98, .62, body);
  const wg = new T3.CylinderGeometry(.18, .18, .12, 16); wg.rotateZ(Math.PI / 2); const wheels = [[-.34, .58], [.34, .58], [-.34, -.5], [.34, -.5]].map(([a, b]) => { const o = add(wg, '#15181D', a, .18, b, truck); add(B(.13, .2, .05), '#8E989C', 0, 0, 0, o, false); return o; });
  /* bins, map pins and bits of rubbish */
  const bins = STOPS.map(s => {
    const g = new T3.Group(); g.position.set(s.x, 0, s.z); all.add(g); add(new T3.CylinderGeometry(.2, .16, .46, 14), '#2C6FD1', 0, .24, 0, g); const lid = add(new T3.CylinderGeometry(.22, .22, .05, 14), '#1D4F9C', 0, .5, 0, g);
    const pin = new T3.Group(); pin.position.set(s.x, 0, s.z); all.add(pin); const pm = mat('#FF4F6D', .4, { emissive: 0x7A0F24 }); add(new T3.SphereGeometry(.27, 20, 16), pm, 0, 1.75, 0, pin); add(new T3.ConeGeometry(.2, .5, 18), pm, 0, 1.4, 0, pin).rotation.x = Math.PI; add(new T3.SphereGeometry(.12, 12, 10), '#FFFFFF', 0, 1.79, .18, pin, false); return { g, lid, pin, pm, s };
  });
  const bits = Array.from({ length: 7 }, (_, i) => add(new T3.DodecahedronGeometry(.07 + i % 3 * .02), ['#F7F7F2', '#FFC93C', '#7B5B43', '#E5654B'][i % 4], 0, -5, 0));
  const size = () => { const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return; R.setPixelRatio(Math.min(devicePixelRatio, 1.5)); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }; new ResizeObserver(size).observe(cv); size();
  const red = new T3.Color('#FF4F6D').convertSRGBToLinear(), green = new T3.Color('#38E08B').convertSRGBToLinear();
  return (T, mx, my) => {
    const t = still ? 8 : T / 1000, q = truckAt(t), p = road.pose(q.d), g = still ? 1e5 : T;
    truck.position.set(p.x, .06, p.z); truck.rotation.y = Math.atan2(p.hx, p.hz); body.position.y = Math.sin(t * (q.stop < 0 ? 21 : 38)) * .007; wheels.forEach(w => w.rotation.x = q.d / .2); lamp.material.emissiveIntensity = Math.sin(t * 9) > 0 ? 2.6 : .4;
    bins.forEach((b, i) => { const a = q.stop === i ? q.k : 0, up = soft(a / .3) * (1 - soft((a - .7) / .3)), L = b.s.p, done = q.done > i; b.g.position.set(b.s.x - L.hz * .42 * up, up * 1.25, b.s.z + L.hx * .42 * up); b.g.rotation.set(0, Math.atan2(L.hx, L.hz), 0); b.g.rotateZ(soft((a - .22) / .16) * (1 - soft((a - .62) / .16)) * 2.1); b.lid.rotation.z = up * 1.2; b.lid.position.x = -up * .16; b.pm.color.copy(done ? green : red); b.pm.emissive.setHex(done ? 0x0A5A33 : 0x7A0F24); b.pin.position.y = Math.sin(t * 2.4 + i) * .1 + .9 * up; b.pin.rotation.y = t * .9; });
    bits.forEach((o, i) => { const a = (q.k - .36) / .26 * 1.5 - i * .07; if (q.stop < 0 || a < 0 || a > 1) return o.position.y = -5; const b = STOPS[q.stop]; o.position.set(lerp(b.x - b.p.hz * .5, p.x, a) + Math.sin(i * 9) * .16, 1.75 - a * a * .65, lerp(b.z + b.p.hx * .5, p.z, a) + Math.cos(i * 7) * .16); o.rotation.set(a * 5 + i, a * 4, 0); });
    /* the town grows out of the ground when it comes on stage */
    tall.forEach((o, i) => { const k = clamp(g / 900 - .15 - i % 17 * .045), e = k >= 1 ? 1 : 1 - 2 ** (-9 * k) * Math.cos(k * 9); o.scale.y = Math.max(.001, e) * (o.userData.k ||= o.scale.x); });
    const intro = 1 - ease(g / 1500), a = .72 + Math.sin(t * .09) * .22 + mx * .35 - intro * 1.3, w = cam.aspect, D = w < 1.2 ? 56 / Math.max(.6, w) : 46; cam.position.set(Math.sin(a) * D * .78, D * (.6 - my * .08) + intro * 12, Math.cos(a) * D * .78); cam.lookAt(w < 1.2 ? .5 : 0, -.6, w < 1.2 ? -.5 : 0); R.render(scene, cam);
  };
};
/* the same truck on the citizen's phone */
const mapPhone = (() => {
  const ph = $('.ph-map', stage), s = fit($('canvas', ph)), line = $('.ph-say', ph), steps = $$('.ph-steps li', ph); let key = '';
  return T => {
    const { x, w, h } = s, t = still ? 8 : T / 1000, q = truckAt(t), p = road.pose(q.d), k = w / 13, me = STOPS[1], P = (X, Z) => [w / 2 + (X - p.x * .55 - 1) * k, h / 2 + (Z - p.z * .55) * k];
    x.fillStyle = '#DDEFE4'; x.fillRect(0, 0, w, h); x.fillStyle = '#A9DDB5'; x.fillRect(...P(1, 1), 4 * k, 4 * k); x.fillStyle = '#8FD3E6'; x.beginPath(); x.arc(...P(3.1, 3), k, 0, 7); x.fill();
    x.fillStyle = '#C3D8CC'; [[-5, -5], [1, -5], [-5, 1]].forEach(([a, b]) => { for (let i = 0; i < 4; i++) x.fillRect(...P(a + .3 + i % 2 * 2, b + .3 + (i >> 1) * 2), 1.4 * k, 1.4 * k); });
    x.strokeStyle = '#fff'; x.lineWidth = k * 1.1; [-6, 0, 6].forEach(c => { x.beginPath(); x.moveTo(...P(-14, c)); x.lineTo(...P(14, c)); x.moveTo(...P(c, -14)); x.lineTo(...P(c, 14)); x.stroke(); });
    const trail = (a, b, col) => { x.strokeStyle = col; x.lineWidth = k * .36; x.lineJoin = x.lineCap = 'round'; x.beginPath(); for (let d = a; d <= b; d += .25) { const r = road.pose(d); x.lineTo(...P(r.x, r.z)); } x.stroke(); };
    trail(0, q.d, '#138D75'); if (q.d < me.d) { x.setLineDash([k * .5, k * .7]); trail(q.d, me.d, '#FF4F6D'); x.setLineDash([]); }
    STOPS.forEach((b, i) => { const [X, Y] = P(b.x, b.z), r = k * (i === 1 ? .75 : .45); x.fillStyle = q.done > i ? '#138D75' : '#FF4F6D'; x.beginPath(); x.arc(X, Y - r * 1.6, r, Math.PI * .85, Math.PI * .15); x.lineTo(X, Y); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(X, Y - r * 1.6, r * .4, 0, 7); x.fill(); });
    const [X, Y] = P(p.x, p.z), u = t % 1.4 / 1.4; x.fillStyle = `rgba(19,141,117,${.35 * (1 - u)})`; x.beginPath(); x.arc(X, Y, k * (.6 + u * 1.7), 0, 7); x.fill();
    x.save(); x.translate(X, Y); x.rotate(Math.atan2(p.hz, p.hx)); x.fillStyle = '#0E5F50'; box(x, -k * .95, -k * .6, k * 1.9, k * 1.2, k * .25); x.fillStyle = '#86F2AE'; box(x, -k * .78, -k * .42, k * 1.05, k * .84, k * .12); x.fillStyle = '#fff'; box(x, k * .4, -k * .42, k * .4, k * .84, k * .1); x.restore();
    const done = q.done > 1, here = q.stop === 1 && !done, n = done ? 3 : here ? 2 : 1, say = done ? 'Waste picked up' : here ? 'The rider is here' : `Rider is ${Math.max(1, Math.round((me.d - q.d) * 4)) * 10} m away`;
    if (say !== key) { key = say; line.textContent = say; steps.forEach((l, i) => l.classList.toggle('on', i <= n)); }
  };
})();

/* ---------- MediCheck: the calculator uses the same rule as the app ---------- */
const medi = (() => {
  const el = $('[data-s=pulse]', stage), s = fit($('canvas', el)), ph = $('.ph-med', el), H = $('#mh', ph), W = $('#mw', ph), num = $('.bmi b', ph), cat = $('.bmi span', ph), hand = $('.dial .hand', ph), goal = $('.diet b', ph), food = $('.diet p', ph), tabs = $$('.tabs button', ph), views = $$('.view', ph), sym = $$('.sym input', ph), res = $('.sym p', ph);
  const PLAN = { Underweight: ['Gain healthy weight', 'Oatmeal with milk, nuts and banana', '#2F6FE0'], Normal: ['Maintain healthy weight', 'Eggs, whole-grain toast and fruit', '#12804C'], Overweight: ['Reduce weight gradually', 'Oatmeal with berries', '#B85A00'], Obese: ['Reduce weight safely', 'Vegetable omelette', '#CF2A3C'] };
  let used = false, tab = -1, now = 22, kind = '';
  const show = i => { if (i === tab) return; tab = i; tabs.forEach((b, k) => b.setAttribute('aria-pressed', k === i)); views.forEach((v, k) => { v.classList.toggle('on', k === i); v.inert = k !== i; }); };
  const calc = () => { const b = +W.value / (+H.value / 100) ** 2, k = b < 18.5 ? 'Underweight' : b < 25 ? 'Normal' : b < 30 ? 'Overweight' : 'Obese'; $('#mho', ph).textContent = Math.round(H.value) + ' cm'; $('#mwo', ph).textContent = Math.round(W.value) + ' kg'; num.textContent = b.toFixed(1); if (k !== kind) { kind = k; cat.textContent = k; [goal.textContent, food.textContent] = PLAN[k]; ph.style.setProperty('--k', PLAN[k][2]); } return b; };
  const check = () => { const on = sym.filter(i => i.checked).map(i => i.value), yes = on.includes('fever') && on.includes('joint'); res.textContent = !on.length ? 'Choose your symptoms.' : yes ? 'This could be chikungunya. Please see a doctor.' : 'These signs alone do not point to chikungunya.'; res.classList.toggle('hot', yes); };
  tabs.forEach((b, i) => b.addEventListener('click', () => { used = true; show(i); })); ['pointerdown', 'keydown'].forEach(n => ph.addEventListener(n, () => used = true)); [H, W].forEach(i => i.addEventListener('input', calc)); sym.forEach(i => i.addEventListener('change', check)); show(0); calc(); check();
  const bump = (u, c, w, a) => a * Math.exp(-(((u - c) / w) ** 2)), beat = u => { u = (u % 1 + 1) % 1; return bump(u, .14, .028, .13) - bump(u, .232, .009, .16) + bump(u, .252, .0095, 1.05) - bump(u, .274, .01, .3) + bump(u, .45, .045, .24); };
  return T => {
    if (!used && !still) { const c = T % 17000; if (c < 8500) { show(0); W.value = 62 + Math.sin(T / 1350) * 21; } else if (c < 12000) show(1); else { show(2); sym.forEach((i, k) => i.checked = k < 2 && c > 12900 + k * 900); check(); } }
    now += (calc() - now) * (still ? 1 : .16); hand.style.transform = `rotate(${(clamp((now - 14) / 22) * 180 - 90).toFixed(1)}deg)`;
    /* a heart monitor line runs behind the phone */
    const { x, w, h } = s, mid = h * .5, A = h * .27, sp = .16, t = still ? 5.6 : T / 1000, bpm = 1.15, hd = t * sp % 1.5, N = 46; x.clearRect(0, 0, w, h); x.lineJoin = x.lineCap = 'round';
    for (let k = 0; k < 2; k++) for (let j = 0; j < N; j++) { const f = (1 - (j + 1) / N) ** 1.2; x.lineWidth = k ? 3 : 11; x.strokeStyle = k ? `rgba(255,158,170,${f})` : `rgba(255,90,120,${f * .2})`; x.beginPath(); for (let i = 0; i <= 10; i++) { const a = (j + i / 10) / N, u = hd - a; if (u < 0) break; x.lineTo(u * w, mid - beat((t - a / sp) * bpm) * A); } x.stroke(); }
    if (hd < 1) { x.fillStyle = '#fff'; x.beginPath(); x.arc(hd * w, mid - beat(t * bpm) * A, 5.5, 0, 7); x.fill(); }
    el.style.setProperty('--b', still ? 0 : Math.max(0, beat(t * bpm) * .9 + beat(t * bpm - .08) * .4).toFixed(3));
  };
})();

/* ---------- which project is on stage follows the text ---------- */
const arts = $$('[data-pick]', sec), scenes = $$('.sc', stage), wash = $('.pj-bg i', sec); let pick = '', t0 = 0, mx = 0, my = 0, tx = 0, ty = 0, on = false, id = 0, turn = 0;
const choose = () => {
  const mid = innerHeight * (window.App.narrow() ? .74 : .5); let best = arts[0], bd = 1e9;
  arts.forEach(a => { const r = a.getBoundingClientRect(), d = r.top > mid ? r.top - mid : r.bottom < mid ? mid - r.bottom : 0; if (d < bd) { bd = d; best = a; } });
  const k = best.dataset.pick; if (k === pick) return; const first = !pick, old = getComputedStyle(sec).backgroundColor, r = stage.getBoundingClientRect();
  pick = k; t0 = performance.now(); scenes.forEach(e => { e.classList.toggle('on', e.dataset.s === k); e.inert = e.dataset.s !== k; }); sec.dataset.tone = k; if (first) return; dispatchEvent(new Event('scroll')); if (still) return;
  /* the new colour opens from the middle of the picture */
  const me = ++turn, at = `at ${r.left + r.width / 2}px ${clamp(r.top + r.height / 2, 0, innerHeight)}px`; sec.style.backgroundColor = old;
  wash.animate([{ clipPath: `circle(0px ${at})` }, { clipPath: `circle(${Math.hypot(innerWidth, innerHeight)}px ${at})` }], { duration: 950, easing: 'cubic-bezier(.45,0,.2,1)' }).onfinish = () => { if (me === turn) sec.style.backgroundColor = ''; };
};
window.App.on(() => { const r = sec.getBoundingClientRect(); if (r.top < innerHeight && r.bottom > 0) choose(); }); choose();
const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' }); arts.forEach(a => seen.observe($('p', a))); $$('article p', sec).forEach(p => new IntersectionObserver(([e], o) => { if (e.isIntersecting) { p.closest('article').classList.add('in'); o.disconnect(); } }, { rootMargin: '0px 0px -12% 0px' }).observe(p));
stage.addEventListener('pointermove', e => { const r = stage.getBoundingClientRect(); tx = (e.clientX - r.left) / r.width - .5; ty = (e.clientY - r.top) / r.height - .5; }); stage.addEventListener('pointerleave', () => tx = ty = 0);
const tick = now => { id = 0; if (!on) return; mx += (tx - mx) * .07; my += (ty - my) * .07; stage.style.setProperty('--mx', mx.toFixed(3)); stage.style.setProperty('--my', my.toFixed(3)); const T = Math.max(0, now - t0); if (pick === 'code') compiler(T); else if (pick === 'map') { town?.(T, mx, my); mapPhone(T); } else medi(T); id = requestAnimationFrame(tick); };
new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on && !id) id = requestAnimationFrame(tick); }).observe(stage);
const pre = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; pre.disconnect(); (window.requestIdleCallback || setTimeout)(() => { town = buildTown(); town?.(0, 0, 0); }); }, { rootMargin: '900px' }); pre.observe(sec);

/* ---------- smaller projects: three cards hang from a rail and swing when the page moves ---------- */
let spin = 0;
const DRAW = {
  /* the temperature is a little cold, a little warm and a little hot at once, and that sets the fan */
  fuzzy(x, w, h, t) {
    const c = 27 + Math.sin(t * .55) * 10.5, mu = [clamp((24 - c) / 6), clamp(Math.min((c - 18) / 7, (32 - c) / 7)), clamp((c - 26) / 7)], out = (mu[0] * .08 + mu[1] * .45 + mu[2]) / (mu[0] + mu[1] + mu[2] || 1);
    const gx = w * .06, gw = w * .54, gy = h * .78, gh = h * .46, X = v => gx + (v - 14) / 26 * gw, K = ['#2F5FE0', '#0E7A5F', '#D92645'], S = [[[14, 1], [18, 1], [24, 0]], [[18, 0], [25, 1], [32, 0]], [[26, 0], [33, 1], [40, 1]]];
    S.forEach((p, i) => { const path = () => { x.beginPath(); p.forEach(([a, b]) => x.lineTo(X(a), gy - b * gh)); }; x.save(); path(); x.lineTo(X(p[2][0]), gy); x.lineTo(X(p[0][0]), gy); x.clip(); x.globalAlpha = .55; x.fillStyle = K[i]; x.fillRect(gx, gy - mu[i] * gh, gw, mu[i] * gh); x.restore(); path(); x.strokeStyle = K[i]; x.lineWidth = 2.5; x.stroke(); x.fillStyle = INK; x.font = `600 ${h * .07}px Geologica,sans-serif`; x.textAlign = 'center'; x.fillText(['Cold', 'Warm', 'Hot'][i], X([17, 25, 36.5][i]), gy + h * .1); });
    x.fillStyle = INK; x.fillRect(X(c) - 1, gy - gh - h * .05, 2, gh + h * .05); x.font = `750 ${h * .1}px Geologica,sans-serif`; x.fillText(c.toFixed(0) + '°', clamp(X(c), gx + 14, gx + gw - 14), gy - gh - h * .09); x.textAlign = 'left';
    const fx = w * .81, fy = h * .42, r = Math.min(w * .16, h * .3); spin += still ? 0 : .02 + out * .42; x.strokeStyle = INK; x.lineWidth = 4; x.beginPath(); x.moveTo(fx, fy + r); x.lineTo(fx, h * .88); x.moveTo(fx - r * .6, h * .88); x.lineTo(fx + r * .6, h * .88); x.stroke(); x.fillStyle = 'rgba(255,255,255,.6)'; x.beginPath(); x.arc(fx, fy, r, 0, 7); x.fill();
    for (let g = 3; g >= 0; g--) { x.save(); x.translate(fx, fy); x.rotate(spin - g * out * .16); x.globalAlpha = g ? .16 : 1; x.fillStyle = '#3B1A6E'; for (let i = 0; i < 4; i++) { x.rotate(Math.PI / 2); x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(r * .2, -r * .5, r * .75, -r * .65, r * .86, -r * .1); x.bezierCurveTo(r * .6, r * .08, r * .3, r * .06, 0, 0); x.fill(); } x.restore(); }
    x.strokeStyle = INK; x.lineWidth = 2; [1, .72, .44].forEach(q => { x.globalAlpha = q === 1 ? 1 : .3; x.beginPath(); x.arc(fx, fy, r * q, 0, 7); x.stroke(); }); x.globalAlpha = 1; x.fillStyle = INK; x.beginPath(); x.arc(fx, fy, r * .13, 0, 7); x.fill();
  },
  /* dry soil switches the pump on and the plant lifts its leaves again */
  plant(x, w, h, t) {
    const c = (still ? 9.6 : t % 10) / 10, wet = c < .55 ? 1 - c / .55 * .82 : .18 + soft((c - .6) / .36) * .82, pump = !still && c > .58 && c < .95, gy = h * .62, px = w * .46, up = soft(wet * 1.25), mix = (a, b) => `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], wet)))})`;
    x.fillStyle = mix([196, 148, 104], [84, 52, 36]); x.fillRect(0, gy, w, h - gy); for (let i = 0; i < 46; i++) { x.fillStyle = i % 3 ? 'rgba(0,0,0,.14)' : 'rgba(255,255,255,.14)'; x.beginPath(); x.arc(i * 137.5 % w, gy + 8 + i * 53 % (h - gy - 12), 1.6 + i % 3, 0, 7); x.fill(); }
    x.strokeStyle = 'rgba(255,240,214,.5)'; x.lineWidth = 2; for (let i = -2; i < 3; i++) { x.beginPath(); x.moveTo(px, gy); x.quadraticCurveTo(px + i * 7, gy + h * .12, px + i * w * .05, gy + h * .22); x.stroke(); }
    const tall = h * .46, tip = [px + (1 - up) * w * .07 + Math.sin(t * 1.3) * 4 * up, gy - tall * lerp(.8, 1, up)]; x.lineCap = 'round'; x.strokeStyle = mix([150, 148, 70], [28, 122, 66]); x.lineWidth = 5; x.beginPath(); x.moveTo(px, gy); x.quadraticCurveTo(px, gy - tall * .6, ...tip); x.stroke();
    for (let i = 0; i < 6; i++) { const q = .35 + i * .13, L = h * (.22 - i * .016); x.save(); x.translate(lerp(px, tip[0], q * q), lerp(gy, tip[1], q)); x.scale(i % 2 ? 1 : -1, 1); x.rotate(lerp(1.15, -.38, up) + Math.sin(t * 1.6 + i) * .05); x.fillStyle = mix([186, 170, 84], i % 2 ? [38, 152, 80] : [58, 178, 98]); x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(L * .3, -L * .42, L * .8, -L * .3, L, 0); x.bezierCurveTo(L * .7, L * .16, L * .3, L * .16, 0, 0); x.fill(); x.strokeStyle = 'rgba(255,255,255,.4)'; x.lineWidth = 1; x.beginPath(); x.moveTo(2, 0); x.lineTo(L * .85, -L * .04); x.stroke(); x.restore(); } x.lineCap = 'butt';
    x.strokeStyle = INK; x.lineWidth = 2; x.beginPath(); x.moveTo(w * .2, gy - h * .16); x.bezierCurveTo(w * .2, h * .02, w * .55, h * .02, w * .8, h * .12); x.stroke();
    x.fillStyle = INK; box(x, w * .13, gy - h * .17, w * .14, h * .15, 4); [0, 1].forEach(i => x.fillRect(w * (.16 + i * .06), gy - h * .03, w * .018, h * .23)); x.fillStyle = pump ? '#33F0DC' : wet < .35 ? '#FF4F6D' : '#FFC93C'; x.beginPath(); x.arc(w * .2, gy - h * .095, h * .03, 0, 7); x.fill();
    x.strokeStyle = INK; x.lineWidth = 6; x.beginPath(); x.moveTo(w * .84, h * .24); x.lineTo(w * .84, h * .34); x.quadraticCurveTo(w * .84, h * .4, w * .76, h * .4); x.lineTo(w * .68, h * .4); x.stroke(); x.fillStyle = '#fff'; box(x, w * .76, h * .07, w * .16, h * .18, 5); x.save(); x.translate(w * .84, h * .16); x.rotate(pump ? t * 14 : 0); x.fillStyle = '#138D75'; for (let i = 0; i < 3; i++) { x.rotate(Math.PI * 2 / 3); x.fillRect(-2, 0, 5, h * .06); } x.restore();
    if (pump) for (let i = 0; i < 14; i++) { const a = (t * 1.5 + i / 14) % 1; x.fillStyle = '#1E9BD7'; x.beginPath(); x.ellipse(w * .68 - a * w * .12 - i % 3 * 4, h * .41 + a * a * (gy - h * .4), 2.6, 4.4, .4 * (1 - a), 0, 7); x.fill(); }
    x.fillStyle = '#fff'; x.font = `700 ${h * .085}px Geologica,sans-serif`; x.fillText('Water ' + Math.round(wet * 100) + '%', w * .6, h * .9);
  },
  /* each client takes a ticket, and each ticket gets its own row */
  token(x, w, h, t) {
    const D = 2.3, n = Math.floor(still ? 4 : t / D), a = still ? .5 : t / D % 1, code = i => ((i * 7919 + 4177) % 46656).toString(36).toUpperCase().padStart(3, '0') + '-' + String((i * 613 + 208) % 1000).padStart(3, '0'), K = ['#5B4BFF', '#138D75', '#E8364F', '#B4540A'], bx = w * .5, bw = w * .44, rh = h * .15, sh = soft((a - .72) / .28);
    x.fillStyle = INK; box(x, bx, h * .08, bw, h * .84, 8); x.save(); x.beginPath(); x.rect(bx, h * .1, bw, h * .8); x.clip(); x.textBaseline = 'middle';
    for (let i = a < .72 ? 1 : 0; i < 8; i++) { const k = n - i + 40, y = h * .13 + (i + sh - 1) * rh; x.globalAlpha = i ? 1 : sh; x.fillStyle = 'rgba(255,255,255,.12)'; box(x, bx + 8, y, bw - 16, rh * .82, 4); x.fillStyle = K[k % 4]; x.beginPath(); x.arc(bx + 8 + rh * .5, y + rh * .41, rh * .2, 0, 7); x.fill(); x.fillStyle = '#fff'; x.font = `650 ${rh * .46}px Geologica,sans-serif`; x.fillText(code(k), bx + 8 + rh, y + rh * .44); } x.restore(); x.globalAlpha = 1;
    const k = n + 40, cx = lerp(-w * .1, w * .22, ease(a / .25)) - ease((a - .8) / .2) * w * .4, y0 = h * .5; x.fillStyle = K[k % 4]; x.beginPath(); x.arc(cx, y0 - h * .19, h * .12, 0, 7); x.fill(); box(x, cx - h * .2, y0 - h * .04, h * .4, h * .46, [h * .18, h * .18, 6, 6]);
    const st = clamp((a - .28) / .1), fly = soft((a - .55) / .25); if (st > 0 && fly < 1) { const z = lerp(2.2, 1, ease(st)) * lerp(1, .8, fly), W = w * .35, H = h * .21; x.save(); x.translate(lerp(w * .22, bx + bw * .5, fly), lerp(h * .68, h * .16, fly) - Math.sin(fly * Math.PI) * h * .12); x.rotate(-.1 * (1 - fly)); x.scale(z, z); x.globalAlpha = st; x.fillStyle = '#FFFDF4'; x.shadowColor = 'rgba(7,10,26,.35)'; x.shadowBlur = 10; x.shadowOffsetY = 4; box(x, -W / 2, -H / 2, W, H, 5); x.shadowColor = 'transparent'; x.fillStyle = INK; x.font = `800 ${H * .46}px Geologica,sans-serif`; x.textAlign = 'center'; x.fillText(code(k), 0, 2); x.restore(); } x.textAlign = 'left'; x.textBaseline = 'alphabetic';
  }
};
const rail = $('.hang', sec), cards = $$('.hc', rail).map((n, i) => ({ n, i, s: fit($('canvas', n)), f: DRAW[$('canvas', n).dataset.d], a: still ? 0 : i % 2 ? -22 : 22, v: 0 })); let hon = false, hid = 0, sy = scrollY, born = 0;
const swing = now => {
  hid = 0; if (!hon) return; const dv = clamp(scrollY - sy, -60, 60); sy = scrollY; born ||= now;
  cards.forEach(c => { if (!still && now - born > c.i * 140) { c.v = (c.v - c.a * .011 + dv * (c.i % 2 ? -.011 : .011)) * .972; c.a = clamp(c.a + c.v, -38, 38); } c.n.style.transform = `rotate(${c.a.toFixed(2)}deg)`; const { x, w, h } = c.s; x.clearRect(0, 0, w, h); c.f(x, w, h, Math.max(0, now - born) / 1000 + c.i * 2); });
  hid = requestAnimationFrame(swing);
};
cards.forEach(c => c.n.addEventListener('pointermove', e => { if (!still && e.pointerType === 'mouse') c.v = clamp(c.v - e.movementX * .012, -1.6, 1.6); }));
new IntersectionObserver(([e]) => { hon = e.isIntersecting; if (hon && !hid) { sy = scrollY; hid = requestAnimationFrame(swing); } }, { threshold: .08 }).observe(rail);
})();
