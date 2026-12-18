/* Home: the waves of the wall behind me run across the whole page. My name sits between that wall and me. */
(() => {
'use strict';
const { still, clamp, narrow } = window.App, $ = (s, r = document) => r.querySelector(s);
const sec = $('#home'), cv = $('.hero-cv', sec), cut = $('.photo img', sec), h1 = $('h1', sec), lines = [...h1.querySelectorAll('span')], col = $('.col', sec), gl = cv.getContext('webgl', { alpha: false, antialias: false });
if (!gl) { sec.classList.add('plain'); return; }
const FRAG = `precision highp float;
uniform sampler2D cut, wall, name; uniform vec2 res, par, ptr; uniform vec4 box, nb; uniform vec3 rip; uniform float dpr, t, intro, out_, tall, edge, hot;
float hash(float n){ return fract(sin(n * 91.345) * 47453.5453); }
/* the height of the wall: long curves like the ones in the photo */
float flow(vec2 p){ p += .05 * rip.z * sin(length(p - rip.xy) * 26. - rip.z * 9.) * exp(-abs(length(p - rip.xy) - (1. - rip.z) * 1.6) * 5.);
  return p.y * 1.05 + p.x * .42 + .25 * sin(p.x * 2.7 + t * .16 + .6 * sin(p.y * 1.9)) + .1 * sin(p.x * 5.1 - p.y * 2.3 - t * .11); }
vec2 zoom(vec2 p, float s){ vec2 c = box.xy + box.zw * vec2(.52, .33); return c + (p - c) / s; }
float wave(float v, float i){ return sin(v * .0082 + i * 1.7 + t * .24) * .62 + sin(v * .0173 - i * 2.3 - t * .17) * .3; }
void over(inout vec3 c, vec3 n, float a){ c = mix(c, n, a); }
void main(){
  vec2 P = vec2(gl_FragCoord.x, res.y - gl_FragCoord.y) / dpr; vec2 R = res / dpr; float u = min(R.x, R.y * 1.6) * .62, o = out_ * out_;
  /* the dark wall, in steps that lie on top of each other */
  vec2 w = zoom(P - par * 5., 1. + o * .5), p = w / u; float e = 1.5 / u, f = flow(p), g = length(vec2(flow(p + vec2(e, 0.)) - f, flow(p + vec2(0., e)) - f)) / 1.5 + 1e-5, L = f * 6.4, id = floor(L), k = fract(L), px = k / (g * 6.4), up = (1. - k) / (g * 6.4);
  vec2 l1 = ptr, l2 = vec2(R.x * (.3 + .28 * sin(t * .21)), R.y * (.45 + .4 * cos(t * .17))); float lamp = exp(-dot(P - l1, P - l1) / (R.y * R.y * .09)) * hot, li = lamp + .65 * exp(-dot(P - l2, P - l2) / (R.y * R.y * .2));
  vec3 c = mix(vec3(.027, .039, .102), vec3(.062, .078, .255), hash(id + 3.) * .55 + .22); c = mix(c, vec3(.14, .12, .5), li * .5); c *= 1. - .62 * exp(-px / 15.); c += (vec3(.2, .94, .86) * .75 + vec3(.1, .05, .3)) * smoothstep(1.7, .3, up) * (.1 + li); c += vec3(.36, .29, 1.) * exp(-up / 9.) * (.05 + li * .2);
  /* where the photo begins: three sheets with wavy edges, pulled open one after the other */
  float v = tall > .5 ? P.x * 1.9 : P.y, q = tall > .5 ? edge - P.y : P.x - edge, amp = tall > .5 ? 17. : min(58., R.y * .07), far = (tall > .5 ? edge : R.x - edge) + 240., on = 1.;
  float q0, q1, q2; vec3 op = clamp(intro * 1.7 - vec3(0., .16, .32), 0., 1.); op = 1. - (1. - op) * (1. - op) * (1. - op); float gap = tall > .5 ? .42 : 1., wide = o * R.x * .5;
  q0 = q + 84. * gap + amp * wave(v, 0.) - far * (1. - op.x) + wide; q1 = q + 24. * gap + amp * wave(v, .55) - far * (1. - op.y) + wide * .8; q2 = q + amp * wave(v, 1.) - far * (1. - op.z) + wide * .6;
  float a0 = smoothstep(-.8, .8, q0), a1 = smoothstep(-.8, .8, q1), a2 = smoothstep(-.8, .8, q2);
  c *= 1. - .6 * exp(min(q0, 0.) / 22.) * step(q0, 0.); over(c, vec3(.357, .294, 1.) * (1. - .5 * exp(min(q1, 0.) / 15.)), a0); over(c, vec3(.2, .94, .86) * (1. - .45 * exp(min(q2, 0.) / 9.)), a1);
  vec2 wq = (zoom(P - par * 5., 1. + o * .5) - box.xy) / box.zw; vec3 wl = texture2D(wall, clamp(wq, 0., 1.)).rgb; wl += .16 * lamp; over(c, wl, a2);
  /* the name: each letter is filled by the same lines as the wall, until it is solid */
  vec2 np = (zoom(P - par * 11., 1. + o * 1.6) - nb.xy) / nb.zw; float nm = np.x > 0. && np.x < 1. && np.y > 0. && np.y < 1. ? texture2D(name, np).a : 0.;
  float fl = fract(f * 25.6), fill = clamp(intro * 2.1 - .55 - np.x * .55, 0., 1.), hole = hot * exp(-dot(P - ptr, P - ptr) / 9000.), th = fill * 1.12 - hole * .62, aw = g * 25.6 * .9, ink = smoothstep(th + aw, th - aw, abs(fl - .5) * 2.);
  vec3 nc = mix(vec3(.93, .945, 1.), vec3(.043, .058, .18), a1); nc = mix(nc, mix(vec3(.2, .94, .86), vec3(.357, .294, 1.), a1), clamp((1. - fill) * 1.4 + hole * 1.2, 0., 1.)); nm *= clamp(ink, 0., 1.) * (1. - smoothstep(.35, .8, out_));
  if (tall < .5) over(c, nc, nm);
  /* me, in front */
  vec2 cq = (zoom(P + par * 9. - vec2(0., (1. - op.z) * 60.), 1. + o * .95) - box.xy) / box.zw; vec4 me = cq.x > 0. && cq.x < 1. && cq.y > 0. ? texture2D(cut, vec2(cq.x, min(cq.y, 1.))) : vec4(0.); me *= a2; c = c * (1. - me.a) + me.rgb;
  if (tall > .5) over(c, nc, nm);
  gl_FragColor = vec4(c + (hash(P.x + P.y * 57.) - .5) / 255., 1.);
}`;
let u = {}, W = 0, H = 0, D = 1, ready = false, t0 = 0, box = [0, 0, 1, 1], tx = 0, ty = 0, ax = 0, ay = 0, px = 0, py = 0, qx = 0, qy = 0, hot = 0, hotTo = 0, rip = [0, 0, 0], T = 0, last = 0, on = false, id = 0;
const sh = (k, src) => { const s = gl.createShader(k); gl.shaderSource(s, src); gl.compileShader(s); return s; };
const tex = (unit, src, uni) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v)); if (src) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.uniform1i(u[uni], unit); };
const setup = wall => { const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }')); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return false;
  gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const a = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  ['cut', 'wall', 'name', 'res', 'par', 'ptr', 'box', 'nb', 'rip', 'dpr', 't', 'intro', 'out_', 'tall', 'edge', 'hot'].forEach(n => u[n] = gl.getUniformLocation(pr, n)); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); tex(0, cut, 'cut'); tex(1, wall, 'wall'); tex(2, null, 'name'); return true; };
/* place the photo, then make the name as wide as the space up to my hair */
const pen = document.createElement('canvas').getContext('2d'), wide = (s, z) => { pen.font = `820 ${z}px Geologica, sans-serif`; pen.letterSpacing = `${-.035 * z}px`; return pen.measureText(s).width; };
const size = () => {
  W = cv.clientWidth; H = cv.clientHeight; if (!W || !H || !ready) return; const tall = narrow(), top = document.querySelector('.top').offsetHeight; D = Math.min(devicePixelRatio, 1.5); cv.width = Math.round(W * D); cv.height = Math.round(H * D); gl.viewport(0, 0, cv.width, cv.height);
  let k, edge; if (tall) { const room = Math.min(H * .56, W * 1.15); k = Math.max(W / 900, room / 1100 * .98); box = [(W - 900 * k) / 2, top - 120 * k, 900 * k, 1100 * k]; edge = Math.min(top + 800 * k, H * .54); } else { k = Math.max(H / 1060, W * .46 / 900); box = [W - 900 * k, Math.max(Math.min(top - 90 * k, H - 1100 * k), top - 150 * k), 900 * k, 1100 * k]; if (box[1] + box[3] < H) box[1] = H - box[3]; edge = box[0] + 70 * k; }
  const left = parseFloat(getComputedStyle(sec).paddingLeft), hair = tall ? W - left * 2 : box[0] + 306 * k - left, cap = tall ? H * .155 : (H - top) * (H < 520 ? .27 : .34), a = lines[0].textContent.trim(), b = lines[1].textContent.trim();
  const z1 = Math.min(hair / wide(a, 100) * 100, cap), z2 = Math.min((tall ? hair : box[0] + 215 * k - left) / wide(b, 100) * 100, z1 * .8); sec.style.setProperty('--z1', z1.toFixed(1) + 'px'); sec.style.setProperty('--z2', z2.toFixed(1) + 'px'); sec.style.setProperty('--edge', edge.toFixed(0) + 'px');
  /* draw the same letters as the real heading, at the same place */
  const o = cv.getBoundingClientRect(), pad = 12, r = h1.getBoundingClientRect(), n = document.createElement('canvas'), nw = Math.max(z1 * .04 + wide(a, z1), wide(b, z2)) + pad * 2, nh = r.height + z1 * .3 + pad * 2; n.width = Math.ceil(nw * D); n.height = Math.ceil(nh * D); const x = n.getContext('2d'); x.scale(D, D); x.textBaseline = 'alphabetic'; x.fillStyle = '#fff';
  [[a, z1, lines[0]], [b, z2, lines[1]]].forEach(([s, z, el]) => { x.font = `820 ${z}px Geologica, sans-serif`; x.letterSpacing = `${-.035 * z}px`; const m = x.measureText(s), q = el.getBoundingClientRect(), mid = (q.top + q.bottom) / 2 - r.top; x.fillText(s, pad, pad + mid + (m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2); });
  gl.activeTexture(gl.TEXTURE2); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, n);
  gl.uniform2f(u.res, cv.width, cv.height); gl.uniform1f(u.dpr, D); gl.uniform4f(u.box, ...box); gl.uniform4f(u.nb, r.left - o.left - pad, r.top - o.top - pad, n.width / D, n.height / D); gl.uniform1f(u.tall, tall ? 1 : 0); gl.uniform1f(u.edge, edge); if (!px) { qx = px = W * .35; qy = py = H * .4; } if (still) paint(0);
};
const paint = dt => { const go = still ? 1 : clamp((performance.now() - t0) / 2600), o = still ? 0 : sec._out ?? clamp(-cv.getBoundingClientRect().top / H), K = 1 - Math.exp(-dt * 4.5); T += dt; ax += (tx - ax) * K; ay += (ty - ay) * K; px += (qx - px) * K * 1.4; py += (qy - py) * K * 1.4; hot += (hotTo - hot) * K; rip[2] *= Math.exp(-dt * 1.5); if (rip[2] < .004) rip[2] = 0;
  gl.uniform1f(u.t, T); gl.uniform1f(u.intro, go); gl.uniform1f(u.out_, o); gl.uniform2f(u.par, ax, ay); gl.uniform2f(u.ptr, px, py); gl.uniform1f(u.hot, hot); gl.uniform3f(u.rip, ...rip); gl.drawArrays(gl.TRIANGLES, 0, 3); col.style.opacity = clamp(1 - o * 2.4).toFixed(3); col.style.translate = `0 ${(o * 90).toFixed(1)}px`; };
const tick = now => { id = 0; if (!on || !ready) return; paint(Math.min(.05, (now - (last || now)) / 1000)); last = now; id = requestAnimationFrame(tick); }, kick = () => { if (!id && on && ready && !still) { last = 0; id = requestAnimationFrame(tick); } };
const wall = new Image(); wall.src = 'assets/me-wall.webp?v=16';
Promise.all([cut.decode(), wall.decode(), Promise.race([document.fonts.load('820 100px Geologica').then(() => document.fonts.ready), new Promise(r => setTimeout(r, 1200))])]).then(() => {
  if (!setup(wall)) return sec.classList.add('plain'); ready = true; sec.classList.add('lit'); size(); t0 = performance.now(); new ResizeObserver(size).observe(cv); document.fonts.addEventListener('loadingdone', size); kick(); }).catch(() => sec.classList.add('plain'));
new IntersectionObserver(([e]) => { on = e.isIntersecting; kick(); }).observe(cv);
if (!still) {
  sec.addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; const r = cv.getBoundingClientRect(); qx = e.clientX - r.left; qy = e.clientY - r.top; tx = qx / W * 2 - 1; ty = qy / H * 2 - 1; hotTo = 1; });
  sec.addEventListener('pointerleave', () => { tx = ty = hotTo = 0; });
  /* a press sends one ring through the wall */
  sec.addEventListener('pointerdown', e => { if (e.target.closest('a')) return; const r = cv.getBoundingClientRect(), k = Math.min(W, H * 1.6) * .62; rip = [(e.clientX - r.left) / k, (e.clientY - r.top) / k, 1]; });
}
cv.addEventListener('webglcontextlost', () => { ready = false; sec.classList.remove('lit'); });
})();
