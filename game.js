/* Built Different screens. The rules live in engine.js, this file only shows them. */
{
const VERSION = '0.7', KEY = 'spareparts-run', PAST = 'spareparts-past';
const app = document.getElementById('app');
const $ = (q, r) => (r || app).querySelector(q);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = ms => new Promise(r => setTimeout(r, calm ? Math.min(ms, 60) : ms));
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }, del(k) { try { localStorage.removeItem(k); } catch (e) {} } };
let S = null, run = 0, shown = 0; // run changes with every screen, so old timers stop themselves
const save = () => store.set(KEY, S);
const PN = Object.fromEntries(E.PARTS.map(p => [p.k, p.n]));
const last = n => { const w = n.split(' '); return w.length > 2 && /^(Jr\.|Sr\.|I+|IV)$/.test(w[w.length - 1]) ? w.slice(1).join(' ') : w.slice(1).join(' ') || n; };
const nick = n => /Trail Blazers$/.test(n) ? 'Trail Blazers' : n.split(' ').pop();
const city = n => n.slice(0, n.length - nick(n).length).trim();
const yr = y => `${y - 1}–${String(y).slice(2)}`;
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
/* once drafted, the jersey belongs to whoever he plays for */
const suited = () => { const t = E.myTeam(S.T); return { ...S.parts, de: { ...S.parts.de, t: t.t, ty: 2027, team: nick(t.n).replace('Trail ', '') } }; };
const ANY = ['CHI', 'LAL', 'BOS', 'SAC', 'ORL', 'MIA', 'PHO', 'SEA', 'TOR', 'CHO', 'NYK', 'UTA', 'GSW', 'HOU', 'MIL', 'IND', 'DEN', 'POR'];
const rndPart = () => ({ t: E.pick(ANY), ty: E.pick([1986, 1996, 2006, 2026]) });

/* ---------- screen helpers ---------- */
function show(html, cls = '', style = '') { run++; shown = performance.now(); app.innerHTML = `<div class="scr in ${cls}" style="${style}">${html}</div>`; mount(); return run; }
function countUp(el, to, ms = 900, fmt = Math.round) {
  if (!el) return; if (calm) { el.textContent = fmt(to); return; }
  const t0 = performance.now(); const st = t => { if (!el.isConnected) return; const k = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - k, 4); el.textContent = fmt(to * e); if (k < 1) requestAnimationFrame(st); }; requestAnimationFrame(st);
}
function confetti(cols) {
  if (calm) return; const cv = document.createElement('canvas'); cv.className = 'conf'; $('.scr').append(cv); const W = cv.width = app.clientWidth, H = cv.height = app.clientHeight, x = cv.getContext('2d');
  const P = Array.from({ length: 110 }, () => ({ x: W / 2 + (E.rnd() - .5) * W * .5, y: H * .42, vx: (E.rnd() - .5) * 11, vy: -7 - E.rnd() * 11, r: E.rnd() * 6, s: 5 + E.rnd() * 7, c: E.pick(cols) })); const t0 = performance.now();
  (function go(t) { if (!cv.isConnected) return; x.clearRect(0, 0, W, H); P.forEach(p => { p.vy += .32; p.vx *= .985; p.x += p.vx; p.y += p.vy; p.r += .12; x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2 * Math.abs(Math.cos(p.r * 2)) + 1); x.restore(); }); if (t - t0 < 3600) requestAnimationFrame(go); else cv.remove(); })(t0);
}
const acts = {};
app.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled || !app.contains(b) || performance.now() - shown < 350 || +getComputedStyle(b).opacity < .5) return; acts[b.dataset.a](b.dataset.v, b); }); // the pause stops a double tap landing on the next screen
function go(phase) { S.phase = phase; save(); screens[phase](); }

/* ---------- home ---------- */
const screens = {};
function home() {
  slots = []; const homeLook = lookOf();
  const past = store.get(PAST) || [], saved = store.get(KEY), p = {}; E.PARTS.forEach(x => p[x.k] = rndPart());
  const me = show(`<svg class="seams" viewBox="0 0 400 800" preserveAspectRatio="xMidYMid slice" fill="none" stroke="#dd6417" stroke-width="6"><path d="M-40 470C120 420 300 420 440 500M230 -20C190 240 190 560 260 820M-60 90C130 220 130 640 -70 780M460 60C320 220 330 620 470 740"/></svg>
  <div class="ver">v${VERSION}</div>
  <div class="top"><h1 class="wide">Built<br>Different</h1><p>Build a rookie out of real NBA players. Nobody has ever won MVP and a ring in the same rookie season.</p></div>
  <div class="figwrap">${fig(p, { cls: 'idle', no: 23, look: homeLook })}</div>
  <div class="foot">${saved && saved.phase ? `<button class="btn" data-a="resume">Continue with ${esc(saved.n)}</button>` : ''}<div class="modes"><button class="btn ${saved && saved.phase ? 'light' : ''}" data-a="fresh">${saved && saved.phase ? 'New player' : 'Build a player'}</button><button class="btn light" data-a="fresh" data-v="budget">$${E.BUDGET} budget</button></div>
  ${past.length ? `<button class="btn sec" data-a="past">Past builds</button>` : ''}</div>`, 'home');
  if (!calm) (async () => { while (true) { await wait(1900); if (run !== me) return; const k = E.pick(E.PARTS).k; p[k] = rndPart(); const w = $('.figwrap'); w.innerHTML = fig(p, { fresh: k, no: 23, cls: 'idle', look: homeLook }); mount(w); } })();
}
acts.home = home;
acts.resume = () => { S = store.get(KEY); screens[S.phase](); };
/* ---------- the creator ---------- */
let mk = null; // name, number, look and the open tab while you create
const KIT = { a: '#f7f7f7', b: '#141414' };
const kitParts = () => { const p = {}; E.PARTS.forEach(x => p[x.k] = { c: KIT }); return p; };
const TABS = [['who', 'Name'], ['hair', 'Hair'], ['hc', 'Hair color'], ['beard', 'Beard'], ['face', 'Expression'], ['skin', 'Skin'], ['eyes', 'Eyes'], ['tat', 'Tattoos'], ['extra', 'Extras']];
const EXTRA = [['ear', 'Earrings', ['None', 'Hoops', 'Studs']], ['glass', 'Glasses', ['None', 'Goggles', 'Shades', 'Round']]];
const TOGGLE = [['band', 'Headband'], ['chain', 'Chain'], ['black', 'Eye black']];
acts.fresh = mode => {
  const o = store.get('spareparts-name') || {}; mk = { n: E.madeUp(18), own: (o.own !== undefined ? o.own : o.n) || '', no: o.no || '1', look: { ...Body.START, ...(o.look || {}) }, tab: 'who', mode: mode === 'budget' ? 'budget' : '' };
  show(`<div class="top mkh"><h2 class="wide">Who are you building?</h2><button class="chip" data-a="shuffle">Shuffle</button></div>
  <div class="figwrap" id="pv"><div class="fig" id="mf"><canvas></canvas></div></div>
  <div class="foot mk"><div class="tabs" role="tablist">${TABS.map(([k, n]) => `<button role="tab" data-a="tab" data-v="${k}">${n}</button>`).join('')}</div><div class="opts" id="op"></div><button class="btn" data-a="begin">Start spinning</button></div>`, 'who', '--fa:#f47b2a;--fc:#141414');
  acts.tab('who');
};
const paintMk = () => Body.draw($('#mf canvas'), kitParts(), { look: mk.look, no: mk.no || '0', zoom: 1.7 });
acts.tab = k => {
  mk.tab = k; app.querySelectorAll('.tabs button').forEach(b => { const on = b.dataset.v === k; b.setAttribute('aria-selected', on); if (on) b.scrollIntoView({ inline: 'center', block: 'nearest', behavior: calm ? 'auto' : 'smooth' }); });
  $('#pv').dataset.zoom = k === 'who' || k === 'tat' ? '' : 'head'; const L = mk.look, op = $('#op'); op.className = 'opts o-' + k; const sw = (list, key) => list.map(c => `<button class="sw ${c === 'team' ? 'team' : ''}" data-a="set" data-v="${key}:${c}" aria-pressed="${L[key] === c}" aria-label="${c === 'team' ? 'Team color' : key}" style="${c === 'team' ? '' : `background:${c}`}">${c === 'team' ? 'Team' : ''}</button>`).join('');
  const pics = (names, key) => names.map((n, i) => `<button class="pic" data-a="set" data-v="${key}:${i}" aria-pressed="${L[key] === i}"><canvas data-k="${key}" data-i="${i}"></canvas><span>${n}</span></button>`).join('');
  op.innerHTML = k === 'who' ? `<div class="fields"><label>Name<span class="nmw"><input id="nm" maxlength="18" autocomplete="off" autocapitalize="words" value="${esc(mk.n)}" placeholder="Your name"><button class="dice" data-a="rename" aria-label="Suggest another name"><svg viewBox="0 0 24 24" width="26" height="26"><rect x="2" y="2" width="20" height="20" rx="5" fill="currentColor"/><g fill="#fff"><circle cx="7.5" cy="7.5" r="1.9"/><circle cx="16.5" cy="7.5" r="1.9"/><circle cx="12" cy="12" r="1.9"/><circle cx="7.5" cy="16.5" r="1.9"/><circle cx="16.5" cy="16.5" r="1.9"/></g></svg></button></span></label><label>Number<input id="no" inputmode="numeric" maxlength="2" value="${esc(mk.no)}"></label></div>${mk.own ? `<button class="own" data-a="own">Use ${esc(mk.own)} again</button>` : ''}`
    : k === 'hair' ? pics(Body.HAIR, 'hair') : k === 'beard' ? pics(Body.BEARD, 'beard') : k === 'face' ? pics(Body.FACE, 'face')
    : k === 'hc' ? sw(Body.HAIRC, 'hc') : k === 'skin' ? sw(Body.SKINS, 'skin') : k === 'eyes' ? sw(Body.EYES, 'eyes')
    : k === 'tat' ? Body.TATS.map((n, i) => `<button class="tx" data-a="set" data-v="tat:${i}" aria-pressed="${L.tat === i}">${n}</button>`).join('')
    : `<div class="tg">${TOGGLE.map(([key, n]) => `<button class="tx" data-a="tog" data-v="${key}" aria-pressed="${!!L[key]}">${n}</button>`).join('')}</div>` + EXTRA.map(([key, n, o]) => `<div class="ex"><b>${n}</b><div>${o.map((t, i) => `<button class="tx" data-a="set" data-v="${key}:${i}" aria-pressed="${L[key] === i}">${t}</button>`).join('')}</div></div>`).join('');
  op.scrollLeft = 0; op.scrollTop = 0; const sel = op.querySelector('[aria-pressed=true]'); if (sel && k !== 'extra') sel.scrollIntoView({ inline: 'center', block: 'nearest' });
  if (k === 'who') { $('#nm').oninput = e => { mk.n = e.target.value; mk.typed = true; }; $('#no').oninput = e => { e.target.value = mk.no = e.target.value.replace(/\D/g, ''); paintMk(); }; }
  paintMk(); shots();
};
acts.rename = (_, b) => { mk.n = E.madeUp(18); mk.typed = false; const i = $('#nm'); i.value = mk.n; if (!calm) { b.firstElementChild.animate([{ transform: 'rotate(0) scale(1)' }, { transform: 'rotate(200deg) scale(1.2)' }, { transform: 'rotate(360deg) scale(1)' }], { duration: 420, easing: 'ease-out' }); i.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'ease-out' }); } };
acts.own = () => { mk.n = mk.own; mk.typed = true; $('#nm').value = mk.n; };
let shotRun = 0;
async function shots() { // the little portraits, one per frame so nothing stutters
  const me = ++shotRun, list = [...app.querySelectorAll('.pic canvas')]; for (const cv of list) { await new Promise(r => requestAnimationFrame(r)); if (me !== shotRun || !cv.isConnected) return; const l = { ...mk.look, [cv.dataset.k]: +cv.dataset.i }; if (cv.dataset.k === 'hair' && l.hc === 'team') l.hc = Body.HAIRC[2]; Body.head(cv, l, KIT); cv.classList.add('on'); }
}
acts.set = v => { const i = v.indexOf(':'), k = v.slice(0, i), x = v.slice(i + 1); mk.look[k] = /^\d+$/.test(x) ? +x : x; app.querySelectorAll(`[data-a=set][data-v^="${k}:"]`).forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v)); paintMk(); bounce(); };
acts.tog = (k, b) => { mk.look[k] = mk.look[k] ? 0 : 1; b.setAttribute('aria-pressed', !!mk.look[k]); paintMk(); bounce(); };
const bounce = () => { if (!calm) $('#mf').animate([{ scale: '1 1' }, { scale: '1.025 .965' }, { scale: '.99 1.015' }, { scale: '1 1' }], { duration: 340, easing: 'ease-out' }); };
acts.shuffle = () => { mk.look = Body.random(); if (!mk.typed) mk.n = E.madeUp(18); acts.tab(mk.tab); bounce(); };
acts.begin = () => {
  const n = mk.n.trim() || 'Rookie', no = mk.no || '0'; store.set('spareparts-name', { n, no, look: mk.look, own: mk.typed ? n : mk.own });
  S = { v: 1, n, no, look: mk.look, mode: mk.mode, money: mk.mode ? E.BUDGET : undefined, parts: {}, seen: [], re: 1, cur: null }; document.activeElement && document.activeElement.blur(); go('build');
};

/* ---------- building ---------- */
const filled = () => Object.keys(S.parts).length;
const bud = () => S.mode === 'budget', openParts = () => E.PARTS.map(p => p.k).filter(k => !S.parts[k]);
const cost = (c, k) => E.price(k, c.v[k]), canBuy = (c, k) => !bud() || cost(c, k) <= E.maxSpend(S.money, openParts(), k);
const canSpin = () => bud() ? S.money - E.RESPIN >= E.reserve(openParts()) : S.re > 0;
const pips = () => `<div class="pips" aria-label="${filled()} of 7 parts">${E.PARTS.map((_, i) => `<i class="${i < filled() ? 'on' : ''}"></i>`).join('')}${bud() ? `<b class="cash num" aria-label="Money left">$<span id="cash">${S.money}</span></b>` : ''}</div>`;
const val = (k, p) => k === 'ht' || k === 'en' ? `<span class="seal">Sealed</span>` : `<strong class="cond">${p.val}</strong>`;
const plist = fresh => `<div class="plist scroll">${E.PARTS.map(({ k, n }) => { const p = S.parts[k]; return p ? `<div class="pr ${fresh === k ? 'new' : ''} ${bud() ? 'm' : ''}" style="${sw(p)}"><i></i><div><b>${n}</b><span>${esc(p.n)}</span></div>${bud() ? `<em class="num">$${p.cost}</em>` : ''}${val(k, p)}</div>` : `<div class="pr e"><i></i><div><b>${n}</b></div></div>`; }).join('')}</div>`;
screens.build = (fresh) => {
  if (S.cur) return choose(true);
  const done = filled() === 7, p = fresh && S.parts[fresh];
  const st = p ? fld(p.t, p.ty) : '--fa:#f47b2a;--fc:#141414';
  const me = show(`<div class="field">${pips()}
   ${p ? (fresh === 'ht' || fresh === 'en' ? `<div class="toast word"><span style="font-weight:700">${poss(esc(last(p.n)))} ${PN[fresh].toLowerCase()}</span><b class="cond">${fresh === 'ht' ? 'Sealed until the draft' : 'Sealed until the end'}</b></div>` : `<div class="toast"><span style="font-weight:700">${poss(esc(last(p.n)))} ${PN[fresh].toLowerCase()}</span><b class="cond" id="tv">0</b></div>`) : `<div class="tname"><b class="wide" style="font-size:38px">${done ? 'All seven parts are in' : filled() ? `${7 - filled()} to go` : bud() ? `Seven parts. $${E.BUDGET}.` : 'Seven spins. Seven parts.'}</b>${bud() && !filled() ? '<span style="margin:10px 0 0">The dream: Rookie of the Year and a ring.</span>' : ''}</div>`}
   ${fig(S.parts, { fresh, no: S.no, cls: fresh ? '' : 'idle' })}</div>
   ${plist(fresh)}<div class="foot">${done ? `<button class="btn" data-a="todraft">Enter the draft</button>` : `<button class="btn" data-a="spin">${filled() ? 'Spin again' : 'Spin'}</button>`}</div>`, 'build', st);
  if (p && bud()) { const c = $('#cash'), from = S.money + p.cost; c.textContent = from; wait(350).then(() => { if (run !== me) return; if (calm) c.textContent = S.money; else { const t0 = performance.now(); (function f(t) { if (!c.isConnected) return; const k = Math.min(1, (t - t0) / 700); c.textContent = Math.round(from + (S.money - from) * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(f); })(t0); } }); }
  if (p && $('#tv')) wait(450).then(() => run === me && countUp($('#tv'), p.val, 800));
};
acts.spin = async () => {
  S.cur = E.spin(S.seen); S.seen.push(S.cur); save();
  const n = 17, names = Array.from({ length: n }, (_, i) => i === n - 3 ? S.cur : E.spin()).map(E.pool);
  const me = show(`<div class="field">${pips()}<div class="reel"><div>${names.map(p => { const c = col(p.abbr, p.y); return `<p class="cond" style="--a:${c.a};--b:${c.b}"><i></i>${esc(nick(p.team))} ’${String(p.dec).slice(2)}s</p>`; }).join('')}</div></div>${fig(S.parts, { no: S.no, cls: 'idle' })}</div>${plist()}<div class="foot"><button class="btn" disabled>Spinning</button></div>`, 'build', '--fa:#141414;--fc:#fff');
  app.firstElementChild.classList.remove('in');
  const r = $('.reel'), h = r.clientHeight, end = -(64 * (n - 3) + 32 - h / 2);
  if (!calm) await r.firstElementChild.animate([{ transform: `translateY(${h / 2 - 32}px)` }, { transform: `translateY(${end - 9}px)`, offset: .9 }, { transform: `translateY(${end}px)` }], { duration: 2300, easing: 'cubic-bezier(.22,.5,.12,1)', fill: 'forwards' }).finished;
  await wait(180); if (run === me) choose();
};
function choose(quiet) {
  const p = E.pool(S.cur);
  show(`<div class="field">${quiet ? '' : '<div class="bloom"></div>'}${pips()}<div class="tname pop"><span>${esc(city(p.team))}, ${p.dec}s</span><b class="cond" style="font-size:min(clamp(40px,14.5vw,68px),${(138 / Math.max(...nick(p.team).split(' ').map(w => w.length))).toFixed(1)}vw)">${esc(nick(p.team))}</b></div>${fig(S.parts, { no: S.no })}</div>
  <div class="lh"><span>Pick a player</span><button class="chip" data-a="respin" ${canSpin() ? '' : 'disabled'}>${bud() ? `Re-spin, $${E.RESPIN}` : S.re ? 'Re-spin, 1 left' : 'Re-spin used'}</button></div>
  <div class="scroll">${p.players.map((c, i) => `<button class="row" data-a="open" data-v="${i}" style="animation-delay:${Math.min(i, 9) * 35 + 150}ms"><b>${esc(c.n)}</b><em>${c.pos} · ${yr(c.y)}</em><span class="st">${['pts', 'reb', 'ast', 'stl', 'blk'].map((l, j) => `<span><b>${f1(c.s[j])}</b> ${l}</span>`).join('')}</span></button>`).join('')}<div style="height:env(safe-area-inset-bottom)"></div></div>`, 'build', quiet ? fld(p.abbr, p.y) : fld(p.abbr, p.y));
  const scr = app.firstElementChild; scr.classList.remove('in');
  if (!quiet && !calm) $('.field').style.background = '#141414';
}
acts.respin = () => { if (!canSpin()) return; if (bud()) S.money -= E.RESPIN; else S.re = 0; S.cur = null; acts.spin(); };
let sel = null;
acts.open = v => {
  const p = E.pool(S.cur), c = p.players[+v]; sel = { c, k: null, p };
  const pc = (x, t) => x < 0 ? null : `${x}% ${t}`;
  const ev = { sh: [c.p3 >= 0 && c.a3 >= .1 ? `${c.p3}% from three, ${f1(c.a3)} tries` : 'Hardly shot threes'], fi: [pc(c.p2, 'on twos')], pl: [`${f1(c.s[2])} assists`], re: [`${f1(c.s[1])} rebounds`], de: [`${f1(c.s[3])} steals, ${f1(c.s[4])} blocks`], ht: ['Hidden, take a guess'], en: ['Seasons played. Hidden, take a guess'] };
  const w = document.createElement('div'); w.id = 'sh';
  w.innerHTML = `<div class="scrim" data-a="close"></div><div class="sheet" role="dialog" aria-label="${esc(c.n)}"><button class="x" data-a="close" aria-label="Close"><svg width="16" height="16" stroke="#141414" stroke-width="2.6" stroke-linecap="round"><path d="M2 2L14 14M14 2L2 14"/></svg></button><h2 class="wide">${esc(c.n)}</h2><p class="sub mute">${E.POSN[c.pos]}, ${yr(c.y)} ${esc(nick(p.team))}. ${f1(c.s[0])} points a game.${bud() ? ` You have <b style="color:var(--ink)">$${S.money}</b>, and ${openParts().length} part${openParts().length > 1 ? 's' : ''} to buy.` : ''}</p>
  <div class="parts">${E.PARTS.map(({ k, n }) => { const t = S.parts[k]; const ok = !t && canBuy(c, k); return `<button class="part ${k === 'en' ? 'w' : ''}" data-a="part" data-v="${k}" ${ok ? '' : 'disabled'}><b>${n}${bud() && !t ? `<em class="num">$${cost(c, k)}</em>` : ''}</b><span>${t ? 'You have ' + poss(esc(last(t.n))) : !ok ? 'Too much for your budget' : ev[k].filter(Boolean).join(', ') || 'Barely tested'}</span></button>`; }).join('')}</div>
  <button class="btn" id="take" data-a="take" disabled>Choose a part to take</button></div>`;
  app.firstElementChild.append(w); shown = performance.now();
};
acts.close = () => { const w = $('#sh'); if (!w) return; w.querySelectorAll('.scrim,.sheet').forEach(x => x.classList.add('bye')); setTimeout(() => w.remove(), 280); };
acts.part = (k, b) => { sel.k = k; app.querySelectorAll('.part').forEach(x => x.classList.toggle('on', x === b)); const t = $('#take'); t.disabled = false; t.textContent = `Take ${poss(last(sel.c.n))} ${PN[k].toLowerCase()}${bud() ? ` for $${cost(sel.c, k)}` : ''}`; };
acts.take = async () => {
  if (!sel || !sel.k || S.parts[sel.k]) return; const { c, k, p } = sel; if (!canBuy(c, k)) return; sel = null;
  S.parts[k] = { n: c.n, y: c.y, t: p.abbr, ty: p.y, val: c.v[k] }; if (bud()) { S.parts[k].cost = cost(c, k); S.money -= S.parts[k].cost; } S.cur = null; save();
  if (navigator.vibrate) try { navigator.vibrate(12); } catch (e) {}
  acts.close(); await wait(230); screens.build(k);
};

/* ---------- draft night ---------- */
const meB = () => E.build(Object.fromEntries(E.PARTS.map(p => [p.k, S.parts[p.k].val])));
acts.todraft = () => {
  const me = { n: S.n, v: Object.fromEntries(E.PARTS.map(p => [p.k, S.parts[p.k].val])), b: meB() };
  const T = E.league(), cls = E.draftClass(me, bud()), d = E.runDraft(T, cls); E.join(T, d); S.T = T;
  const mine = d.picks.find(p => p.c.me); S.pick = mine ? mine.no : 0;
  S.board = d.picks.map(p => ({ no: p.no, t: p.t, n: p.c.n, pos: p.c.pos, me: p.c.me }));
  S.watch = cls.filter(c => !c.me).sort((a, b) => b.look - a.look).slice(0, 8).map(c => ({ n: c.n, pos: c.pos }));
  S.rank = cls.filter(c => c.b.ovr > me.b.ovr).length + 1; const top = cls.filter(c => !c.me).sort((a, b) => b.b.ovr - a.b.ovr)[0]; S.topR = { n: top.n, ovr: top.b.ovr };
  go('draft');
};
screens.draft = async () => {
  const at = S.pick || 61;
  const me = show(`<div class="field clock"><div style="font-weight:700;font-size:17px">Draft night</div><div class="no cond" id="dn">61</div><div class="who"><b class="wide" id="dt">rookies. Sixty picks.</b><span id="dp" style="font-weight:600">${bud() ? `Everybody here was built on the same $${E.BUDGET}.` : 'Scouts have seen the tape. Nobody has seen the numbers.'}</span></div></div><div class="scroll" id="dl" style="padding-top:6px"><h3 style="padding-top:12px">Names the scouts like</h3>${S.watch.map(w => `<div class="dr" style="grid-template-columns:1fr auto"><b>${esc(w.n)}</b><span>${w.pos}</span></div>`).join('')}</div><div class="foot"><button class="btn light" data-a="skipd">Skip to my pick</button></div>`, 'dark', '--fa:#2a2a2a;--fc:#fff');
  skipD = false; await wait(1900); const scr = app.firstElementChild;
  for (const p of S.board) {
    if (run !== me) return; if (p.no >= at) break;
    if (skipD) { $('#dl').innerHTML = S.board.slice(Math.max(0, at - 9), at - 1).reverse().map(drow).join(''); break; }
    if (p.no === 1) $('#dl').innerHTML = '';
    const c = col(p.t); scr.style.cssText = fld(p.t); $('#dn').textContent = p.no; $('#dt').textContent = p.n; $('#dp').textContent = `${p.pos}, ${S.T[p.t].n}`;
    $('#dl').insertAdjacentHTML('afterbegin', drow(p)); while ($('#dl').children.length > 9) $('#dl').lastElementChild.remove();
    await wait(p.no < 4 ? 1000 : p.no > at - 3 ? 850 : 460);
  }
  if (run !== me) return;
  const t = E.myTeam(S.T), c = fld(t.t); $('.foot').style.visibility = 'hidden';
  if (S.pick) { scr.style.cssText = '--fa:#2a2a2a;--fc:#fff'; $('#dn').textContent = S.pick; $('#dt').textContent = t.n; $('#dp').textContent = 'are on the clock'; await wait(2000); }
  else { scr.style.cssText = '--fa:#2a2a2a;--fc:#fff'; $('#dn').textContent = '0'; $('#dt').textContent = 'Sixty names. Not yours.'; $('#dp').textContent = 'Then the phone rings.'; await wait(2400); }
  if (run !== me) return;
  const again = show(`<div class="top" style="font-weight:700;font-size:17px;opacity:.95">${S.pick ? `Pick ${S.pick}, ${esc(t.n)}` : `Undrafted. Signed by the ${esc(t.n)}`}</div><div class="mid" style="justify-content:flex-start;padding-top:10px"><h1 class="wide big">${esc(S.n)}</h1><p style="font-weight:600;font-size:17px">${S.pick ? `The ${esc(t.n)} take ${/^[aeiou]/i.test(E.POSN[meB().pos]) ? 'an' : 'a'} ${E.POSN[meB().pos].toLowerCase()} made of spare parts.` : 'One team saw a hole in their depth chart and picked up the phone.'}</p><div style="flex:1;min-height:0;display:flex;justify-content:center">${fig(suited(), { fresh: S.pick ? 'de' : '', cls: 'idle', no: S.no, style: 'height:100%' })}</div></div><div class="foot"><button class="btn light" data-a="reveal">See what they got</button></div>`, 'wrap', c);
  const k = col(t.t); if (S.pick && S.pick <= 30) confetti([k.b, '#ffffff', '#f47b2a', '#ffc72c']); S.phase = 'reveal'; save();
};
const drow = p => { const c = col(p.t); return `<div class="dr" style="--a:${c.a};--b:${c.b}"><span class="cond">${p.no}</span><i></i><b>${esc(p.n)}</b><span>${p.pos}</span></div>`; };
let skipD = false; acts.skipd = () => { skipD = true; };
acts.reveal = () => screens.reveal();
screens.reveal = async () => {
  const b = meB(), t = E.myTeam(S.T), px = innerHeight < 700 ? 2 : 2.9, body = 1.2; // picture height over floor-to-crown height
  const me = show(`<div class="top"><h2 class="wide" style="font-size:28px">${esc(S.n)}</h2></div>
  <div class="ovr"><div class="ov cond num" id="ov">??</div><div><b style="font-size:19px">Overall</b><p id="rl">Still sealed. Height goes first.</p></div></div>
  <div class="reveal"><div class="ruler" style="height:${px * 107}px">${[60, 66, 72, 78, 84, 90].map(i => `<span style="bottom:${i * px}px"><em>${E.htStr(i)}</em></span>`).join('')}<div class="mark" id="mk"></div>${fig(suited(), { no: S.no, style: `height:${78 * body * px}px;transform:scale(.72)` })}</div><div class="bars" id="br"></div></div>
  <div class="foot"><button class="btn light" data-a="team" id="nx" style="visibility:hidden">Meet your team</button></div>`, 'wrap', fld(t.t));
  S.phase = 'reveal'; save();
  await wait(900); if (run !== me) return;
  $('.fig').style.transform = `scale(${(b.ht / 78).toFixed(3)})`; $('#mk').style.cssText = `bottom:${b.ht * px}px;opacity:1`;
  $('#rl').textContent = `${E.htStr(b.ht)} (${E.cm(b.ht)} cm), ${E.POSN[b.pos].toLowerCase()}. Thanks to ${last(S.parts.ht.n).replace(/\.$/, '')}.`;
  await wait(1100); if (run !== me) return;
  $('#br').innerHTML = E.SK.map((k, i) => `<div class="bar"><div><span>${PN[k]}</span><span class="num">${Math.round(b.e[k])}</span></div><u><i style="width:${b.e[k]}%;animation-delay:${i * 90}ms"></i></u></div>`).join('') + `<p style="font-size:14px;font-weight:600;line-height:1.3">Height moved everything except shooting.</p>`;
  await wait(900); if (run !== me) return;
  countUp($('#ov'), b.ovr, 1300); await wait(1400); if (run !== me) return;
  $('#rl').insertAdjacentHTML('beforeend', S.rank === 1 ? ' Best in the class.' : ` ${ord(S.rank)} best in the class.`);
  $('#nx').style.visibility = '';
};

/* ---------- team ---------- */
acts.team = () => go('team');
const role = m => m >= 31 ? 'You start tonight' : m >= 25 ? 'In the rotation, pushing to start' : m >= 16 ? 'Off the bench' : m >= 9 ? 'Spot minutes' : 'End of the bench';
const depthHtml = (t, p) => { const at = E.vsDepth(p, t.r).pos; const L = t.r.filter(x => x === p || x.pos === at).sort((a, b) => b.m - a.m).slice(0, 5); if (!L.includes(p)) L[4] = p; return { at, h: L.map(x => `<div class="dp ${x.me ? 'me' : ''}"><b>${esc(x.n)}</b><span class="cond">${x.ovr}</span><span class="mute">${Math.round(x.m)} min</span></div>`).join('') }; };
screens.team = () => {
  const t = E.myTeam(S.T), p = E.meOf(S.T), d = depthHtml(t, p), rk = E.ranked(S.T).indexOf(t) + 1; const others = t.r.filter(x => !x.me && x.pos !== d.at).sort((a, b) => b.ovr - a.ovr).slice(0, 3);
  show(`<div class="field" style="padding-bottom:22px"><div style="font-weight:700">${esc(city(t.n))}</div><div class="cond" style="font-size:min(72px,18vw);margin:8px 0 14px">${esc(nick(t.n))}</div><p style="font-weight:600;font-size:17px">${role(p.m)}. Projected ${ord(rk)} of 30 teams.</p></div>
  <div class="scroll"><h3>${E.POSN[d.at]} minutes</h3><div class="depth">${d.h}</div><h3>Best of the rest</h3><div class="depth">${others.map(x => `<div class="dp"><b>${esc(x.n)}</b><span class="cond">${x.ovr}</span><span class="mute">${x.pos}</span></div>`).join('')}</div></div>
  <div class="foot"><button class="btn" data-a="tip">Start the season</button></div>`, '', fld(t.t));
};
acts.tip = () => { S.se = E.newSeason(S.T); S.slot = 0; go('season'); };

/* ---------- season ---------- */
const STOPS = [20, 52, 68];
let fast = false;
const strip = (log, n = 82) => { const mx = Math.max(24, ...log.map(g => g.box ? g.box[0] : 0)); return Array.from({ length: n }, (_, i) => log[i] ? bar(log[i], mx) : '<i class="t"></i>').join(''); };
const bar = (g, mx) => g.box ? `<i class="${g.w ? 'w' : ''}" style="height:${Math.max(4, g.box[0] / mx * 100)}%"></i>` : `<i class="s"></i>`;
const pl = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
function line(g) { const o = nick(S.T[g.o].n); const r = `${g.w ? 'Beat' : 'Lost to'} the ${o}, ${Math.max(g.my, g.op)}–${Math.min(g.my, g.op)}`; return g.box ? `${pl(g.box[0], 'point')}, ${pl(g.box[1], 'rebound')}, ${pl(g.box[2], 'assist')}<em>${r}</em>` : `${g.sit}. You watched from the bench<em>${r}</em>`; }
screens.season = async () => {
  const se = S.se; if (S.call) return ringing(); if (se.day >= 82) return seasonEnd();
  const t = E.myTeam(S.T); let mx = Math.max(24, ...se.log.map(g => g.box ? g.box[0] : 0));
  const me = show(`<div class="field"><div class="rec"><b class="cond num" id="wl">${t.w}–${t.l}</b><span id="sd"></span></div><div style="font-weight:700;font-size:17px;margin-top:10px">${esc(t.n)}</div></div>
  <div class="mid2"><div class="avgs"><div><b class="cond" id="a0">0</b><span>points</span></div><div><b class="cond" id="a1">0</b><span>rebounds</span></div><div><b class="cond" id="a2">0</b><span>assists</span></div></div>
  <div><div class="strip" id="sp">${strip(se.log)}</div><div style="display:flex;justify-content:space-between;font-size:13px;color:var(--mute);padding-top:6px"><span>Points per game. Colour is a win.</span><span class="num gmn" id="gn"></span></div></div><div class="last" id="ls"></div></div>
  <div class="foot"><button class="btn" data-a="fast">${se.day ? 'Skip ahead' : 'Skip to the next call'}</button></div>`, 'season', fld(t.t));
  const paint = g => { const a = E.avg(se); $('#wl').textContent = `${t.w}–${t.l}`; [0, 1, 2].forEach(i => $('#a' + i).textContent = f1(a[i])); $('#gn').textContent = `${se.day} of 82`; if (se.day > 3) $('#sd').innerHTML = `${ord(E.seedOf(S.T, t.t))} in the ${t.conf}`; if (g) $('#ls').innerHTML = line(g); };
  paint(se.log[se.log.length - 1]); fast = false; await wait(se.day ? 500 : 900);
  const stop = STOPS[S.slot] || 82;
  while (se.day < stop) {
    if (run !== me) return;
    const g = E.simDay(S.T, se); if (g.box && g.box[0] > mx) { mx = g.box[0]; $('#sp').innerHTML = strip(se.log); } else { const x = $('#sp').children[g.d]; if (x) x.outerHTML = bar(g, mx); }
    paint(g); if (!fast) await wait(g.box && g.box[0] >= mx && se.day > 8 ? 520 : 150); else if (se.day % 3 === 0) await wait(28);
  }
  save(); await wait(500); if (run !== me) return;
  if (S.slot === 1 && !se.as) { se.as = E.allStar(S.T, se); save(); if (se.as.in) return allStar(); }
  if (S.slot < 3) { const heard = store.get('spareparts-calls') || []; S.call = E.nextCall(S.T, se, S.slot, { parts: S.parts, no: S.no, seen: heard }); store.set('spareparts-calls', [S.call.id, ...heard.filter(x => x !== S.call.id)].slice(0, 95)); save(); return ringing(); }
  seasonEnd();
};
acts.fast = (_, b) => { fast = true; b.disabled = true; b.textContent = 'Skipping'; };
acts.season = () => screens.season();
function allStar() {
  const a = E.avg(S.se);
  show(`<div class="mid"><div class="cond" style="font-size:min(35vw,160px)">All-Star</div><p style="font-size:20px;font-weight:650;line-height:1.35">${S.se.as.start ? `Voted a starter. As a rookie.` : `A rookie, on the ${E.myTeam(S.T).conf} bench with the best players alive.`} ${f1(a[0])} points, ${f1(a[1])} rebounds and ${f1(a[2])} assists at the break.</p></div><div class="foot"><button class="btn" data-a="season">Back to work</button></div>`, 'wrap', '--fa:#ffc72c;--fc:#141414');
  confetti(['#141414', '#ffffff', '#f47b2a']);
}

/* ---------- calls ---------- */
const AGENT = 'Dana Reyes';
function ringing() {
  show(`<div class="mid" style="text-align:center;gap:64px"><div class="ava cond">DR</div><div><h2 class="wide" style="font-size:33px">${AGENT}</h2><p style="font-size:17px;color:#c4c4c4;margin-top:6px">Your agent is calling</p></div></div><div class="foot"><button class="btn answer" data-a="pickup">Answer</button></div>`, 'call');
  if (navigator.vibrate) try { navigator.vibrate([120, 80, 120]); } catch (e) {}
}
acts.pickup = () => {
  const c = S.call;
  show(`<div class="top chead"><div class="ava sm cond">DR</div><div>${AGENT}<span>${esc(c.title)}</span></div></div><div class="mid scroll" style="justify-content:safe center">${c.lines.map((l, i) => `<p class="say" style="animation-delay:${i * 1.1 + .15}s">${esc(l)}</p>`).join('')}</div><div class="foot">${c.opts.map((o, i) => `<button class="opt" data-a="say" data-v="${o[0]}" style="animation-delay:${1.7 + i * .12}s"><b>${esc(o[1])}</b><span>${esc(o[2])}</span></button>`).join('')}</div>`, 'call');
};
acts.say = v => {
  const c = S.call; if (!c) return; const o = c.opts.find(x => x[0] === v), r = E.answer(S.T, S.se, c, v);
  (S.calls = S.calls || []).push({ t: c.title, a: o[1], r: r.t, good: r.good, fx: r.fx }); S.call = null; S.slot++; save();
  show(`<div class="top chead"><div class="ava sm cond">DR</div><div>${AGENT}<span>${esc(o[1])}</span></div></div><div class="mid"><p class="say" style="font-size:26px;animation-delay:.2s">${esc(r.t)}</p>${r.fx && r.fx.length ? `<div class="fx">${r.fx.map(([up, t], i) => `<span class="${up ? 'up' : 'dn'}" style="animation-delay:${.7 + i * .12}s">${esc(t)}</span>`).join('')}</div>` : ''}</div><div class="foot"><button class="btn light" data-a="season">Hang up</button></div>`, 'call');
};

/* ---------- end of season and playoffs ---------- */
function seasonEnd() {
  if (!S.P) { S.A = E.awards(S.T, S.se); S.P = E.bracket(S.T); save(); }
  const t = E.myTeam(S.T), sd = E.seedOf(S.T, t.t), a = E.avg(S.se), inn = E.mySeries(S.T, S.P), pi = S.P.playin.find(x => x.teams.includes(t.t));
  const line = inn ? (pi ? 'You survived the play-in. Now it gets real.' : `The ${ord(sd)} seed in the ${t.conf}. You're in the playoffs.`) : pi ? 'You lost in the play-in. That\'s the season.' : `${ord(sd)} in the ${t.conf}. No playoffs this year.`;
  show(`<div class="field" style="padding-bottom:24px"><div style="font-weight:700">Regular season over</div><div class="cond" style="font-size:min(31vw,138px);margin-top:10px">${t.w}–${t.l}</div><p style="font-weight:650;font-size:18px;margin-top:12px">${line}</p></div>
  <div class="season" style="flex:1;display:flex;flex-direction:column;min-height:0"><div class="mid2"><div class="avgs"><div><b class="cond">${f1(a[0])}</b><span>points</span></div><div><b class="cond">${f1(a[1])}</b><span>rebounds</span></div><div><b class="cond">${f1(a[2])}</b><span>assists</span></div></div><div><div class="strip">${strip(S.se.log)}</div><p style="font-size:14px;padding-top:8px" class="mute">${S.se.gp} games, ${Math.round(S.se.min / Math.max(1, S.se.gp))} minutes a night.</p></div></div></div>
  <div class="foot"><button class="btn" data-a="${inn ? 'po' : 'towrap'}">${inn ? 'Go to the playoffs' : 'See your season'}</button></div>`, '', fld(t.t));
}
acts.po = () => go('playoffs');
screens.playoffs = () => {
  const P = S.P, t = E.myTeam(S.T), s = E.mySeries(S.T, P); if (!s) return go('wrap');
  const me = s.a === t.t, o = me ? s.b : s.a, w = me ? s.w : [s.w[1], s.w[0]], os = me ? s.sb : s.sa;
  const bd = x => { const c = col(x); return `<div class="bdg cond" style="--a:${c.a};--b:${c.b};--c:${on(c.a)}">${x}</div>`; };
  const over = s.win; const won = over === t.t; const champ = won && P.round === 3;
  show(`<div class="field" style="padding-bottom:20px"><div style="font-weight:700;text-align:center;margin-bottom:14px">${E.RN[P.round]}</div><div class="ser"><div>${bd(t.t)}<span>${esc(nick(t.n))}</span></div><div class="cond num">${w[0]}–${w[1]}</div><div>${bd(o)}<span>${os} ${esc(nick(S.T[o].n))}</span></div></div></div>
  <div class="scroll" id="gl">${s.g.length ? s.g.map((g, i) => gRow(g, i, me)).reverse().join('') : `<div class="mid" style="height:100%"><p class="wide" style="font-size:27px">First to four.</p><p class="mute" style="font-size:17px">They won ${S.T[o].w} games and play ${S.T[o].net > t.net + 2 ? 'better than you do. Somebody has to get hot.' : S.T[o].net < t.net - 2 ? 'worse than you do. Finish it early.' : 'about as well as you do. Coin flip.'}</p></div>`}</div>
  <div class="foot">${over ? `<button class="btn" data-a="${champ || !won ? 'poend' : 'pnext'}">${champ ? 'Lift the trophy' : won ? `On to the ${E.RN[P.round + 1].replace('NBA ', '').toLowerCase()}` : 'See your season'}</button>` : `<button class="btn" data-a="game">Play game ${s.g.length + 1}</button><button class="btn sec" data-a="series">Play out the series</button>`}</div>`, '', fld(t.t));
  app.firstElementChild.classList.remove('in');
};
const gRow = (g, i, me) => { const my = me ? g.a : g.b, op = me ? g.b : g.a; return `<div class="gm"><span class="cond" style="color:${my > op ? 'var(--win)' : 'var(--mute)'}">${my}–${op}</span><span>Game ${i + 1}<br><span class="mute" style="font-size:14px">${my > op ? 'Win' : 'Loss'}</span></span><em>${g.box ? `${g.box[0]} pts, ${g.box[1]} reb, ${g.box[2]} ast` : ''}</em></div>`; };
acts.game = () => { const s = E.mySeries(S.T, S.P); if (!s.win) E.playGame(S.T, S.se, S.P, s); save(); screens.playoffs(); };
acts.series = async () => { const s = E.mySeries(S.T, S.P); while (!s.win) { E.playGame(S.T, S.se, S.P, s); save(); screens.playoffs(); const me = run; app.querySelectorAll('.foot').forEach(f => f.style.visibility = s.win ? '' : 'hidden'); await wait(420); if (run !== me) return; } };
acts.pnext = () => { E.finishRound(S.T, S.se, S.P); save(); screens.playoffs(); };
acts.poend = () => { while (!S.P.champ) E.finishRound(S.T, S.se, S.P); save(); const t = E.myTeam(S.T); if (S.P.champ !== t.t) return acts.towrap();
  const c = col(t.t); show(`<div class="mid"><div class="cond" style="font-size:min(23vw,104px)">Champions</div><p style="font-size:20px;font-weight:650">${esc(S.n)} and the ${esc(t.n)}. ${t.w} wins, then sixteen more.</p><div style="flex:1;min-height:0;display:flex;justify-content:center;max-height:52%">${fig(suited(), { cls: 'idle', no: S.no, style: 'height:100%' })}</div></div><div class="foot"><button class="btn light" data-a="towrap">See your season</button></div>`, 'wrap', fld(t.t)); confetti([c.b, '#ffffff', '#ffc72c', '#f47b2a']); };

/* ---------- the recap ---------- */
let slides = [], si = 0;
acts.towrap = () => {
  while (!S.P.champ) E.finishRound(S.T, S.se, S.P);
  if (!S.V) {
    S.V = E.verdict(S.T, S.se, S.A, S.P); const t = E.myTeam(S.T), past = store.get(PAST) || [];
    past.unshift({ mode: S.mode || '', sc: S.V.sc, n: S.n, t: t.n, w: t.w, l: t.l, a: E.avg(S.se).map(x => +x.toFixed(1)), pick: S.pick, add: S.V.add.map(x => x[0]), ovr: E.meOf(S.T).ovr, v: S.V.t }); store.set(PAST, past.slice(0, 40));
  }
  si = 0; go('wrap');
};
screens.wrap = () => { if (!S.V) return acts.towrap(); slides = makeSlides(); slide(si); };
function slide(i) {
  si = i; const s = slides[i];
  show(`<div class="bars2">${slides.map((_, j) => `<i class="${j <= i ? 'on' : ''}"></i>`).join('')}</div><div class="slide">${s.h}</div>${s.end ? '' : `<div class="taps"><button data-a="prev" aria-label="Back"></button><button data-a="next" aria-label="Next"></button></div>`}`, 'wrap', s.c);
  app.firstElementChild.classList.remove('in'); app.querySelectorAll('.slide>*').forEach((x, j) => x.style.setProperty('--i', j)); if (s.f) s.f();
}
acts.next = () => { if (si < slides.length - 1) { slide(si + 1); if (!slides[si].end) shown = 0; } }; acts.prev = () => { slide(Math.max(0, si - 1)); shown = 0; };
function makeSlides() {
  const se = S.se, T = S.T, t = E.myTeam(T), p = E.meOf(T), a = E.avg(se), A = S.A, P = S.P, V = S.V, b = meB(), out = []; const H = fld(t.t), add = (c, h, f, end) => out.push({ c, h, f, end });
  const BALL = '--fa:#f47b2a;--fc:#141414', INK = '--fa:#141414;--fc:#ffffff', WHITE = '--fa:#ffffff;--fc:#141414', GOLD = '--fa:#ffc72c;--fc:#141414';
  const num = (id, v, ms, fm) => () => countUp($('#' + id), v, ms || 1500, fm);
  const teams = [...new Set(se.teams)].map(x => T[x].n);
  add(H, `<h2 class="wide">${esc(poss(S.n))} rookie season</h2><p>${se.gp} games for the ${teams.map(esc).join(' and the ')}. ${S.pick === 1 ? 'First pick, first year.' : S.pick ? `Pick ${S.pick} in the draft.` : 'Nobody drafted you.'}</p><div class="fill">${fig(suited(), { cls: 'idle', no: S.no })}</div><p style="text-align:center;font-size:15px">Tap to go through it</p>`);
  const pr = A.lead[0].rank;
  add(BALL, `<h2 class="wide">You scored this many points</h2><div class="huge cond num" id="w1">0</div><p>${f1(a[0])} a night in ${Math.round(se.min / Math.max(1, se.gp))} minutes. ${pr === 1 ? 'Nobody in the league scored more.' : pr && pr <= 50 ? `${ord(pr)} in the league. ${esc(A.lead[0].top.n)} led it with ${f1(A.lead[0].top.s[0])}.` : `${esc(A.lead[0].top.n)} led the league with ${f1(A.lead[0].top.s[0])}.`}</p><div style="margin-top:auto"><div class="strip wstrip">${strip(se.log)}</div><p style="font-size:14px;margin-top:8px">Every game you played. Solid bars are wins.</p></div>`, num('w1', se.tot[0], 1800, x => Math.round(x).toLocaleString('en-US')));
  const gs = se.log.filter(g => g.box), sc = g => g.box[0] + g.box[1] * .9 + g.box[2] * 1.2 + (g.box[3] + g.box[4]) * 1.5 + (g.w ? 3 : 0);
  if (gs.length) {
    const bg = gs.reduce((x, y) => sc(y) > sc(x) ? y : x), dd = gs.filter(g => g.box.filter(x => x >= 10).length === 2).length, td = gs.filter(g => g.box.filter(x => x >= 10).length >= 3).length, n40 = gs.filter(g => g.box[0] >= 40).length, n30 = gs.filter(g => g.box[0] >= 30).length;
    add(fld(bg.o), `<h2 class="wide">The night against the ${esc(nick(T[bg.o].n))}</h2><div class="huge cond num" id="w2">0</div><p>points in game ${bg.d + 1}${bg.home ? '' : ', in their building'}. You ${bg.w ? 'won' : 'lost'} ${Math.max(bg.my, bg.op)}–${Math.min(bg.my, bg.op)}.</p><div class="five" style="grid-template-columns:repeat(4,1fr);margin-top:auto">${['reb', 'ast', 'stl', 'blk'].map((l, i) => `<div><b class="cond">${bg.box[i + 1]}</b><span>${l}</span></div>`).join('')}</div><p>${[n40 && `${n40} forty-point game${n40 > 1 ? 's' : ''}`, !n40 && n30 && `${n30} thirty-point game${n30 > 1 ? 's' : ''}`, td && `${td} triple-double${td > 1 ? 's' : ''}`, dd && `${dd} double-double${dd > 1 ? 's' : ''}`].filter(Boolean).join(', ') || 'It was the best you had this year.'}</p>`, num('w2', bg.box[0], 1200));
  }
  const ks = E.SK.slice().sort((x, y) => b.e[y] - b.e[x]), hi = S.parts[ks[0]], lo = S.parts[ks[4]];
  add(fld(hi.t, hi.ty), `<h2 class="wide">${esc(poss(last(hi.n)))} ${PN[ks[0]].toLowerCase()} carried you</h2><p>It played at ${Math.round(b.e[ks[0]])} once your height was in. ${esc(poss(last(lo.n)))} ${PN[ks[4]].toLowerCase()} was the weak spot, at ${Math.round(b.e[ks[4]])}.</p><div class="fill">${fig({ [ks[0]]: hi }, { fresh: ks[0] })}</div>`);
  if (bud()) { // what each part turned out to be worth once height was in
    const worth = E.PARTS.filter(x => x.k !== 'ht').map(({ k, n }) => { const q = S.parts[k], w = k === 'en' ? E.price('sh', Math.min(99, 38 + q.val * 2.75)) : E.price(k, b.e[k]); return { k, n, q, w, d: w - q.cost }; }).sort((x, y) => y.d - x.d), top = worth.find(x => x.k !== 'en' || x.q.val >= 18), low = worth[worth.length - 1];
    add('--fa:#0f6b43;--fc:#ffffff', `<h2 class="wide">${top.d > 0 ? `${esc(poss(last(top.q.n)))} ${top.n.toLowerCase()} was a steal` : 'You paid full price'}</h2><p>${top.d > 0 ? `You paid $${top.q.cost}. ${top.k === 'en' ? 'A career that long is' : 'With your height it is'} worth $${top.w}.` : 'Nothing beat its price tag this time.'} ${low.d < 0 ? `${esc(poss(last(low.q.n)))} ${low.n.toLowerCase()} was the bad buy, down $${-low.d}.` : ''}</p><div style="margin-top:auto"><div class="trow"><span>Part</span><span>Paid, then worth</span></div>${worth.map(x => `<div class="trow"><b>${x.n}</b><span class="cond num">$${x.q.cost}&ensp;$${x.w}</span></div>`).join('')}</div><p>${S.money ? `You left $${S.money} on the table.` : 'You spent every dollar.'}</p>`);
  }
  const tw = E.twin(T, se);
  add(INK, `<h2 class="wide">The closest real season to yours</h2><p style="font-size:24px;font-weight:750;line-height:1.2">${esc(tw.n)}, ${yr(tw.y)} ${esc(nick(tw.t))}</p><div style="margin-top:auto;display:grid;gap:26px"><div><p style="margin-bottom:10px">${esc(S.n)}</p><div class="five">${['pts', 'reb', 'ast', 'stl', 'blk'].map((l, i) => `<div><b class="cond">${f1(a[i])}</b><span>${l}</span></div>`).join('')}</div></div><div style="color:var(--ball)"><p style="margin-bottom:10px">${esc(tw.n)}</p><div class="five">${['pts', 'reb', 'ast', 'stl', 'blk'].map((l, i) => `<div><b class="cond">${f1(tw.s[i])}</b><span>${l}</span></div>`).join('')}</div></div></div>`);
  if (S.calls) add(WHITE, `<h2 class="wide">You picked up ${S.calls.length === 3 ? 'three times' : 'the phone'}</h2><div style="display:grid;gap:18px;margin:auto 0">${S.calls.map(c => `<div><b style="font-size:19px;font-weight:800">${esc(c.a)}</b><p style="font-size:15px;font-weight:500;margin-top:3px">${esc(c.r)}</p></div>`).join('')}</div>${se.cash ? `<p style="margin-top:auto">${se.cash > 0 ? 'Off the court you came out' : 'Off the court you are down'} $${Math.abs(se.cash).toLocaleString('en-US')},000${se.cash > 0 ? ' ahead' : ''}.</p>` : ''}`);
  const ses = P.r.map((r, i) => ({ i, s: r.find(x => x.a === t.t || x.b === t.t) })).filter(x => x.s);
  add(H, `<h2 class="wide">${V.champ ? 'Champions' : ses.length ? `Out in the ${E.RN[ses[ses.length - 1].i].replace('NBA ', '').toLowerCase()}` : 'No playoffs'}</h2><div class="cond num" style="font-size:min(33vw,150px)">${t.w}–${t.l}</div><p>${ord(E.seedOf(T, t.t))} in the ${t.conf}.${P.box ? ` In the playoffs you averaged ${f1(P.box.t[0] / P.box.gp)} points.` : ''}</p>${ses.length ? '' : `<div style="margin-top:auto"><div class="strip wstrip">${strip(se.log)}</div></div>`}<div ${ses.length ? 'style="margin-top:auto"' : ''}>${ses.map(({ i, s }) => { const m = s.a === t.t, o = m ? s.b : s.a, w = m ? s.w : [s.w[1], s.w[0]]; return `<div class="trow"><span>${E.RN[i]}<br><b>${esc(T[o].n)}</b></span><span class="cond">${w[0]}–${w[1]}</span></div>`; }).join('')}${V.champ ? '' : `<p style="margin-top:14px">The ${esc(T[P.champ].n)} won it all.</p>`}</div>`);
  const race = A.royRank && A.royRank > 1 && A.royRank <= 5 ? ['Rookie of the Year', A.roy] : A.mvpRank && A.mvpRank <= 5 ? ['MVP', A.mvp] : ['Rookie of the Year', A.roy];
  add(V.add.length ? GOLD : INK, `<h2 class="wide">${V.add.length ? (V.add.length > 1 ? 'You need a shelf' : 'One for the shelf') : 'Nothing for the shelf'}</h2>${V.add.length ? `<div>${V.add.slice(0, 5).map(x => `<div class="trow"><b style="font-size:20px">${x[0]}</b></div>`).join('')}${V.add.length > 5 ? `<p style="margin-top:8px">And ${V.add.length - 5} more.</p>` : ''}</div>` : `<p>It happens to most rookies. They come back in October.</p>`}${!A.elig && b.ovr >= 82 ? `<p>You played 20 minutes in only ${se.gp20} games. MVP and All-NBA need 65.</p>` : ''}<div style="margin-top:auto"><p style="margin-bottom:6px">${race[0]} voting</p>${race[1].slice(0, V.add.length > 3 ? 3 : 5).map((x, i) => `<div class="trow ${x.me ? 'me' : ''}"><span>${i + 1}. <b>${esc(x.n)}</b></span><span class="num">${f1(x.s[0])} pts</span></div>`).join('')}</div>`, () => V.add.length > 2 && confetti(['#141414', '#ffffff', '#f47b2a']));
  const en = S.parts.en, y = en.val;
  add(fld(en.t, en.ty), `<h2 class="wide">Now open the last part</h2><p>You took ${esc(poss(en.n))} endurance. That buys you a career of</p><div style="display:flex;align-items:baseline;gap:12px"><div class="huge cond num" id="w9">0</div><b style="font-size:24px">season${y > 1 ? 's' : ''}</b></div><p>${y >= 17 ? 'You would outlast your coaches.' : y >= 12 ? 'A long, full career.' : y >= 7 ? 'A decent run. You feel every flight by the end.' : y >= 4 ? 'Gone before your second contract.' : 'Blink and you missed it.'} ${S.se.gp >= 78 ? 'Your body barely noticed this one.' : S.se.gp < 60 ? 'Your body already felt this one.' : ''}</p><div class="dots" style="margin-top:auto">${Array.from({ length: y }, (_, i) => `<i style="animation-delay:${.9 + i * .06}s"></i>`).join('')}</div>`, () => wait(700).then(() => $('#w9') && countUp($('#w9'), y, 1200)));
  const past = (store.get(PAST) || []).filter(x => (x.mode || '') === (S.mode || '')), best = Math.max(...past.slice(1).map(x => x.sc), 0);
  add(H, `<h2 class="wide">${V.t}</h2><div class="ring"><svg viewBox="0 0 100 100" fill="none" stroke-width="9"><circle cx="50" cy="50" r="45" stroke="currentColor" opacity=".22"/><circle id="rg" cx="50" cy="50" r="45" stroke="currentColor" stroke-linecap="round" pathLength="100" stroke-dasharray="0 100"/></svg><b class="cond num" id="fs">0</b></div><p style="text-align:center">${V.sc > best && best ? 'Your best season yet.' : best ? `Your best is ${best}.` : 'Season score out of 100.'}${bud() ? ` Built for $${E.BUDGET - S.money}.` : ''}</p>${V.add.length ? `<div class="tags">${V.add.slice(0, 5).map(x => `<span>${x[0]}</span>`).join('')}</div>` : ''}<div class="minis">${E.PARTS.map(({ k, n }) => `<div><span>${esc(last(S.parts[k].n))}</span><b>${k === 'ht' ? E.htStr(b.ht) : k === 'en' ? y + (y === 1 ? ' yr' : ' yrs') : S.parts[k].val}</b></div>`).join('')}<div><span>Overall</span><b>${b.ovr}</b></div></div><div class="foot2"><button class="btn light" data-a="again">Build another</button><button class="btn sec" data-a="next0">Watch it again</button></div>`, () => { countUp($('#fs'), V.sc, 1600); const r = $('#rg'); if (calm) r.setAttribute('stroke-dasharray', V.sc + ' 100'); else r.animate([{ strokeDasharray: '0 100' }, { strokeDasharray: V.sc + ' 100' }], { duration: 1600, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'forwards' }); if (V.sc >= 60) confetti(['#ffffff', '#ffc72c', '#f47b2a']); }, true);
  return out;
}
acts.next0 = () => slide(0);
acts.again = () => { store.del(KEY); S = null; home(); };
acts.past = mode => {
  const all = store.get(PAST) || [], has = m => all.some(x => (x.mode || '') === m), m = mode === 'budget' || mode === 'classic' ? (mode === 'budget' ? 'budget' : '') : has('') ? '' : 'budget';
  const L = all.filter(x => (x.mode || '') === m).sort((a, b) => b.sc - a.sc);
  show(`<div class="field"><h2 class="wide" style="font-size:38px">Past builds</h2><div class="seg"><button data-a="past" data-v="classic" aria-pressed="${!m}">Classic</button><button data-a="past" data-v="budget" aria-pressed="${!!m}">$${E.BUDGET} budget</button></div></div><div class="scroll">${L.length ? L.map(x => `<div class="pb"><span class="cond" style="color:var(--ink)">${x.sc}</span><b>${esc(x.n)}, ${esc(x.t)}</b><span>${x.a.slice(0, 3).map(f1).join(' / ')}, ${x.w}–${x.l}, ${x.ovr} overall${x.add.length ? '. ' + x.add.slice(0, 3).join(', ') : ''}</span></div>`).join('') : `<p style="padding:24px 16px;font-size:17px" class="mute">No ${m ? 'budget' : 'classic'} seasons yet.</p>`}</div><div class="foot"><button class="btn" data-a="home">Back</button></div>`, '', '--fa:#f47b2a;--fc:#141414');
};
addEventListener('keydown', e => { if (e.key === 'Escape') acts.close(); if (S && S.phase === 'wrap' && $('.slide')) { if (e.key === 'ArrowRight') acts.next(); if (e.key === 'ArrowLeft') acts.prev(); } });

/* ---------- no zooming, anywhere ---------- */
for (const t of ['gesturestart', 'gesturechange', 'gestureend', 'dblclick']) document.addEventListener(t, e => e.preventDefault(), { passive: false });
document.addEventListener('touchmove', e => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
addEventListener('wheel', e => { if (e.ctrlKey) e.preventDefault(); }, { passive: false });

const hot = window.claude && window.claude.hot; if (hot && hot.snapshot) hot.snapshot(() => ({ on: !!S && !$('.home') }));
async function start(d) {
  try { const r = await fetch('data.json'); if (!r.ok) throw 0; E.init(await r.json()); await Body.load(p => { const l = document.getElementById('load'); if (l) l.textContent = `Lacing up, ${Math.round(p * 100)}%`; }); }
  catch (e) { const l = document.getElementById('load'); if (l) l.textContent = 'The player data did not load. Check your connection and reopen the game.'; return; }
  if (d && d.on && store.get(KEY)) acts.resume(); else home();
}
if (hot && hot.ready) hot.ready(start); else start(hot && hot.data);
}
