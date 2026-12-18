/* HaorGrix opening: the company website breaks into tiles, and the same tiles turn over and build my team photo. Scrolling drives it both ways. */
(() => {
'use strict';
const App = window.App, { still, clamp } = App, wrap = document.querySelector('.hg'); if (!window.THREE || !wrap || still) return;
const cv = wrap.querySelector('canvas'), [A, B] = wrap.querySelectorAll('article'), [ia, ib] = wrap.querySelectorAll('img'); let R; try { R = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true }); } catch { return; }
const scene = new THREE.Scene(), FOV = 34, cam = new THREE.PerspectiveCamera(FOV, 1, 10, 9000), NX = App.narrow() ? 10 : 16, NY = 10;

/* one mesh holds every tile; the shader moves each one, so it is a single draw */
const pos = [], cell = [], rnd = []; for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const r = [Math.random(), Math.random(), Math.random()]; for (const [x, y] of [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, -.5], [.5, .5], [-.5, .5]]) { pos.push(x, y, 0); cell.push((i + .5) / NX, (j + .5) / NY); rnd.push(...r); } }
const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('cell', new THREE.Float32BufferAttribute(cell, 2)); geo.setAttribute('rnd', new THREE.Float32BufferAttribute(rnd, 3));
const U = { a: { value: null }, b: { value: null }, ra: { value: new THREE.Vector4() }, rb: { value: new THREE.Vector4() }, p: { value: 0 }, grid: { value: new THREE.Vector2(NX, NY) }, mouse: { value: new THREE.Vector3(0, 0, 0) }, tilt: { value: new THREE.Vector2() }, far: { value: 1 } };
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
  fragmentShader: `uniform sampler2D a, b; varying vec2 ua, ub; varying float lit, fly;
  void main(){ vec3 c = gl_FrontFacing ? texture2D(a, ua).rgb : texture2D(b, ub).rgb; c *= mix(1., .35 + .75 * lit, min(1., fly * 1.6)); c += vec3(.2, .94, .86) * pow(1. - lit, 2.) * fly * .55; gl_FragColor = vec4(c, 1.); }` });
const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; scene.add(mesh);

const tex = src => { const t = new THREE.Texture(src); t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; return t; };
/* the website gets a plain browser bar with its address */
const framed = im => { const c = document.createElement('canvas'), W = im.naturalWidth, H = im.naturalHeight, bar = 56; c.width = W; c.height = H + bar; const x = c.getContext('2d'); x.fillStyle = '#E8EBFF'; x.fillRect(0, 0, W, bar); x.fillStyle = '#0B1036'; x.font = '600 25px Geologica,system-ui,sans-serif'; x.textBaseline = 'middle'; x.fillText('haorgrix.com', 64, bar / 2 + 1); x.fillStyle = '#33F0DC'; x.beginPath(); x.arc(36, bar / 2, 9, 0, 7); x.fill(); x.drawImage(im, 0, bar); return c; };

let W = 0, H = 0, p = 0, goal = 0, ready = false, on = false, id = 0, tx = 0, ty = 0, hover = 0, hoverTo = 0, splash = false;
const slot = (im, ratio) => { const o = cv.getBoundingClientRect(), r = im.parentElement.getBoundingClientRect(), w = Math.min(r.width, r.height * ratio), h = w / ratio; return [r.left - o.left + r.width / 2 - W / 2, H / 2 - (r.top - o.top + r.height / 2), w, h]; };
const size = () => { if (!ready || !cv.clientWidth) return; W = cv.clientWidth; H = cv.clientHeight; R.setPixelRatio(Math.min(devicePixelRatio, App.narrow() ? 1.75 : 2)); R.setSize(W, H, false); cam.aspect = W / H; cam.position.z = H / 2 / Math.tan(FOV * Math.PI / 360); cam.updateProjectionMatrix();
  U.ra.value.set(...slot(ia, 1440 / 916)); U.rb.value.set(...slot(ib, .8)); U.far.value = Math.min(H, W) * .9; ask(); };
const read = () => { if (!ready) return; const r = wrap.getBoundingClientRect(), q = clamp(-r.top / Math.max(1, r.height - innerHeight)); goal = clamp((q - .14) / .62); ask(); };
const show = (n, k, side) => { n.style.opacity = k.toFixed(3); n.style.transform = `translate3d(0,${((1 - k) * side * 34).toFixed(1)}px,0)`; n.parentElement.toggleAttribute('inert', k < .5); };
const tick = () => { id = 0; if (!on) return; p += (goal - p) * .14; if (Math.abs(goal - p) < .0005) p = goal; hover += (hoverTo - hover) * .1; U.tilt.value.x += (tx * .13 - U.tilt.value.x) * .08; U.tilt.value.y += (ty * .09 - U.tilt.value.y) * .08;
  U.p.value = p; U.mouse.value.z = hover; show(A.lastElementChild, clamp(1 - p / .3), -1); show(B.lastElementChild, clamp((p - .66) / .28), 1);
  if (!splash && p > .5) { splash = true; App.splash?.(); } if (p < .3) splash = false;
  R.render(scene, cam); if (p !== goal || Math.abs(hover - hoverTo) > .004 || Math.abs(tx * .13 - U.tilt.value.x) > .0006 || Math.abs(ty * .09 - U.tilt.value.y) > .0006) ask(); };
const ask = () => { if (!id && on) id = requestAnimationFrame(tick); };
wrap.addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; tx = x / W * 2 - 1; ty = y / H * 2 - 1; U.mouse.value.x = x - W / 2; U.mouse.value.y = H / 2 - y; hoverTo = 1; ask(); });
wrap.addEventListener('pointerleave', () => { hoverTo = tx = ty = 0; ask(); });
/* the pictures load only when this part is close */
new IntersectionObserver(([e], o) => { if (!e.isIntersecting) return; o.disconnect(); ia.loading = ib.loading = 'eager'; Promise.all([ia.decode(), ib.decode(), Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 900))])]).then(() => {
  U.a.value = tex(framed(ia)); U.b.value = tex(ib); ready = true; wrap.classList.add('lit'); size(); read(); p = goal; R.compile(scene, cam); new ResizeObserver(size).observe(cv); App.on(read);
  new IntersectionObserver(([v]) => { on = v.isIntersecting; if (on) { size(); read(); } }, { rootMargin: '80px' }).observe(wrap); }).catch(() => {}); }, { rootMargin: '1400px' }).observe(wrap);
})();
