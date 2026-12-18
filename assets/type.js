/* The page around the 3D scene: titles that sharpen out of blocks, text that loads like a skeleton,
   a background that changes tile by tile, a progress row and a cursor that locks on to controls. */
(() => {
'use strict';
const $$ = (s, r = document) => [...r.querySelectorAll(s)], still = matchMedia('(prefers-reduced-motion: reduce)').matches, mouse = matchMedia('(hover:hover) and (pointer:fine)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), el = (t, c) => { const n = document.createElement(t); n.className = c; return n; };

/* ---------- titles ---------- */
/* wait for the font, but never longer than a moment: a slow font must not hide a title */
const fontSoon = Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 900))]);
const CELL = 32, STEP = [1, 4, 8, 16, 32], CORAL = '#FF5A43', titles = [];
class Title {
  constructor(h){ this.h = h; this.cv = el('canvas', 'mosaic'); this.cv.setAttribute('aria-hidden', 'true'); this.on = false; this.live = 0; this.p = null; titles.push(this); }
  /* copy the laid out letters into a picture, then make coarser and coarser versions of it */
  /* a section that is still turning would give wrong letter positions, so measure it flat */
  build(){ const t = [this.h.closest('section'), this.h.closest('.roll')].filter(n => n?.style.transform), old = t.map(n => n.style.transform); t.forEach(n => n.style.transform = 'none'); const ok = this.make(); t.forEach((n, i) => n.style.transform = old[i]); return ok; }
  make(){
    const h = this.h, d = Math.min(devicePixelRatio, 2), b = h.getBoundingClientRect(), cs = getComputedStyle(h), ink = getComputedStyle(h.parentElement).color, pad = CELL; this.cv.remove(); if (!b.width) return false;
    const w = this.w = Math.ceil((b.width + pad * 2) / CELL) * CELL, t = this.t = Math.ceil((b.height + pad * 2) / CELL) * CELL, full = document.createElement('canvas'); full.width = w * d; full.height = t * d;
    const x = full.getContext('2d'); x.scale(d, d); x.font = `${cs.fontWeight} ${cs.fontSize} Geologica, sans-serif`; x.fillStyle = ink; const up = x.measureText('H').fontBoundingBoxAscent, r = document.createRange(), walk = document.createTreeWalker(h, NodeFilter.SHOW_TEXT);
    for (let n; (n = walk.nextNode());) for (let i = 0; i < n.length; i++) { if (!n.data[i].trim()) continue; r.setStart(n, i); r.setEnd(n, i + 1); const q = r.getBoundingClientRect(); x.fillText(n.data[i], q.left - b.left + pad, q.top - b.top + pad + up); }
    this.lv = STEP.map((s, k) => { if (!k) return full; const c = document.createElement('canvas'); c.width = w / s; c.height = t / s; const y = c.getContext('2d', { willReadFrequently: true }); y.imageSmoothingQuality = 'high'; y.drawImage(full, 0, 0, c.width, c.height); const im = y.getImageData(0, 0, c.width, c.height); for (let i = 3; i < im.data.length; i += 4) im.data[i] = im.data[i] > (k > 2 ? 80 : 110) ? 255 : 0; y.putImageData(im, 0, 0); return c; });
    this.hot = this.lv.map((c, k) => { if (k < 2) return c; const n = document.createElement('canvas'); n.width = c.width; n.height = c.height; const y = n.getContext('2d'); y.drawImage(c, 0, 0); y.globalCompositeOperation = 'source-in'; y.fillStyle = getComputedStyle(h.closest('section')).getPropertyValue('--hot').trim() || CORAL; y.fillRect(0, 0, n.width, n.height); return n; });
    Object.assign(this.cv, { width: w * d, height: t * d }); Object.assign(this.cv.style, { width: w + 'px', height: t + 'px', left: -pad + 'px', top: -pad + 'px' }); this.d = d; this.nx = w / CELL; this.ny = t / CELL; this.c = Array.from({ length: this.nx * this.ny }, () => ({ l: 4.9, r: Math.random() })); h.append(this.cv); h.classList.add('drawn'); return true;
  }
  enter(){ if (this.on || still) return; this.on = true; if (this.build()) { this.t0 = performance.now(); this.go(); } }
  redo(){ if (!this.on) return; this.h.classList.remove('drawn'); if (this.build()) { this.c.forEach(c => c.l = 0); this.t0 = -1e4; this.go(); } }
  go(){ if (!this.live) this.live = requestAnimationFrame(n => this.draw(n)); }
  draw(now){
    this.live = 0; const x = this.cv.getContext('2d'), T = now - this.t0, d = this.d; let busy = false; x.clearRect(0, 0, this.cv.width, this.cv.height); x.imageSmoothingEnabled = false;
    for (let j = 0; j < this.ny; j++) for (let i = 0; i < this.nx; i++) {
      const c = this.c[j * this.nx + i], at = (i / this.nx) * 420 + c.r * 260; let to = clamp((at + 560 - T) / 560) * 5; if (T < at) to = 5;
      if (this.p) { const g = Math.hypot((i + .5) * CELL - this.p[0], (j + .5) * CELL - this.p[1]); to = Math.max(to, clamp(1 - g / 120) * 4.6); }
      c.l += (to - c.l) * (to > c.l ? .45 : .13); if (T < 1300 || Math.abs(to - c.l) > .03) busy = true; else c.l = to;
      const k = Math.min(4, Math.floor(c.l + .25)); if (T < at && !this.p) continue; const s = STEP[k], src = (k > 1 && c.r > .62 ? this.hot : this.lv)[k], u = k ? 1 / s : d; x.drawImage(src, i * CELL * u, j * CELL * u, CELL * u, CELL * u, i * CELL * d, j * CELL * d, CELL * d, CELL * d);
    }
    if (busy || this.p) this.go();
  }
}
$$('h2').forEach(h => { const t = new Title(h); if (mouse && !still) { h.addEventListener('pointermove', e => { if (!t.c) return; const b = h.getBoundingClientRect(); t.p = [e.clientX - b.left + CELL, e.clientY - b.top + CELL]; t.go(); }); h.addEventListener('pointerleave', () => { t.p = null; t.go?.(); }); } });
let wide = innerWidth, wait = 0; addEventListener('resize', () => { if (innerWidth === wide) return; wide = innerWidth; clearTimeout(wait); wait = setTimeout(() => titles.forEach(t => t.redo()), 160); });
/* the real font came in late: draw the titles again with it */
document.fonts.addEventListener('loadingdone', () => titles.forEach(t => t.redo()));

/* ---------- text: each word is a block first, then the word ---------- */
const split = n => { let i = 0; const walk = document.createTreeWalker(n, NodeFilter.SHOW_TEXT), all = []; while (walk.nextNode()) all.push(walk.currentNode); all.forEach(t => { const f = document.createDocumentFragment(); t.data.split(/([ \n\t]+)/).forEach(w => { if (!w.trim()) return f.append(w && ' '); const s = el('span', 'w'); s.textContent = w; s.style.setProperty('--i', Math.min(i++, 34)); f.append(s); }); t.replaceWith(f); }); };
if (!still) {
  const eye = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; eye.unobserve(e.target); window.Flow.seen(e.target, () => { const t = titles.find(x => x.h === e.target); if (t) fontSoon.then(() => t.enter()); else e.target.classList.add('in'); }); }), { rootMargin: '0px 0px -7% 0px', threshold: .05 });
  $$('.col .lede,.col p:not(.say):not(.hint),.did li,.rows dt,.rows dd,.steps b,.steps span,.col h3').forEach(n => { if (n.closest('form') || n.querySelector('.btn') || n.classList.contains('reach') || n.closest('.picks')) return; split(n); eye.observe(n); });
  $$('.pj-text article p').forEach(split); $$('h2').forEach(h => { h.classList.add('wait'); eye.observe(h); }); document.documentElement.classList.add('kinetic');
}

/* ---------- cursor lock ---------- */
if (mouse && !still) { const k = el('div', 'lock'); k.setAttribute('aria-hidden', 'true'); k.innerHTML = '<i></i><i></i><i></i><i></i>'; document.body.append(k); let to = null;
  const fit = () => { if (!to) return; const b = to.getBoundingClientRect(); k.style.cssText = `transform:translate(${b.left - 7}px,${b.top - 7}px);width:${b.width + 14}px;height:${b.height + 14}px;color:${getComputedStyle(to.closest('section,header') || document.body).getPropertyValue('--accent')}`; };
  addEventListener('pointerover', e => { const n = e.target.closest('a:not(.cta),button,input,textarea'); if (n === to) return; to = n; if (n) fit(); k.classList.toggle('on', !!n); }); addEventListener('scroll', () => { to = null; k.classList.remove('on'); }, { passive: true }); }
})();
