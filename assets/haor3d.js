/* HaorGrix opening: the company website scrolls inside a window, breaks into tiles, and the same tiles turn over into my team page, which then scrolls too. */
(() => {
'use strict';
const App = window.App, { still, clamp } = App, wrap = document.querySelector('.hg'); if (!window.THREE || !wrap || still) return;
const cv = wrap.querySelector('canvas'), [A, B] = wrap.querySelectorAll('article'), [ia, ib] = wrap.querySelectorAll('img'); let R; try { R = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true }); } catch { return; }
const scene = new THREE.Scene(), FOV = 34, cam = new THREE.PerspectiveCamera(FOV, 1, 10, 9000), NX = App.narrow() ? 10 : 16, NY = 10;

/* one mesh holds every tile; the shader moves each one, so it is a single draw */
const pos = [], cell = [], rnd = []; for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const r = [Math.random(), Math.random(), Math.random()]; for (const [x, y] of [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, -.5], [.5, .5], [-.5, .5]]) { pos.push(x, y, 0); cell.push((i + .5) / NX, (j + .5) / NY); rnd.push(...r); } }
const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('cell', new THREE.Float32BufferAttribute(cell, 2)); geo.setAttribute('rnd', new THREE.Float32BufferAttribute(rnd, 3));
const VIEW = 780;
const U = { a: { value: null }, b: { value: null }, bar: { value: null }, va: { value: new THREE.Vector2() }, vb: { value: new THREE.Vector2() }, ra: { value: new THREE.Vector4() }, rb: { value: new THREE.Vector4() }, p: { value: 0 }, grid: { value: new THREE.Vector2(NX, NY) }, mouse: { value: new THREE.Vector3(0, 0, 0) }, tilt: { value: new THREE.Vector2() }, far: { value: 1 } };
const mat = new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide, transparent: true,
  vertexShader: `attribute vec2 cell; attribute vec3 rnd; uniform vec4 ra, rb; uniform float p, far; uniform vec2 grid, tilt; uniform vec3 mouse; varying vec2 ua, ub; varying float lit, fly;
  mat3 ry(float a){ float c = cos(a), s = sin(a); return mat3(c, 0., -s, 0., 1., 0., s, 0., c); } mat3 rx(float a){ float c = cos(a), s = sin(a); return mat3(1., 0., 0., 0., c, s, 0., -s, c); } mat3 rz(float a){ float c = cos(a), s = sin(a); return mat3(c, s, 0., -s, c, 0., 0., 0., 1.); }
  void main(){
    /* the turn starts at one corner and runs across like a wave */
    float wait = length(cell - vec2(1., 1.)) / 1.42 * .8 + rnd.x * .2, t = clamp(p * 2. - wait, 0., 1.); t = t * t * (3. - 2. * t); float arc = sin(t * 3.14159);
    vec4 r = mix(ra, rb, t); vec2 c = (cell - .5) * r.zw, dir = normalize(cell - .5 + .001);
    vec3 at = vec3(c + dir * arc * far * (.12 + rnd.y * .34), arc * far * (.35 + rnd.z * .75)); at.y += arc * far * .16 * (rnd.x - .5);
    float near = mouse.z * (1. - arc) * exp(-dot(r.xy + c - mouse.xy, r.xy + c - mouse.xy) / (far * far * .022)); at.z += near * far * .085;
    float ang = t * 3.14159 + near * .22; vec3 q = vec3(position.xy * r.zw / grid * (1. + .004 * (1. - arc)), 0.);
    q = rz(arc * (rnd.y - .5) * 2.2) * rx(arc * (rnd.z - .5) * 2.6) * ry(ang) * q;
    vec3 all = ry(tilt.x) * rx(tilt.y) * (at + q);
    ua = cell + position.xy / grid; ub = cell + vec2(-position.x, position.y) / grid; lit = abs(cos(ang)); fly = arc;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(all + vec3(r.xy, 0.), 1.);
  }`,
  fragmentShader: `uniform sampler2D a, b, bar; uniform vec2 va, vb; varying vec2 ua, ub; varying float lit, fly;
  /* v.x: how much of the page fits in the window, v.y: how far it has scrolled */
  vec3 page(sampler2D s, vec2 u, vec2 v, float row){ float y = 1. - u.y, k = 0.06024; vec3 top = texture2D(bar, vec2(u.x, (clamp(u.y - 1. + k, 0., k) / k * .96 + .02 + row) * .5)).rgb, body = texture2D(s, vec2(u.x, 1. - v.y - (y - k) / (1. - k) * v.x)).rgb; return y < k ? top : body; }
  void main(){ vec3 c = gl_FrontFacing ? page(a, ua, va, 1.) : page(b, ub, vb, 0.); c *= mix(1., .35 + .75 * lit, min(1., fly * 1.6)); c += vec3(.2, .94, .86) * pow(1. - lit, 2.) * fly * .55; gl_FragColor = vec4(c, 1.); }` });
const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; scene.add(mesh);

const tex = src => { const t = new THREE.Texture(src); t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; return t; };
/* a plain browser bar for each side, with its address */
const bars = () => { const c = document.createElement('canvas'); c.width = 1280; c.height = 100; const x = c.getContext('2d'); x.fillStyle = '#E8EBFF'; x.fillRect(0, 0, 1280, 100); x.font = '600 23px Geologica,system-ui,sans-serif'; x.textBaseline = 'middle'; ['haorgrix.com', 'haorgrix.com/team'].forEach((t, i) => { const y = 25 + i * 50; x.fillStyle = '#0B1036'; x.fillText(t, 58, y + 1); x.fillStyle = '#5B4BFF'; x.beginPath(); x.arc(32, y, 8, 0, 7); x.fill(); }); return c; };

let W = 0, H = 0, Q = 0, goal = 0, ready = false, on = false, id = 0, tx = 0, ty = 0, hover = 0, hoverTo = 0, splash = false;
const slot = (im, ratio) => { const o = cv.getBoundingClientRect(), r = im.parentElement.getBoundingClientRect(), w = Math.min(r.width, r.height * ratio), h = w / ratio; return [r.left - o.left + r.width / 2 - W / 2, H / 2 - (r.top - o.top + r.height / 2), w, h]; };
const size = () => { if (!ready || !cv.clientWidth) return; W = cv.clientWidth; H = cv.clientHeight; R.setPixelRatio(Math.min(devicePixelRatio, App.narrow() ? 1.75 : 2)); R.setSize(W, H, false); cam.aspect = W / H; cam.position.z = H / 2 / Math.tan(FOV * Math.PI / 360); cam.updateProjectionMatrix();
  U.ra.value.set(...slot(ia, 1280 / 830)); U.rb.value.set(...slot(ib, 1280 / 830)); U.far.value = Math.min(H, W) * .9; ask(); };
const read = () => { if (!ready) return; const r = wrap.getBoundingClientRect(); goal = clamp(-r.top / Math.max(1, r.height - innerHeight)); ask(); };
const show = (n, k, side) => { n.style.opacity = k.toFixed(3); n.style.transform = `translate3d(0,${((1 - k) * side * 34).toFixed(1)}px,0)`; n.parentElement.toggleAttribute('inert', k < .5); };
const tick = () => { id = 0; if (!on) return; Q += (goal - Q) * .14; if (Math.abs(goal - Q) < .0002) Q = goal; const p = clamp((Q - .34) / .28);
  U.va.value.y = clamp(Q / .32) * (1 - U.va.value.x); U.vb.value.y = clamp((Q - .65) / .3) * (1 - U.vb.value.x); hover += (hoverTo - hover) * .1; U.tilt.value.x += (tx * .13 - U.tilt.value.x) * .08; U.tilt.value.y += (ty * .09 - U.tilt.value.y) * .08;
  U.p.value = p; U.mouse.value.z = hover; show(A.lastElementChild, clamp(1 - p / .3), -1); show(B.lastElementChild, clamp((p - .66) / .28), 1);
  if (!splash && p > .5) { splash = true; App.splash?.(); } if (p < .3) splash = false;
  R.render(scene, cam); if (Q !== goal || Math.abs(hover - hoverTo) > .004 || Math.abs(tx * .13 - U.tilt.value.x) > .0006 || Math.abs(ty * .09 - U.tilt.value.y) > .0006) ask(); };
const ask = () => { if (!id && on) id = requestAnimationFrame(tick); };
wrap.addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; tx = x / W * 2 - 1; ty = y / H * 2 - 1; U.mouse.value.x = x - W / 2; U.mouse.value.y = H / 2 - y; hoverTo = 1; ask(); });
wrap.addEventListener('pointerleave', () => { hoverTo = tx = ty = 0; ask(); });
/* the pictures load only when this part is close */
new IntersectionObserver(([e], o) => { if (!e.isIntersecting) return; o.disconnect(); ia.loading = ib.loading = 'eager'; Promise.all([ia.decode(), ib.decode(), Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 900))])]).then(() => {
  U.a.value = tex(ia); U.b.value = tex(ib); U.bar.value = tex(bars()); U.va.value.x = VIEW / ia.naturalHeight; U.vb.value.x = VIEW / ib.naturalHeight; ready = true; wrap.classList.add('lit'); size(); read(); Q = goal; R.compile(scene, cam); new ResizeObserver(size).observe(cv); App.on(read);
  new IntersectionObserver(([v]) => { on = v.isIntersecting; if (on) { size(); read(); } }, { rootMargin: '80px' }).observe(wrap); }).catch(() => {}); }, { rootMargin: '1400px' }).observe(wrap);
})();
