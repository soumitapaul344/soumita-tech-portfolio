/* Page frame: menu, the colour under each cut, scroll progress for pinned parts, buttons and the contact form. */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const secs = $$('main section'), head = $('.top'), links = $$('.top nav a'), bar = $('#progress'), hooks = [];
window.App = { still, clamp, on: f => hooks.push(f), narrow: () => matchMedia('(max-width:900px) and (orientation:portrait),(max-width:620px)').matches };

/* every frame while scrolling: how far each section has cut in, which colour sits under it, and progress inside pinned ones */
/* in Research and Projects the text turns like a drum instead of sliding past */
const drum = $$('.pj-text article,.pj-text header').map(a => { const d = document.createElement('div'); d.className = 'roll'; d.append(...a.childNodes); a.append(d); return d; });
const roll = vh => drum.forEach(d => { const a = d.parentNode, r = a.getBoundingClientRect(), first = a.tagName === 'HEADER'; if (r.bottom < -vh || r.top > vh * 2) return; const mid = first ? r.top - a.closest('section').getBoundingClientRect().top + r.height / 2 : vh * .54, k = clamp((r.top + r.height / 2 - mid) / vh, -1, 1), q = Math.sign(k) * Math.max(0, Math.abs(k) - .08) / .92, R = vh * .14; d.style.transform = q ? `perspective(1100px) translateZ(${-R}px) rotateX(${(q * -76).toFixed(2)}deg) translateZ(${R}px)` : ''; d.style.opacity = clamp(1.45 - Math.abs(q) * 1.9).toFixed(3); });
let queued = false;
const frame = () => {
  queued = false; window.Flow.frame(); const vh = innerHeight, th = head.offsetHeight; let under = secs[0].dataset.tone, top = secs[0];
  secs.forEach((s, i) => {
    const r = s.getBoundingClientRect(); s._p = clamp(-r.top / Math.max(1, r.height - vh)); s._r = r;
    if (i && !Flow.on) { const e = still ? 1 : clamp((vh - r.top) / (vh * .85)); s.style.setProperty('--e', e.toFixed(4)); s.classList.toggle('done', e >= 1); if (r.top > 0 && r.top < vh) under = secs[i - 1].dataset.tone; }
    if (r.top <= th + 1 && r.bottom > th) top = s;
  });
  if (Flow.on) { top = secs[Flow.cur && Flow.e < .55 ? Flow.cur - 1 : Flow.cur]; under = 'ink'; roll(vh); }
  document.body.dataset.tone = under; head.dataset.tone = top.dataset.tone; bar.dataset.tone = top.dataset.tone; $('.top nav').dataset.tone = top.dataset.tone;
  links.forEach(a => a.toggleAttribute('aria-current', a.hash === '#' + top.id || (top.id === 'tools' && a.hash === '#academics')));
  bar.style.setProperty('--p', (scrollY / Math.max(1, document.documentElement.scrollHeight - vh)).toFixed(4));
  hooks.forEach(f => f());
};
const ask = () => { if (!queued) { queued = true; requestAnimationFrame(frame); } };
addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); frame();

window.Flow.hook = frame;

/* menu */
const menu = $('.menu'), nav = $('#nav'), open = v => { nav.classList.toggle('open', v); menu.setAttribute('aria-expanded', v); menu.textContent = v ? 'Close' : 'Menu'; };
menu.addEventListener('click', () => open(!nav.classList.contains('open'))); nav.addEventListener('click', () => open(false)); addEventListener('keydown', e => { if (e.key === 'Escape') open(false); });

/* buttons fill from where the pointer enters */
addEventListener('pointerover', e => { const b = e.target.closest?.('.btn'); if (!b) return; const r = b.getBoundingClientRect(); b.style.setProperty('--mx', e.clientX - r.left + 'px'); b.style.setProperty('--my', e.clientY - r.top + 'px'); });

/* the two main buttons: letters become small blocks that can roll, and the button leans towards a nearby pointer */
const ctas = $$('.cta'); ctas.forEach(b => { const s = $('span', b), t = s.textContent; b.setAttribute('aria-label', t); s.textContent = ''; [...t].forEach((c, i) => { if (c === ' ') return s.append('\u00a0'); const l = document.createElement('b'); l.textContent = l.dataset.c = c; l.style.setProperty('--i', i); s.append(l); }); });
if (!still && matchMedia('(hover:hover) and (pointer:fine)').matches) ctas[0]?.closest('section').addEventListener('pointermove', e => ctas.forEach(b => { const r = b.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2, near = Math.abs(x) < r.width / 2 + 28 && Math.abs(y) < r.height / 2 + 34, set = (k, v) => b.style.setProperty(k, (near ? v : 0).toFixed(1) + 'px'); set('--tx', x * .09); set('--ty', y * .22); set('--ix', x * .035); set('--iy', y * .12); }));

/* contact */
const MAIL = 'soumitapaul344@gmail.com', KEY = '99b09cb6-c99e-4e63-8d08-b721167a609a', form = $('#cform'), send = $('[type=submit]', form), said = $('.say', form);
$('#copy').addEventListener('click', e => { const b = e.currentTarget; navigator.clipboard?.writeText(MAIL).then(() => { b.textContent = 'Email copied'; setTimeout(() => b.textContent = 'Copy my email', 1800); }, () => location.href = 'mailto:' + MAIL); });
form.addEventListener('submit', async e => {
  e.preventDefault(); if (send.disabled) return; const d = new FormData(form), out = new FormData();
  Object.entries({ access_key: KEY, subject: 'Message from your portfolio', name: d.get('name'), email: d.get('email'), message: d.get('msg') }).forEach(([k, v]) => out.append(k, v)); if (d.get('botcheck')) out.append('botcheck', 'true');
  send.disabled = true; send.textContent = 'Sending'; said.textContent = ''; let ok = false; const stop = new AbortController(), late = setTimeout(() => stop.abort(), 15000);
  try { const r = await fetch('https://api.web3forms.com/submit', { method: 'POST', body: out, headers: { Accept: 'application/json' }, signal: stop.signal }); ok = r.ok && (await r.json()).success === true; } catch {}
  clearTimeout(late); send.disabled = false; send.textContent = 'Send message';
  if (ok) { form.reset(); said.textContent = 'Sent. Thank you, I will reply by email.'; window.App.sent?.(); }
  else { const a = document.createElement('a'); a.href = `mailto:${MAIL}?subject=Message&body=${encodeURIComponent(`${d.get('msg')}\n\n${d.get('name')}\n${d.get('email')}`)}`; a.textContent = 'Send it from your email app'; said.replaceChildren('Could not send. Your message is still here. ', a); }
});
})();
