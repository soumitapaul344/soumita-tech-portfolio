/* On large screens each section is a scene. It stays in place while the next one arrives in its own way, so the page never just slides up. */
(() => {
'use strict';
const main = document.querySelector('main'), secs = [...main.children].filter(n => n.tagName === 'SECTION'), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mq = matchMedia('(min-width:901px) and (min-height:540px) and (orientation:landscape) and (prefers-reduced-motion:no-preference)');
const HOLD = 1.2, wait = new Map(), F = window.Flow = { on: false, cur: 0, e: 0 }; let start = [], H = [], vh = innerHeight, from = 0, dir = 1;
const io = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2, soft = t => t * t * (3 - 2 * t), outC = t => 1 - (1 - t) ** 3, pc = v => (v * 100).toFixed(2) + '%', px = v => v.toFixed(1) + 'px';
secs.forEach((s, i) => { const o = document.createElement('div'); o.className = 'scene'; s.before(o); o.append(s); s._i = i; });

/* a shape that covers the first screen of a tall section */
const poly = pts => `polygon(${pts.map(([x, y]) => px(x) + ' ' + px(y)).join(',')})`;
const tiles = (() => { let k = 7; const r = () => (k = (k * 16807) % 2147483647) / 2147483647, all = []; for (let j = 0; j < 7; j++) for (let i = 0; i < 12; i++) all.push([i, j, Math.hypot((i - 5.5) / 6, (j - 3) / 3.5) * .55 + r() * .45]); const m = Math.max(...all.map(a => a[2])); return all.map(a => [a[0], a[1], a[2] / m]); })();
const top1 = r => `inset(0 0 calc(100% - ${px(vh)}) 0 round ${px(r || 0)})`, last = r => `inset(calc(100% - ${px(vh)}) 0 0 0 round ${px(r || 0)})`;
/* for each section: how it comes in, and what the one before it does */
const MOVES = {
  /* a lit screen flies in from the wall */
  skintheory: { in: (e, w) => { const k = outC(e), q = 1 - k; return [`perspective(1500px) translate3d(${px(-w * .2 * q)},${px(vh * .24 * q)},${px(-5200 * q * q - 900 * q)}) rotateY(${38 * q}deg) rotateX(${-20 * q}deg) rotateZ(${9 * q}deg)`, top1(24 * Math.min(1, q * 6))]; }, out: () => ['none', ''] },
  /* the haor rises and fills the screen */
  haorgrix: { in: (e, w) => { const k = soft(e), n = 36, a = Math.sin(Math.PI * e) * vh * .075, y = vh * (1.12 - 1.3 * k), p = [[0, vh + 2], [0, 0]]; p.pop(); for (let i = 0; i <= n; i++) { const x = i / n; p.push([x * w, Math.max(0, y + a * (Math.sin(x * 9 + e * 11) * .65 + Math.sin(x * 21 - e * 15) * .25))]); } p.push([w, vh + 2]); return ['none', e >= 1 ? top1() : poly(p)]; }, out: e => { const k = soft(e); return [`perspective(1500px) translate3d(0,${px(vh * .22 * k)},${px(-260 * k)}) rotateX(${-16 * k}deg) rotateZ(${-5 * k}deg)`, last(20 * Math.min(1, e * 8))]; } },
  /* the page turns */
  research: { over: true, in: e => { const q = 1 - soft(e); return [`perspective(1800px) translate3d(${px(60 * q)},0,${px(-180 * q)})`, top1()]; }, out: e => [`perspective(2600px) rotateY(${-96 * io(e)}deg)`, last(), '0%'] },
  /* code lanes run in from both ends */
  projects: { in: (e, w) => { const n = 8, p = [[0, 0]]; for (let i = 0; i < n; i++) { const a = i * w / n, b = (i + 1) * w / n + .6, k = io(clamp(e * 1.75 - ((i * 5) % n) / n * .75)) * vh; if (i % 2) p.push([a, 0], [a, k], [b, k], [b, 0]); else p.push([a, 0], [a, vh], [a, vh - k], [b, vh - k], [b, vh], [a, vh], [a, 0], [b, 0]); } return ['none', poly(p)]; }, out: e => [`perspective(1500px) translateZ(${px(-420 * soft(e))})`, last(18 * Math.min(1, e * 8))] },
  /* the room turns to the next wall */
  academics: { in: (e, w) => { const a = 90 * (1 - io(e)); return [`perspective(${px(w * 1.15)}) translateZ(${px(-w / 2 - Math.sin(Math.PI * e) * w * .22)}) rotateY(${a}deg) translateZ(${px(w / 2)})`, top1()]; }, out: (e, w) => { const a = -90 * io(e); return [`perspective(${px(w * 1.15)}) translateZ(${px(-w / 2 - Math.sin(Math.PI * e) * w * .22)}) rotateY(${a}deg) translateZ(${px(w / 2)})`, last()]; } },
  /* blocks, from the middle outwards */
  tools: { in: (e, w) => { const cw = w / 12, ch = vh / 7, p = [[0, 0]]; tiles.forEach(([i, j, d]) => { const k = io(clamp(e * 1.9 - d * .9)) * .503; if (k < .004) return; const x = (i + .5) * cw, y = (j + .5) * ch, a = cw * k, b = ch * k; p.push([0, 0], [x - a, y - b], [x + a, y - b], [x + a, y + b], [x - a, y + b], [x - a, y - b], [0, 0]); }); return ['none', poly(p)]; }, out: () => ['none', ''] },
  /* fly through the tools to the last page */
  contact: { over: true, in: e => { const q = 1 - outC(e); return [`perspective(1200px) translateZ(${px(-900 * q)}) rotateZ(${-6 * q}deg)`, top1(40 * Math.min(1, q * 4))]; }, out: e => [`perspective(1200px) translateZ(${px(1080 * io(e))}) rotateZ(${10 * soft(e)}deg)`, last(), '50%', clamp(1.5 - e * 2)] }
};
const paint = (s, [tf, clip, ox = '50%', op = 1], oy) => { const c = s.style; c.transform = tf === 'none' ? '' : tf; c.clipPath = clip; c.transformOrigin = `${ox} ${oy}`; c.opacity = op; c.willChange = tf === 'none' ? '' : 'transform'; };
const rest = (s, way) => { if (s._way === way) return; s._way = way; const c = s.style; c.opacity = c.willChange = ''; c.transform = way === 'gone' ? 'translate3d(-300vw,0,0)' : ''; c.clipPath = way === 'next' ? 'inset(0 0 100% 0)' : ''; s.parentNode.style.zIndex = ''; };
/* called on every scroll frame, before anything else reads a position */
F.frame = () => {
  if (!F.on) return; const y = scrollY, w = document.documentElement.clientWidth; let c = 0; start.forEach((a, i) => { if (y >= a - 1) c = i; }); const e = c ? clamp((y - start[c]) / vh) : 1; F.cur = c; F.e = e;
  secs.forEach((s, i) => { s._e = i < c ? 1 : i > c ? 0 : e; s._out = i === c - 1 ? e : i < c ? 1 : 0; if (i > c || (i === c && c && e <= .001)) rest(s, 'next'); else if (i < c - 1 || (i === c - 1 && e >= 1)) rest(s, 'gone'); else if ((i === c && e >= 1) || (i === c - 1 && e <= .001)) rest(s, 'now'); });
  if (c && e > .001 && e < 1) { const m = MOVES[secs[c].id], a = secs[c - 1], b = secs[c]; a._way = b._way = ''; paint(b, m.in(e, w), `${px(vh / 2)}`); paint(a, m.out(e, w), `calc(100% - ${px(vh / 2)})`); a.parentNode.style.zIndex = m.over ? 2 : ''; }
  if (e > .35) (wait.get(c) || []).splice(0).forEach(f => f()); for (let i = 0; i < c; i++) (wait.get(i) || []).splice(0).forEach(f => f());
};
/* run something once its section can be seen */
F.seen = (n, f) => { const s = n.closest('section'); if (!F.on || !s || !s._i || s._e > .35) return f(); if (!wait.has(s._i)) wait.set(s._i, []); wait.get(s._i).push(f); };
const layout = () => {
  const was = F.on ? [F.cur, scrollY - (start[F.cur] || 0), H[F.cur]] : null; vh = innerHeight; F.on = mq.matches; document.documentElement.classList.toggle('flow', F.on); start = []; H = []; let y = 0;
  secs.forEach((s, i) => { const o = s.parentNode.style; if (!F.on) { o.height = o.top = o.marginTop = o.zIndex = s.style.transform = s.style.clipPath = s.style.opacity = s.style.willChange = ''; s._way = s._out = s._e = undefined; return; } const h = s.offsetHeight + (i ? vh * HOLD : vh * .12); H.push(h); start.push(Math.max(0, y)); o.height = px(h); o.top = px(vh - h); o.marginTop = i ? px(-vh) : ''; y += h - vh; });
  if (was && F.on && Math.abs(start[was[0]] + was[1] - scrollY) > 2) scrollTo({ top: start[was[0]] + was[1], behavior: 'instant' }); dispatchEvent(new Event('scroll'));
};
let busy = 0; const later = () => { if (!busy) busy = requestAnimationFrame(() => { busy = 0; layout(); }); }; layout(); const ro = new ResizeObserver(later); secs.forEach(s => ro.observe(s)); addEventListener('resize', later); mq.addEventListener('change', later);

/* ---------- links: jump straight to the scene, with one wipe that starts at the pointer ---------- */
const spot = s => s._i ? start[s._i] + vh * 1.02 : 0; F.go = (s, at, wipe) => { const move = () => { scrollTo({ top: spot(s) + (at || 0), behavior: 'instant' }); dispatchEvent(new Event('scroll')); F.hook?.(); };
  if (!wipe || !document.startViewTransition) return move(); document.documentElement.style.setProperty('--wx', px(wipe[0])); document.documentElement.style.setProperty('--wy', px(wipe[1])); document.documentElement.classList.add('wipe'); document.startViewTransition(move).finished.finally(() => document.documentElement.classList.remove('wipe')); };
addEventListener('click', e => { const a = e.target.closest?.('a[href^="#"]'); if (!a || !F.on || e.ctrlKey || e.metaKey || e.shiftKey) return; const s = document.querySelector(a.hash); if (!s || s._i === undefined) return; e.preventDefault(); if (location.hash !== a.hash) history.pushState(null, '', a.hash); const r = a.getBoundingClientRect(); F.go(s, 0, [e.clientX || r.left + r.width / 2, e.clientY || r.top + r.height / 2]); });
const fromHash = () => { const s = location.hash.length > 1 && document.getElementById(location.hash.slice(1)); if (F.on && s && s._i !== undefined) F.go(s); else if (F.on && !location.hash) F.go(secs[0]); }; addEventListener('popstate', fromHash); if (location.hash) addEventListener('load', () => setTimeout(fromHash, 60));
/* tabbing into a section that is not on screen brings it on */
main.addEventListener('focusin', e => { if (!F.on || !e.target.matches(':focus-visible')) return; const s = e.target.closest('section'); if (!s) return; const a = e.target.getBoundingClientRect(), y = a.top - s.getBoundingClientRect().top; if (s._i === F.cur && F.e >= 1 && a.top > 60 && a.bottom < vh) return; if (s._i === F.cur - 1 && F.e <= .001 && a.top > 60 && a.bottom < vh) return; requestAnimationFrame(() => F.go(s, clamp(y - vh * .5, 0, Math.max(0, s.offsetHeight - vh)) + (y > vh * .9 ? vh * (HOLD - 1) : 0))); });
/* a change never stops half way: after a pause it finishes in the direction of the scroll */
let pause = 0, held = false; addEventListener('pointerdown', () => held = true); ['pointerup', 'pointercancel'].forEach(k => addEventListener(k, () => held = false)); addEventListener('scroll', () => { if (!F.on) return; if (scrollY !== from) { dir = scrollY > from ? 1 : -1; from = scrollY; } clearTimeout(pause); pause = setTimeout(() => { if (held || !F.cur || F.e <= .02 || F.e >= .995) return; const fwd = dir > 0 ? F.e > .16 : F.e > .84; scrollTo({ top: start[F.cur] + (fwd ? vh * 1.02 : 0), behavior: 'smooth' }); }, 260); }, { passive: true });
})();
