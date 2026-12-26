/* Your team, and the talk with the general manager. The rules are in front.js. */
window.frontUI = function (UI) {
'use strict';
const { $, app, esc, acts, wait, show, fld, col, on, nick, city, ord, pl, fig, confetti } = UI, S0 = () => UI.S();
let back = '';
const posn = p => E.POSN[p].toLowerCase();

/* ---------- the team page: works in every mode ---------- */
function team(from) {
  if (from) back = from; const S = S0(), c = S.car, t = E.myTeam(S.T), me = E.meOf(S.T), rk = E.ranked(S.T).indexOf(t) + 1, N = G.needs(S), o = G.open(S), mid = S.phase !== 'summer' && S.se && S.se.day > 0, R = t.r.slice().sort((a, b) => b.m - a.m || b.ovr - a.ovr), bySkill = t.r.slice().sort((a, b) => b.ovr - a.ovr).indexOf(me) + 1, sy = c ? G.say(S) : null, worst = N[0], bad = N.filter(x => x.rank >= 18).slice(0, 3), good = N.slice().reverse().filter(x => x.rank <= 8).slice(0, 2);
  show(`<div class="field" style="padding-bottom:20px"><div style="font-weight:700">${esc(city(t.n))}</div><div class="cond" style="font-size:min(64px,17vw);margin:8px 0 12px">${esc(nick(t.n))}</div><p style="font-weight:650;font-size:16px">${mid ? `${t.w}–${t.l}, ${ord(E.seedOf(S.T, t.t))} in the ${t.conf}. ` : ''}${mid ? `The ${ord(rk)} best roster of 30.` : `Projected ${ord(rk)} of 30 teams.`} ${bySkill === 1 ? 'You are the best player here.' : `You are the ${ord(bySkill)} best player here.`}</p></div>
  <div class="scroll tmp"><div class="ned">${bad.length ? `<h3>What is missing</h3>${bad.map((x, i) => `<div><b class="cond num">${ord(x.rank)}</b><span>${esc(x.t)}</span></div>`).join('')}` : `<h3>What is missing</h3><div><b class="cond num">${ord(worst.rank)}</b><span>Not much. ${esc(worst.t)} is the weakest spot</span></div>`}${good.length ? `<h3>What works</h3>${good.map(x => `<div><b class="cond num">${ord(x.rank)}</b><span>${esc(x.t)}</span></div>`).join('')}` : ''}</div>
  <h3>The roster</h3><div class="ros">${R.map(x => `<div class="${x.me ? 'me' : ''}"><b class="cond num">${E.oz(x.ovr)}</b><span><strong>${esc(x.n)}</strong><em>${E.POSN[x.pos]}, ${x.me ? C.age(S) : E.ageOf(x, c ? C.year(S) : 2027)}, ${x.me ? (c ? (c.year === 1 ? 'rookie' : ord(c.year) + ' season') : 'rookie') : x.rk || G.yr(x) === 1 ? 'rookie' : ord(G.yr(x)) + ' season'}${c && !x.me && x.safe === c.year ? '. You vouched for him' : ''}</em></span><i class="num">${Math.round(x.m)} min</i></div>`).join('')}</div>
  ${c ? `<h3>Your say with the GM</h3><div class="syb"><u><i style="width:${sy.v}%"></i></u><p>${sy.t} ${sy.v < 40 ? 'Play well, win and stay a while.' : ''}</p></div>` : ''}</div>
  <div class="foot">${c && !o.ok && o.when ? `<p class="wn2">${o.when}</p>` : ''}${c && o.ok ? '<button class="btn" data-a="gmcall">Talk to the GM</button><button class="btn sec" data-a="tmback">Back</button>' : '<button class="btn" data-a="tmback">Back</button>'}</div>`, '', fld(t.t)); UI.tips.at('myteam', '', 1);
}
acts.myteam = v => team(v);
acts.tmback = () => { Snd.hush(); UI.front.leave(back); };

/* ---------- the talk ---------- */
let p = null, talking = null, busy = 0, last = null;
const mouth = o => { const b = $('#fb'); if (b) b.style.opacity = o ? 1 : 0; };
async function speak(text, note, big) {
  const run = UI.run(), tk = $('#tk'); if (!tk) return false; const el = document.createElement('p'); el.className = 'say2' + (big ? ' big' : ''); tk.append(el); tk.scrollTop = 1e5; const live = () => UI.run() === run && el.isConnected;
  talking = Snd.talk(el, text, 'gm', ARCS.PEOPLE.gm.pitch, mouth, live); if (UI.calm) talking.show(); await talking.done; talking = null; if (note && live()) { const s = document.createElement('p'); s.className = 'note2'; s.textContent = note; el.after(s); } if (live()) tk.scrollTop = 1e5; return live();
}
app.addEventListener('pointerdown', e => { if (talking && !e.target.closest('button')) talking.skip(); });
const you = t => { $('#tk').innerHTML = `<p class="you">${esc(t)}</p>`; };
const btn = (a, v, t, s, i, x = '') => `<button class="opt2 gmo" data-a="${a}" data-v="${v}" style="animation-delay:${i * .07}s"><b>${esc(t)}</b><span>${esc(s)}</span>${x}</button>`;
const opts = h => { const op = $('#op'); op.innerHTML = h; op.scrollTop = 0; busy = 0; };
const L = k => G.line(k, S0());
async function gm(from) {
  if (from) back = from; const S = S0(), o = G.open(S); if (!o.ok) return team(); G.table(S); UI.save(); p = C.caller(S, 'gm'); last = null; busy = 1; const bg = UI.phone.bgFor(p), sy = G.say(S);
  show(`${UI.sound()}<div class="cst"><div class="cface"><canvas id="fa"></canvas><canvas id="fb"></canvas></div><div class="cn"><h2 class="wide">${esc(p.name)}</h2><p>General manager. ${esc(sy.t)}</p></div></div><div class="ctalk" id="tk"></div><div class="foot copt gmf" id="op"></div>`, 'pc live gmc', `--fa:${bg};--fc:${on(bg)}`); UI.tips.at('gm', 'b');
  UI.phone.face($('#fa'), p, { size: 460 }); UI.phone.face($('#fb'), p, { size: 460, talk: 1 }); Snd.soon('gm', Object.values(G.LINES).flat()); Snd.play('pick'); await wait(350);
  if ($('#tk') && await speak(L(G.greet(S)))) menu();
}
function menu() {
  const S = S0(), T = G.table(S), n = G.needs(S)[0];
  opts(btn('gmtype', '', 'We need a certain kind of player', `Biggest hole: ${n.n}`, 0) + (T.push.length ? btn('gmpush', '', 'What about this trade?', pl(T.push.length, 'idea') + ' that could work for both teams', 1) : '') + (T.back.length ? btn('gmback', '', 'Keep one of my guys', 'He won\'t be traded this year', 2) : '') + (T.summer && T.rec.length ? btn('gmrec', '', 'Let me recruit somebody', 'A star who might move', 3) : '') + '<button class="btn sec lv" data-a="tmback">Not today</button>');
}
const ask = async (t, k, f) => { if (busy) return; busy = 1; Snd.hush(); Snd.play('tap'); $('#op').innerHTML = ''; you(t); await wait(300); if (await speak(L(k))) f(); };
const again = '<button class="btn sec lv" data-a="gmmenu">Something else</button>';
acts.gmmenu = () => { if (busy) return; Snd.hush(); $('#tk').innerHTML = '<p class="say2">So?</p>'; $('#tk').innerHTML = ''; menu(); };
acts.gmtype = () => ask('We need a certain kind of player', 'askType', () => { const N = Object.fromEntries(G.needs(S0()).filter(x => !x.pos).map(x => [x.k, x])); opts(`<div class="gmg">${Object.keys(G.KIND).sort((a, b) => N[b].rank - N[a].rank).map((k, i) => btn('gmgo', 'type:' + k, G.KIND[k].n, `You rank ${ord(N[k].rank)} there`, i)).join('')}</div>${again}`); });
const who = (tm, n) => { const x = tm.r.find(q => q.n === n); return x ? `<div><strong class="cond num">${E.oz(x.ovr)}</strong><span>${esc(x.n)}<small>${x.pos}, ${G.yr(x) === 1 ? 'rookie' : ord(G.yr(x)) + ' season'}</small></span></div>` : ''; };
acts.gmpush = () => ask('What about this trade?', 'askPush', () => { const S = S0(), T = G.table(S), t = E.myTeam(S.T); opts(T.push.map((q, i) => { const o = S.T[q.to]; return `<button class="gmt" data-a="gmgo" data-v="push:${i}" style="animation-delay:${i * .08}s"><span class="gmh"><b>${esc(nick(o.n))}</b><em>${q.odds}</em></span><span class="gm2"><span><i>You send</i>${q.out.map(n => who(t, n)).join('')}${q.picks ? '<div><strong class="cond">+</strong><span>A first-round pick</span></div>' : ''}</span><span><i>You get</i>${who(o, q.in)}</span></span><span class="gmw">${esc(q.why)}</span></button>`; }).join('') + again); });
acts.gmback = () => ask('Keep one of my guys', 'askBack', () => { const S = S0(), t = E.myTeam(S.T); opts(G.table(S).back.map((n, i) => { const x = t.r.find(q => q.n === n); return x ? btn('gmgo', 'back:' + i, n, `${E.oz(x.ovr)} overall, ${posn(x.pos)}`, i) : ''; }).join('') + again); });
acts.gmrec = () => ask('Let me recruit somebody', 'askRec', () => { const S = S0(); opts(G.table(S).rec.map((q, i) => btn('gmgo', 'rec:' + i, q.n, `${E.oz(q.ovr)} overall, ${posn(q.pos)}, ${nick(S.T[q.to].n)}. ${q.odds}.${q.back ? ` ${q.back} would go the other way.` : ''}`, i)).join('') + again); });
acts.gmgo = async v => {
  if (busy) return; busy = 1; const S = S0(), T = G.table(S), [k, x] = v.split(':'), said = { type: () => G.KIND[x].n + ', please', push: () => `Get me ${T.push[x].in}`, back: () => `${T.back[x]} stays`, rec: () => `Let me call ${T.rec[x].n}` }[k](), r = G.act(S, k, k === 'type' ? x : k === 'back' ? T.back[x] : +x);
  UI.save(); Snd.hush(); Snd.play('tap'); $('#op').innerHTML = ''; you(said); if (!r) return gm(); await wait(k === 'back' ? 350 : 1100); last = r; const f = r.ok ? 2 : 1; UI.phone.face($('#fa'), p, { size: 460, face: f }); UI.phone.face($('#fb'), p, { size: 460, face: f, talk: 1 }); Snd.play(r.ok ? 'good' : 'bad');
  if (!await speak(L(r.say), r.note, true)) return;
  if (r.card) { const q = r.card, mv = (l, a, b) => a.length || b ? `<div><i>${l}</i>${a.map(z => `<p><strong class="cond num">${E.oz(z.ovr)}</strong><span>${esc(z.n)}<small>${E.POSN[z.pos]}</small></span></p>`).join('')}${b ? '<p><strong class="cond">+</strong><span>A first-round pick</span></p>' : ''}</div>` : ''; $('#tk').insertAdjacentHTML('beforeend', `<div class="gmr">${mv('In', q.in)}${mv(q.to ? `To the ${esc(nick(q.to))}` : 'Out', q.out, q.picks)}</div>`); $('#tk').scrollTop = 1e5; }
  opts('<button class="btn light" data-a="gmteam">See your team</button>');
};
acts.gmcall = () => { Snd.play('tap'); gm(); };
acts.gmteam = () => { Snd.hush(); team(); };
return { team, gm, leave(v) { ({ season: () => UI.back('season'), team: () => UI.go('team') }[v] || (() => S0().phase === 'summer' ? UI.go('summer') : acts.season()))(); } };
};
