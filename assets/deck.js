/* HaorGrix projects: one folded sheet opens into four cards and keeps moving like water. On small screens each card stands up by itself. */
(() => {
'use strict';
const { still, clamp, on: onScroll } = window.App, deck = document.querySelector('.deck'); if (!deck) return;
const row = deck.querySelector('.cards'), cards = [...row.children], wide = matchMedia('(min-width:1100px) and (min-height:620px)'), ease = t => t * t * (3 - 2 * t), TAU = Math.PI * 2;
const INK = '#070A1A', PAPER = '#EEF0F8', VOLT = '#5B4BFF', CYAN = '#33F0DC', PINK = '#FF4F9E';

/* ---------- one small moving drawing per card; k is how lively it is (1 when pointed at) ---------- */
const box = (x, a, b, w, h) => { x.beginPath(); x.rect(a, b, w, h); x.fill(); };
const draw = {
  /* an answer sheet that fills itself in, row by row */
  edu(x, w, h, t){ const R = 5, C = 4, pick = [1, 3, 0, 2, 1], s = Math.min(w / 7.4, h / 6.1), ox = (w - s * 5.2) / 2, oy = (h - s * 5) / 2, cyc = t * .9 % 8;
    for (let j = 0; j < R; j++) { const y = oy + j * s + s / 2; x.fillStyle = 'rgba(7,10,26,.28)'; box(x, ox, y - s * .05, s * .7, s * .1); for (let i = 0; i < C; i++) { const X = ox + s * (1.5 + i), k = i === pick[j] ? ease(clamp((cyc - j * .9) / .5)) * (1 - ease(clamp((cyc - 7.2) / .7))) : 0; x.strokeStyle = INK; x.lineWidth = Math.max(1.5, s * .05); x.beginPath(); x.arc(X, y, s * .3, 0, TAU); x.stroke(); if (k > 0) { x.fillStyle = VOLT; x.beginPath(); x.arc(X, y, s * .3 * k * (1 + .25 * Math.sin(k * Math.PI)), 0, TAU); x.fill(); } } } },
  /* a low sun over open water */
  haor(x, w, h, t){ x.fillStyle = VOLT; x.beginPath(); x.arc(w * .5, h * .5 + Math.sin(t * .5) * 4, h * .27, 0, TAU); x.fill(); const n = 6; for (let i = 0; i < n; i++) { const y = h * (.5 + i * .095); x.beginPath(); x.moveTo(0, h); for (let X = 0; X <= w + 6; X += 6) x.lineTo(X, y + Math.sin(X / w * (5 + i * .7) + t * (.9 - i * .07) + i * 1.3) * h * (.018 + i * .006)); x.lineTo(w, h); x.closePath(); x.fillStyle = i % 2 ? CYAN : INK; x.fill(); } },
  /* tasks hop from one column to the next */
  flow(x, w, h, t){ const cw = Math.min(w * .26, h * .36), gap = cw * .22, ox = (w - cw * 3 - gap * 2) / 2, bh = h * .13, top = h * .16, N = 6, sp = t * .55; x.fillStyle = 'rgba(255,255,255,.16)'; for (let c = 0; c < 3; c++) box(x, ox + c * (cw + gap), top - h * .05, cw, h * .78);
    for (let i = 0; i < N; i++) { const a = (sp + i * 3 / N) % 3, c = Math.floor(a), f = a - c, m = ease(clamp((f - .55) / .45)), from = ox + c * (cw + gap), to = c === 2 ? from : ox + (c + 1) * (cw + gap), y = top + (i % 4) * bh * 1.32 + bh * .1, X = from + (to - from) * m + cw * .08, fade = c === 2 ? 1 - m : c === 0 ? clamp(f * 5) : 1; x.save(); x.globalAlpha = fade; x.translate(X + cw * .42, y + bh / 2 - Math.sin(m * Math.PI) * h * .1); x.rotate(Math.sin(m * Math.PI) * .16); x.fillStyle = i % 3 === 0 ? CYAN : i % 3 === 1 ? '#fff' : PINK; box(x, -cw * .42, -bh / 2, cw * .84, bh); x.fillStyle = 'rgba(7,10,26,.6)'; box(x, -cw * .34, -bh * .1, cw * .45, bh * .2); x.restore(); } },
  /* a rough picture turns sharp behind a moving line */
  forge(x, w, h, t, c){ const S = 14, key = w + 'x' + h; if (c.key !== key) { c.key = key; const p = c.pic = document.createElement('canvas'); p.width = w; p.height = h; const q = p.getContext('2d'); q.fillStyle = '#FFD3E6'; q.fillRect(0, 0, w, h); q.fillStyle = '#fff'; q.beginPath(); q.arc(w * .7, h * .32, h * .15, 0, TAU); q.fill(); [['#8C7BFF', .62, .3, .9], ['#5B4BFF', .74, .2, 2.4], ['#0B1036', .86, .13, 4.1]].forEach(([f, y, a, s]) => { q.fillStyle = f; q.beginPath(); q.moveTo(0, h); for (let X = 0; X <= w; X += 4) q.lineTo(X, h * y + Math.sin(X / w * 7 + s) * h * a * .5 + Math.sin(X / w * 17 + s) * h * .02); q.lineTo(w, h); q.fill(); }); const sm = c.sm = document.createElement('canvas'); sm.width = Math.ceil(w / S); sm.height = Math.ceil(h / S); sm.getContext('2d').drawImage(p, 0, 0, sm.width, sm.height); }
    const e = w * (.5 + .42 * Math.sin(t * .6)); x.imageSmoothingEnabled = false; x.drawImage(c.sm, 0, 0, c.sm.width * S, c.sm.height * S); x.save(); x.beginPath(); x.rect(0, 0, e, h); x.clip(); x.drawImage(c.pic, 0, 0); x.restore(); x.fillStyle = '#fff'; box(x, e - 1.5, 0, 3, h); x.beginPath(); x.arc(e, h / 2, 9, 0, TAU); x.fill(); }
};
const art = cards.map((li, i) => { const cv = li.querySelector('canvas'); return { li, cv, x: cv.getContext('2d'), kind: cv.dataset.art, w: 0, h: 0, t: i * 1.7 + 3, hot: 0, to: 0 }; });
const size = () => { art.forEach(a => { const w = a.cv.clientWidth, h = a.cv.clientHeight, d = Math.min(devicePixelRatio, 2); if (!w || (w === a.w && h === a.h && d === a.d)) return; Object.assign(a, { w, h, d }); a.cv.width = w * d; a.cv.height = h * d; a.x.setTransform(d, 0, 0, d, 0, 0); }); };
const paint = a => { if (!a.w) return; a.x.clearRect(0, 0, a.w, a.h); draw[a.kind](a.x, a.w, a.h, a.t, a); };
if (still) { new ResizeObserver(() => { size(); art.forEach(paint); }).observe(row); return; }

art.forEach(a => { a.li.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') a.to = 1; }); a.li.addEventListener('pointerleave', () => a.to = 0); a.li.addEventListener('focusin', () => a.to = 1); a.li.addEventListener('focusout', () => a.to = 0); });

/* ---------- the fold: each card is hinged to the one before it, so the sheet never tears ---------- */
let goal = 0, open = 0, on = false, id = 0, last = 0, fold = false;
const read = () => { const r = deck.getBoundingClientRect(); goal = clamp((innerHeight * .55 - r.top) / Math.max(1, r.height - innerHeight * .75)); };
const mode = () => { fold = wide.matches; deck.classList.toggle('fold', fold); deck.classList.toggle('rise', !fold); art.forEach(a => { a.li.style.transform = ''; a.up = undefined; }); size(); read(); };
const tick = now => { id = 0; if (!on) return; const dt = Math.min(.05, (now - (last || now)) / 1000), s = now / 1000; last = now; open += (goal - open) * (1 - Math.exp(-dt * 7)); const anyHot = Math.max(...art.map(a => a.hot));
  art.forEach(a => { a.hot += (a.to - a.hot) * (1 - Math.exp(-dt * 8)); a.t += dt * (1 + a.hot * 1.2); });
  if (fold) { const w = cards[0].offsetWidth, rad = Math.PI / 180, k = ease(clamp(open / .8)), calm = k * k; let X = 0, Z = 0; const pos = art.map((a, i) => { const dir = i % 2 ? -1 : 1, swell = Math.sin(s * .8 - i * 1.1) * 5 * calm, ang = dir * (87 * (1 - k) + 13 * k) * (1 - a.hot * .85) + swell * (1 - a.hot), p = { X, Z, ang }; X += w * Math.cos(ang * rad); Z -= w * Math.sin(ang * rad); return p; });
    const mid = X / 2, full = row.clientWidth / 2; pos.forEach((p, i) => { const a = art[i], y = Math.sin(s * .8 - i * 1.1 + .6) * 9 * calm + (1 - k) * 60, shade = Math.max(0, Math.abs(Math.sin(p.ang * rad)) - .2) * (i % 2 ? .8 : .5) + Math.max(0, p.ang) * .003 * calm; a.li.style.transform = `translate3d(${(full + p.X - mid).toFixed(2)}px,${y.toFixed(2)}px,${(p.Z + a.hot * 46 - (1 - k) * 160).toFixed(2)}px) rotateY(${p.ang.toFixed(3)}deg)`; a.li.style.setProperty('--shade', shade.toFixed(3)); });
    row.style.transform = `rotateX(${((1 - k) * 24).toFixed(2)}deg) rotateZ(${((1 - k) * -9).toFixed(2)}deg)`; }
  else { row.style.transform = ''; art.forEach((a, i) => { const top = a.li.offsetTop + row.getBoundingClientRect().top, g = ease(clamp((innerHeight * 1.02 - top) / (innerHeight * .5))); a.up = a.up === undefined ? g : a.up + (g - a.up) * (1 - Math.exp(-dt * 9)); const q = 1 - a.up; a.li.style.transform = `perspective(1100px) translate3d(0,${(q * 70 + Math.sin(s * .8 - i) * 3 * a.up).toFixed(2)}px,0) rotateX(${(q * -72).toFixed(2)}deg) rotateZ(${(Math.sin(s * .7 - i * 1.3) * .5 * a.up).toFixed(3)}deg)`; a.li.style.setProperty('--shade', (q * .8).toFixed(3)); }); }
  const vh = innerHeight; art.forEach(a => { const r = a.cv.getBoundingClientRect(); if (r.bottom > 0 && r.top < vh) paint(a); }); id = requestAnimationFrame(tick); };
mode(); wide.addEventListener('change', mode); new ResizeObserver(() => { size(); read(); }).observe(row); onScroll(read);
new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on && !id) { last = 0; read(); id = requestAnimationFrame(tick); } }, { rootMargin: '100px' }).observe(deck);
})();
