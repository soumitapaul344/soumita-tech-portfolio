/* One scene per section. Each runs only while its section is on screen. */
(() => {
'use strict';
const { still, clamp, narrow } = window.App, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const C = { ink: '#070A1A', deep: [11, 16, 54], paper: '#EEF0F8', volt: '#5B4BFF', cyan: '#33F0DC', pink: '#FF4F9E', white: '#fff', navy: '#0B0F2E' };
const rand = (a, b) => a + Math.random() * (b - a), lerp = (a, b, t) => a + (b - a) * t, ease = t => 1 - (1 - t) ** 3;

/* a canvas that keeps its size in step with the page */
const fit = (cv, done) => { const x = cv.getContext('2d'), s = { cv, x, w: 0, h: 0, d: 1 }; const go = () => { const d = Math.min(devicePixelRatio, 2), w = cv.clientWidth, h = cv.clientHeight; if (!w || !h || (w === s.w && h === s.h && d === s.d)) return; Object.assign(s, { w, h, d }); cv.width = w * d; cv.height = h * d; x.setTransform(d, 0, 0, d, 0, 0); done?.(s); }; new ResizeObserver(go).observe(cv); queueMicrotask(go); return s; };
/* run a draw function every frame only while the section is visible */
const live = (el, draw, onShow) => { let on = false, id = 0, last = 0; const tick = t => { id = 0; if (!on) return; const dt = Math.min(.05, (t - (last || t)) / 1000); last = t; if (draw(t, dt) !== false || on) id = requestAnimationFrame(tick); };
  new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on) { last = 0; onShow?.(); if (!id) id = requestAnimationFrame(tick); } }, { rootMargin: '80px' }).observe(el);
  return { kick: () => { if (on && !id) id = requestAnimationFrame(tick); } }; };
const pointer = (el, area = el) => { const p = { x: 0, y: 0, in: false, moved: 0 }; area.addEventListener('pointermove', e => { const r = el.getBoundingClientRect(); p.x = e.clientX - r.left; p.y = e.clientY - r.top; p.in = true; p.moved = performance.now(); }); area.addEventListener('pointerleave', () => p.in = false); return p; };

/* ============ Home: my photo pulled out of streaks of its own light, then left clear ============ */
{
  const sec = $('#home'), el = $('[data-scene=home]'), cv = $('canvas', el), pic = $('.photo img', sec), gl = still ? null : cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
  /* each thin lane of the picture has a moving edge: behind it the photo is finished, ahead of it one line of pixels is stretched across the page */
  const FRAG = `precision highp float; uniform sampler2D tex; uniform vec2 res, crop, shift; uniform vec4 box; uniform vec3 mouse; uniform float dpr, t, out_, tall;
  float hash(float n){ return fract(sin(n * 91.345) * 47453.5453); }
  float soft(float n){ float i = floor(n), f = fract(n); f = f * f * (3. - 2. * f); return mix(hash(i), hash(i + 1.), f); }
  vec3 photo(vec2 p){ return texture2D(tex, clamp(p, 0., 1.) * crop + shift).rgb; }
  void main(){
    vec2 px = vec2(gl_FragCoord.x, res.y - gl_FragCoord.y) / dpr, p = (px - box.xy) / box.zw;
    float side = tall > .5 ? px.x : px.y, along = tall > .5 ? p.y : 1. - p.x, across = tall > .5 ? p.x : p.y, lane = floor(side / 3.);
    if (across < 0. || across > 1. || along < 0.) { gl_FragColor = vec4(0.); return; }
    float n = soft(lane / 26.) * .62 + hash(lane) * .38, f = clamp(t * 1.55 - n * .55, 0., 1.); f = f * f * (3. - 2. * f);
    float grow = smoothstep(0., .16, t), len = grow * (1. - f) * mix(1.1, 2.6, hash(lane + 7.)), ahead = along - f;
    if (f >= 1. && along > 1.) { gl_FragColor = vec4(0.); return; }
    /* a fast pointer drags the lanes near it, and they slide back */
    float band = floor(px.y / 9.), dy = (px.y - mouse.y) / 80., slip = mouse.z * exp(-dy * dy) * (hash(band) * 1.5 - .25);
    vec2 q = p; if (tall > .5) q.y = min(q.y, f); else q.x = max(q.x, 1. - f);
    /* leaving the page: the picture runs down in threads */
    float col = floor(px.x / 3.), cut = 1. - out_ * (1.15 + .7 * soft(col / 22.) + .35 * hash(col)), run = q.y - cut; if (out_ > 0. && run > 0.) q.y = max(cut, 0.);
    float split = slip * .35 + (1. - smoothstep(0., .09, abs(ahead))) * (1. - step(1., f)) * .018;
    vec2 s = vec2(slip, 0.), k = tall > .5 ? vec2(0., split) : vec2(split, 0.);
    vec3 c = vec3(photo(q - s - k).r, photo(q - s).g, photo(q - s + k).b); float a = 1.;
    if (ahead > 0.) { a = len > 0. ? 1. - smoothstep(0., len, ahead) : 0.; a *= a * (along > 1. ? .8 : 1.); c = mix(c, c * c * 1.5 + vec3(.02, .03, .12), .45); c += vec3(.2, .94, .86) * exp(-ahead * 46.) * .8; }
    if (out_ > 0. && run > 0.) { c = mix(c, vec3(.36, .29, 1.), smoothstep(0., .8, run) * .55); c += vec3(.2, .94, .86) * exp(-run * 60.) * .45; }
    gl_FragColor = vec4(min(c, 1.) * a, a);
  }`;
  let u = {}, ready = false, box = [0, 0, 1, 1], t0 = 0, slip = 0, lx = 0, my = 0, gone = -1, dirty = true, W = 0, H = 0, D = 1;
  const compile = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const setup = () => { const pr = gl.createProgram(); gl.attachShader(pr, compile(gl.VERTEX_SHADER, 'attribute vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }')); gl.attachShader(pr, compile(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return false;
    gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'a'); const at = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    ['res', 'crop', 'shift', 'box', 'mouse', 'dpr', 't', 'out_', 'tall'].forEach(n => u[n] = gl.getUniformLocation(pr, n));
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v)); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, pic); return true; };
  const size = () => { const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h || !ready) return; W = w; H = h; D = Math.min(devicePixelRatio, narrow() ? 1.75 : 2); cv.width = Math.round(w * D); cv.height = Math.round(h * D); gl.viewport(0, 0, cv.width, cv.height);
    const a = cv.getBoundingClientRect(), b = pic.getBoundingClientRect(); box = [b.left - a.left, b.top - a.top, b.width, b.height];
    /* same crop as the plain picture: object-position 50% 22% */
    const k = Math.max(b.width / pic.naturalWidth, b.height / pic.naturalHeight), cx = b.width / k / pic.naturalWidth, cy = b.height / k / pic.naturalHeight;
    gl.uniform2f(u.res, cv.width, cv.height); gl.uniform1f(u.dpr, D); gl.uniform4f(u.box, ...box); gl.uniform2f(u.crop, cx, cy); gl.uniform2f(u.shift, (1 - cx) / 2, (1 - cy) * .22); gl.uniform1f(u.tall, box[2] > W * .8 ? 1 : 0); dirty = true; };
  const play = () => { if (ready) { t0 = performance.now(); dirty = true; } };
  if (gl) {
    const run = live(el, (now, dt) => { if (!ready) return; const t = clamp((now - t0) / 2600), b = cv.getBoundingClientRect(), o = clamp((-b.top / (box[1] + box[3]) - .12) / .75); slip *= Math.exp(-dt * 5); if (Math.abs(slip) < .0004) slip = 0;
      if (t < 1 || slip || o !== gone || dirty) { gl.uniform1f(u.t, t); gl.uniform1f(u.out_, o); gl.uniform3f(u.mouse, lx, my, slip); gl.drawArrays(gl.TRIANGLES, 0, 3); gone = o; dirty = t < 1 || !!slip; } });
    pic.decode().catch(() => {}).then(() => { if (!pic.naturalWidth || !setup()) return; ready = true; size(); sec.classList.add('lit'); play(); new ResizeObserver(size).observe(cv); run.kick(); });
    sec.addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; const r = cv.getBoundingClientRect(), x = e.clientX - r.left; my = e.clientY - r.top; if (x > box[0] && lx) slip = clamp(slip + (x - lx) / box[2] * .35, -.16, .16); lx = x; });
    $('.photo', sec).addEventListener('click', play);
    cv.addEventListener('webglcontextlost', () => { ready = false; sec.classList.remove('lit'); });
  }
}

/* ============ Skin Theory: the laptop opens, and the real store scrolls on its screen ============ */
{
  const sec = $('#skintheory'), lap = $('.laptop', sec), img = $('.screen img', sec), scr = $('.screen', sec), steps = $$('.steps li', sec), stage = $('[data-scene=store]', sec);
  let tx = 0, ty = 0, cur = { lid: -88, rx: 14, ry: -18, sy: 0 }, goal = { ...cur }, id = 0;
  sec.addEventListener('pointermove', e => { const r = stage.getBoundingClientRect(); tx = ((e.clientX - r.left) / r.width - .5) * 2; ty = ((e.clientY - r.top) / r.height - .5) * 2; upd(); });
  const tick = () => { id = 0; let moving = false; for (const k in cur) { cur[k] += (goal[k] - cur[k]) * (still ? 1 : .12); if (Math.abs(goal[k] - cur[k]) > .05) moving = true; }
    lap.style.setProperty('--lid', cur.lid.toFixed(2) + 'deg'); lap.style.setProperty('--rx', cur.rx.toFixed(2) + 'deg'); lap.style.setProperty('--ry', cur.ry.toFixed(2) + 'deg'); img.style.setProperty('--sy', cur.sy.toFixed(1) + 'px'); if (moving) ask(); };
  const ask = () => { if (!id) id = requestAnimationFrame(tick); };
  const upd = () => { const r = sec._r; if (!r || r.bottom < -100 || r.top > innerHeight + 100) return; const vh = innerHeight, open = clamp((vh - r.top) / (vh * .9)), p = narrow() ? clamp((vh * .6 - r.top) / (r.height - vh * .3)) : sec._p, s = clamp((p - .06) / .86);
    goal.lid = -88 * (1 - ease(open)) - 8 * (1 - open); goal.rx = 14 - 8 * open - ty * 4; goal.ry = -18 + 12 * open + tx * 7 + (s - .5) * 6; goal.sy = -(img.offsetHeight - scr.clientHeight) * s;
    const k = Math.min(3, Math.floor(s * 4.2)); steps.forEach((li, i) => li.classList.toggle('on', i === k || still)); ask(); };
  window.App.on(upd); upd();
}

/* ============ HaorGrix: slow open water. The pointer leaves soft rings ============ */
{
  const el = $('[data-scene=haor]'), sec = el.closest('section'), cv = $('canvas', el), gl = cv.getContext('webgl', { antialias: false, alpha: false }), MAX = 12, drops = new Float32Array(MAX * 4); let n = 0, u = {}, t0 = performance.now(), W = 0, H = 0, lastRain = 0, px = -1, py = -1;
  const FRAG = `precision highp float; uniform vec2 res; uniform float t; uniform vec4 drop[${MAX}];
  float hash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
  /* many small wave trains; each one pushes the next along, which gives rounded troughs and narrow crests like real water */
  float sea(vec2 p){ float f = 1., sp = .5, w = 1., sum = 0., tot = 0., a = .35; for (int i = 0; i < 11; i++) { vec2 d = vec2(sin(a) * .9 + .25, cos(a)); float x = dot(d, p) * f + t * sp, v = exp(sin(x) - 1.), g = v * cos(x); p -= d * g * w * .3; sum += v * w; tot += w; w *= .78; f *= 1.2; sp *= 1.07; a += 1232.4; } return sum / tot; }
  float rings(vec2 px){ float h = 0.; for (int i = 0; i < ${MAX}; i++) { vec4 d = drop[i]; float a = t - d.z; if (a < 0. || a > 6. || d.w <= 0.) continue; float r = length(px - d.xy), f = r - a * 105., w = 34. + a * 26.; h += sin(f * .085) * exp(-f * f / (w * w)) * exp(-a * .75) * smoothstep(0., .25, a) * d.w; } return h; }
  float at(vec2 px, float s){ return sea(px / s * vec2(2.1, 4.4)) * 1.25 + rings(px) * .11; }
  void main(){
    vec2 px = vec2(gl_FragCoord.x, res.y - gl_FragCoord.y); float s = clamp(res.x * .3, 210., 480.), e = 2.5;
    float h = at(px, s); vec2 g = vec2(at(px + vec2(e, 0.), s) - h, at(px + vec2(0., e), s) - h) * s / e;
    vec3 N = normalize(vec3(-g * .55, 1.)); float lit = max(0., dot(N, normalize(vec3(-.35, -.78, .52)))), crest = smoothstep(.6, .98, lit), body = smoothstep(.1, .95, lit);
    vec3 c = mix(vec3(.036, .052, .185), vec3(.05, .115, .29), body); c = mix(c, vec3(.1, .47, .56), crest * .62); c += vec3(.2, .94, .86) * pow(crest, 4.) * .2;
    vec2 grid = abs(mod(px, 27.) - 13.5); c += vec3(.2, .94, .86) * (1. - step(1.1, max(grid.x, grid.y))) * (.1 + crest * .4);
    c += (hash(px + fract(t)) - .5) / 255.; gl_FragColor = vec4(c, 1.);
  }`;
  if (gl) {
    const sh = (k, src) => { const o = gl.createShader(k); gl.shaderSource(o, src); gl.compileShader(o); return o; }, pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }')); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr);
    if (gl.getProgramParameter(pr, gl.LINK_STATUS)) {
      gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const a = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0); ['res', 't', 'drop'].forEach(k => u[k] = gl.getUniformLocation(pr, k));
      const now = () => (performance.now() - t0) / 1000 + 20, paint = () => { gl.uniform1f(u.t, now()); gl.uniform4fv(u.drop, drops); gl.drawArrays(gl.TRIANGLES, 0, 3); };
      const drop = (x, y, f) => { drops.set([x, y, now(), f], n * 4); n = (n + 1) % MAX; };
      new ResizeObserver(() => { const w = cv.clientWidth, h = cv.clientHeight; if (!w || (w === W && h === H)) return; W = w; H = h; cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); gl.uniform2f(u.res, w, h); paint(); }).observe(cv);
      if (!still) {
        sec.addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; if (px < 0 || Math.hypot(x - px, y - py) > 90) { if (px >= 0) drop(x, y, .5); px = x; py = y; } });
        sec.addEventListener('pointerdown', e => { const r = cv.getBoundingClientRect(); drop(e.clientX - r.left, e.clientY - r.top, 1.5); });
        window.App.splash = () => { for (let i = 0; i < 3; i++) setTimeout(() => drop(rand(W * .45, W * .95), rand(H * .25, H * .8), 1.1), i * 260); };
        live(el, ms => { if (!W) return; if (ms - lastRain > 3400) { lastRain = ms; drop(rand(0, W), rand(0, H), .7); } paint(); });
      }
    }
  }
}

/* ============ Research: a graph you can pull around; one poisoned fact spreads along the links ============ */
{
  const el = $('[data-scene=graph]'), cv = $('canvas', el), N = 26; let s, nodes = [], edges = [], hit = null, born = 0, drag = null;
  const make = () => { nodes = Array.from({ length: N }, () => ({ x: rand(.2, .8) * s.w, y: rand(.2, .8) * s.h, vx: 0, vy: 0, deg: 0 })); edges = []; const has = new Set(), add = (i, j) => { const k = Math.min(i, j) + ':' + Math.max(i, j); if (i === j || has.has(k)) return; has.add(k); edges.push([i, j]); nodes[i].deg++; nodes[j].deg++; };
    for (let i = 1; i < N; i++) add(i, Math.floor(Math.random() * i)); for (let n = 0; n < 12; n++) add(Math.floor(Math.random() * N), Math.floor(Math.random() * N)); };
  s = fit(cv, () => { if (!nodes.length) make(); });
  const near = (x, y) => nodes.reduce((b, n, i) => { const d = Math.hypot(n.x - x, n.y - y); return d < b.d ? { d, i } : b; }, { d: 36, i: -1 }).i;
  const xy = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  cv.addEventListener('pointerdown', e => { const [x, y] = xy(e), i = near(x, y); if (i < 0) return; drag = i; cv.setPointerCapture(e.pointerId); run.kick(); });
  cv.addEventListener('pointermove', e => { const [x, y] = xy(e); cv.style.cursor = drag !== null ? 'grabbing' : near(x, y) >= 0 ? 'grab' : ''; if (drag === null) return; nodes[drag].x = x; nodes[drag].y = y; run.kick(); });
  addEventListener('pointerup', () => drag = null);
  $('#poison').addEventListener('click', () => { const src = Math.floor(Math.random() * N), lvl = new Map([[src, 0]]), q = [src]; while (q.length) { const u = q.shift(); if (lvl.get(u) >= 3) continue; for (const [i, j] of edges) { const v = i === u ? j : j === u ? i : -1; if (v >= 0 && !lvl.has(v)) { lvl.set(v, lvl.get(u) + 1); q.push(v); } } }
    hit = { lvl, at: performance.now() }; $('#poisonSay').textContent = `One false fact reached ${lvl.size - 1} of the other ${N - 1} within three links. This is a drawing of the idea, not a result.`; run.kick(); });
  $('#clean').addEventListener('click', () => { hit = null; make(); born = performance.now(); $('#poisonSay').textContent = 'This graph is a drawing of the idea, not a result. Drag the points.'; run.kick(); });
  const HOP = 650;
  const run = live(el, (now, dt) => {
    const { x, w, h } = s; if (!nodes.length) return;
    if (!still) { for (let i = 0; i < N; i++) { const a = nodes[i]; for (let j = i + 1; j < N; j++) { const b = nodes[j], dx = a.x - b.x, dy = a.y - b.y, d2 = Math.max(80, dx * dx + dy * dy), f = 2600 / d2; a.vx += dx * f / Math.sqrt(d2); a.vy += dy * f / Math.sqrt(d2); b.vx -= dx * f / Math.sqrt(d2); b.vy -= dy * f / Math.sqrt(d2); } a.vx += (w / 2 - a.x) * .004; a.vy += (h / 2 - a.y) * .004; }
      const L = Math.min(w, h) * .19; for (const [i, j] of edges) { const a = nodes[i], b = nodes[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, f = (d - L) * .02; a.vx += dx / d * f; a.vy += dy / d * f; b.vx -= dx / d * f; b.vy -= dy / d * f; }
      nodes.forEach((n, i) => { if (i === drag) { n.vx = n.vy = 0; return; } n.vx *= .82; n.vy *= .82; n.x = clamp(n.x + n.vx, 14, w - 14); n.y = clamp(n.y + n.vy, 14, h - 14); }); }
    const T = hit ? now - hit.at : 0, lv = i => hit?.lvl.get(i), on = i => hit && lv(i) !== undefined && T >= lv(i) * HOP, grow = still ? 1 : clamp((now - born) / 1400);
    x.clearRect(0, 0, w, h); x.lineWidth = 1.4;
    edges.forEach(([i, j], k) => { const a = nodes[i], b = nodes[j], g = clamp(grow * 1.6 - k / edges.length * .6); if (g <= 0) return; const bad = on(i) && on(j);
      x.strokeStyle = bad ? C.pink : 'rgba(11,15,46,.28)'; x.setLineDash(bad ? [] : [3, 4]); x.beginPath(); x.moveTo(a.x, a.y); x.lineTo(lerp(a.x, b.x, g), lerp(a.y, b.y, g)); x.stroke();
      if (hit) for (const [u, v] of [[i, j], [j, i]]) { const lu = lv(u), lw = lv(v); if (lu === undefined || lw !== lu + 1) continue; const t = (T - lu * HOP) / HOP; if (t > 0 && t < 1) { const A = nodes[u], B = nodes[v]; x.fillStyle = C.pink; x.beginPath(); x.arc(lerp(A.x, B.x, t), lerp(A.y, B.y, t), 4, 0, 7); x.fill(); } } });
    x.setLineDash([]);
    nodes.forEach((n, i) => { const r = 5 + n.deg * 1.4, bad = on(i); x.fillStyle = bad ? C.pink : i % 5 === 0 ? C.navy : C.volt; x.beginPath(); x.arc(n.x, n.y, r * clamp(grow * 2), 0, 7); x.fill();
      if (bad) { const t = (T - lv(i) * HOP) / 900; if (t < 1) { x.strokeStyle = `rgba(255,79,158,${1 - t})`; x.lineWidth = 2; x.beginPath(); x.arc(n.x, n.y, r + t * 34, 0, 7); x.stroke(); } }
      if (bad && lv(i) === 0) { x.fillStyle = C.navy; x.font = '600 13px Geologica,sans-serif'; x.fillText('False fact', n.x + r + 6, n.y + 4); } });
  }, () => { if (!born) born = performance.now(); });
}

/* ============ Projects: each project shows how it works ============ */
{
  const el = $('[data-scene=projects]'), cv = $('canvas', el); let s = fit(cv), pick = 'compiler', t0 = performance.now();
  $$('[data-pick]').forEach(a => { const b = $('button', a); b.setAttribute('aria-expanded', a.classList.contains('on')); b.addEventListener('click', () => { if (pick === a.dataset.pick) return; pick = a.dataset.pick; t0 = performance.now(); $$('[data-pick]').forEach(z => { z.classList.toggle('on', z === a); $('button', z).setAttribute('aria-expanded', z === a); }); cv.classList.add('swap'); cv.offsetWidth; cv.classList.remove('swap'); run.kick(); }); });

  /* compiler: code is read into tokens, then built into a tree */
  const SRC = 'যোগফল = ক + খ × ২', TOK = [['যোগফল', 'name'], ['=', 'sign'], ['ক', 'name'], ['+', 'sign'], ['খ', 'name'], ['×', 'sign'], ['২', 'number']];
  const TREE = [[.5, 0, -1], [.24, 1, 0], [.72, 1, 0], [.52, 2, 2], [.88, 2, 2], [.74, 3, 4], [1, 3, 4]], ORDER = [1, 0, 3, 2, 5, 4, 6];
  const compiler = (x, w, h, T) => {
    const loop = 9000, t = still ? 7000 : T % loop, f = Math.min(w / 18, 34), top = h * .14, mono = `600 ${f}px ui-monospace,Consolas,"Nirmala UI",monospace`;
    x.globalAlpha = t > loop - 500 ? (loop - t) / 500 : 1;
    x.fillStyle = 'rgba(7,10,26,.35)'; x.fillRect(w * .06, top - f * .9, w * .88, f * 2); x.font = mono; x.textBaseline = 'middle';
    const n = Math.min(SRC.length, Math.floor(t / 90)); x.fillStyle = '#fff'; x.fillText(SRC.slice(0, n), w * .1, top + f * .1); if (n < SRC.length || (t / 400 | 0) % 2) { const cw = x.measureText(SRC.slice(0, n)).width; x.fillStyle = C.cyan; x.fillRect(w * .1 + cw + 3, top - f * .45, 3, f * .95); }
    x.font = `500 ${Math.max(11, f * .38)}px Geologica,sans-serif`; x.fillStyle = 'rgba(255,255,255,.7)'; x.fillText('Read', w * .06, top - f * 1.35);
    const tokY = top + f * 2.6; x.font = mono.replace(f + 'px', f * .8 + 'px'); const tw = TOK.map(([v]) => x.measureText(v).width + f * .7), sum = tw.reduce((m, n) => m + n), gp = (w * .88 - sum) / (TOK.length - 1); let ax_ = w * .06; const spots = TOK.map((k, i) => { const c_ = ax_ + tw[i] / 2; ax_ += tw[i] + gp; return [c_, tokY]; }); const gap = 0;
    if (t > 1700) { x.fillText('Tokens', w * .06, tokY - f * 1.05);
      TOK.forEach(([v, kind], i) => { const a = clamp((t - 1700 - i * 110) / 300); if (a <= 0) return; const [cx, cy] = spots[i]; x.globalAlpha = Math.min(x.globalAlpha, 1) * a; x.strokeStyle = kind === 'sign' ? C.cyan : '#fff'; x.lineWidth = 1.5; x.strokeRect(cx - tw[i] / 2, cy - f * .55 + (1 - a) * 12, tw[i], f * 1.1); x.fillStyle = '#fff'; x.font = mono.replace(f + 'px', f * .8 + 'px'); x.textAlign = 'center'; x.fillText(v, cx, cy + (1 - a) * 12); x.font = `500 ${Math.max(10, f * .32)}px Geologica,sans-serif`; x.fillStyle = 'rgba(255,255,255,.75)'; x.fillText(kind, cx, cy + f * .95); x.textAlign = 'left'; x.globalAlpha = t > loop - 500 ? (loop - t) / 500 : 1; }); }
    if (t > 3300) { const ty = tokY + f * 2.2, th = h - ty - f, P = TREE.map(([u, d]) => [w * .1 + u * w * .78, ty + d * th / 3.4 + f * .4]); x.font = `500 ${Math.max(11, f * .38)}px Geologica,sans-serif`; x.fillStyle = 'rgba(255,255,255,.7)'; x.fillText('Tree', w * .06, ty - f * .3);
      ORDER.forEach((tk, slot) => { const a = ease(clamp((t - 3300 - slot * 220) / 700)), [sx, sy] = spots[tk], [ex, ey] = P[slot], nx = lerp(sx, ex, a), ny = lerp(sy, ey, a), par = TREE[slot][2];
        if (par >= 0 && a > .6) { const [qx, qy] = P[par], g = clamp((a - .6) / .4); x.strokeStyle = 'rgba(255,255,255,.8)'; x.lineWidth = 2; x.beginPath(); x.moveTo(qx, qy + f * .5); x.lineTo(lerp(qx, nx, g), lerp(qy + f * .5, ny - f * .5, g)); x.stroke(); }
        const sign = TOK[tk][1] === 'sign'; x.fillStyle = sign ? C.cyan : '#fff'; x.font = mono.replace(f + 'px', f * .7 + 'px'); const pw = Math.max(f * 1.9, x.measureText(TOK[tk][0]).width + f * .9); x.beginPath(); x.roundRect(nx - pw / 2, ny - f * .5, pw, f, f * .5); x.fill(); x.fillStyle = C.ink; x.textAlign = 'center'; x.fillText(TOK[tk][0], nx, ny + 1); x.textAlign = 'left'; }); }
    x.globalAlpha = 1;
  };
  /* map: the collector moves along the streets and each bin is picked up */
  const ROUTE = [[.08, .2], [.4, .2], [.4, .48], [.72, .48], [.72, .2], [.92, .2], [.92, .8], [.56, .8], [.56, .62], [.2, .62], [.2, .86]], BINS = [[.26, .2], [.4, .36], [.6, .48], [.92, .42], [.76, .8], [.38, .62], [.2, .78]];
  const map = (x, w, h, T) => {
    const loop = 11000, t = still ? loop * .7 : T % loop, m = 30, W = w - m * 2, H = h - m * 2, P = ([u, v]) => [m + u * W, m + v * H];
    x.strokeStyle = 'rgba(255,255,255,.14)'; x.lineWidth = 1; for (let i = 0; i <= 12; i++) { x.beginPath(); x.moveTo(m + i * W / 12, m); x.lineTo(m + i * W / 12, m + H); x.stroke(); x.beginPath(); x.moveTo(m, m + i * H / 12); x.lineTo(m + W, m + i * H / 12); x.stroke(); }
    x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 9; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath(); ROUTE.forEach((q, i) => x[i ? 'lineTo' : 'moveTo'](...P(q))); x.stroke();
    const seg = ROUTE.slice(1).map((q, i) => Math.hypot((q[0] - ROUTE[i][0]) * W, (q[1] - ROUTE[i][1]) * H)), total = seg.reduce((a, b) => a + b), go = clamp(t / (loop * .82)) * total;
    let left = go, cx = 0, cy = 0; x.strokeStyle = C.cyan; x.lineWidth = 5; x.beginPath(); x.moveTo(...P(ROUTE[0]));
    for (let i = 0; i < seg.length; i++) { const [ax, ay] = P(ROUTE[i]), [bx, by] = P(ROUTE[i + 1]), g = clamp(left / seg[i]); cx = lerp(ax, bx, g); cy = lerp(ay, by, g); x.lineTo(cx, cy); left -= seg[i]; if (left <= 0) break; } x.stroke();
    BINS.forEach(q => { const [bx, by] = P(q); q.got = q.got && t > 200 ? true : Math.hypot(bx - cx, by - cy) < 16; const got = q.got;
      x.fillStyle = got ? C.cyan : C.pink; x.beginPath(); x.arc(bx, by - 14, 8, Math.PI * .15, Math.PI * .85, true); x.lineTo(bx, by); x.closePath(); x.fill(); x.fillStyle = C.ink; x.beginPath(); x.arc(bx, by - 14, 3, 0, 7); x.fill(); });
    if (t < 150) BINS.forEach(q => q.got = false);
    const pulse = (T / 900) % 1; x.strokeStyle = `rgba(255,255,255,${1 - pulse})`; x.lineWidth = 2; x.beginPath(); x.arc(cx, cy, 8 + pulse * 22, 0, 7); x.stroke();
    x.fillStyle = '#fff'; x.beginPath(); x.arc(cx, cy, 8, 0, 7); x.fill(); x.fillStyle = C.ink; x.beginPath(); x.arc(cx, cy, 3.5, 0, 7); x.fill();
    x.font = '600 13px Geologica,sans-serif'; x.fillStyle = '#fff'; x.fillText('Collector', cx + 14, cy - 12); x.lineCap = 'butt';
  };
  /* pulse: a heart trace sweeps across */
  const beat = u => { u %= 1; return u < .08 ? Math.sin(u / .08 * Math.PI) * .12 : u < .14 ? 0 : u < .17 ? -(u - .14) / .03 * .25 : u < .2 ? -.25 + (u - .17) / .03 * 1.25 : u < .23 ? 1 - (u - .2) / .03 * 1.4 : u < .26 ? -.4 + (u - .23) / .03 * .4 : u < .4 ? 0 : u < .52 ? Math.sin((u - .4) / .12 * Math.PI) * .22 : 0; };
  const pulse = (x, w, h, T) => {
    const mid = h * .5, amp = h * .26, sp = w / 2.6, head = still ? w * .8 : (T / 1000 * sp) % (w + 60);
    x.strokeStyle = 'rgba(255,255,255,.1)'; x.lineWidth = 1; for (let X = 0; X < w; X += 24) { x.beginPath(); x.moveTo(X, 0); x.lineTo(X, h); x.stroke(); } for (let Y = 0; Y < h; Y += 24) { x.beginPath(); x.moveTo(0, Y); x.lineTo(w, Y); x.stroke(); }
    x.lineWidth = 3; x.lineJoin = 'round'; x.shadowColor = C.cyan; x.shadowBlur = 14;
    for (let X = 0; X < Math.min(head, w); X += 2) { const age = (head - X) / w, y = mid - beat((T / 1000 - (head - X) / sp) * 1.15) * amp; x.strokeStyle = `rgba(51,240,220,${clamp(1 - age * 1.1)})`; if (X) { x.beginPath(); x.moveTo(X - 2, x._py); x.lineTo(X, y); x.stroke(); } x._py = y; }
    x.shadowBlur = 0; if (head < w) { const y = x._py; x.fillStyle = '#fff'; x.beginPath(); x.arc(head, y, 5, 0, 7); x.fill(); }
    const s = 1 + Math.max(0, beat(T / 1000 * 1.15 - .02)) * .25, hx = w * .86, hy = h * .16; x.save(); x.translate(hx, hy); x.scale(s, s); x.fillStyle = C.pink; x.beginPath(); x.moveTo(0, 8); x.bezierCurveTo(-18, -4, -10, -18, 0, -8); x.bezierCurveTo(10, -18, 18, -4, 0, 8); x.fill(); x.restore();
  };
  const draw = { compiler, map, pulse };
  const run = live(el, now => { const { x, w, h } = s; x.clearRect(0, 0, w, h); draw[pick](x, w, h, now - t0); });
}

/* ============ Academics: the timeline moves sideways; quick sort on bars ============ */
{
  const sec = $('#academics'), track = $('.track', sec), line = $('.line', sec);
  window.App.on(() => { const r = sec._r; if (!r || r.bottom < -50 || r.top > innerHeight + 50) return;
    if (narrow()) { track.style.setProperty('--x', '0px'); line.style.setProperty('--lp', clamp((innerHeight * .7 - track.getBoundingClientRect().top) / track.offsetHeight).toFixed(3)); return; }
    const p = still ? 0 : sec._p, max = Math.max(0, track.scrollWidth - track.parentElement.clientWidth + 2 * parseFloat(getComputedStyle(track.parentElement).paddingLeft));
    track.style.setProperty('--x', (-max * p).toFixed(1) + 'px'); line.style.setProperty('--lp', (still ? 1 : clamp(p * 1.15)).toFixed(3)); });

  const cv = $('#bars'), s = fit(cv, () => paint()), say = $('#sortSay'), M = 18; let order = [], pos = [], swapA = -1, swapB = -1, job = 0, id = 0;
  const shuffle = () => { order = [...Array(M).keys()]; for (let i = M - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [order[i], order[j]] = [order[j], order[i]]; } };
  shuffle(); pos = order.map((v, i) => i);
  const paint = () => { id = 0; const { x, w, h } = s; if (!w) return; x.clearRect(0, 0, w, h); const bw = w / M; let moving = false; const at = []; order.forEach((v, i) => at[v] = i);
    for (let v = 0; v < M; v++) { pos[v] += (at[v] - pos[v]) * (still ? 1 : .25); if (Math.abs(at[v] - pos[v]) > .01) moving = true; const bh = h * (.15 + .85 * (v + 1) / M); x.fillStyle = v === swapA || v === swapB ? C.volt : C.ink; x.fillRect(pos[v] * bw + bw * .12, h - bh, bw * .76, bh); }
    if (moving) id = requestAnimationFrame(paint); };
  const kick = () => { if (!id) id = requestAnimationFrame(paint); };
  $('#sort').addEventListener('click', async () => { const me = ++job, a = [...order], log = []; (function q(lo, hi) { if (lo >= hi) return; const p = a[hi]; let i = lo; for (let j = lo; j < hi; j++) if (a[j] < p) { if (i !== j) { [a[i], a[j]] = [a[j], a[i]]; log.push([[...a], a[i], a[j]]); } i++; } if (i !== hi) { [a[i], a[hi]] = [a[hi], a[i]]; log.push([[...a], a[i], a[hi]]); } q(lo, i - 1); q(i + 1, hi); })(0, a.length - 1);
    if (!log.length) { say.textContent = 'Already in order. Mix them up first.'; return; } say.textContent = 'Sorting.';
    for (const [o, u, v] of log) { order = o; swapA = u; swapB = v; kick(); await new Promise(r => setTimeout(r, still ? 0 : 150)); if (me !== job) return; } swapA = swapB = -1; kick(); say.textContent = `In order after ${log.length} swaps.`; });
  $('#mix').addEventListener('click', () => { job++; swapA = swapB = -1; shuffle(); kick(); say.textContent = 'Mixed up. Sort them again.'; });
}

/* ============ Contact: particles that write hello and run from the pointer ============ */
{
  const el = $('[data-scene=hello]'), cv = $('canvas', el), sec = el.closest('section'); let s, parts = [], shown = 0;
  const build = () => { const { w, h } = s, o = document.createElement('canvas'); o.width = w; o.height = h; const q = o.getContext('2d'); let f = h * .42; q.font = `820 ${f}px Geologica,sans-serif`; const tw = q.measureText('hello').width; if (tw > w * .86) f *= w * .86 / tw; q.font = `820 ${f}px Geologica,sans-serif`; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillStyle = '#fff'; q.fillText('hello', w / 2, h * .5);
    const d = q.getImageData(0, 0, w, h).data, st = Math.max(4, Math.round(w / 150)), old = parts; parts = [];
    for (let y = 0; y < h; y += st) for (let x = 0; x < w; x += st) if (d[(y * w + x) * 4 + 3] > 128) { const p = old[parts.length]; parts.push({ tx: x, ty: y, x: p ? p.x : rand(0, w), y: p ? p.y : rand(-h, h * 2), vx: 0, vy: 0, c: Math.random() < .18 ? C.cyan : '#fff', z: st * .62 }); } };
  s = fit(cv, () => document.fonts.ready.then(build)); document.fonts.addEventListener('loadingdone', () => build());
  const p = pointer(cv, sec);
  window.App.sent = () => parts.forEach(q => { q.vx += rand(-30, 30); q.vy += rand(-30, 30); });
  live(el, now => { const { x, w, h } = s; x.clearRect(0, 0, w, h); const R = Math.min(w, h) * .14;
    for (const q of parts) { if (still) { q.x = q.tx; q.y = q.ty; } else { let ax = (q.tx - q.x) * .045, ay = (q.ty - q.y) * .045; if (p.in) { const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy); if (d < R) { const f = (1 - d / R) * 6; ax += dx / (d || 1) * f; ay += dy / (d || 1) * f; } } q.vx = (q.vx + ax) * .84; q.vy = (q.vy + ay) * .84; q.x += q.vx; q.y += q.vy; }
      x.fillStyle = q.c; x.fillRect(q.x, q.y, q.z, q.z); } }, () => { if (!still && shown++) parts.forEach(q => { q.x = rand(0, s.w); q.y = q.y + rand(-200, 200); }); });
}
})();
