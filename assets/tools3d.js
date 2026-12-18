/* Tools: the names float on a sphere in 3D. Drag to turn it; point at a row to light that group. */
(() => {
'use strict';
const el = document.querySelector('[data-scene=tools]'), cv = el?.querySelector('canvas'), still = window.App.still;
if (!cv || !window.THREE) return;
let R; try { R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); } catch { el.hidden = true; return; }
const GROUPS = [['TypeScript', 'JavaScript', 'SQL', 'Dart', 'Python', 'Java', 'C', 'C++'], ['React', 'Next.js', 'Tailwind CSS', 'Express', 'REST APIs', 'Flutter'], ['PostgreSQL', 'Supabase', 'Firebase', 'Prisma'], ['Git', 'GitHub', 'Vercel']];
const COL = ['#33F0DC', '#A79EFF', '#FF4F9E', '#E8EBFF'];
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(38, 1, .1, 100), ball = new THREE.Group(); cam.position.z = 11; scene.add(ball);

/* a faint wire ball and a ring of dots give it depth */
const wire = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(2.35, 1)), new THREE.LineBasicMaterial({ color: 0x5B4BFF, transparent: true, opacity: .45 })); ball.add(wire);
const dots = new THREE.BufferGeometry(), dp = []; for (let i = 0; i < 360; i++) { const a = i / 360 * Math.PI * 2, r = 4.3 + Math.sin(i * 7.3) * .12; dp.push(Math.cos(a) * r, Math.sin(i * 3.1) * .08, Math.sin(a) * r); } dots.setAttribute('position', new THREE.Float32BufferAttribute(dp, 3));
const ring = new THREE.Points(dots, new THREE.PointsMaterial({ color: 0x33F0DC, size: .05, transparent: true, opacity: .7 })); ring.rotation.x = .38; scene.add(ring);

const label = (text, color) => { const c = document.createElement('canvas'), x = c.getContext('2d'), f = 64; x.font = `650 ${f}px Geologica,sans-serif`; const w = Math.ceil(x.measureText(text).width) + 40; c.width = w; c.height = f + 34; x.font = `650 ${f}px Geologica,sans-serif`; x.fillStyle = color; x.textBaseline = 'middle'; x.fillText(text, 20, c.height / 2 + 3);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); m.userData.ar = w / c.height; return m; };
const all = GROUPS.flatMap((g, gi) => g.map(t => ({ t, gi }))), items = [];
const build = () => { items.forEach(i => ball.remove(i.s)); items.length = 0; all.forEach(({ t, gi }, i) => { const y = 1 - (i + .5) / all.length * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996, s = label(t, COL[gi]); const home = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r).multiplyScalar(3.9); s.position.copy(home); ball.add(s); items.push({ s, gi, home }); }); };
document.fonts.ready.then(build); build(); document.fonts.addEventListener('loadingdone', () => build());

let active = -1, rotY = 0, rotX = .2, vy = still ? 0 : .9, vx = 0, drag = null, born = 0, on = false, id = 0;
document.querySelectorAll('#groups [data-g]').forEach(row => { row.addEventListener('pointerenter', () => { active = +row.dataset.g; row.classList.add('on'); }); row.addEventListener('pointerleave', () => { active = -1; row.classList.remove('on'); }); });
cv.addEventListener('pointerdown', e => { drag = [e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId); });
cv.addEventListener('pointermove', e => { if (!drag) return; vy = (e.clientX - drag[0]) * .01; vx = (e.clientY - drag[1]) * .006; drag = [e.clientX, e.clientY]; });
addEventListener('pointerup', () => drag = null);
const size = () => { const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return; R.setPixelRatio(Math.min(devicePixelRatio, 2)); R.setSize(w, h, false); cam.aspect = w / h; cam.position.z = w < h ? 15.5 : w < 640 ? 14 : 12.5; cam.updateProjectionMatrix(); };
new ResizeObserver(size).observe(cv); size();
const v = new THREE.Vector3();
const tick = t => { id = 0; if (!on) return; const age = still ? 1 : Math.min(1, (t - born) / 1600), g = 1 - (1 - age) ** 3;
  if (!drag) { vy += ((still ? 0 : .12) - vy) * .02; vx *= .92; rotX += (.2 - rotX) * .02; }
  rotY += vy * .016; rotX = Math.max(-1, Math.min(1, rotX + vx * .016)); ball.rotation.set(rotX, rotY + (1 - g) * 3, 0); ring.rotation.y = -rotY * .4;
  items.forEach(i => { i.s.position.copy(i.home).multiplyScalar(.2 + .8 * g); v.copy(i.s.position).applyMatrix4(ball.matrixWorld); const front = (v.z + 3.9) / 7.8, lit = active < 0 || active === i.gi, k = (.3 + .2 * front) * (lit && active >= 0 ? 1.25 : 1);
    i.s.material.opacity = (lit ? .25 + .75 * front : .08) * g; i.s.scale.set(k * i.s.userData.ar, k, 1); });
  R.render(scene, cam); id = requestAnimationFrame(tick); };
new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on) { if (!born) born = performance.now(); if (!id) id = requestAnimationFrame(tick); } }, { rootMargin: '60px' }).observe(el);
})();
