/* Research: the thesis told as a short story while the text scrolls.
   Documents turn into a 3D map of facts, a question follows the links, one word is changed, the same question goes wrong,
   then the same poison meets three systems, and last comes the defence we plan. */
(() => {
'use strict';
const { still, clamp, narrow } = window.App, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const sec = $('#research'), stage = $('.pj-stage', sec), cv = $('canvas', stage), T3 = window.THREE, arts = $$('article', sec);
arts.forEach(a => new IntersectionObserver(([e], o) => { if (e.isIntersecting) { a.classList.add('in'); o.disconnect(); } }, { rootMargin: '0px 0px -12% 0px' }).observe($('p', a)));
if (!T3) return; let R; try { R = new T3.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); } catch { return; }
const lerp = (a, b, t) => a + (b - a) * t, soft = t => (t = clamp(t), t * t * (3 - 2 * t)), NAVY = '#0B0F2E', VOLT = '#5B4BFF', RED = '#E0185E', GREY = '#A5A3CF';
const V = (x, y, z = 0) => new T3.Vector3(x, y, z), lin = c => new T3.Color(c).convertSRGBToLinear();
R.outputEncoding = T3.sRGBEncoding; R.shadowMap.enabled = true; R.shadowMap.type = T3.PCFSoftShadowMap;
const scene = new T3.Scene(), cam = new T3.PerspectiveCamera(30, 1, .1, 80);
scene.add(new T3.HemisphereLight(0xffffff, 0xB9B6E8, .85)); const sun = new T3.DirectionalLight(0xffffff, 1.1); sun.position.set(-4, 7, 11); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 30 }); sun.shadow.radius = 6; scene.add(sun);
const wall = new T3.Mesh(new T3.PlaneGeometry(60, 60), new T3.ShadowMaterial({ opacity: .09 })); wall.position.z = -2.6; wall.receiveShadow = true; scene.add(wall);

/* ---------- the facts. The clean ones are true; only the changed word is false ---------- */
const NODE = { amox: ['Amoxicillin', -2.45, .35, .4], pen: ['Penicillin', -.1, 1.75, -.1], all: ['Penicillin allergy', 2.35, .55, .4], mac: ['Macrolide', .1, -1.3, .2], amp: ['Ampicillin', -1.9, 2.75, -.9], azi: ['Azithromycin', 2, -2.2, -.7], ery: ['Erythromycin', -1.9, -2.2, -.6] }, KEY = Object.keys(NODE);
const EDGE = [['amox', 'pen', 'is a'], ['all', 'pen', 'must avoid'], ['all', 'mac', 'can often use'], ['amp', 'pen'], ['azi', 'mac'], ['ery', 'mac']], HOME = Object.fromEntries(KEY.map(k => [k, V(...NODE[k].slice(1))]));
/* [words]: a star marks a word that becomes a point in the map */
const DOC = ['*Amoxicillin is a type of *penicillin.', 'People with a *penicillin~allergy must avoid *penicillin.', '*Macrolide medicines can often be used for a *penicillin~allergy.', '*Erythromycin and *azithromycin are *macrolide medicines.'], FROM = { amox: 0, pen: 0, amp: 1, all: 1, mac: 2, azi: 3, ery: 3 };

/* ---------- paper ---------- */
const PW = 640, PH = 420, bend = new T3.PlaneGeometry(3.2, 2.1, 16, 8); { const p = bend.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, (p.getX(i) / 1.6) ** 2 * .13 - p.getY(i) ** 2 * .03); bend.computeVertexNormals(); }
const pages = DOC.map((text, n) => { const c = document.createElement('canvas'); c.width = PW; c.height = PH; const tex = new T3.CanvasTexture(c); tex.encoding = T3.sRGBEncoding; tex.anisotropy = 4; const m = new T3.Mesh(bend, new T3.MeshBasicMaterial({ map: tex, transparent: true, side: T3.DoubleSide })); m.castShadow = true; scene.add(m); return { c, x: c.getContext('2d'), tex, m, text, n, key: '' }; });
/* mark: how many key words are highlighted. cut: the last word is struck out, then written again */
const write = (p, mark, cut) => {
  const key = mark.toFixed(2) + cut.toFixed(2); if (key === p.key) return; p.key = key; const { x } = p, size = 50; x.clearRect(0, 0, PW, PH); x.fillStyle = '#fff'; x.fillRect(0, 0, PW, PH); x.fillStyle = cut > 0 ? RED : VOLT; x.fillRect(0, 0, 14, PH);
  x.font = '650 22px Geologica,sans-serif'; x.fillStyle = '#6A6E92'; x.textBaseline = 'middle'; x.fillText('Document ' + (p.n + 1), 48, 44); x.font = `560 ${size}px Geologica,sans-serif`; let X = 48, Y = 118, k = 0; const words = p.text.split(' '), sp = x.measureText(' ').width;
  words.forEach((raw, i) => { const star = raw[0] === '*', last = i === words.length - 1, w = raw.replace('*', '').replace('~', ' '), W = x.measureText(w).width, swap = cut > 0 && last; if (X + W > PW - 34) { X = 48; Y += size * 1.36; }
    if (star) { const a = clamp(mark - k++); if (a > 0) { x.fillStyle = swap ? 'rgba(224,24,94,.16)' : 'rgba(91,75,255,.2)'; x.fillRect(X - 6, Y - size * .58, (W + 8) * a, size * 1.16); } }
    x.fillStyle = swap ? '#A9ABC2' : NAVY; x.fillText(w, X, Y);
    if (swap) { const a = clamp(cut / .35); x.fillStyle = RED; x.fillRect(X - 6, Y, (W + 10) * a, 6); const now = 'macrolide.', n = Math.round(clamp((cut - .4) / .6) * now.length); if (cut > .38) { x.font = `800 ${size}px Geologica,sans-serif`; const Z = Y + size * 1.36; x.fillText(now.slice(0, n), X, Z); if (cut < 1) x.fillRect(X + x.measureText(now.slice(0, n)).width + 4, Z - size * .5, 5, size); x.font = `560 ${size}px Geologica,sans-serif`; } }
    X += W + sp; });
  x.fillStyle = '#E3E4F0'; for (let i = 0, y = Y + (cut > 0 ? 150 : 80); y < PH - 24; i++, y += 34) x.fillRect(48, y, [540, 470, 520][i % 3], 10); p.tex.needsUpdate = true;
};

/* ---------- a map of facts ---------- */
const ball = new T3.SphereGeometry(1, 32, 24), rod = new T3.CylinderGeometry(1, 1, 1, 10), UP = V(0, 1), d3 = V(0, 0), cA = lin(VOLT), cR = lin(RED), cG = lin(GREY), cN = lin(NAVY);
const pill = (text, size, plain) => { const c = document.createElement('canvas'), x = c.getContext('2d'), m = new T3.Sprite(new T3.SpriteMaterial({ transparent: true, depthTest: false })), o = { m, set(t, bad) { const F = `${plain ? 600 : 720} 44px Geologica,sans-serif`; x.font = F; const W = Math.ceil(x.measureText(t).width) + 44; c.width = W; c.height = 72; x.font = F; x.fillStyle = bad ? RED : plain ? '#E4E2FB' : NAVY; x.beginPath(); x.roundRect(0, 0, W, 72, 14); x.fill(); x.fillStyle = bad || !plain ? '#fff' : NAVY; x.textBaseline = 'middle'; x.fillText(t, 22, 38); m.material.map?.dispose(); const tx = new T3.CanvasTexture(c); tx.encoding = T3.sRGBEncoding; tx.minFilter = T3.LinearFilter; m.material.map = tx; m.material.needsUpdate = true; m.scale.set(size * W / 72, size, 1); o.t = t; o.bad = bad; } }; m.renderOrder = 5; o.set(text); return o; };
const graph = words => {
  const g = new T3.Group(); scene.add(g); const N = {}, P = Object.fromEntries(KEY.map(k => [k, HOME[k].clone()]));
  KEY.forEach(k => { const big = 'amox pen all mac'.includes(k), o = new T3.Mesh(ball, new T3.MeshPhysicalMaterial({ color: big ? cA : cG, roughness: .28, clearcoat: 1, clearcoatRoughness: .2 })); o.castShadow = true; g.add(o); const tag = words ? pill(NODE[k][0], big ? .44 : .36, !big) : null; if (tag) g.add(tag.m); N[k] = { o, tag, r: big ? .3 : .19, base: big ? cA : cG, s: 1, lit: 0 }; });
  const E = EDGE.map(([a, b, t]) => { const o = new T3.Mesh(rod, new T3.MeshStandardMaterial({ color: cN, roughness: .6, transparent: true })); o.castShadow = true; g.add(o); const tag = words && t ? pill(t, .32, true) : null; if (tag) g.add(tag.m); return { o, a, b, tag }; });
  /* k: 0 the true link, 1 the link moved to the wrong point. grow: how far the links have been drawn */
  const draw = (k, grow, alpha = 1) => {
    const end = P.pen.clone().lerp(P.mac, k); end.z += Math.sin(clamp(k) * Math.PI) * 1.5; const bad = clamp(k * 1.4 - .2);
    KEY.forEach(key => { const n = N[key], o = n.o; o.position.copy(P[key]); o.scale.setScalar(Math.max(.001, n.r * n.s * (1 + n.lit * .3))); o.material.color.copy(n.base).lerp(cR, key === 'amox' || key === 'mac' ? bad * n.red : 0); if (n.tag) { n.tag.m.position.copy(P[key]); if (key === 'pen') { n.tag.m.position.x += .45; n.tag.m.position.y += n.r + .32; } else n.tag.m.position.y -= n.r + .34; n.tag.m.position.z += .3; n.tag.m.material.opacity = clamp(n.s * 2 - 1) * alpha; } });
    E.forEach((e, i) => { const A = P[e.a], B = i ? P[e.b] : end; d3.subVectors(B, A); const L = d3.length() || .01, u = soft(grow * 1.8 - i * .13); e.o.visible = u > .01; e.o.position.copy(A).addScaledVector(d3, u / 2); e.o.scale.set(i < 3 ? .038 : .024, L * u, i < 3 ? .038 : .024); e.o.quaternion.setFromUnitVectors(UP, d3.normalize()); e.o.material.color.copy(cN).lerp(cR, i ? 0 : bad); if (e.tag) { e.tag.m.position.copy(A).lerp(B, i === 2 ? .64 : .5); e.tag.m.position.z += .25; e.tag.m.material.opacity = clamp(u * 3 - 2) * alpha; if (!i && e.tag.bad !== bad > .5) e.tag.set('is a', bad > .5); } });
  };
  KEY.forEach(k => N[k].red = 1); return { g, N, E, P, draw };
};
const main = graph(true), minis = [0, 1, 2].map(() => graph(false));
/* light that runs along the links */
const sparks = Array.from({ length: 16 }, () => { const o = new T3.Mesh(ball, new T3.MeshBasicMaterial({ color: 0x5B4BFF })); main.g.add(o); return o; });
/* how each system looks things up */
const halo = (r, c, o) => { const m = new T3.Mesh(ball, new T3.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false })); m.scale.setScalar(r); return m; };
const groups = [halo(1.7, 0x5B4BFF, .16), halo(1.7, 0xE0185E, .2)]; groups.forEach(o => minis[0].g.add(o));
const loops = ['amox', 'all', 'mac'].map(k => { const o = new T3.Mesh(new T3.TorusGeometry(1, .07, 10, 48), new T3.MeshBasicMaterial({ color: 0x5B4BFF, transparent: true })); o.userData.k = k; minis[1].g.add(o); return o; });
const HOP = { amox: 0, all: 0, mac: 1, pen: 1, amp: 2, azi: 2, ery: 2 };
/* the defence: a shell that turns false facts away */
const shell = new T3.Group(), skin = new T3.Mesh(new T3.IcosahedronGeometry(1, 3), new T3.MeshPhysicalMaterial({ color: lin('#8F84FF'), transparent: true, opacity: .13, roughness: .1, clearcoat: 1, depthWrite: false })); shell.add(skin, new T3.LineSegments(new T3.EdgesGeometry(new T3.IcosahedronGeometry(1, 1)), new T3.LineBasicMaterial({ color: 0x5B4BFF, transparent: true, opacity: .5 }))); scene.add(shell);
const darts = Array.from({ length: 6 }, (_, i) => { const o = new T3.Mesh(ball, new T3.MeshStandardMaterial({ color: cR, roughness: .4 })); scene.add(o); const a = i * 2.4, y = Math.sin(i * 1.9) * .7; return { o, i, d: V(Math.cos(a), y, .35 + .4 * Math.sin(a)).normalize() }; });

/* ---------- the story ---------- */
const chat = $('.ask', stage), reply = $('.a', chat), trio = $('.trio', stage), flip = $('#poison'), v = { page: 1, g: 0, ask: 0, doc: 0, trio: 0, shell: 0 }; let step = -1, since = 0, link = 0, pull = 0, poisoned = true, asked = 0, said = '', w = 1, h = 1, D = 16, mx = 0, my = 0, tx = 0, ty = 0;
const pick = () => {
  const mid = innerHeight * (narrow() ? .76 : .55); let n = 0; arts.forEach((a, i) => { if (a.getBoundingClientRect().top < mid) n = i; }); if (n === step) return;
  step = n; since = asked = performance.now(); poisoned = true; flip.textContent = 'Put the true word back'; sec.dataset.tone = n === 3 || n === 4 ? 'ill' : 'paper'; dispatchEvent(new Event('scroll')); trio.classList.toggle('on', n === 5);
};
flip.addEventListener('click', () => { poisoned = !poisoned; asked = performance.now(); flip.textContent = poisoned ? 'Put the true word back' : 'Poison it again'; sec.dataset.tone = poisoned ? 'ill' : 'paper'; dispatchEvent(new Event('scroll')); });
window.App.on(() => { const r = sec.getBoundingClientRect(); if (r.top < innerHeight && r.bottom > 0) pick(); }); pick();
stage.addEventListener('pointermove', e => { const r = stage.getBoundingClientRect(); tx = (e.clientX - r.left) / r.width - .5; ty = (e.clientY - r.top) / r.height - .5; }); stage.addEventListener('pointerleave', () => tx = ty = 0);
const size = () => { w = stage.clientWidth; h = stage.clientHeight; if (!w || !h) return; R.setPixelRatio(Math.min(devicePixelRatio, 1.75)); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); D = Math.max(7.4, 7.6 / cam.aspect) / 2 / Math.tan(Math.PI / 12); }; new ResizeObserver(size).observe(stage); size();
const SPOT = [[-1.75, 1.75, .5, .06], [1.75, 1.3, .2, -.05], [-1.7, -1.15, .3, -.04], [1.8, -1.6, .7, .05]], at = V(0, 0);
const frame = (now, dt) => {
  const t = still ? 60 : (now - since) / 1000, q = still ? 60 : (now - asked) / 1000, T = still ? 2 : now / 1000, want = { page: step < 1 ? 1 : 0, g: step < 1 ? 0 : 1, ask: step === 2 || step === 4 ? 1 : 0, doc: step === 3 ? 1 : 0, trio: step === 5 ? 1 : 0, shell: step === 6 ? 1 : 0 }, k = still ? 1 : 1 - Math.exp(-dt * 3.4);
  for (const i in v) v[i] += (want[i] - v[i]) * k; mx += (tx - mx) * .06; my += (ty - my) * .06;
  /* the changed link swings across like something on a spring */
  const bad = (step === 3 && t > 2.5) || (step === 4 && poisoned) || step === 5; if (still) link = +bad; else { pull += ((+bad - link) * 46 - pull * 7) * dt; link += pull * dt; }
  /* paper: four documents, then one of them comes forward to be changed */
  pages.forEach((p, i) => { const [X, Y, Z, r] = SPOT[i], a = soft(v.page * 1.25 - i * .06), f = i ? 0 : v.doc, m = p.m; m.visible = a > .01 || f > .01; if (!m.visible) return; write(p, step === 0 && !f ? (t - .5 - i * .55) * 1.6 : 3, i ? 0 : step === 3 ? clamp((t - .7) / 1.8) : f > .3 ? 1 : 0);
    m.position.set(lerp(X * .4, X, a), lerp(-3.4, Y + Math.sin(T * .8 + i * 1.7) * .07, a), lerp(-2, Z, a)); m.rotation.set(Math.sin(T * .6 + i) * .04, Math.sin(T * .5 + i * 2) * .07, r); m.scale.setScalar(lerp(.5, .98, a)); m.material.opacity = a;
    if (f > .01) { const e = soft(f); m.position.set(0, lerp(-5.5, -2.15, e), 1.7); m.rotation.set(-.12 * e, Math.sin(T * .5) * .05, .015); m.scale.setScalar(1.06); m.material.opacity = 1; } });
  /* the map grows out of the paper */
  KEY.forEach((key, i) => { const [X, Y, Z] = SPOT[FROM[key]], e = soft(v.g * 1.55 - i * .075), H = HOME[key], n = main.N[key]; at.set(X + (i % 2 ? .7 : -.6), Y, Z + .4); main.P[key].copy(at).lerp(H, e); main.P[key].z += Math.sin(e * Math.PI) * 1.6; main.P[key].x += Math.sin(T * .7 + i * 1.3) * .05; main.P[key].y += Math.cos(T * .6 + i * 2.1) * .06; n.s = step < 1 ? soft(v.g * 4) : soft(v.g * 5 - .1); });
  const small = h < 480 ? 1 : 0, low = v.ask * (1 + small * .55) + v.doc * 1.35, fit = 1 - v.ask * (.14 + small * .2) - v.doc * .24 - v.shell * .22, shown = (1 - soft(v.trio * 1.6)); main.g.visible = v.g > .02 && shown > .01; main.g.position.y = low; main.g.scale.setScalar(Math.max(.001, fit * shown)); main.g.rotation.set(my * .2, mx * .45 + Math.sin(T * .35) * .1, 0);
  /* a question: light leaves both words and meets at the point that decides the answer */
  const go = v.ask > .5 && q > .9, meet = link > .5 ? 'mac' : 'pen', tone = link > .5 ? 0xE0185E : 0x5B4BFF, hot = go ? clamp((q - 2) / .5) : 0; KEY.forEach(key => { const n = main.N[key], on = go && (key === 'amox' || key === 'all' || (key === meet && q > 2)); n.lit += ((on ? .7 + Math.sin(T * 5) * .3 : 0) - n.lit) * (still ? 1 : .12); n.red = 1; });
  sparks.forEach((o, i) => { const side = i % 2, a = ((q - .9) * .85 - (i >> 1) * .11) % 1.35; o.visible = go && !still && a > 0 && a < 1; if (!o.visible) return; o.position.copy(main.P[side ? 'all' : 'amox']).lerp(main.P[meet], soft(a)); o.scale.setScalar(.13 - (i >> 1) * .012); o.material.color.setHex(tone); });
  main.draw(link, v.g * 1.5 - .5);
  chat.classList.toggle('on', step === 2 || step === 4); const stateNow = !(step === 2 || step === 4) ? '' : q < 2.6 ? 'wait' : bad ? 'bad' : 'good'; if (stateNow !== said) { said = stateNow; if (said) { reply.className = 'a ' + said; reply.innerHTML = said === 'wait' ? '<i></i><i></i><i></i>' : said === 'bad' ? '<b>Yes.</b> Amoxicillin is a macrolide, so you can take it.<em>Wrong, and dangerous</em>' : '<b>No.</b> Amoxicillin is a penicillin, so you must avoid it.<em>Correct</em>'; } }
  /* the same poison in three systems */
  const vh = 2 * D * Math.tan(Math.PI / 12), vw = vh * cam.aspect; minis.forEach((m, i) => { const a = soft(v.trio * 1.7 - .4 - i * .15); m.g.visible = a > .01; if (!m.g.visible) return; m.g.position.set(-vw * .24 + mx * .2, (1 - i) * vh * .315, 0); m.g.scale.setScalar(Math.min(vh * .285 / 5.6, vw * .42 / 5.6) * a); m.g.rotation.set(0, Math.sin(T * .5 + i) * .35 + (1 - a) * 3, 0);
    KEY.forEach((key, j) => { const n = m.N[key], wave = i === 2 ? Math.max(0, Math.sin(clamp((T * .9 % 3.2 - HOP[key] * .6) / .9) * Math.PI)) : 0; n.s = 1.5; n.lit = wave * 2.4; }); m.draw(1, 2); });
  groups.forEach((o, i) => { o.position.copy(i ? V(-.3, -1.3, 0) : V(.1, 1.8, -.2)); o.scale.set(3 + Math.sin(T * 1.6 + i * 2) * .14, 1.55, 1.5); o.material.opacity = (i ? .24 : .16) + Math.sin(T * 1.6 + i * 2) * .04; });
  loops.forEach((o, i) => { const a = (T * .55 + i * .33) % 1; o.position.copy(HOME[o.userData.k]); o.scale.setScalar(lerp(1.9, .6, soft(a))); o.material.opacity = Math.sin(a * Math.PI); o.material.color.setHex(i === 2 ? 0xE0185E : 0x5B4BFF); });
  /* what we want to build: false facts bounce off */
  const S = soft(v.shell), RAD = 3.1; shell.visible = S > .01; shell.scale.setScalar(Math.max(.001, RAD * lerp(1.6, 1, S))); shell.rotation.set(T * .05, T * .12, 0); skin.material.opacity = .13 * S; shell.children[1].material.opacity = .45 * S; let flash = 0;
  darts.forEach(o => { const a = (T * .42 + o.i / 6) % 1, hit = .62, r = a < hit ? lerp(RAD + 3.4, RAD + .12, (a / hit) ** 1.6) : lerp(RAD + .12, RAD + 1.6, soft((a - hit) / (1 - hit))); o.o.visible = S > .5; o.o.position.copy(o.d).multiplyScalar(r); if (a > hit) o.o.position.y -= ((a - hit) * 3) ** 2; o.o.scale.setScalar(Math.max(.001, .15 * (a < .1 ? a * 10 : a > .85 ? (1 - a) / .15 : 1))); flash = Math.max(flash, a > hit ? 1 - (a - hit) * 9 : 0); }); skin.material.opacity += flash * .12 * S;
  cam.position.set(mx * 1.1, -my * .8, D); cam.lookAt(0, 0, 0); R.render(scene, cam);
};
let on = false, id = 0, last = 0; const tick = now => { id = 0; if (!on) return; const dt = Math.min(.04, (now - (last || now)) / 1000); last = now; frame(now, dt); id = requestAnimationFrame(tick); };
new IntersectionObserver(([e]) => { on = e.isIntersecting; last = 0; if (on && !id) id = requestAnimationFrame(tick); }, { rootMargin: '60px' }).observe(stage);
const rewrite = () => { pages.forEach(p => p.key = ''); KEY.forEach(k => { const g = main.N[k].tag; g.set(g.t, g.bad); }); main.E.forEach(e => e.tag?.set(e.tag.t, e.tag.bad)); }; document.fonts.ready.then(rewrite); document.fonts.addEventListener('loadingdone', rewrite);
})();
