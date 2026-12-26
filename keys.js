/* Playing with a keyboard. It only ever presses buttons that are on the screen, so it can never do more than a mouse */
(function () {
'use strict';
const app = document.getElementById('app'), seen = b => { const r = b.getBoundingClientRect(), c = getComputedStyle(b); return r.width > 0 && r.height > 0 && c.visibility !== 'hidden' && +c.opacity > .4; };
const scope = () => app.querySelector('#tip') || app.querySelector('.sheet:not(.bye)') || app.querySelector('.scr'), all = (s, q) => [...s.querySelectorAll(q)].filter(b => !b.disabled && seen(b));
const press = b => { if (!b) return false; b.click(); return true; };
const BACK = '[data-a=plback],[data-a=tmback],[data-a=mback],[data-a=lgback],.foot [data-a=league],.foot [data-a=past],[data-a=home]';
addEventListener('keydown', e => {
  if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || !app) return; const s = scope(), t = e.target, typing = t.matches && t.matches('input'); if (!s) return;
  if (e.repeat && !/^Arrow/.test(e.key)) { if (!typing) e.preventDefault(); return; }
  const sh = document.getElementById('sh'), going = sh && sh.querySelector('.bye'); // a sheet on its way out still owns the keys
  if (going && !typing && /^(Enter| |[1-9])$/.test(e.key)) return e.preventDefault();
  if (typing && e.key !== 'Enter' && e.key !== 'Escape') return;
  if (e.key === 'Escape') { if (typing) return t.blur(); if (s.id === 'tip') press(s.querySelector('[data-a=tipok]')); else if (!sh) press(all(s, BACK)[0]); return; } // an open sheet is closed by the game itself
  if (e.key === 'Enter' || e.key === ' ') {
    if (t !== document.body && t.matches && t.matches('button:focus-visible') && s.contains(t)) return; // the browser presses the one in focus
    e.preventDefault(); if (typing) t.blur();
    if (s.querySelector('.two') && s.matches('.sheet')) return; // yes or no is never decided by accident
    const next = s.querySelector('[data-a=next]'); if (next) return void press(next);
    const ch = all(s, '.opt2,.gmt'); if (ch.length) return ch[0].focus({ focusVisible: true }); // several answers: Enter shows the first, it does not choose
    const go = all(s, '.rnd.yes')[0] || [...s.querySelectorAll('.btn:not(.wipe):not(.sec)')].filter(seen)[0] || all(s, '.btn:not(.wipe)')[0]; return void (go && !go.disabled && press(go)); // a grey button means: not yet
  }
  if (/^[1-9]$/.test(e.key)) { const L = all(s, '.opt2,.gmt'), P = L.length ? L : all(s, '.part').length ? [...s.querySelectorAll('.part')] : all(s, '.offer'); const b = P[+e.key - 1]; if (b && !b.disabled) press(b); return; }
  if (e.key === 'p' || e.key === 'P') return void press(all(s, '[data-a=pause]')[0]);
  if (e.key === '?') return void (s.id !== 'tip' && press(s.querySelector('.hp')));
  if (e.key === 'm' || e.key === 'M') return void press(all(s, '[data-a=sound]')[0]);
  if (/^Arrow/.test(e.key) && !s.querySelector('.taps')) { // walk through the buttons, nearest one in that direction
    const L = all(s, 'button,input').filter(b => b.tabIndex >= 0), at = document.activeElement; if (!L.length) return; e.preventDefault();
    if (!L.includes(at)) { const b = all(s, '.row,.opt2,.part,.offer')[0] || L[0]; b.focus({ focusVisible: true }); b.scrollIntoView({ block: 'nearest' }); return; }
    const a = at.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2, v = e.key === 'ArrowUp' || e.key === 'ArrowDown', sg = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : -1; let best = null, bd = 1e9;
    for (const b of L) { if (b === at) continue; const r = b.getBoundingClientRect(), dx = r.left + r.width / 2 - ax, dy = r.top + r.height / 2 - ay, m = (v ? dy : dx) * sg, o = Math.abs(v ? dx : dy); if (m < 6) continue; const d = m + o * (v ? 3.4 : 2.2) + (v && Math.abs(dx) > innerWidth * .25 ? 400 : 0); if (d < bd) { bd = d; best = b; } }
    if (best) { best.focus({ focusVisible: true }); best.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
  }
});
/* some pages draw themselves again after a press. Keep the keyboard on the same button */
let last = null; addEventListener('keydown', e => { const b = document.activeElement; last = (e.key === 'Enter' || e.key === ' ') && b && b.dataset && b.dataset.a ? [b.dataset.a, b.dataset.v, performance.now()] : null; }, true); addEventListener('pointerdown', () => { last = null; }, true);
new MutationObserver(() => {
  if (!last || performance.now() - last[2] > 400 || (document.activeElement && document.activeElement !== document.body)) return; const [a, v] = last;
  const same = [...app.querySelectorAll('[data-a]')].filter(b => b.dataset.v === v && !b.disabled && seen(b)), twin = { tmore: 'tless', tless: 'tmore', mhire: 'mkeep', mkeep: 'mhire', mput: 'mout', mout: 'mput' }[a], b = same.find(x => x.dataset.a === a) || same.find(x => x.dataset.a === twin);
  if (b && /^(tmore|tless|focus|flip|choose|mhire|mkeep|mput|mout|mbuy|race|tcoach|stab|lgconf|otab|hon$|alt$|past)/.test(a)) b.focus({ focusVisible: true, preventScroll: true });
}).observe(app, { childList: true, subtree: true });
/* a mouse wheel moves the rows that a finger would swipe */
app.addEventListener('wheel', e => { const r = e.target.closest('.tabs,.opts'); if (r && r.scrollWidth > r.clientWidth + 2 && Math.abs(e.deltaY) > Math.abs(e.deltaX)) r.scrollLeft += e.deltaY; }, { passive: true });
})();
