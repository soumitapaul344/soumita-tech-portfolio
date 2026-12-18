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

/* ============ Skin Theory: the laptop opens, and the real store scrolls on its screen ============ */
{
  const sec = $('#skintheory'), lap = $('.laptop', sec), img = $('.screen img', sec), scr = $('.screen', sec), steps = $$('.steps li', sec), stage = $('[data-scene=store]', sec);
  let tx = 0, ty = 0, cur = { lid: -88, rx: 14, ry: -18, sy: 0 }, goal = { ...cur }, id = 0;
  sec.addEventListener('pointermove', e => { const r = stage.getBoundingClientRect(); tx = ((e.clientX - r.left) / r.width - .5) * 2; ty = ((e.clientY - r.top) / r.height - .5) * 2; upd(); });
  const tick = () => { id = 0; let moving = false; for (const k in cur) { cur[k] += (goal[k] - cur[k]) * (still ? 1 : .12); if (Math.abs(goal[k] - cur[k]) > .05) moving = true; }
    lap.style.setProperty('--lid', cur.lid.toFixed(2) + 'deg'); lap.style.setProperty('--rx', cur.rx.toFixed(2) + 'deg'); lap.style.setProperty('--ry', cur.ry.toFixed(2) + 'deg'); img.style.setProperty('--sy', cur.sy.toFixed(1) + 'px'); if (moving) ask(); };
  const ask = () => { if (!id) id = requestAnimationFrame(tick); };
  const upd = () => { const r = sec._r; if (!r || r.bottom < -100 || r.top > innerHeight + 100) return; const vh = innerHeight, open = window.Flow.on ? clamp(sec._e * 1.15 - .15) : clamp((vh - r.top) / (vh * .9)), p = narrow() ? clamp((vh * .6 - r.top) / (r.height - vh * .3)) : sec._p, s = clamp((p - .06) / .86);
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
