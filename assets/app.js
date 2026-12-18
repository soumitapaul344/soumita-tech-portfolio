/* Page frame: menu, the colour under each cut, scroll progress for pinned parts, buttons and the contact form. */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const secs = $$('main > section'), head = $('.top'), links = $$('.top nav a'), bar = $('#progress'), hooks = [];
window.App = { still, clamp, on: f => hooks.push(f), narrow: () => matchMedia('(max-width:900px) and (orientation:portrait),(max-width:620px)').matches };

/* every frame while scrolling: how far each section has cut in, which colour sits under it, and progress inside pinned ones */
let queued = false;
const frame = () => {
  queued = false; const vh = innerHeight, th = head.offsetHeight; let under = secs[0].dataset.tone, top = secs[0];
  secs.forEach((s, i) => {
    const r = s.getBoundingClientRect(); s._p = clamp(-r.top / Math.max(1, r.height - vh)); s._r = r;
    if (i) { const e = still ? 1 : clamp((vh - r.top) / (vh * .85)); s.style.setProperty('--e', e.toFixed(4)); s.classList.toggle('done', e >= 1); if (r.top > 0 && r.top < vh) under = secs[i - 1].dataset.tone; }
    if (r.top <= th + 1 && r.bottom > th) top = s;
  });
  document.body.dataset.tone = under; head.dataset.tone = top.dataset.tone; bar.dataset.tone = top.dataset.tone; $('.top nav').dataset.tone = top.dataset.tone;
  links.forEach(a => a.toggleAttribute('aria-current', a.hash === '#' + top.id || (top.id === 'tools' && a.hash === '#academics')));
  bar.style.setProperty('--p', (scrollY / Math.max(1, document.documentElement.scrollHeight - vh)).toFixed(4));
  hooks.forEach(f => f());
};
const ask = () => { if (!queued) { queued = true; requestAnimationFrame(frame); } };
addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); frame();

/* menu */
const menu = $('.menu'), nav = $('#nav'), open = v => { nav.classList.toggle('open', v); menu.setAttribute('aria-expanded', v); menu.textContent = v ? 'Close' : 'Menu'; };
menu.addEventListener('click', () => open(!nav.classList.contains('open'))); nav.addEventListener('click', () => open(false)); addEventListener('keydown', e => { if (e.key === 'Escape') open(false); });

/* buttons fill from where the pointer enters */
addEventListener('pointerover', e => { const b = e.target.closest?.('.btn'); if (!b) return; const r = b.getBoundingClientRect(); b.style.setProperty('--mx', e.clientX - r.left + 'px'); b.style.setProperty('--my', e.clientY - r.top + 'px'); });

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
