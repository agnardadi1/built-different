/* Built Different screens. The rules live in engine.js, this file only shows them. */
{
/* the old test link (?new) had its own saves. Its finished careers move into the one collection, and a career you are still playing there goes on there, or moves over when there is nothing in the way */
let WAITS = '';
const TEST = (() => {
  try {
    const L = localStorage, j = k => { try { return JSON.parse(L.getItem(k)); } catch (e) { return null; } }, live = x => !!(x && x.phase && x.phase !== 'home');
    const a = j('new-bd-careers'); if (Array.isArray(a) && a.length) { const b = j('bd-careers'), all = a.concat(Array.isArray(b) ? b : []); try { L.setItem('bd-careers', JSON.stringify(all.slice(0, 40))); L.removeItem('new-bd-careers'); } catch (e) { /* no room: try again next time */ } }
    const n = j('new-spareparts-run'); if (!live(n)) return false;
    if (!live(j('spareparts-run'))) { L.setItem('spareparts-run', JSON.stringify(n)); L.removeItem('new-spareparts-run'); return false; }
    WAITS = !/[?&]new\b/.test(location.search) && String(n.n || 'your player'); return !WAITS;
  } catch (e) { return false; }
})();
const VERSION = '7.0.2', KO = k => TEST && k === 'spareparts-run' ? 'new-' + k : k,
  KEY = 'spareparts-run', PAST = 'spareparts-past';
const Q = new URL(document.currentScript.src).search; // the version stamp from index.html, so a phone never mixes two versions
const app = document.getElementById('app');
const $ = (q, r) => (r || app).querySelector(q);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const wait = ms => new Promise(r => { const go = () => document.getElementById('tip') ? setTimeout(go, 120) : r(); setTimeout(go, Prefs.calm ? Math.min(ms, 60) : ms); }); // everything stands still while you read a help panel
const hold = ms => new Promise(r => setTimeout(r, ms)); // time to read. Never cut short, also when motion is off
let warned = 0;
const noSave = () => { if (warned++) return; const w = document.createElement('div'); w.className = 'nosave'; w.setAttribute('role', 'status'); w.textContent = 'This device is not saving your progress. Free up some space, or leave private browsing.'; document.body.append(w); setTimeout(() => w.remove(), 7000); };
const store = { get(k) { try { const v = JSON.parse(localStorage.getItem(KO(k))); return k === PAST || k === 'bd-careers' ? Array.isArray(v) ? v.filter(x => x && typeof x === 'object') : null : v; } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(KO(k), JSON.stringify(v)); return true; } catch (e) { if (k === KEY) noSave(); return false; } }, del(k) { try { localStorage.removeItem(KO(k)); } catch (e) {} } };
let S = null, run = 0, shown = 0; // run changes with every screen, so old timers stop themselves
let stale = 0; // another tab played on with the same save: show that one instead of writing over it
const fresh1 = () => { if (stale && S) { stale = 0; location.reload(); return true; } };
addEventListener('storage', e => { if (e.key === KO(KEY) || e.key === null) stale = 1; }); addEventListener('focus', fresh1);
const save = () => { if (S && S.T) LG.watch(S); if (!fresh1()) store.set(KEY, S); };
const PN = Object.fromEntries(E.PARTS.map(p => [p.k, p.n]));
const last = n => { const w = n.split(' '); return w.length > 2 && /^(Jr\.|Sr\.|I+|IV)$/.test(w[w.length - 1]) ? w.slice(1).join(' ') : w.slice(1).join(' ') || n; };
const nick = n => /Trail Blazers$/.test(n) ? 'Trail Blazers' : n.split(' ').pop();
const city = n => n.slice(0, n.length - nick(n).length).trim();
const yr = y => `${y - 1}\u2060–\u2060${String(y).slice(2)}`; // word joiners keep it on one line
const ord = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
const f1 = x => x.toFixed(1);
const poss = n => n + (/s$/.test(n) ? '’' : '’s');

/* ---------- colour ---------- */
const lum = h => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(x => x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4)); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
const on = h => { const l = lum(h); return 1.05 / (l + .05) >= (l + .05) / .056 * .55 ? '#ffffff' : '#141414'; };
const col = (t, y) => teamCol(t, y || 2027);
const fld = (t, y) => { const c = col(t, y); return `--fa:${c.a};--fc:${on(c.a)};--a:${c.a};--b:${c.b}`; };
const sw = p => { const c = col(p.t, p.ty); return `--a:${c.a};--b:${c.b}`; };

/* ---------- the player: one body part per pick, painted by body.js ---------- */
/* fig() returns the slot, mount() paints it once it is on the page */
let slots = [];
const lookOf = () => { const o = store.get('spareparts-name') || {}; return { ...Body.START, ...(o.look || (o.skin ? { skin: o.skin } : {})), ...((S && (S.look || (S.skin && { skin: S.skin }))) || {}) }; };
function fig(parts, o = {}) {
  const n = slots.push({ parts: { ...parts }, look: lookOf(), ...o }) - 1;
  return `<div class="fig ${o.cls || ''}" data-f="${n}" role="img" aria-label="Your player so far" style="${o.style || ''}"><canvas></canvas>${o.fresh ? `<canvas class="fly" style="transform-origin:${Body.centre(o.fresh)}"></canvas>` : ''}</div>`;
}
function mount(root) {
  (root || app).querySelectorAll('[data-f]').forEach(el => {
    const o = slots[+el.dataset.f]; el.removeAttribute('data-f'); const base = { look: o.look, no: o.no, light: o.light }, [a, b] = el.children;
    Body.draw(a, o.parts, { ...base, skip: o.fresh }); if (b) Body.draw(b, o.parts, { ...base, only: o.fresh });
  });
}
/* once drafted, the whole uniform belongs to whoever he plays for */
const suited = () => { const t = E.myTeam(S.T); const kit = {}; for (const { k } of E.PARTS) kit[k] = { ...S.parts[k], t: t.t, ty: 2027 }; kit.de.team = nick(t.n).replace('Trail ', ''); return kit; };
const ANY = ['CHI', 'LAL', 'BOS', 'SAC', 'ORL', 'MIA', 'PHO', 'SEA', 'TOR', 'CHO', 'NYK', 'UTA', 'GSW', 'HOU', 'MIL', 'IND', 'DEN', 'POR'];
const KIT8 = E.PARTS.filter(x => x.k !== 'at'); // what you can see on him. Athleticism has no piece of its own
const rndPart = () => ({ t: E.pick(ANY), ty: E.pick([1986, 1996, 2006, 2026]) });

/* ---------- screen helpers ---------- */
function show(html, cls = '', style = '') { run++; shown = performance.now(); app.innerHTML = `<div class="scr in ${cls}" style="${style}">${html}</div>`; side(); mount(); tint(); return run; }
const roomy = matchMedia('(min-width:900px) and (min-height:520px)');
/* the window changed between a phone shape and a computer shape: redraw what was measured for the other one */
roomy.addEventListener('change', () => { app.querySelectorAll('.side').forEach(x => x.remove()); app.querySelectorAll('.hasme').forEach(x => x.classList.remove('hasme')); if ($('.reveal')) screens.reveal(); else if ($('.cb') && S && S.cb) UI.combine.show(); else { side(); if (S) mount(); } });
/* on a computer there is room for your player next to the numbers */
function side() {
  const f = app.querySelector('.scr>.field'); if (!roomy.matches || !f || !S || !S.T || !S.parts || !S.parts.en || f.querySelector('.fig') || f.matches('.clock,.bank,.fnf,.natf') || f.querySelector('.ser,.seg')) return;
  f.classList.add('hasme'); f.insertAdjacentHTML('beforeend', fig(suited(), { no: S.no, cls: 'idle side' }));
}
/* the phone's own bars take the color of the screen you are on */
function tint() {
  const s = app.firstElementChild, c = (getComputedStyle(s).getPropertyValue('--fa') || '').trim() || '#ffffff', old = $m(); if (innerWidth < 600) app.style.background = c; edges(c); if (old && old.content === c) return;
  const m = document.createElement('meta'); m.name = 'theme-color'; m.content = c; if (old) old.replaceWith(m); else document.head.append(m); if (innerWidth < 600) document.documentElement.style.background = document.body.style.background = app.style.background = c;
}
const $m = () => document.querySelector('meta[name=theme-color]');
/* Newer Safari ignores theme-color, and does not notice when a script repaints the page behind its bars. It does look at anything fixed to the edge of the
   screen, so there is a thin line at the top and one at the bottom in the color they touch. New ones each time, because it only looks at new ones */
const safari = CSS.supports('-webkit-touch-callout', 'none');
function edges(c) {
  if (!safari && !window.forceEdges) return; document.querySelectorAll('.edge').forEach(x => x.remove()); if (innerWidth > 519) return;
  const low = document.elementsFromPoint(innerWidth / 2, innerHeight - 3).filter(e => app.contains(e) && !e.closest('button')).map(e => getComputedStyle(e).backgroundColor).find(x => !/^(transparent|rgba\(.*, 0\))$/.test(x)) || c;
  for (const [k, v] of [['top', c], ['bottom', low]]) { const d = document.createElement('div'); d.className = 'edge'; d.style.cssText = `${k}:0;background-color:${v}`; document.body.append(d); }
}
function countUp(el, to, ms = 900, fmt = Math.round, from = 0) {
  if (!el) return; if (Prefs.calm) { el.textContent = fmt(to); return; }
  const t0 = performance.now(); const st = t => { if (!el.isConnected) return; const k = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - k, 4); el.textContent = fmt(from + (to - from) * e); if (k < 1) requestAnimationFrame(st); }; requestAnimationFrame(st);
}
function confetti(cols) {
  if (Prefs.calm) return; const cv = document.createElement('canvas'); cv.className = 'conf'; $('.scr').append(cv); const W = cv.width = app.clientWidth, H = cv.height = app.clientHeight, x = cv.getContext('2d');
  const P = Array.from({ length: 110 }, () => ({ x: W / 2 + (E.rnd() - .5) * W * .5, y: H * .42, vx: (E.rnd() - .5) * 11, vy: -7 - E.rnd() * 11, r: E.rnd() * 6, s: 5 + E.rnd() * 7, c: E.pick(cols) })); const t0 = performance.now();
  (function go(t) { if (!cv.isConnected) return; x.clearRect(0, 0, W, H); P.forEach(p => { p.vy += .32; p.vx *= .985; p.x += p.vx; p.y += p.vy; p.r += .12; x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2 * Math.abs(Math.cos(p.r * 2)) + 1); x.restore(); }); if (t - t0 < 3600) requestAnimationFrame(go); else cv.remove(); })(t0);
}
const acts = {};
app.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled || !app.contains(b) || performance.now() - shown < 350 || +getComputedStyle(b).opacity < .5) return; acts[b.dataset.a](b.dataset.v, b); }); // the pause stops a double tap landing on the next screen
function go(phase) { S.phase = phase; save(); screens[phase](); }

/* ---------- home ---------- */
const screens = {}; let homeP = null, homeL = null;
function home() {
  slots = []; const homeLook = lookOf();
  const dare = X.dare(), td = X.today(), saved = store.get(KEY), p = {}; KIT8.forEach(x => p[x.k] = rndPart());
  const me = show(`<svg class="seams" viewBox="0 0 400 800" preserveAspectRatio="xMidYMid slice" fill="none" stroke="#dd6417" stroke-width="6"><path d="M-40 470C120 420 300 420 440 500M230 -20C190 240 190 560 260 820M-60 90C130 220 130 640 -70 780M460 60C320 220 330 620 470 740"/></svg>
  <div class="ver">v${VERSION}${TEST ? ', the career from the test link' : ''}</div>${St.button}<button class="snd shr" data-a="sharegame" aria-label="Share the game"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3M7.500 7L12 2.500 16.500 7M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/></svg></button>
  <div class="top"><h1 class="wide">Built<br>Different</h1>${dare ? `<p><b>${esc(dare.n)} scored ${dare.sc}</b> as ${esc(E.TYPES[dare.ty][0])}${dare.mode ? ' on a $100 budget' : ''}. You get the same eight spins.</p>` : '<p>Build a rookie out of real NBA stars. Then live his whole career.</p>'}${WAITS ? `<p style="margin-top:8px"><a href="?new" style="color:inherit;font-weight:750">Go back to ${esc(WAITS)} from the test version</a></p>` : ''}</div>
  <div class="figwrap">${fig(p, { cls: 'idle', no: 23, look: homeLook })}</div>
  <div class="foot">${dare ? `<button class="btn" data-a="fresh" data-v="dare">Beat ${esc(dare.n)}</button>` : ''}${saved && saved.phase ? `<button class="btn ${dare ? 'light' : ''}" data-a="resume">Continue with ${esc(saved.n)}</button><div class="modes"><button class="btn light" data-a="fresh" data-v="career">New career</button><button class="btn light" data-a="fresh">One season</button></div><div class="modes m3">` : `<button class="btn ${dare ? 'light' : ''}" data-a="fresh" data-v="career">Start a career</button><div class="modes"><button class="btn light" data-a="fresh">One season</button><button class="btn light" data-a="fresh" data-v="budget">$${E.BUDGET} budget</button></div><div class="modes">`}
  ${saved && saved.phase ? `<button class="btn sec" data-a="fresh" data-v="budget">Budget</button>` : ''}<button class="btn sec" data-a="fresh" data-v="daily">${td ? `Today: ${td.sc}` : saved && saved.phase ? 'Daily' : 'Daily build'}</button><button class="btn sec" data-a="past">Collection</button></div></div>`, 'home'); UI.tips.at('modes', 'c'); homeP = p; homeL = homeLook; if (saved || store.get(PAST) || store.get('spareparts-name')) UI.tips.show('news');
  if (!Prefs.calm) (async () => { while (true) { await wait(1900); if (run !== me) return; const k = E.pick(KIT8).k; p[k] = rndPart(); const w = $('.figwrap'); w.innerHTML = fig(p, { fresh: k, no: 23, cls: 'idle', look: homeLook }); mount(w); } })();
}
acts.home = home;
const soundBtn = () => `<button class="snd" data-a="sound" aria-label="Sound" aria-pressed="${Snd.on}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path class="w1" d="M16.500 9a4 4 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11"/><path class="w0" d="M17 9.500l5 5M22 9.500l-5 5"/></svg></button>`;
acts.sound = (_, b) => b.setAttribute('aria-pressed', Snd.toggle());
function upgrade() { const se = S.se; if (!se || se.prom) return; Object.assign(se, { prom: [], kept: [], texts: [], calls: [] }); S.call = null; S.slot = E.STOPS.filter(x => x <= se.day).length; }
acts.resume = () => { S = store.get(KEY); stale = 0; if (!S || !screens[S.phase]) { S = null; return home(); } upgrade(); screens[S.phase](); };
/* ---------- the creator ---------- */
let mk = null; // name, number, look and the open tab while you create
const KIT = { a: '#f7f7f7', b: '#141414' };
const kitParts = () => { const p = {}; E.PARTS.forEach(x => p[x.k] = { c: KIT }); return p; };
const TABS = [['who', 'Name'], ['hair', 'Hair'], ['hc', 'Hair color'], ['beard', 'Beard'], ['face', 'Expression'], ['skin', 'Skin'], ['eyes', 'Eyes'], ['tat', 'Tattoos'], ['extra', 'Extras']];
const EXTRA = [['ear', 'Earrings', ['None', 'Hoops', 'Studs']], ['glass', 'Glasses', ['None', 'Goggles', 'Shades', 'Round']]];
const TOGGLE = [['band', 'Headband'], ['chain', 'Chain'], ['black', 'Eye black']];
const homeLand = () => { const r = (navigator.languages || [navigator.language || '']).map(x => (String(x).split('-')[1] || (/^is/.test(x) ? 'IS' : '')).toUpperCase()).find(x => N.BY[x]); return r || 'US'; }; // the phone's own region, until you choose
acts.setland = c => { if (mk && !S) { mk.nat = c; const b = $('#ld'); if (b) b.innerHTML = landTxt(c); } acts.close(); };
const landTxt = c => `<i>${N.flag(c)}</i><span>Plays for ${esc(N.name(c))}</span><em>Change</em>`;
acts.fresh = mode => {
  S = null;
  const da = mode === 'dare' && X.dare(), dy = mode === 'daily'; if (da) mode = da.mode;
  const o = store.get('spareparts-name') || {}; mk = { n: E.madeUp(18), own: (o.own !== undefined ? o.own : o.n) || '', no: o.no && !taken(o.no) ? o.no : '1', nat: o.nat || homeLand(), look: { ...Body.START, ...(o.look || {}) }, tab: 'who', mode: mode === 'budget' ? 'budget' : '', career: mode === 'career' ? 1 : 0, kind: da ? 'dare' : dy ? 'daily' : '', dare: da || undefined, daily: dy ? X.day() : undefined, seed: da ? da.seed : dy ? X.daySeed(X.day()) : X.newSeed() };
  show(`<div class="top mkh"><button class="bk" data-a="home" aria-label="Back"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14.500 5l-7 7 7 7"/></svg></button><h2 class="wide">${da ? `Beat ${esc(da.n)}` : dy ? 'Daily build' : mode === 'career' ? 'Who goes the distance?' : 'Who are you building?'}</h2><button class="chip" data-a="shuffle">Shuffle</button></div>
  <div class="figwrap" id="pv"><div class="fig" id="mf"><canvas></canvas></div></div>
  <div class="foot mk"><div class="tabs" role="tablist">${TABS.map(([k, n]) => `<button role="tab" data-a="tab" data-v="${k}">${n}</button>`).join('')}</div><div class="opts" id="op"></div><button class="btn" data-a="begin">Start spinning</button></div>`, 'who', '--fa:#f47b2a;--fc:#141414');
  acts.tab('who'); UI.tips.at('maker', '.mkh', 1);
};
/* the NBA retired 6 for every team in 2022, for Bill Russell. A player who already wears it keeps it */
const taken = no => no !== '' && +no === 6;
const numOk = () => { const x = taken(mk.no), i = $('#no'), b = $('.foot.mk>.btn'); if (i) { i.setAttribute('aria-invalid', x); i.previousElementSibling.textContent = x ? 'Retired' : 'Number'; } if (b) { b.disabled = x; b.textContent = x ? '6 is retired for Bill Russell' : 'Start spinning'; } };
const paintMk = () => { const f = $('#mf'), cv = f.firstElementChild, z = $('#pv').dataset.zoom; f.classList.toggle('hd', !!z); if (z) Body.head(cv, mk.look, KIT, '', 720); else Body.draw(cv, kitParts(), { look: mk.look, no: mk.no || '0' }); }; // picking hair or a beard shows his face, everything else shows all of him
acts.tab = k => {
  mk.tab = k; app.querySelectorAll('.tabs button').forEach(b => { const on = b.dataset.v === k; b.setAttribute('aria-selected', on); if (on) b.scrollIntoView({ inline: 'center', block: 'nearest', behavior: Prefs.calm ? 'auto' : 'smooth' }); });
  $('#pv').dataset.zoom = k === 'who' || k === 'tat' ? '' : 'head'; const L = mk.look, op = $('#op'); op.className = 'opts o-' + k; const sw = (list, key) => list.map((c, i) => `<button class="sw ${c === 'team' ? 'team' : ''}" data-a="set" data-v="${key}:${c}" aria-pressed="${L[key] === c}" aria-label="${c === 'team' ? 'Team color' : `${{ hc: 'Hair', skin: 'Skin', eyes: 'Eyes' }[key] || 'Color'} ${i + 1} of ${list.length}`}" style="${c === 'team' ? '' : `background:${c}`}">${c === 'team' ? 'Team' : ''}</button>`).join('');
  const pics = (names, key) => names.map((n, i) => `<button class="pic" data-a="set" data-v="${key}:${i}" aria-pressed="${L[key] === i}"><canvas data-k="${key}" data-i="${i}"></canvas><span>${n}</span></button>`).join('');
  op.innerHTML = k === 'who' ? `<div class="fields"><label>Name<span class="nmw"><input id="nm" maxlength="18" autocomplete="off" autocapitalize="words" value="${esc(mk.n)}" placeholder="Your name"><button class="dice" data-a="rename" aria-label="Suggest another name"><svg viewBox="0 0 24 24" width="26" height="26"><rect x="2" y="2" width="20" height="20" rx="5" fill="currentColor"/><g fill="#fff"><circle cx="7.5" cy="7.5" r="1.9"/><circle cx="16.5" cy="7.5" r="1.9"/><circle cx="12" cy="12" r="1.9"/><circle cx="7.5" cy="16.5" r="1.9"/><circle cx="16.5" cy="16.5" r="1.9"/></g></svg></button></span></label><label><span>Number</span><input id="no" inputmode="numeric" maxlength="2" value="${esc(mk.no)}"></label></div>${mk.career ? `<button class="land" id="ld" data-a="land">${landTxt(mk.nat)}</button>` : ''}${mk.own ? `<button class="own" data-a="own">Use ${esc(mk.own)} again</button>` : ''}`
    : k === 'hair' ? pics(Body.HAIR, 'hair') : k === 'beard' ? pics(Body.BEARD, 'beard') : k === 'face' ? pics(Body.FACE, 'face')
    : k === 'hc' ? sw(Body.HAIRC, 'hc') : k === 'skin' ? sw(Body.SKINS, 'skin') : k === 'eyes' ? sw(Body.EYES, 'eyes')
    : k === 'tat' ? Body.TATS.map((n, i) => `<button class="tx" data-a="set" data-v="tat:${i}" aria-pressed="${L.tat === i}">${n}</button>`).join('')
    : `<div class="tg">${TOGGLE.map(([key, n]) => `<button class="tx" data-a="tog" data-v="${key}" aria-pressed="${!!L[key]}">${n}</button>`).join('')}</div>` + EXTRA.map(([key, n, o]) => `<div class="ex"><b>${n}</b><div>${o.map((t, i) => `<button class="tx" data-a="set" data-v="${key}:${i}" aria-pressed="${L[key] === i}">${t}</button>`).join('')}</div></div>`).join('');
  op.scrollLeft = 0; op.scrollTop = 0; const sel = op.querySelector('[aria-pressed=true]'); if (sel && k !== 'extra') sel.scrollIntoView({ inline: 'center', block: 'nearest' });
  if (k === 'who') { $('#nm').oninput = e => { mk.n = e.target.value; mk.typed = true; }; $('#no').oninput = e => { e.target.value = mk.no = e.target.value.replace(/\D/g, ''); paintMk(); numOk(); }; numOk(); }
  paintMk(); shots();
};
acts.rename = (_, b) => { mk.n = E.madeUp(18); mk.typed = false; const i = $('#nm'); i.value = mk.n; if (!Prefs.calm) { b.firstElementChild.animate([{ transform: 'rotate(0) scale(1)' }, { transform: 'rotate(200deg) scale(1.2)' }, { transform: 'rotate(360deg) scale(1)' }], { duration: 420, easing: 'ease-out' }); i.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'ease-out' }); } };
acts.own = () => { mk.n = mk.own; mk.typed = true; $('#nm').value = mk.n; };
let shotRun = 0;
async function shots() { // the little portraits, one per frame so nothing stutters
  const me = ++shotRun, list = [...app.querySelectorAll('.pic canvas')]; for (const cv of list) { await new Promise(r => requestAnimationFrame(r)); if (me !== shotRun || !cv.isConnected) return; const l = { ...mk.look, [cv.dataset.k]: +cv.dataset.i }; if (cv.dataset.k === 'hair' && l.hc === 'team') l.hc = Body.HAIRC[2]; Body.head(cv, l, KIT, '', 216, cv.dataset.k !== 'hair'); cv.classList.add('on'); }
}
acts.set = v => { const i = v.indexOf(':'), k = v.slice(0, i), x = v.slice(i + 1); mk.look[k] = /^\d+$/.test(x) ? +x : x; app.querySelectorAll(`[data-a=set][data-v^="${k}:"]`).forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v)); paintMk(); bounce(); };
acts.tog = (k, b) => { mk.look[k] = mk.look[k] ? 0 : 1; b.setAttribute('aria-pressed', !!mk.look[k]); paintMk(); bounce(); };
const bounce = () => { if (!Prefs.calm) $('#mf').animate([{ scale: '1 1' }, { scale: '1.025 .965' }, { scale: '.99 1.015' }, { scale: '1 1' }], { duration: 340, easing: 'ease-out' }); };
acts.shuffle = () => { mk.look = Body.random(); if (!mk.typed) mk.n = E.madeUp(18); acts.tab(mk.tab); bounce(); };
const blank = o => ({ v: 1, mode: '', parts: {}, seen: [], re: 1, bre: 1, cur: null, money: o.mode ? E.BUDGET : undefined, ...o });
acts.begin = v => {
  const was = store.get(KEY); if (v !== 'yes' && was && was.phase && was.phase !== 'cwrap' && !(was.phase === 'wrap' && !was.career && !was.car) && was.parts && Object.keys(was.parts).length) {
    const w = document.createElement('div'); w.id = 'sh'; w.innerHTML = `<div class="scrim" data-a="close"></div><div class="sheet" role="dialog" aria-label="Start over?"><h2 class="wide">Leave ${esc(was.n)} behind?</h2><p class="sub">You can play one ${was.car ? 'career' : 'run'} at a time. If you start a new one, his is gone.</p><div class="two"><button class="btn light g" data-a="home">Keep him</button><button class="btn" data-a="begin" data-v="yes">Start new</button></div></div>`; app.firstElementChild.append(w); return;
  }
  if (taken(mk.no)) return numOk();
  stale = 0;
  const n = mk.n.trim() || 'Rookie', no = mk.no || '0'; store.set('spareparts-name', { n, no, look: mk.look, nat: mk.nat, own: mk.typed ? n : mk.own });
  if (mk.kind !== 'dare') X.clearDare(); S = blank({ n, no, look: mk.look, nat: mk.nat, mode: mk.mode, seed: mk.seed, daily: mk.daily, dare: mk.dare, career: mk.career || undefined, nx: 1 }); document.activeElement && document.activeElement.blur(); go('build');
};

/* ---------- building ---------- */
const filled = () => Object.keys(S.parts).length;
const bud = () => S.mode === 'budget', openParts = () => E.PARTS.map(p => p.k).filter(k => !S.parts[k]);
const cost = (c, k) => E.price(k, c.v[k]), canBuy = (c, k) => !bud() || cost(c, k) <= E.maxSpend(S.money, openParts(), k);
const bodyTurn = () => !S.parts.ht, freeBody = () => bodyTurn() && S.bre !== 0; // the first spin is for a body, and it comes with one spin on the house
const jump = k => S.parts.at ? E.spring(S.parts.at.val, k) : 0, legW = a => E.LEGS.find(g => a >= g[0])[1]; // athleticism is said in words, because that is as well as anybody knows it
const legs3 = a => ['fi', 're', 'de'].map(k => [PN[k].toLowerCase(), E.spring(a, k)]).filter(x => x[1]).map(([n, d]) => `${d > 0 ? '+' : '−'}${Math.abs(d)} ${n}`).join(', ');
const legsT = a => a >= 82 ? 'Plays bigger, holds up. Fades hard at the end' : a >= 71 ? 'Good legs, a normal ending' : a >= 57 ? 'Nothing extra, nothing lost' : 'Tires sooner, but ages well';
const sized = (k, x) => S.parts.ht && S.parts.ht.f === 1 && E.SK.includes(k) ? Math.round(E.fit(k, x, S.parts.ht.val)) : E.clamp(x + (E.SK.includes(k) ? jump(k) : 0), 0, 99); // what a skill is worth on the body you have
const KIND = h => h <= 74 ? ['Small guard', 'Quick, slippery and great with the ball. The big guys will eat you alive inside.'] : h <= 77 ? ['Guard', 'Good hands and a clean jumper. You give up a bit under the rim.'] : h <= 79 ? ['Wing', 'Nothing given, nothing taken. Every skill is exactly what you pick.'] : h <= 82 ? ['Forward', 'More rebounds and a bit more size inside. The passing gets a little harder.'] : h <= 85 ? ['Big man', 'A menace on the boards right away. Find a great shooter and you have a stretch big.'] : h <= 88 ? ['Giant', 'You own the paint on both ends. Shooting and passing cost you a lot.'] : ['Freak of nature', 'Nobody can move you. Nobody has ever seen one of these hit threes either.'];
const tall = () => S.parts.ht ? `transform-origin:50% 100%;scale:${E.clamp(1 + (S.parts.ht.val - 78) * .011, .88, 1.1).toFixed(3)}` : '';
const effects = h => E.SK.map(k => { const d = E.shift(k, h); return `<div class="fx1"><span>${PN[k]}</span><b class="num ${d > 0 ? 'g' : d < 0 ? 'r' : ''}">${d > 0 ? '+' : ''}${d || 'Same'}</b></div>`; }).join('');
const onMe = (k, x, c) => { const h = S.parts.ht; return !h || !E.SK.includes(k) || !h.f ? x : h.f === 2 ? E.move(k, x, h.val, c.v.ht, c.st) : Math.round(E.fit(k, x, h.val)); }; // what his skill is worth on your body, before you take it
const seen1 = (k, c) => E.clamp(onMe(k, c.v[k], c) + jump(k), 25, 99), grLeg = a => { const i = E.LEGS.findIndex(g => a >= g[0]); return `<i class="grd"><u>${'<s class="f"></s>'.repeat(6 - i)}${'<s></s>'.repeat(i)}</u><span class="gw1">${E.LEGS[i][1]}</span></i>`; };
const canSpin = () => freeBody() ? true : bud() ? S.money - E.RESPIN >= E.reserve(openParts()) : S.re > 0;
const pips = () => `<div class="pips" role="img" aria-label="${filled()} of ${E.PARTS.length} parts">${E.PARTS.map((_, i) => `<i class="${i < filled() ? 'on' : ''}"></i>`).join('')}${bud() ? `<b class="cash num" aria-label="Money left">$<span id="cash">${S.money}</span></b>` : ''}</div>`;
const grows = p => p.r !== undefined && p.r < p.val; // a career rookie: r is where he starts, val is what he can become
const ARROW = '<svg viewBox="0 0 40 24" aria-hidden="true"><path d="M2 12h32M26 4l9 8-9 8" fill="none" stroke="currentColor" stroke-width="4.500" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const ready = (c, k) => { const g = c.v[k] - c.r[k]; return !S.career || !E.SK.includes(k) || c.v[k] < 60 ? '' : g >= 14 ? 'Raw as a rookie' : g >= 6 ? 'Needed time' : 'Ready right away'; };
const GRADES = [[93, 'All-time great'], [86, 'Elite'], [79, 'Great'], [71, 'Good'], [61, 'Average'], [0, 'Weak']]; // said before you choose, so it is never a blind pick. The exact number comes after
const grade = (v, d) => { const i = GRADES.findIndex(g => v >= g[0]); return `<i class="grd"><u>${'<s class="f"></s>'.repeat(6 - i)}${'<s></s>'.repeat(i)}</u><span class="gw1">${GRADES[i][1]}${d ? `<small class="${d > 0 ? 'g' : 'r'}">${d > 0 ? '+' : ''}${d}${i ? S.parts.at ? ' body' : ' size' : ''}</small>` : ''}</span></i>`; };
const val = (k, p) => k === 'ht' ? `<strong class="cond">${E.htStr(p.val)}</strong>` : k === 'en' ? `<span class="seal">Sealed</span>` : k === 'at' ? `<span class="seal">${legW(p.val)}</span>` : `<strong class="cond ${grows(p) ? 'gw' : ''}">${sized(k, p.r === undefined ? p.val : p.r)}${grows(p) ? `<small aria-label="can become ${sized(k, p.val)}"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M6 11V2M2 6l4-4 4 4" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>${sized(k, p.val)}</small>` : ''}</strong>`;
const plist = fresh => `<div class="plist scroll">${E.PARTS.map(({ k, n }) => { const p = S.parts[k]; return p ? `<div class="pr ${fresh === k ? 'new' : ''} ${bud() ? 'm' : ''}" style="${sw(p)}"><i></i><div><b>${n}</b><span>${esc(k === 'fi' && p.st ? last(p.n) : p.n)}${k === 'fi' && p.st ? `, ${E.STYLE[p.st].toLowerCase()}` : ''}</span></div>${bud() ? `<em class="num">$${p.cost}</em>` : ''}${val(k, p)}</div>` : `<div class="pr e"><i></i><div><b>${n}</b></div></div>`; }).join('')}</div>`;
screens.build = (fresh) => {
  if (S.cur) return choose(true);
  const done = filled() === E.PARTS.length, p = fresh && S.parts[fresh];
  const st = p ? fld(p.t, p.ty) : '--fa:#f47b2a;--fc:#141414';
  const me = show(`<div class="field">${pips()}
   ${p ? (fresh === 'ht' ? `<div class="toast bod"><span style="font-weight:700">${poss(esc(last(p.n)))} body</span><b class="cond num">${E.htStr(p.val)}</b><em>${KIND(p.val)[0]}</em></div>` : fresh === 'at' ? `<div class="toast word"><span style="font-weight:700">${poss(esc(last(p.n)))} legs</span><b class="cond">${legW(p.val)}</b><em class="on">${legs3(p.val) || 'Your skills stay what they are'}</em></div>` : fresh === 'en' ? `<div class="toast word"><span style="font-weight:700">${poss(esc(last(p.n)))} ${PN[fresh].toLowerCase()}</span><b class="cond">Sealed until the end</b></div>` : `<div class="toast"><span style="font-weight:700">${poss(esc(last(p.n)))} ${PN[fresh].toLowerCase()}</span>${grows(p) ? `<div class="grw2"><b class="cond num" id="tv">0</b><span class="to" id="tp">${ARROW}<b class="cond num" id="tq">${sized(fresh, p.r)}</b></span></div><em id="tn">Rookie, then his best</em>` : '<b class="cond" id="tv">0</b>'}</div>`) : `<div class="tname"><b class="wide" style="font-size:min(38px,4.100vh)">${done ? 'All eight parts are in' : filled() ? `${E.PARTS.length - filled()} to go` : bud() ? `$${E.BUDGET}. Body first.` : 'First, pick a body'}</b>${filled() ? '' : S.daily ? '<span style="margin:10px 0 0">Everyone gets these eight today. Your first finished season counts.</span>' : S.dare ? `<span style="margin:10px 0 0">The same eight ${esc(S.dare.n)} got. Score to beat: ${S.dare.sc}.</span>` : bud() ? '<span style="margin:10px 0 0">The dream: Rookie of the Year and a ring.</span>' : S.career ? '<span style="margin:10px 0 0">Then seven more parts, and you get the skills as rookies. Growing into the real thing is up to you.</span>' : '<span style="margin:10px 0 0">Then build around it, one spin at a time.</span>'}</div>`}
   ${fig(S.parts, { fresh: fresh === 'at' ? undefined : fresh, no: S.no, cls: fresh === 'at' ? 'hop' : fresh ? '' : 'idle', style: tall() })}</div>
   ${plist(fresh)}<div class="foot">${done ? `<button class="btn" data-a="tocombine">Go to the combine</button>` : `<button class="btn" data-a="spin">${bodyTurn() ? 'Spin for a body' : filled() > 1 ? 'Spin again' : 'Spin for a skill'}</button>`}</div>`, 'build', st); UI.tips.at(done ? 'done' : bud() ? 'budget' : 'start', '.pips');
  if (done) UI.tips.show('done'); else if (!filled()) UI.tips.show(bud() ? 'budget' : 'start'); else if (p && grows(p)) UI.tips.show('rookie');
  if (p && bud()) { const c = $('#cash'), from = S.money + p.cost; c.textContent = from; wait(350).then(() => { if (run !== me) return; if (Prefs.calm) c.textContent = S.money; else { const t0 = performance.now(); (function f(t) { if (!c.isConnected) return; const k = Math.min(1, (t - t0) / 700); c.textContent = Math.round(from + (S.money - from) * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(f); })(t0); } }); }
  if (p) Snd.play('pick'); if (p && $('#tv')) wait(450).then(async () => { if (run !== me) return; countUp($('#tv'), sized(fresh, p.r === undefined ? p.val : p.r), grows(p) ? 600 : 800); if (grows(p)) { await wait(750); if (run !== me) return; $('#tp').classList.add('on'); $('#tn').classList.add('on'); Snd.play('pick'); countUp($('#tq'), sized(fresh, p.val), 700, x => Math.max(sized(fresh, p.r), Math.round(x))); } if (sized(fresh, p.val) >= 90) wait(700).then(() => { if (run !== me) return; Snd.play('good'); confetti(['#ffffff', '#ffc72c', '#141414']); }); });
};
acts.spin = async () => {
  S.cur = E.spin(S.seen, S.seed); S.seen.push(S.cur); save();
  const n = 17, names = Array.from({ length: n }, (_, i) => i === n - 3 ? S.cur : E.spin()).map(E.pool);
  const me = show(`<div class="field">${pips()}<div class="reel"><div>${names.map(p => { const c = col(p.abbr, p.y); return `<p class="cond" style="--a:${c.a};--b:${c.b}"><i></i>${esc(nick(p.team))} ’${String(p.dec).slice(2)}s</p>`; }).join('')}</div></div>${fig(S.parts, { no: S.no, cls: 'idle', style: tall() })}</div>${plist()}<div class="foot"><button class="btn" disabled>Spinning</button></div>`, 'build', '--fa:#141414;--fc:#fff'); UI.tips.at(bud() ? 'budget' : 'start', '.pips');
  app.firstElementChild.classList.remove('in');
  const r = $('.reel'), h = r.clientHeight, end = -(64 * (n - 3) + 32 - h / 2);
  if (!Prefs.calm) { let was = 0; const el = r.firstElementChild; (function tick() { if (run !== me || !el.isConnected) return; const at = Math.floor(new DOMMatrixReadOnly(getComputedStyle(el).transform).m42 / 64); if (at !== was) { was = at; Snd.play('tick'); } requestAnimationFrame(tick); })(); }
  if (!Prefs.calm) await r.firstElementChild.animate([{ transform: `translateY(${h / 2 - 32}px)` }, { transform: `translateY(${end - 9}px)`, offset: .9 }, { transform: `translateY(${end}px)` }], { duration: 2300, easing: 'cubic-bezier(.22,.5,.12,1)', fill: 'forwards' }).finished;
  Snd.play('swish'); Prefs.buzz(18);
  await wait(180); if (run === me) choose();
};
function choose(quiet) {
  const p = E.pool(S.cur);
  show(`<div class="field">${quiet ? '' : '<div class="bloom"></div>'}${pips()}<div class="tname pop"><span>${esc(city(p.team))}, ${p.dec}s</span><b class="cond" style="font-size:min(clamp(40px,14.5vw,68px),${(138 / Math.max(...nick(p.team).split(' ').map(w => w.length))).toFixed(1)}vw)">${esc(nick(p.team))}</b></div>${fig(S.parts, { no: S.no, style: tall() })}</div>
  <div class="lh"><span>${bodyTurn() ? 'Whose body?' : 'Pick a player'}</span><button class="chip" data-a="respin" ${canSpin() ? '' : 'disabled'}>${freeBody() ? 'Free re-spin' : bud() ? `Re-spin, $${E.RESPIN}` : S.re ? 'Re-spin, 1 left' : 'Re-spin used'}</button></div>
  <div class="scroll">${bodyTurn() ? p.players.map((c, i) => [c, i]).sort((a, b) => b[0].v.ht - a[0].v.ht || (a[0].n < b[0].n ? -1 : 1)).map(([c, i], j) => `<button class="row bdy" data-a="open" data-v="${i}" style="animation-delay:${Math.min(j, 9) * 35 + 150}ms"><b>${esc(c.n)}</b><strong class="cond num">${E.htStr(c.v.ht)}</strong><em>${KIND(c.v.ht)[0]}, ${E.cm(c.v.ht)} cm</em></button>`).join('') : p.players.map((c, i) => `<button class="row" data-a="open" data-v="${i}" style="animation-delay:${Math.min(i, 9) * 35 + 150}ms"><b>${esc(c.n)}</b><em>${c.pos} · ${yr(c.y)}</em><span class="st">${['pts', 'reb', 'ast', 'stl', 'blk'].map((l, j) => `<span><b>${f1(c.s[j])}</b> ${l}</span>`).join('')}</span></button>`).join('')}<div style="height:env(safe-area-inset-bottom)"></div></div>`, 'build', quiet ? fld(p.abbr, p.y) : fld(p.abbr, p.y)); UI.tips.at(bodyTurn() ? 'body' : 'skill', '.pips');
  const scr = app.firstElementChild; scr.classList.remove('in'); UI.tips.show(bodyTurn() ? 'body' : 'skill') || bodyTurn() || (!S.parts.fi && UI.tips.show('style')) || (!S.parts.at && UI.tips.show('legs'));
  if (!quiet && !Prefs.calm) $('.field').style.background = '#141414';
}
acts.respin = () => { if (!canSpin()) return; if (freeBody()) S.bre = 0; else if (bud()) S.money -= E.RESPIN; else S.re = 0; S.cur = null; acts.spin(); };
let sel = null;
const XB = '<button class="x" data-a="close" aria-label="Close"><svg width="16" height="16" stroke="#141414" stroke-width="2.6" stroke-linecap="round"><path d="M2 2L14 14M14 2L2 14"/></svg></button>';
acts.open = v => {
  if (!S || !S.cur || $('#sh')) return; // a second press while the last sheet is still closing
  const p = E.pool(S.cur), c = p.players[+v]; sel = { c, k: null, p };
  if (bodyTurn()) { // the first pick: only the body, and what it does to everything that comes after
    const h = c.v.ht, K = KIND(h), w = document.createElement('div'); w.id = 'sh'; sel.k = 'ht';
    w.innerHTML = `<div class="scrim" data-a="close"></div><div class="sheet" role="dialog" aria-label="${esc(c.n)}">${XB}<h2 class="wide">${esc(c.n)}</h2><div class="bodh"><b class="cond num">${E.htStr(h)}</b><p><b>${K[0]}</b><span>${E.POSN[E.posOf(h)]}, ${E.cm(h)} cm</span></p></div><p class="sub">${K[1]}</p><h3>Compared with a 6'6" body</h3><div class="fxs">${effects(h)}</div><button class="btn" id="take" data-a="take">Take ${poss(esc(last(c.n)))} body${bud() ? ` for $${cost(c, 'ht')}` : ''}</button></div>`;
    app.firstElementChild.append(w); shown = performance.now(); UI.tips.sheet('body'); return;
  }
  const pc = (x, t) => x < 0 ? null : `${x}% ${t}`;
  const ev = { sh: [c.p3 >= 0 && c.a3 >= .1 ? `${c.p3}% on ${f1(c.a3)} threes` : 'Hardly shot threes'], fi: [E.STYLE[c.st], pc(c.p2, 'on twos')], pl: [`${f1(c.s[2])} assists`], re: [`${f1(c.s[1])} rebounds`], de: [`${f1(c.s[3])} steals, ${f1(c.s[4])} blocks`], at: [legsT(c.v.at)], en: [S.career ? 'You play as many seasons as he did. Hidden' : 'Seasons he played. Hidden'] };
  const w = document.createElement('div'); w.id = 'sh';
  w.innerHTML = `<div class="scrim" data-a="close"></div><div class="sheet" role="dialog" aria-label="${esc(c.n)}"><button class="x" data-a="close" aria-label="Close"><svg width="16" height="16" stroke="#141414" stroke-width="2.6" stroke-linecap="round"><path d="M2 2L14 14M14 2L2 14"/></svg></button><h2 class="wide">${esc(c.n)}</h2><p class="sub mute">${E.POSN[c.pos]}, ${yr(c.y)} ${esc(nick(p.team))}. ${f1(c.s[0])} points a game.${S.parts.ht.f ? ` He is ${E.htStr(c.v.ht)}, you are ${E.htStr(S.parts.ht.val)}.` : ''}${bud() ? ` You have <b style="color:var(--ink)">$${S.money}</b>, and ${openParts().length} part${openParts().length > 1 ? 's' : ''} to buy.` : ''}</p>
  <div class="parts">${E.PARTS.filter(x => x.k !== 'ht').map(({ k, n }) => { const t = S.parts[k]; const ok = !t && canBuy(c, k); return `<button class="part" data-a="part" data-v="${k}" ${ok ? '' : 'disabled'}><b>${n}${bud() && !t ? `<em class="num">$${cost(c, k)}</em>` : ''}</b>${!t && E.SK.includes(k) ? grade(seen1(k, c), seen1(k, c) - c.v[k]) : !t && k === 'at' ? grLeg(c.v.at) : ''}<span>${t ? 'You have ' + poss(esc(last(t.n))) : !ok ? 'Too much for your budget' : ev[k].filter(Boolean).join(', ') || 'Barely tested'}</span>${ok && ready(c, k) ? `<small class="rdy ${ready(c, k) === "Ready right away" ? "ok" : ready(c, k)[0]}">${ready(c, k)}</small>` : ''}</button>`; }).join('')}</div>
  <button class="btn" id="take" data-a="take" disabled>Choose a part to take</button></div>`;
  app.firstElementChild.append(w); shown = performance.now(); UI.tips.sheet('skill');
};
acts.close = () => { const w = $('#sh'); if (!w) return; if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur(); w.querySelectorAll('.scrim,.sheet').forEach(x => x.classList.add('bye')); setTimeout(() => w.remove(), 280); };
acts.part = (k, b) => { if (!sel || !$('#take')) return; sel.k = k; app.querySelectorAll('.part').forEach(x => x.classList.toggle('on', x === b)); const t = $('#take'); t.disabled = false; t.textContent = `Take ${poss(last(sel.c.n))} ${PN[k].toLowerCase()}${bud() ? ` for $${cost(sel.c, k)}` : ''}`; };
const onMe2 = (k, x, c) => S.parts.ht && S.parts.ht.f === 2 ? onMe(k, x, c) : x; // a run that started under the old rule keeps it
acts.take = async () => {
  if (!sel || !sel.k || S.parts[sel.k] || (bodyTurn() && sel.k !== 'ht')) return; const { c, k, p } = sel; if (!canBuy(c, k)) return; sel = null;
  S.parts[k] = { n: c.n, y: c.y, t: p.abbr, ty: p.y, val: onMe2(k, c.v[k], c), ...(k === 'ht' ? { f: 2 } : {}), ...(k === 'fi' && c.st ? { st: c.st } : {}), ...(S.career && E.SK.includes(k) ? { r: onMe2(k, c.r[k], c) } : {}), ...(E.SK.includes(k) && S.parts.ht.f === 2 ? { o: [S.career ? c.r[k] : c.v[k], c.v[k]], d: onMe(k, c.v[k], c) - c.v[k] } : {}) }; if (bud()) { S.parts[k].cost = cost(c, k); S.money -= S.parts[k].cost; } S.cur = null; save();
  Prefs.buzz(12);
  acts.close(); await wait(230); screens.build(k);
};

/* ---------- draft night ---------- */
const isRaw = () => !!S.parts.sh && S.parts.sh.r !== undefined; // careers start with real rookie numbers, everything else with the season you picked
const meB = () => E.build(E.startOf(S.parts)), pkB = () => E.build(E.peakOf(S.parts)); // today, and everything he could become
acts.tocombine = () => { // the class shows up and everybody gets measured
  const me = { n: S.n, v: E.startOf(S.parts), b: meB(), pot: isRaw() ? E.peakOf(S.parts) : undefined }, cls = E.draftClass(me, bud(), isRaw());
  S.cb = CB.run(cls, S.seed); S.cls = CB.pack(cls); go('combine');
};
screens.combine = () => UI.combine.show();
acts.todraft = () => {
  if (!S.cls) return acts.tocombine();
  const cls = CB.unpack(S.cls), mb = meB(), T = E.league(), d = E.runDraft(T, cls); E.join(T, d); S.T = T; delete S.cls;
  const mine = d.picks.find(p => p.c.me); S.pick = mine ? mine.no : 0;
  S.board = d.picks.map(p => ({ no: p.no, t: p.t, n: p.c.n, pos: p.c.pos, me: p.c.me }));
  S.watch = cls.filter(c => !c.me).sort((a, b) => b.look - a.look).slice(0, 8).map(c => ({ n: c.n, pos: c.pos }));
  S.rank = cls.filter(c => c.b.ovr > mb.ovr).length + 1; const top = cls.filter(c => !c.me).sort((a, b) => b.b.ovr - a.b.ovr)[0]; S.topR = { n: top.n, ovr: top.b.ovr }; if (isRaw()) { const mp = pkB().ovr; S.rankP = cls.filter(c => !c.me && E.build(c.pot || c.v).ovr > mp).length + 1; }
  go('draft');
};
screens.draft = async () => {
  const at = S.pick || 61;
  const me = show(`<div class="field clock"><div style="font-weight:700;font-size:17px">Draft night</div><div class="no cond" id="dn">61</div><div class="who"><b class="wide" id="dt">rookies. Sixty picks.</b><span id="dp" style="font-weight:600">${bud() ? `Everybody here was built on the same $${E.BUDGET}.` : 'Everybody has been measured. Nobody has seen the ratings.'}</span></div></div><div class="scroll" id="dl" style="padding-top:6px"><h3 style="padding-top:12px">Names the scouts like</h3>${S.watch.map(w => `<div class="dr" style="grid-template-columns:1fr auto"><b>${esc(w.n)}</b><span>${w.pos}</span></div>`).join('')}</div><div class="foot"><button class="btn light" data-a="skipd">Skip to my pick</button></div>`, 'dark', '--fa:#2a2a2a;--fc:#fff'); UI.tips.at('draft', '');
  skipD = false; await wait(1900); const scr = app.firstElementChild;
  for (const p of S.board) {
    if (run !== me) return; if (p.no >= at) break;
    if (skipD) { $('#dl').innerHTML = S.board.slice(Math.max(0, at - 9), at - 1).reverse().map(drow).join(''); break; }
    if (p.no === 1) $('#dl').innerHTML = '';
    const c = col(p.t); scr.style.cssText = fld(p.t); tint(); $('#dn').textContent = p.no; $('#dt').textContent = p.n; $('#dp').textContent = `${p.pos}, ${S.T[p.t].n}`;
    $('#dl').insertAdjacentHTML('afterbegin', drow(p)); while ($('#dl').children.length > 9) $('#dl').lastElementChild.remove();
    await wait(p.no < 4 ? 1000 : p.no > at - 3 ? 850 : 460);
  }
  if (run !== me) return;
  const t = E.myTeam(S.T), c = fld(t.t); $('.foot').style.visibility = 'hidden';
  if (S.pick) { scr.style.cssText = '--fa:#2a2a2a;--fc:#fff'; tint(); $('#dn').textContent = S.pick; $('#dt').textContent = t.n; $('#dp').textContent = 'are on the clock'; await wait(2000); }
  else { scr.style.cssText = '--fa:#2a2a2a;--fc:#fff'; tint(); $('#dn').textContent = '0'; $('#dt').textContent = 'Sixty names. Not yours.'; $('#dp').textContent = 'Then the phone rings.'; await wait(2400); }
  if (run !== me) return;
  const again = show(`<div class="top" style="font-weight:700;font-size:17px;opacity:.95">${S.pick ? `Pick ${S.pick}, ${esc(t.n)}` : `Undrafted. Signed by the ${esc(t.n)}`}</div><div class="mid" style="justify-content:flex-start;padding-top:10px"><h1 class="wide big">${esc(S.n)}</h1><p style="font-weight:600;font-size:17px">${S.pick ? `The ${esc(t.n)} take ${/^[aeiou]/i.test(E.POSN[meB().pos]) ? 'an' : 'a'} ${E.POSN[meB().pos].toLowerCase()} made of spare parts.` : 'One team saw a hole in their depth chart and picked up the phone.'}</p><div class="kit" style="flex:1;min-height:0;display:flex;justify-content:center">${fig(S.parts, { cls: 'idle', no: S.no, style: 'height:100%' })}</div></div><div class="foot"><button class="btn light" data-a="reveal">See what they got</button></div>`, 'wrap', c); UI.tips.at('draft', '', 1);
  wait(1100).then(() => { const w = $('.kit'); if (run !== again || !w) return; w.innerHTML = fig(suited(), { cls: 'idle', no: S.no, style: 'height:100%' }); mount(w); Snd.play('slam'); Prefs.buzz(18); if (!Prefs.calm) w.animate([{ transform: 'scale(1.09,.93)' }, { transform: 'scale(.97,1.04)' }, { transform: 'none' }], { duration: 420, easing: 'ease-out' }); });
  const k = col(t.t); if (S.pick && S.pick <= 30) { confetti([k.b, '#ffffff', '#f47b2a', '#ffc72c']); Snd.play('crowd'); } S.phase = 'reveal'; save();
};
const drow = p => { const c = col(p.t); return `<div class="dr" style="--a:${c.a};--b:${c.b}"><span class="cond">${p.no}</span><i></i><b>${esc(p.n)}</b><span>${p.pos}</span></div>`; };
let skipD = false; acts.skipd = () => { skipD = true; };
acts.reveal = () => screens.reveal();
screens.reveal = async () => {
  const b = meB(), pk = isRaw() ? pkB() : null, t = E.myTeam(S.T), px = roomy.matches ? Math.min(6, innerHeight * .74 / 107) : innerHeight < 700 ? 2 : 2.9, body = 1.056; // picture height over floor-to-crown height
  const me = show(`<div class="top"><h2 class="wide" style="font-size:28px">${esc(S.n)}</h2></div>
  <div class="ovr"><div class="ov cond num" id="ov">??</div><div><b style="font-size:19px">${pk ? 'Overall today' : 'Overall'}</b><p id="rl">${E.htStr(b.ht)}, ${E.POSN[b.pos].toLowerCase()}. The last thing nobody knows.</p></div></div>
  <div class="reveal"><div class="ruler" style="height:${px * 107}px">${[60, 66, 72, 78, 84, 90].map(i => `<span style="bottom:${i * px}px"><em>${E.htStr(i)}</em></span>`).join('')}<div class="mark" style="bottom:${b.ht * px}px;opacity:1"></div>${fig(suited(), { no: S.no, style: `height:${78 * body * px}px;transform:scale(${(b.ht / 78).toFixed(3)})` })}</div><div class="bars" id="br"></div></div>
  <div class="foot"><button class="btn light" data-a="team" id="nx" style="visibility:hidden">Meet your team</button></div>`, 'wrap', fld(t.t));
  S.phase = 'reveal'; save(); UI.tips.at('reveal', '');
  await wait(900); if (run !== me) return;
  const br = $('#br'); // one skill at a time, then the number they add up to
  for (const k of E.SK) { br.insertAdjacentHTML('beforeend', `<div class="bar"><div><span>${PN[k]}</span><span class="num">${Math.round(b.e[k])}${pk && Math.round(pk.e[k]) > Math.round(b.e[k]) ? `<em>${ARROW}${Math.round(pk.e[k])}</em>` : ''}</span></div><u class="${pk ? 'pt' : ''}"><i style="width:${b.e[k]}%"></i>${pk && pk.e[k] > b.e[k] ? `<s style="left:${b.e[k]}%;width:${pk.e[k] - b.e[k]}%"></s>` : ''}</u></div>`); Snd.play('pick'); await wait(420); if (run !== me) return; }
  br.insertAdjacentHTML('beforeend', `<p style="font-size:14px;font-weight:600;line-height:1.3">${pk ? 'Striped is what you can grow into. Your height is already in these.' : 'Your height is already in these.'}</p>`);
  await wait(1000); if (run !== me) return;
  const ov = $('#ov'); countUp(ov, E.oz(b.ovr), 1700); await wait(1750); if (run !== me) return;
  Snd.play('slam'); Prefs.buzz(24); if (!Prefs.calm) ov.animate([{ transform: 'scale(1.22)' }, { transform: 'scale(.96)' }, { transform: 'none' }], { duration: 420, easing: 'ease-out' });
  $('#rl').textContent = S.rank === 1 ? 'Best in the class.' : `${ord(S.rank)} best in a class of 61.`; if (S.rank <= 3) { const c = col(t.t); confetti([c.b, '#ffffff', '#ffc72c']); }
  if (pk && S.rankP === 1) { await wait(900); if (run !== me) return; $('#rl').insertAdjacentHTML('beforeend', '<span class="cbn">Nobody in the class has more potential.</span>'); Snd.play('good'); } // how good he could get stays a secret
  $('#nx').style.visibility = '';
};

/* ---------- team ---------- */
acts.team = () => go('team');
const role = (p, t, m = p.m) => m >= 31 || (m >= 22 && !t.r.some(x => x !== p && x.pos === E.vsDepth(p, t.r).pos && x.m >= m)) ? 'You start tonight' : m >= 25 ? 'In the rotation, pushing to start' : m >= 16 ? 'Off the bench' : m >= 9 ? 'Spot minutes' : 'End of the bench';
const depthHtml = (t, p) => { const at = E.vsDepth(p, t.r).pos; const L = t.r.filter(x => x === p || x.pos === at).sort((a, b) => b.m - a.m).slice(0, 5); if (!L.includes(p)) L[4] = p; return { at, h: L.map(x => `<div class="dp ${x.me ? 'me' : ''}"><b>${esc(x.n)}</b><span class="cond">${E.oz(x.ovr)}</span><span class="mute">${Math.round(x.m)} min</span></div>`).join('') }; };
screens.team = () => {
  const t = E.myTeam(S.T), p = E.meOf(S.T), d = depthHtml(t, p), rk = E.ranked(S.T).indexOf(t) + 1; const others = t.r.filter(x => !x.me && x.pos !== d.at).sort((a, b) => b.ovr - a.ovr).slice(0, 3);
  show(`<div class="field" style="padding-bottom:22px"><button class="chip dk tsk" data-a="player" data-v="team">Your skills</button><div style="font-weight:700">${esc(city(t.n))}</div><div class="cond" style="font-size:min(72px,18vw);margin:8px 0 14px">${esc(nick(t.n))}</div><p style="font-weight:600;font-size:17px">${role(p, t)}. Projected ${ord(rk)} of 30 teams.</p></div>
  <div class="scroll"><h3>${E.POSN[d.at]} minutes</h3><div class="depth">${d.h}</div><h3>Best of the rest</h3><div class="depth">${others.map(x => `<div class="dp"><b>${esc(x.n)}</b><span class="cond">${E.oz(x.ovr)}</span><span class="mute">${x.pos}</span></div>`).join('')}</div></div>
  <div class="foot"><button class="btn" data-a="tip">Plan the season</button><button class="btn sec" data-a="myteam" data-v="team">See the whole team</button></div>`, '', fld(t.t)); UI.tips.show('team'); UI.tips.at('team', '');
};
acts.tip = () => { if (!(S.car && S.car.year > 1)) { S.se = E.newSeason(S.T); S.slot = 0; if (S.career && !S.car) C.start(S); M.open(S); } go('plan'); };
screens.plan = () => { if (!S.nx && !S.se.plan) { S.nx = 1; save(); } return S.nx ? UI.rd.plan() : UI.mo.plan(); };
const vet = () => !!(S.car && S.car.year > 1); // any season after the first

/* ---------- season ---------- */
const STOPS = E.STOPS;
let fast = false;
const strip = (log, n = 82) => { const mx = Math.max(24, ...log.map(g => g.box ? g.box[0] : 0)); return Array.from({ length: n }, (_, i) => log[i] ? bar(log[i], mx) : '<i class="t"></i>').join(''); };
const bar = (g, mx) => g.box ? `<i class="${g.w ? 'w' : ''}" style="height:${Math.max(4, g.box[0] / mx * 100)}%"></i>` : `<i class="s"></i>`;
const two = (a, id) => `<div class="sb2"><div><b class="cond" ${id ? 'id="a3"' : ''}>${f1(a[3])}</b><span>steals</span></div><div><b class="cond" ${id ? 'id="a4"' : ''}>${f1(a[4])}</b><span>blocks</span></div></div>`; // the defensive half of the box score
const pl = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
function line(g) { const o = nick(S.T[g.o].n); const r = `${g.w ? 'Beat' : 'Lost to'} the ${o}, ${Math.max(g.my, g.op)}–${Math.min(g.my, g.op)}`; return g.box ? `${pl(g.box[0], 'point')}, ${pl(g.box[1], 'rebound')}, ${pl(g.box[2], 'assist')}, ${pl(g.box[3], 'steal')}, ${pl(g.box[4], 'block')}<em>${r}</em>` : (h => `${g.sit}${h && S.se.out ? `, ${pl(S.se.out, 'more game')}` : ''}. ${h ? esc(h.why) : 'You watched from the bench'}.<em>${r}</em>`)((S.se.hurt || []).slice(-1).find(x => x.inj === g.sit)); }
const who = () => ({ parts: S.parts, no: S.no, pick: S.pick });
screens.season = async () => {
  const se = S.se, V = !!se.v5; if (S.bc) return UI.big(); if (S.call) return ringing(); if (se.mo) return UI.mo.moment(); if (se.swap) return UI.mo.swap(); if (se.day >= 82) return seasonEnd(); // V: a season with a plan. Older saves finish the old way
  if (!V && vet()) while (S.slot < STOPS.length && S.slot !== 1 && S.slot !== 3 && !(S.slot === 4 && se.prom.length)) S.slot++; // two calls a year, three if you owe somebody
  const t = E.myTeam(S.T); let mx = Math.max(24, ...se.log.map(g => g.box ? g.box[0] : 0));
  const me = show(`<div class="field"><div class="rec"><b class="cond num" id="wl">${t.w}–${t.l}</b><span id="sd"></span></div><div class="tnr"><span>${esc(t.n)}</span></div></div>
  <div class="mid2"><div class="avgs"><div><b class="cond" id="a0">0</b><span>points</span></div><div><b class="cond" id="a1">0</b><span>rebounds</span></div><div><b class="cond" id="a2">0</b><span>assists</span></div>${two(E.avg(se), 1)}</div>
  <div><div class="strip" id="sp">${strip(se.log)}</div><div style="display:flex;justify-content:space-between;font-size:13px;color:var(--mute);padding-top:6px"><span>Points per game. Color is a win.</span><span class="num gmn" id="gn"></span></div></div>${V ? `<div class="enr"><span>Energy</span><u class="enb" id="en"><i></i></u><b class="num" id="ep"></b></div>` : ''}<div class="hgh" id="hg"><span>Season highs</span>${['pts', 'reb', 'ast', 'stl', 'blk'].map((n, i) => `<div><b class="cond num" id="h${i}">0</b><em>${n}</em></div>`).join('')}</div><div class="last" id="ls"></div></div>
  <div class="foot"><div class="modes"><button class="btn sec" data-a="pause">${S.nx && !se.moved && se.day >= 10 && se.day <= 53 ? 'Pause or move' : S.car && se.day >= 28 && se.day <= 54 && G.open(S).ok ? 'Pause, call GM' : 'Pause'}</button><button class="btn" data-a="fast">Skip ahead</button></div></div>`, 'season', fld(t.t)); UI.tips.at('live', '');
  const paint = g => { const a = E.avg(se); $('#wl').textContent = `${t.w}–${t.l}`; [0, 1, 2, 3, 4].forEach(i => $('#a' + i).textContent = f1(a[i])); $('#gn').textContent = `${se.day} of 82`; if (se.day > 3) $('#sd').innerHTML = `${ord(E.seedOf(S.T, t.t))} in the ${t.conf}`; if (V) { const n = Math.round(se.en), u = $('#en'); u.className = 'enb' + (n < 35 ? ' lo' : n < 60 ? ' mi' : ''); u.firstChild.style.width = n + '%'; $('#ep').textContent = n + '%'; } if (g) $('#ls').innerHTML = line(g); hs(g); };
  let hv = [0, 0, 0, 0, 0]; const hs = g => { const B = LG.highs(se.log); for (let i = 0; i < 5; i++) { const v = B[i] ? B[i].v : 0, e = $('#h' + i); if (!e || v === hv[i]) continue; hv[i] = v; e.textContent = v; if (g && se.day > 4) { const p = e.parentNode; p.classList.remove('nw'); void p.offsetWidth; p.classList.add('nw'); } } };
  if (S.car && !S.car.focus) S.car.focus = E.SK.filter(k => C.room(S, k) >= 1).sort((a, b) => C.pace(S, b) - C.pace(S, a))[0]; // until you choose one yourself
  paint(se.log[se.log.length - 1]); fast = Prefs.get('season') === 'fast'; await wait(se.day ? 500 : 900);
  if (V) return live(me, se, t, mx, paint);
  const stop = STOPS[S.slot] || 82;
  while (se.day < stop) {
    if (run !== me) return;
    const g = E.simDay(S.T, se); M.game(S, g); const gz = S.car && C.practice(S); save(); if (gz) gained(S.car.focus); if (g.box && g.box[0] > mx) { mx = g.box[0]; $('#sp').innerHTML = strip(se.log); } else { const x = $('#sp').children[g.d]; if (x) x.outerHTML = bar(g, mx); }
    paint(g);
    if (!fast) await wait(g.box && g.box[0] >= mx && se.day > 8 ? (vet() ? 260 : 520) : vet() ? 62 : 150); else if (se.day % 3 === 0) await wait(28);
  }
  save(); await wait(500); if (run !== me) return;
  if (S.slot === 3 && !se.as) { se.as = E.allStar(S.T, se); save(); if (se.as.in) return allStar(); }
  if (S.slot < STOPS.length) { const heard = store.get('spareparts-calls') || []; S.call = E.nextCall(S.T, se, S.slot, { ...who(), seen: heard }); store.set('spareparts-calls', [S.call.id, ...heard.filter(x => x !== S.call.id)].slice(0, 125)); save(); return ringing(); }
  seasonEnd();
};
/* game after game, until something happens to you */
async function live(me, se, t, mx, paint) {
  const heard = store.get('spareparts-calls') || [], W = { ...who(), seen: heard }; let had = se.day ? se.feed.length : 0;
  const news = async () => { if (se.feed.length === had) return; const L = se.feed.slice(had); had = se.feed.length; for (const f of L) { if (run !== me) return; $('#ls').innerHTML = UI.mo.said(f); Snd.play(f.good ? 'good' : 'bad'); await hold(se.auto ? f.long ? 1500 : 500 : f.long ? 3400 : fast ? 1500 : 1500 + f.t.length * 22); } }; // long enough to read, and then on
  if (se.auto) fast = true;
  for (;;) {
    if (run !== me) return; if (se.late && !se.tight && !se.mo) { se.late = 0; const g = se.log[se.log.length - 1]; M.game(S, g); E.textFor(S.T, se, g, W); } const at = E.myTeam(S.T), k = MO.step(S, W); save(); if (E.myTeam(S.T) !== at && !se.swap) paint(); await news(); if (run !== me) return;
    if (k === 'call') store.set('spareparts-calls', [S.call.id, ...heard.filter(x => x !== S.call.id)].slice(0, 125));
    if (se.auto && k) { if (k === 'mo') MO.auto(S); else if (k === 'big') BIG.auto(S); else if (k === 'swap') se.swap = null; else { const c = S.call; E.miss(S.T, se, c); S.call = null; } save(); if (E.myTeam(S.T) !== t) return screens.season(); continue; }
    if (k) { await wait(fast ? 250 : 650); if (run === me) screens.season(); return; }
    if (se.day >= 82) break; if (se.day >= 55 && !se.as) { se.as = E.allStar(S.T, se); save(); if (se.as.in && !se.auto) { await wait(400); return run === me && allStar(); } }
    const g = E.simDay(S.T, se), gz = S.car && C.practice(S); if (gz) gained(S.car.focus); if (se.tight) { se.late = 1; save(); continue; } // nobody knows how this one ends yet
    M.game(S, g); E.textFor(S.T, se, g, W); save();
    if (g.box && g.box[0] > mx) { mx = g.box[0]; $('#sp').innerHTML = strip(se.log); } else { const x = $('#sp').children[g.d]; if (x) x.outerHTML = bar(g, mx); } paint(g);
    if (!fast) await wait(g.box && g.box[0] >= mx && se.day > 8 ? (vet() ? 260 : 520) : vet() ? 62 : 150); else if (se.day % 3 === 0) await wait(28);
    const top = se.auto ? [] : LG.high(S, g); if (top.length) { $('#ls').innerHTML = `<strong class="nhi">New ${top.some(x => x.career) ? 'career' : 'season'} high</strong> ${top.map(x => `${x.v} ${x.n}`).join(' and ')}<em>${g.w ? 'Beat' : 'Lost to'} the ${nick(S.T[g.o].n)}, ${Math.max(g.my, g.op)}–${Math.min(g.my, g.op)}</em>`; Snd.play('good'); await hold(fast ? 750 : 1300); if (run !== me) return; }
  }
  save(); await wait(500); if (run === me) seasonEnd();
}
acts.playout = () => { S.se.auto = 1; save(); Snd.play('tap'); screens.season(); };
acts.fast = (_, b) => { fast = true; b.disabled = true; b.textContent = 'Skipping'; };
acts.pause = () => { save(); Snd.play('tap'); K.player('season'); };
acts.season = () => screens.season();
function gained(k) { const f = $('.tnr'); if (!f) return; const o = f.querySelector('.gnd'); if (o) o.remove(); const d = document.createElement('div'); d.className = 'gnd'; d.textContent = `+1 ${PN[k].toLowerCase()}`; f.append(d); Snd.play('good'); setTimeout(() => d.remove(), 2600); }
function allStar() {
  const a = E.avg(S.se);
  show(`<div class="mid"><div class="cond" style="font-size:min(35vw,160px)">All-Star</div><p style="font-size:20px;font-weight:650;line-height:1.35">${vet() ? ((n => n ? `All-Star number ${n + 1}.` : 'Your first one.')(S.car.hist.filter(h => h.add.includes('All-Star')).length)) + (S.se.as.start ? ' Voted a starter.' : '') : S.se.as.start ? `Voted a starter. As a rookie.` : `A rookie, on the ${E.myTeam(S.T).conf} bench with the best players alive.`} ${f1(a[0])} points, ${f1(a[1])} rebounds, ${f1(a[2])} assists, ${f1(a[3])} steals and ${f1(a[4])} blocks at the break.</p></div><div class="foot"><button class="btn" data-a="season">Back to work</button></div>`, 'wrap', '--fa:#ffc72c;--fc:#141414'); UI.tips.at('fans', '');
  confetti(['#141414', '#ffffff', '#f47b2a']);
}

const ringing = () => UIphone.ringing();

const UI = { $, app, esc, acts, wait, show, fig, suited, legW, fld, col, on, store, tint, cap: s => s.charAt(0).toUpperCase() + s.slice(1), get calm() { return Prefs.calm; }, nick, city, last, poss, ord, f1, pl, countUp, confetti, strip, PN, yr, save, S: () => S, run: () => run, look: () => lookOf(), build: () => S.car ? C.body(S) : meB(), go: p => go(p), shown: v => { shown = v === undefined ? performance.now() : v; }, buzz: x => Prefs.buzz(x), full: () => { warned = 0; noSave(); }, hung: () => K.hung(), stop: () => UIrecap.stop(), recap: () => UIrecap.start(), prize: x => UIrecap.prize(x), lumOk: (a, b) => UIrecap.lumOk(a, b), sound: soundBtn, quick: () => { shown = 0; }, forget: () => { UIphone.quiet(); S = null; X.found(); home(); }, gear: () => St.button, homeParts: () => homeP, homeLook: () => homeL };
const X = UI.X = extras(UI), St = settings(UI), TP = UI.tips = firstTips(UI), UIphone = UI.phone = phone(UI), UIrecap = recap(UI), K = UI.K = careerUI(UI); UI.back = K.back; UI.combine = combineUI(UI); UI.front = frontUI(UI); moneyUI(UI); UI.mo = momentsUI(UI); UI.lg = leagueUI(UI); UI.po = playoffsUI(UI); UI.big = bigUI(UI); UI.rd = roadsUI(UI);
screens.summer = () => K.summer(); screens.cwrap = () => { if (!S.car.fin) UIrecap.reset(); K.wrap(); };

/* ---------- end of season and playoffs ---------- */
function seasonEnd() {
  if (!S.P) { S.A = E.awards(S.T, S.se); S.P = E.bracket(S.T); save(); }
  const t = E.myTeam(S.T), sd = E.seedOf(S.T, t.t), a = E.avg(S.se), inn = E.mySeries(S.T, S.P), pi = S.P.playin.find(x => x.teams.includes(t.t));
  const line = inn ? (pi ? 'You survived the play-in. Now it gets real.' : `The ${ord(sd)} seed in the ${t.conf}. You're in the playoffs.`) : pi ? 'You lost in the play-in. That\'s the season.' : `${ord(sd)} in the ${t.conf}. No playoffs this year.`;
  show(`<div class="field" style="padding-bottom:24px"><div style="font-weight:700">Regular season over</div><div class="cond" style="font-size:min(31vw,138px);margin-top:10px">${t.w}–${t.l}</div><p style="font-weight:650;font-size:18px;margin-top:12px">${line}</p></div>
  <div class="season" style="flex:1;display:flex;flex-direction:column;min-height:0"><div class="mid2"><div class="avgs"><div><b class="cond">${f1(a[0])}</b><span>points</span></div><div><b class="cond">${f1(a[1])}</b><span>rebounds</span></div><div><b class="cond">${f1(a[2])}</b><span>assists</span></div>${two(a)}</div><div><div class="strip">${strip(S.se.log)}</div><p style="font-size:14px;padding-top:8px" class="mute">${S.se.gp} games, ${Math.round(S.se.min / Math.max(1, S.se.gp))} minutes a night.</p>${(m => m ? `<p class="mst">${esc(m)}</p>` : '')(MO.missed(S.se))}</div></div></div>
  <div class="foot"><button class="btn" data-a="${inn ? 'po' : 'towrap'}">${inn ? 'Go to the playoffs' : 'See your season'}</button></div>`, '', fld(t.t)); UI.tips.at(inn ? 'playoffs' : 'awards', '');
}
acts.po = () => go('playoffs');
screens.playoffs = () => {
  if (S.P && S.P.fin) return UI.po.minute(); if (S.P && S.P.ask) return UI.po.ask();
  const P = S.P, t = E.myTeam(S.T), s = E.mySeries(S.T, P); if (!s) return P && P.champ && LG.run(S) ? acts.poafter() : go('wrap');
  const me = s.a === t.t, o = me ? s.b : s.a, w = me ? s.w : [s.w[1], s.w[0]], os = me ? s.sb : s.sa;
  { const v = PO.verdict(S, s); if (v) { s.said = v; s.sat = s.g.length; save(); } else if (s.said && s.g.length > s.sat) { s.said = ''; } }
  const bd = x => { const c = col(x); return `<div class="bdg cond" style="--a:${c.a};--b:${c.b};--c:${on(c.a)}">${x}</div>`; };
  const over = s.win; const won = over === t.t; const champ = won && P.round === 3;
  show(`<div class="field" style="padding-bottom:20px"><button class="chip dk tsk" data-a="league" data-v="playoffs">Teams</button><div style="font-weight:700;margin-bottom:14px">${E.RN[P.round]}</div><div class="ser"><div>${bd(t.t)}<span>${esc(nick(t.n))}</span></div><div class="cond num">${w[0]}–${w[1]}</div><div>${bd(o)}<span>${os} ${esc(nick(S.T[o].n))}</span></div></div></div>
  <div class="scroll" id="gl">${s.said ? `<p class="psaid">${esc(s.said)}</p>` : ''}${s.g.length ? s.g.map((g, i) => gRow(g, i, me)).reverse().join('') : `<div class="mid" style="height:100%"><p class="wide" style="font-size:27px">First to four.</p><p class="mute" style="font-size:17px">They won ${S.T[o].w} games and play ${S.T[o].net > t.net + 2 ? 'better than you do. Somebody has to get hot.' : S.T[o].net < t.net - 2 ? 'worse than you do. Finish it early.' : 'about as well as you do. Coin flip.'}</p></div>`}</div>
  <div class="foot">${over ? `<button class="btn" data-a="${champ || !won ? 'poend' : 'pnext'}">${champ ? 'Lift the trophy' : won ? `On to the ${E.RN[P.round + 1].replace('NBA ', '').toLowerCase()}` : 'See your playoffs'}</button>` : `<button class="btn" data-a="game">Play game ${s.g.length + 1}</button>${vet() ? '<div class="two"><button class="btn sec" data-a="series">Finish series</button><button class="btn sec" data-a="allpo">Finish playoffs</button></div>' : '<button class="btn sec" data-a="series">Play out the series</button>'}`}</div>`, '', fld(t.t)); UI.tips.at('playoffs', '', 1);
  app.firstElementChild.classList.remove('in');
};
const gRow = (g, i, me) => { const my = me ? g.a : g.b, op = me ? g.b : g.a; return `<div class="gm"><span class="cond" style="color:${my > op ? 'var(--win)' : 'var(--mute)'}">${my}–${op}</span><span>Game ${i + 1}<br><span class="mute" style="font-size:14px">${g.fin ? my > op ? 'Close win' : 'Close loss' : my > op ? 'Win' : 'Loss'}</span></span><em>${g.box ? `${g.box[0]} pts, ${g.box[1]} reb, ${g.box[2]} ast<br>${g.box[3]} stl, ${g.box[4]} blk` : ''}</em></div>`; };
acts.game = () => { const s = E.mySeries(S.T, S.P); if (!s.win) E.playGame(S.T, S.se, S.P, s, S); save(); screens.playoffs(); };
acts.series = async () => { const s = E.mySeries(S.T, S.P); while (!s.win) { E.playGame(S.T, S.se, S.P, s); save(); screens.playoffs(); const me = run; app.querySelectorAll('.foot').forEach(f => f.style.visibility = s.win ? '' : 'hidden'); await wait(420); if (run !== me) return; } };
acts.allpo = () => { const t = E.myTeam(S.T).t; for (;;) { const s = E.mySeries(S.T, S.P); while (!s.win) E.playGame(S.T, S.se, S.P, s); if (s.win !== t || S.P.round === 3) break; E.finishRound(S.T, S.se, S.P); } save(); screens.playoffs(); };
acts.pnext = () => { E.finishRound(S.T, S.se, S.P); save(); screens.playoffs(); };
acts.poend = () => { while (!S.P.champ) E.finishRound(S.T, S.se, S.P); save(); const t = E.myTeam(S.T); if (S.P.champ !== t.t) return acts.poafter(); Snd.play('crowd');
  const c = col(t.t); show(`<div class="mid"><div class="cond" style="font-size:min(23vw,104px)">Champions</div><p style="font-size:20px;font-weight:650">${esc(S.n)} and the ${esc(t.n)}. ${t.w} wins, then sixteen more.</p><div style="flex:1;min-height:0;display:flex;justify-content:center;max-height:52%">${fig(suited(), { cls: 'idle', no: S.no, style: 'height:100%' })}</div></div><div class="foot"><button class="btn light" data-a="poafter">See your playoffs</button></div>`, 'wrap', fld(t.t)); UI.tips.at('awards', ''); confetti([c.b, '#ffffff', '#ffc72c', '#f47b2a']); };

/* ---------- the recap ---------- */
acts.towrap = () => {
  while (!S.P.champ) E.finishRound(S.T, S.se, S.P);
  if (vet()) return K.finish();
  if (!S.V) {
    S.V = E.verdict(S.T, S.se, S.A, S.P); S.V.type = E.typeOf(S.T, S.se, S.A, S.P, meB()); const t = E.myTeam(S.T), past = store.get(PAST) || [];
    past.unshift({ mode: S.mode || '', sc: S.V.sc, n: S.n, t: t.n, w: t.w, l: t.l, a: E.avg(S.se).map(x => +x.toFixed(1)), pick: S.pick, add: S.V.add.map(x => x[0]), ovr: E.meOf(S.T).ovr, v: S.V.t, ty: S.V.type.n }); store.set(PAST, past.slice(0, 40)); S.X = X.record(S);
  }
  UIrecap.reset(); go('wrap');
};
screens.wrap = () => { if (!S.V) return acts.towrap(); UIrecap.start(); };
/* straight back into the spins with the same player: new ones, or the same teams with new choices */
acts.rerun = v => { UIrecap.stop(); const { n, no, look, mode, seed, dare } = S; S = blank({ n, no, look, mode, seed: v === 'same' && seed !== undefined ? seed : X.newSeed(), dare: v === 'same' ? dare : undefined }); go('build'); };
acts.again = () => { UIrecap.stop(); if (S && S.car && S.car.fin && S.kept === 0) { S.car.fin = null; save(); S = null; return home(); } store.del(KEY); S = null; home(); };
addEventListener('keydown', e => { if (document.getElementById('tip')) return; if (e.key === 'Escape') acts.close(); if (S && $('.taps')) { if (e.key === 'ArrowRight') { e.preventDefault(); acts.next(); } if (e.key === 'ArrowLeft') { e.preventDefault(); acts.prev(); } } });

/* if something does break, say so instead of doing nothing */
const broke = () => { if (document.getElementById('oops')) return; const b = document.createElement('button'); b.id = 'oops'; b.textContent = 'Something broke. Press here to reload, your player is saved.'; b.onclick = () => location.reload(); document.body.append(b); };
addEventListener('error', e => { if (e.message && !/ResizeObserver|Script error/.test(e.message)) broke(); }); addEventListener('unhandledrejection', e => { if (e.reason instanceof TypeError || e.reason instanceof ReferenceError) { if (!/fetch|load|network|decod|play/i.test(e.reason.message)) broke(); } });

/* ---------- no zooming, anywhere ---------- */
for (const t of ['gesturestart', 'gesturechange', 'gestureend', 'dblclick']) document.addEventListener(t, e => e.preventDefault(), { passive: false });
document.addEventListener('touchmove', e => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
addEventListener('wheel', e => { if (e.ctrlKey) e.preventDefault(); }, { passive: false });

const hot = window.claude && window.claude.hot; if (hot && hot.snapshot) hot.snapshot(() => ({ on: !!S && !$('.home') }));
async function start(d) {
  let dead = 0;
  try { const r = await fetch('data.json' + Q); if (!r.ok) throw 0; E.init(await r.json()); await Body.load(p => { const l = document.getElementById('load'); if (l && !dead) l.textContent = `Lacing up, ${Math.round(p * 100)}%`; }, [lookOf(), { ...Body.START, ...((store.get(KEY) || {}).look || {}) }]); }
  catch (e) { const l = document.getElementById('load'); dead = 1; if (l) { l.textContent = 'The game did not load all the way. Check your connection.'; l.insertAdjacentHTML('afterend', '<button class="btn" id="rel" style="margin-top:16px;max-width:260px">Try again</button>'); document.getElementById('rel').onclick = () => location.reload(); } return; }
  X.found(); X.readLink(); if (d && d.on && store.get(KEY)) acts.resume(); else home();
}
if (hot && hot.ready) hot.ready(start); else start(hot && hot.data);
}
