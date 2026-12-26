/* Reasons to come back: the daily build, a friend's challenge, the collection, goals, and everything you can share. */
window.extras = function (UI) {
'use strict';
const { $, app, esc, acts, show, store, fig, f1, col } = UI;
const DAILY = 'spareparts-daily', DARE = 'spareparts-dare', FOUND = 'spareparts-types', DONE = 'spareparts-goals', PAST = 'spareparts-past';
const day = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const daySeed = d => { let h = 2166136261; for (const c of 'built' + d) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h; };
const newSeed = () => Math.floor(Math.random() * 4294967296);

/* ---- links ---- */
const base = () => { try { return self === top && /^https?:$/.test(location.protocol) && !/claude/.test(location.hostname) ? location.origin + location.pathname.replace(/index\.html$/, '') : ''; } catch (e) { return ''; } };
const link = S => base() && S.seed !== undefined ? `${base()}?b=${encodeURIComponent([S.seed.toString(36), S.mode === 'budget' ? 'b' : 'c', S.V.sc, S.V.type.k, S.n].join('.'))}` : base();
function readLink() {
  try {
    const m = /^([0-9a-z]{1,7})\.([cb])\.(\d{1,3})\.([a-z]{2,8})\.(.{1,40})$/.exec(new URLSearchParams(location.search).get('b') || ''); if (!m) return;
    const seed = parseInt(m[1], 36); if (seed <= 4294967295 && +m[3] <= 100 && E.TYPES[m[4]]) store.set(DARE, { seed, mode: m[2] === 'b' ? 'budget' : '', sc: +m[3], ty: m[4], n: m[5].trim().slice(0, 18) || 'A friend' });
    history.replaceState(null, '', location.pathname);
  } catch (e) {}
}
const dare = () => { const d = store.get(DARE); return d && d.n && E.TYPES[d.ty] ? d : null; }, today = () => { const d = store.get(DAILY); return d && d.d === day() ? d : null; };

/* ---- what one season adds to the shelf ---- */
const trip = b => b.filter(v => v >= 10).length >= 3;
const GOALS = [
  ['star', 'All-Star', 'Make the All-Star team', g => g.se.as && g.se.as.in],
  ['forty', 'Forty', 'Score 40 in one game', g => g.hi >= 40],
  ['iron', 'Every night', 'Play all 82 games', g => g.se.gp === 82],
  ['roy', 'Rookie of the Year', 'Beat the rest of your draft class', g => g.A.royRank === 1],
  ['trip', 'Triple', 'Get a triple-double', g => g.box.some(trip)],
  ['lead', 'League leader', 'Lead the whole league in any stat', g => g.A.lead.some(l => l.rank === 1)],
  ['kept', 'Your word', 'Keep a promise somebody holds you to', g => (g.se.kept || []).some(x => x.ok)],
  ['last7', 'Seven seconds', 'Win a game with the last shot', g => !!g.se.clutch],
  ['score70', 'Seventy', 'Score 70 in a one-season game', g => g.V.sc >= 70],
  ['cheap', 'Bargain', 'Make All-Rookie with $20 left of your budget', g => g.S.mode === 'budget' && g.S.money >= 20 && g.A.allRook],
  ['types8', 'Eight sides', 'Find 8 different player types', g => g.found >= 8],
  ['daily3', 'Regular', 'Finish three daily builds', g => g.days >= 3],
  ['dare', 'Bragging rights', 'Beat a score a friend sent you', g => g.beat],
  ['allnba', 'All-NBA', 'Make any All-NBA team', g => g.A.allNba],
  ['budroy', 'Money well spent', 'Win Rookie of the Year on the $100 budget', g => g.S.mode === 'budget' && g.A.royRank === 1],
  ['fifty', 'Fifty', 'Score 50 in one game', g => g.hi >= 50],
  ['steal', 'Steal of the draft', 'Go 20th or later and make All-Rookie', g => (!g.S.pick || g.S.pick >= 20) && g.A.allRook],
  ['small', 'Small man', 'Be 6\'3" or shorter and make the All-Star team', g => g.b.ht <= 75 && g.se.as && g.se.as.in],
  ['wins', 'Turnaround', 'Win 62 games', g => g.t.w >= 62],
  ['ten', 'Ten of them', 'Get ten triple-doubles in one season', g => g.box.filter(trip).length >= 10],
  ['ring', 'Champion', 'Win the NBA title', g => g.V.champ],
  ['mvp', 'Most valuable', 'Win MVP as a rookie', g => g.A.mvpRank === 1],
  ['types16', 'Sixteen sides', 'Find 16 different player types', g => g.found >= 16],
  ['score90', 'Ninety', 'Score 90 in a one-season game', g => g.V.sc >= 90],
  ['dream', 'The dream', 'MVP and a ring in the same rookie season', g => g.V.champ && g.A.mvpRank === 1]
];
/* for a whole career. g: car, o totals, n awards, F the verdict */
const LONG = [
  ['cdone', 'All the way', 'Finish a career', () => true],
  ['cjersey', 'One jersey', 'Play ten seasons or more, all for one team', g => g.H.length >= 10 && new Set(g.H.map(h => h.t)).size === 1],
  ['c20k', 'Twenty thousand', 'Score 20,000 career points', g => g.o.tot[0] >= 20000],
  ['chall', 'Springfield', 'Make the Hall of Fame', g => g.F.leg.hall],
  ['c3', 'Dynasty', 'Win three rings in one career', g => g.r >= 3],
  ['ctop', 'Out on top', 'Retire as the reigning champion', g => g.c.ended === 'choice' && g.H[g.H.length - 1].champ],
  ['c20', 'Twenty years', 'Play 20 seasons', g => g.H.length >= 20],
  ['cschool', 'Three hundred kids', 'Build a school', g => !!(g.c.own && g.c.own.school)],
  ['cgive', 'Less is more', 'Give up salary, and win a ring in the same season', g => !!g.c.gaveRing],
  ['cbil', 'Nine zeros', 'Retire with a billion dollars', g => M.net(UI.S()) >= 1000],
  ['cgoat', 'The greatest', 'Get a career score of 88', g => g.F.leg.sc >= 88]
];
const ALL = GOALS.concat(LONG), ROOK = ['roy', 'cheap', 'budroy', 'steal', 'mvp', 'dream', 'daily3', 'dare', 'score70', 'score90'];
const keys = Object.keys(E.TYPES), byName = Object.fromEntries(keys.map(k => [E.TYPES[k][0], k]));
function found() { let f = store.get(FOUND); if (!f) { f = {}; for (const x of store.get(PAST) || []) if (byName[x.ty]) f[byName[x.ty]] = (f[byName[x.ty]] || 0) + 1; store.set(FOUND, f); } return f; }
const goals = () => store.get(DONE) || {};
function record(S) {
  const V = S.V, se = S.se, X = {}, f = found(); X.fresh = !f[V.type.k]; f[V.type.k] = (f[V.type.k] || 0) + 1; store.set(FOUND, f); X.found = Object.keys(f).length;
  if (S.daily) { const o = store.get(DAILY) || { n: 0 }; if (o.d !== S.daily) { store.set(DAILY, { d: S.daily, sc: V.sc, ty: V.type.n, n: (o.n || 0) + 1 }); X.daily = 1; } }
  if (S.dare) { X.dare = { ...S.dare, won: V.sc > S.dare.sc, tie: V.sc === S.dare.sc }; const d = dare(); if (d && d.seed === S.dare.seed && X.dare.won) store.del(DARE); }
  const box = se.log.filter(x => x.box).map(x => x.box), done = goals(), g = { S, V, se, A: S.A, t: E.myTeam(S.T), b: UI.build(), box, hi: Math.max(0, ...box.map(b => b[0])), found: X.found, days: (store.get(DAILY) || {}).n || 0, beat: X.dare && X.dare.won };
  X.goals = GOALS.filter(q => !done[q[0]] && q[3](g)).map(q => { done[q[0]] = 1; return q[0]; }); store.set(DONE, done); return X;
}
/* any later season of a career */
function season(S) {
  const V = S.V, se = S.se, f = found(), fresh = !f[V.type.k]; f[V.type.k] = (f[V.type.k] || 0) + 1; store.set(FOUND, f); const box = se.log.filter(q => q.box).map(q => q.box), done = goals(), g = { S, V, se, A: S.A, t: E.myTeam(S.T), b: C.body(S), box, hi: Math.max(0, ...box.map(b => b[0])), found: Object.keys(f).length };
  for (const q of GOALS) if (!done[q[0]] && !ROOK.includes(q[0]) && q[3](g)) done[q[0]] = 1; store.set(DONE, done); return { fresh, found: g.found };
}
function career(S, F) { const c = S.car, done = goals(), g = { S, c, F, H: c.hist, o: C.totals(c), r: C.rings(c) }, got = LONG.filter(q => !done[q[0]] && q[3](g)).map(q => { done[q[0]] = 1; return q[0]; }); store.set(DONE, done); return got; }
const goal = k => ALL.find(q => q[0] === k), nextGoal = () => { const d = goals(); return GOALS.find(q => !d[q[0]]); };
/* one line under the final score: the best reason to go again */
function nudge(S, best) {
  const X = S.X || {}, sc = S.V.sc, n = nextGoal();
  if (X.dare && !X.dare.won) return X.dare.tie ? `Level with ${X.dare.n}. One point would do it.` : `${X.dare.sc - sc} short of ${X.dare.n}. You know the spins now.`;
  if (best && sc < best && best - sc <= 8) return `${best - sc} off your best season.`;
  return n ? `Next goal: ${n[2].charAt(0).toLowerCase() + n[2].slice(1).replace('nBA', 'NBA')}.` : 'Every goal done. You are the final boss.';
}

/* ---- the collection ---- */
const HINT = { mvpring: 'It should not be possible', ghost: 'Let everybody else decide', iron: 'Never miss a night', glass: 'Great, when healthy', unicorn: 'Very tall. Great shot.', bigpg: 'Very tall. Runs the show.', pocket: 'Tiny, and in charge', lock: 'Nobody scores on you', vacuum: 'Every miss is yours', maestro: 'Pass first', micro: 'Few minutes, many points', star: 'Give the fans everything', villain: 'Make them boo', problem: 'Make your coach regret it', pet: 'Make your coach proud', glue: 'Do what nobody sees', suit: 'Finish somewhere else', tycoon: 'Seven seconds left, your ball', rider: 'Win it all. Barely play.', bucket: 'Score. Only score.', knife: 'No weak part', odd: 'One great part, one awful one', bench: 'Watch a lot of basketball', word: 'Do what you said', pro: 'Just do the job' };
const TINT = ['#c8102e', '#00538c', '#552583', '#007a33', '#ffc72c', '#00788c', '#e56020', '#1d1160', '#98002e'];
let rar = null; fetch('ranks.json' + (document.currentScript ? new URL(document.currentScript.src).search : '')).then(r => r.json()).then(j => rar = j.types).catch(() => {});
const odds = k => { const p = rar && rar[k]; return !p ? '' : p >= 1 ? `1 in ${Math.round(100 / p)}` : p >= .1 ? `1 in ${Math.round(10 / p) * 10}` : '1 in 1,000 or rarer'; };
acts.past = tab => {
  const nc = UI.K.olds().length, t = ['types', 'goals', 'seasons', 'careers'].includes(tab) ? tab : nc ? 'careers' : (store.get(PAST) || []).length ? 'seasons' : 'types', f = found(), done = goals(), nF = keys.filter(k => f[k]).length, nG = ALL.filter(g => done[g[0]]).length, all = (store.get(PAST) || []).slice().sort((a, b) => b.sc - a.sc);
  const order = keys.slice().sort((a, b) => !!f[b] - !!f[a] || (rar ? (rar[b] || 0) - (rar[a] || 0) : 0));
  const body = t === 'types' ? `<div class="tiles">${order.map((k, i) => { const c = TINT[i % TINT.length]; return f[k] ? `<div class="tile" style="background:${c};color:${UI.on(c)}"><b class="wide">${E.TYPES[k][0]}</b><span>${odds(k)}${f[k] > 1 ? `<br>Found ${f[k]} times` : ''}</span></div>` : `<div class="tile no"><b class="wide">?</b><span>${HINT[k]}</span></div>`; }).join('')}</div>`
    : t === 'careers' ? UI.K.shelf() : t === 'goals' ? ALL.map(g => `<div class="gl ${done[g[0]] ? 'ok' : ''}"><i>${done[g[0]] ? '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 13l5 5 9-11"/></svg>' : ''}</i><div><b>${g[1]}</b><span>${g[2]}</span></div></div>`).join('')
    : all.length ? all.map((x, i) => `<button class="pb go" data-a="oldsea" data-v="${i}"><span class="cond" style="color:var(--ink)">${x.sc}</span><b>${esc(x.n)}, ${esc(x.t)}</b><span>${x.a.slice(0, 3).map(f1).join(' / ')}, ${x.w}–${x.l}, ${E.oz(x.ovr)} overall${x.mode ? ', $100 budget' : ''}${x.ty ? '. ' + x.ty : ''}${x.add.length ? '. ' + x.add.slice(0, 3).join(', ') : ''}</span></button>`).join('') : '<p style="padding:24px 16px;font-size:17px" class="mute">No seasons yet. Your first one shows up here.</p>';
  show(`<div class="field"><h2 class="wide" style="font-size:38px">Collection</h2><p style="font-weight:650;margin-top:8px">${nF} of ${keys.length} types, ${nG} of ${ALL.length} goals</p><div class="seg four">${[['careers', 'Careers'], ['seasons', 'Seasons'], ['types', 'Types'], ['goals', 'Goals']].map(([k, n]) => `<button data-a="past" data-v="${k}" aria-pressed="${t === k}">${n}</button>`).join('')}</div></div><div class="scroll">${body}</div><div class="foot"><button class="btn" data-a="home">Back</button></div>`, '', '--fa:#f47b2a;--fc:#141414'); UI.tips.at('past', '', 1);
};

/* one finished season, opened from the list */
acts.oldsea = v => { const x = (store.get(PAST) || []).slice().sort((a, b) => b.sc - a.sc)[+v]; if (!x) return; Snd.play('tap'); UI.lg.sheet(`<h2 class="wide">${esc(x.n)}</h2><p class="sub">${esc(x.t)}. ${x.v ? esc(x.v) + '.' : ''}</p>${UI.lg.five(x.a)}<div class="kv">${[[x.sc, 'Season score'], [`${x.w}–${x.l}`, 'Record'], [E.oz(x.ovr), 'Overall'], x.pick ? [`No. ${x.pick}`, 'Draft'] : 0].filter(Boolean).map(([a, b]) => `<div><b class="cond">${a}</b><span>${b}</span></div>`).join('')}</div>${x.ty ? `<h3>What he was</h3><p>${esc(x.ty)}${x.mode ? '. Built for $100' : ''}</p>` : ''}<h3>Awards</h3>${x.add.length ? `<div class="aw">${x.add.map(a => `<b>${esc(a)}</b>`).join('')}</div>` : '<p class="mute">None that year.</p>'}<button class="btn" data-a="close">Close</button>`); };

/* ---- extra slides for the recap ---- */
const goalSlide = L => L && L.length ? [['--fa:#ffc72c;--fc:#141414', `<h2 class="wide">${L.length > 1 ? `${L.length} goals off the list` : 'One goal off the list'}</h2><div class="glw">${L.slice(0, 5).map((k, i) => `<div class="gl ok" style="animation-delay:${.5 + i * .35}s"><i><svg viewBox="0 0 24 24" fill="none" stroke="#ffc72c" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 13l5 5 9-11"/></svg></i><div><b>${goal(k)[1]}</b><span>${goal(k)[2]}</span></div></div>`).join('')}</div>${L.length > 5 ? `<p>And ${L.length - 5} more.</p>` : ''}<p style="margin-top:auto">${Object.keys(goals()).length} of ${ALL.length} done.</p>`, live => L.slice(0, 5).forEach((_, i) => setTimeout(() => live() && Snd.play('pick'), 520 + i * 350))]] : [];
function slides(S) {
  const X = S.X || {}, out = [];
  if (X.dare) { const d = X.dare, w = d.won; out.push([w ? '--fa:#0f6b43;--fc:#ffffff' : '--fa:#141414;--fc:#ffffff', `<h2 class="wide">${w ? `You beat ${esc(d.n)}` : d.tie ? `Dead even with ${esc(d.n)}` : `${esc(d.n)} still has it`}</h2><p>Same eight spins. Different ideas.</p><div class="duel"><div><b class="cond num" id="dA">0</b><span>${esc(S.n)}<br>${esc(S.V.type.n)}</span></div><div><b class="cond num" id="dB">0</b><span>${esc(d.n)}<br>${esc(E.TYPES[d.ty][0])}</span></div></div>`, () => { UI.countUp($('#dA'), S.V.sc, 1700); UI.countUp($('#dB'), d.sc, 1700); if (w) { Snd.play('crowd'); UI.confetti(['#ffffff', '#ffc72c', '#f47b2a']); } }]); }
  out.push(...goalSlide(X.goals));
  return out;
}

/* ---- sharing ---- */
let pack = null;
async function sheet(cv, o) {
  Snd.play('shutter'); const d = document.createElement('div'); d.id = 'sh'; const old = $('#sh'); if (old) old.remove();
  d.innerHTML = `<div class="scrim" data-a="close"></div><div class="sheet cardsh" role="dialog" aria-label="Share"><button class="x" data-a="close" aria-label="Close"><svg width="16" height="16" stroke="#141414" stroke-width="2.6" stroke-linecap="round"><path d="M2 2L14 14M14 2L2 14"/></svg></button><img alt="${esc(o.alt)}" src="${cv.toDataURL('image/png')}"><p id="shn">${esc(o.note)}</p><button class="btn" data-a="send" id="sb" hidden>Share</button><div class="two" id="s2"></div></div>`; app.firstElementChild.append(d);
  const blob = await new Promise(r => cv.toBlob(r, 'image/png')), file = new File([blob], 'built-different.png', { type: 'image/png' }), url = o.url || '', text = o.text + (url ? ' ' + url : ''); let how = ''; const own = (() => { try { return self === top; } catch (e) { return false; } })();
  try { if (own && navigator.canShare && navigator.canShare({ files: [file] })) how = 'files'; else if (own && navigator.share) how = 'text'; } catch (e) {}
  const dl = window.claude && window.claude.use ? await window.claude.use('downloads').catch(() => null) : null; pack = { blob, file, text, url, how, dl }; const b = $('#sb'), s2 = $('#s2'); if (!b) return;
  if (how) b.hidden = false; const canSave = dl || own, save = canSave ? '<button class="btn light" data-a="savepic">Save picture</button>' : '', copy = url && navigator.clipboard ? '<button class="btn light" data-a="copylink">Copy link</button>' : '';
  s2.innerHTML = copy + save; if (!copy || !save) s2.className = ''; if (!how) { const f = s2.querySelector('.btn'); if (f) f.classList.remove('light'); } if (!canSave && !how) $('#shn').textContent = 'Press and hold the picture to save it.';
}
const say = t => { const n = $('#shn'); if (n) n.textContent = t; };
acts.send = async () => { try { await navigator.share(pack.how === 'files' ? { files: [pack.file], text: pack.text } : { text: pack.text }); } catch (e) { if (e && e.name !== 'AbortError') say('Sharing did not open here. Save the picture instead.'); } };
acts.copylink = async (_, b) => { try { await navigator.clipboard.writeText(pack.url); b.textContent = 'Copied'; } catch (e) { say(pack.url); } };
acts.savepic = async () => { try { if (pack.dl) await pack.dl.save({ filename: 'built-different.png', data: pack.blob }); else { const l = document.createElement('a'); l.href = URL.createObjectURL(pack.blob); l.download = 'built-different.png'; l.click(); } } catch (e) { say('That did not work here. Press and hold the picture to save it.'); } };
function shareSeason(cv) { const S = UI.S(), V = S.V, u = link(S); return sheet(cv, { alt: 'Your season card', url: u, text: `${S.n} is ${V.type.n}. ${V.sc} out of 100 in Built Different.${u ? ' Same eight spins, beat me:' : ''}`, note: u ? 'The link gives your friends the same eight spins.' : 'Send it to somebody who thinks they know ball.' }); }
/* the home screen as a poster */
acts.sharegame = () => {
  const W = 1080, H = 1350, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d'), F = (px, w = 850, s = 'expanded') => { x.font = `${w} ${px}px Archivo, sans-serif`; if ('fontStretch' in x) x.fontStretch = s; };
  x.fillStyle = '#f47b2a'; x.fillRect(0, 0, W, H); x.strokeStyle = '#dd6417'; x.lineWidth = 16; x.beginPath(); x.moveTo(-60, 800); x.bezierCurveTo(320, 700, 760, 720, 1160, 880); x.moveTo(620, -30); x.bezierCurveTo(500, 420, 500, 940, 700, 1400); x.moveTo(-60, 150); x.bezierCurveTo(350, 380, 350, 1050, -60, 1300); x.stroke();
  const f = document.createElement('canvas'); Body.draw(f, UI.homeParts(), { look: UI.homeLook(), no: 23, zoom: 6 }); const fh = 900; x.drawImage(f, (W - fh * f.width / f.height) / 2, 330, fh * f.width / f.height, fh);
  x.fillStyle = '#141414'; F(150); let px = 150; while (x.measureText('Different').width > 950) F(--px); x.fillText('Built', 60, 175); x.fillText('Different', 60, 175 + px * .92); F(38, 700, 'normal'); x.fillText('Build a rookie out of real NBA players.', 64, 1295); const h = base(); if (h) { F(30, 700, 'normal'); x.fillText(h.replace(/^https?:\/\/|\/$/g, ''), 64, 1335); }
  const all = store.get(PAST) || [], best = Math.max(0, ...all.map(q => q.sc)); sheet(cv, { alt: 'Built Different', url: h, text: `Build a rookie out of real NBA players and see how his season goes.${best ? ` My best is ${best} out of 100.` : ''}`, note: h ? 'Send the game to a friend.' : 'Built Different, ready to post.' });
};
return { season, career, goalSlide, sheet, day, daySeed, newSeed, dare, today, readLink, record, nudge, slides, shareSeason, base, found, total: keys.length, clearDare: () => store.del(DARE) };
};
