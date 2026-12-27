/* The new decisions (S.nx): one style a season, a few crossroads a career, and moves you make yourself. Nothing else stops you.
   The rule for everything here: opposite answers have to give different careers. tools/roads.js measures it.
   se.mod is what style and roads do to you right now. It can be taken off and put on again, so a new team means a new fit. No page code. */
(function (root) {
'use strict';
const E = root.E || require('./engine.js'), MO = root.MO || require('./moments.js'), BIG = root.BIG || require('./big.js'), G = root.G || root.FRONT || require('./front.js'), CC = () => root.C;
const { rnd, clamp, pick } = E, { feed, short, town, few, bad } = MO.X, last = n => MO.X.last(String(n).replace(/ (Jr\.|Sr\.|I+|IV)$/, '')), F1 = x => (Math.round(x * 10) / 10).toFixed(1), sum = (a, f) => a.reduce((s, x) => s + f(x), 0);
const mates = t => t.r.filter(x => !x.me && x.m > 6), per = (L, f) => sum(L, x => f(x) * x.m) / Math.max(1, sum(L, x => x.m)), top = (L, f) => L.slice().sort((a, b) => f(b) * Math.min(1, b.m / 28) - f(a) * Math.min(1, a.m / 28));
const pts = x => x.s36[0] * x.m / 36, hits = x => x.pos === 'C' && G.three(x) < 34 ? 0 : Math.max(0, G.three(x) - 31);

/* ---------- what your teammates give you ---------- */
const HAS = { shoot: L => per(L, hits), score: L => per(L, x => x.s36[0]), pass: L => sum(top(L, x => x.s36[2]).slice(0, 2), (x, i) => x.s36[2] * Math.min(1, x.m / 28)), star: L => pts(top(L, pts)[0] || { s36: [0], m: 0 }), glass: L => per(L, x => x.s36[1]) };
function around(S) { // each one against the other 29 teams: 0 is average, 1 is clearly better
  const me = E.myTeam(S.T), out = {}; for (const k in HAS) { const A = Object.values(S.T).filter(t => t !== me).map(t => HAS[k](mates(t))), m = sum(A, x => x) / A.length, sd = Math.sqrt(sum(A, x => (x - m) ** 2) / A.length) || 1; out[k] = clamp((HAS[k](mates(me)) - m) / sd, -2, 2); } return out;
}
const STYLE = {
  mk: { n: 'Playmaker', sk: 'pl', drain: 1, stat: 2, fit: a => .55 * a.shoot + .45 * a.score, mul: (o, f) => [.93, 1, 1.15 + .05 * o + .16 * f, 1, 1] },
  sh: { n: 'Shooter', sk: 'sh', drain: .93, stat: 0, fit: a => .6 * a.pass + .4 * a.star, mul: (o, f) => [1.08 + .05 * o + .08 * f, .94, .92, 1, .97] },
  fi: { n: 'Finisher', sk: 'fi', drain: 1.13, stat: 0, fit: a => .8 * a.shoot + .2 * a.pass, mul: (o, f) => [1.09 + .05 * o + .09 * f, 1.03, .95, 1, 1] },
  de: { n: 'Defender', sk: 'de', drain: 1.05, stat: 3, fit: a => .7 * a.score + .3 * a.star, mul: (o, f) => [.9, 1.02, .97, 1.27 + .1 * o + .05 * f, 1.27 + .1 * o + .05 * f] },
  re: { n: 'Rebounder', sk: 're', drain: 1.06, stat: 1, fit: a => -a.glass, mul: (o, f) => [.95, 1.2 + .06 * o + .11 * f, .97, 1, 1.05] }
}, KEYS = Object.keys(STYLE), id = k => String(k || '').replace(/^x-/, '');
const WORD = [[.75, 'Great fit'], [.2, 'Good fit'], [-.35, 'Okay fit'], [-9, 'Bad fit']], word = f => WORD.find(w => f >= w[0])[1];
function value(S, k, a) { // how good you are at it, and how well the team suits it. Both about -1.5 to 1.5
  const e = CC().body(S).e, s = STYLE[k].sk, avg = sum(E.SK, q => e[q]) / 5, own = clamp((e[s] - 78) / 12 * .55 + (e[s] - avg) / 9 * .45, -1.6, 1.4), fit = clamp(STYLE[k].fit(a || around(S)), -1.6, 1.6); return { own, fit, team: clamp(.2 + 1.15 * own + 1.45 * fit, -3.2, 3.4) };
}
/* the reason, with names. Always true tonight */
function why(S, k, v) {
  const L = mates(E.myTeam(S.T)), g = v.fit >= .2, b = v.fit < -.35, two = A => A.map(x => last(x.n)).join(' and '), sh = top(L.filter(x => hits(x) >= 5), hits).slice(0, 2), ps = top(L, x => x.s36[2])[0], sc = top(L, pts), bg = top(L, x => x.s36[1])[0];
  if (k === 'mk') return g && sh.length > 1 ? `${two(sh)} make the threes you create.` : g ? `${two(sc.slice(0, 2))} finish what you start.` : b ? 'You find the open man, and he misses.' : `${last(sc[0].n)} can score. The rest are average.`;
  if (k === 'sh') return g ? `${last(ps.n)} gets you open shots.` : b ? 'Nobody here can get you an open shot.' : `${last(ps.n)} finds you sometimes. The rest you make yourself.`;
  if (k === 'fi') return g && sh.length ? `${sh.length > 1 ? `${two(sh)} pull` : `${last(sh[0].n)} pulls`} the defense away from the rim.` : b ? 'Nobody can shoot, so everybody waits for you at the rim.' : 'There is some room at the rim, but not much.';
  if (k === 'de') return g ? `${two(sc.slice(0, 2))} score enough, so you can save it for defense.` : b ? 'You stop your man, and then nobody scores.' : `${last(sc[0].n)} scores. They still need some points from you.`;
  return g ? 'Nobody else here rebounds. They are all yours.' : b ? `${last(bg.n)} takes the same rebounds you want.` : `You share the glass with ${last(bg.n)}.`;
}
const own = v => v.own >= .55 ? 'one of your best skills' : v.own >= -.35 ? '' : 'not what you are good at';

/* ---------- putting it on, and taking it off ---------- */
function strip(S) { const m = S.se.mod, p = E.meOf(S.T); if (!m) return; p.s36 = p.s36.map((x, i) => x / m.mul[i]); p.o -= m.o; p.d -= m.d; if (E.myTeam(S.T).t === m.t) p.bonus = (p.bonus || 0) - m.b; S.se.mod = null; }
function dress(S, k) {
  const se = S.se, t = E.myTeam(S.T), p = E.meOf(S.T); strip(S); const m = { mul: [1, 1, 1, 1, 1], o: 0, d: 0, b: 0, t: t.t }, R = S.car && S.car.road || {}, x = (i, v) => { m.mul[i] *= v; };
  if (R.star && R.star.k === 'give' && t.r.some(q => q.n === R.star.n)) { x(0, .84); x(2, .96); m.o += 1.3; m.d += .4; } // it is his team
  if (R.star && R.star.k === 'mine' && t.t === R.star.t) { x(0, 1.15); x(2, 1.04); m.o -= .7; }
  se.vote = R.star && R.star.k === 'give' && t.r.some(q => q.n === R.star.n) ? -14 : R.star && R.star.k === 'mine' && t.t === R.star.t ? 3 : 0; const L = R.last && R.last.t === t.t ? R.last.k : '';
  if (L === 'shots') { x(0, 1.14); m.b += 5; } if (L === 'legend') m.b += 1;
  if (se.role) { m.b += se.role; if (se.role > 0) x(0, 1.05); }
  if (k) { const v = value(S, k), s = STYLE[k]; s.mul(v.own, v.fit).forEach((q, i) => x(i, q)); const d = k === 'de' ? .8 : k === 're' ? .45 : .1; m.d += v.team * d * 1.05; m.o += v.team * (1 - d) * 1.05; m.fit = v.fit; m.own = v.own; }
  p.s36 = p.s36.map((q, i) => q * m.mul[i]); p.o += m.o; p.d += m.d; p.bonus = (p.bonus || 0) + m.b; E.rotate(t);
  if (L === 'bench' && p.m > 21) { const w = 21 - p.m; m.b += w; p.bonus += w; E.rotate(t); }
  se.mod = m; se.sty = k || se.sty; return m;
}
const now = S => { const p = E.meOf(S.T), t = E.myTeam(S.T), c = 1 - clamp(t.crowd * .006, 0, .16); return { a: p.s36.map((x, i) => x * p.m / 36 * (i ? 1 : c)), m: p.m, w: G.proj(S, t.net) }; };
/* the five cards in October: what each one would really do on this team */
function cards(S) {
  const was = S.se.sty, a = around(S); dress(S, null); const flat = now(S), L = KEYS.map(k => { const v = value(S, k, a); dress(S, k); const n = now(S); return { k: 'x-' + k, n: STYLE[k].n, word: word(v.fit), fit: v.fit, own: own(v), why: why(S, k, v), a: n.a, stat: STYLE[k].stat, w: Math.round((n.w - flat.w) * 10) / 10, tw: n.w }; }); strip(S); S.se.sty = was; E.rotate(E.myTeam(S.T)); return L;
}
function begin(S, k) { const se = S.se; se.noShot = 1; se.role = 0; se.safe = (se.safe || 1) * care(S); dress(S, id(k)); se.fit0 = se.mod.fit; se.exp = now(S).a.map(x => +x.toFixed(1)); }
function verdict(S) {
  const se = S.se, k = id(se.plan), s = STYLE[k], a = E.avg(se), i = s.stat, W = ['points', 'rebounds', 'assists', 'steals', 'blocks'][i], t = E.myTeam(S.T), f = se.fit0;
  return { n: s.n, ok: t.w >= 41 || f >= .2, t: `${i === 3 ? `${F1(a[3])} steals and ${F1(a[4])} blocks` : `${F1(a[i])} ${W}`} a night, and ${t.w} wins. ${f >= .75 ? 'It was a great fit for this team.' : f >= .2 ? 'It suited this team.' : f >= -.35 ? 'The team was so-so for it.' : 'This was the wrong team for it.'}` };
}

/* ---------- the crossroads ---------- */
const R = S => (S.car.road = S.car.road || {}), had = (S, k) => !!(S.car && S.car.big && S.car.big[k]), logR = (S, id, a) => { const c = S.car; (c.roads = c.roads || []).push({ id, y: CC().year(S), n: S.phase === 'summer' ? c.hist.length + 1 : c.year, a, t: E.myTeam(S.T).t }); };
const mineOvr = S => E.meOf(S.T).ovr, rk = S => E.ranked(S.T).indexOf(E.myTeam(S.T)) + 1, th = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
function lose(S, L) { const c = S.car; c.lost = c.lost || {}; for (const k in L) c.lost[k] = (c.lost[k] || 0) + L[k]; }
function gainS(S, k, n) { const c = S.car; c.gain = c.gain || {}; c.gain[k] = (c.gain[k] || 0) + n; }
function rewear(S) { const k = S.se.sty, b = (E.meOf(S.T).bonus || 0) - (S.se.mod ? S.se.mod.b : 0); strip(S); CC().wearIt(S); E.meOf(S.T).bonus = b; dress(S, k); } // the body changed in the middle of a season
/* what an operation really takes, in the numbers you see */
const NM = { sh: 'shooting', fi: 'finishing', pl: 'playmaking', de: 'defense', re: 'rebounding' };
function costs(S, f, keep) { const c = S.car, a = CC().body(S).e, was = JSON.stringify([c.lost || {}, c.gain || {}]); f(); const b = CC().body(S).e, L = E.SK.map(k => [Math.round(b[k]) - Math.round(a[k]), NM[k]]).filter(x => x[0]).sort((x, y) => y[0] - x[0]); if (!keep) [c.lost, c.gain] = JSON.parse(was); const say = A => A.map(x => `${x[0] > 0 ? '+' : '−'}${Math.abs(x[0])} ${x[1]}`).join(', '); return { up: say(L.filter(x => x[0] > 0)), dn: say(L.filter(x => x[0] < 0)) }; }
const starFor = S => { const me = E.myTeam(S.T), o = mineOvr(S), L = []; for (const t of E.ranked(S.T).slice(9)) if (t !== me) for (const x of t.r) if (!x.rk && !x.safe && x.ovr >= Math.max(80, o - 4) && x.ovr <= 94) L.push({ x, t: t.t }); return L.sort((a, b) => b.x.ovr - a.x.ovr)[Math.floor(rnd() * Math.min(4, L.length))]; };
function bring(S, v) { const T = S.T, me = E.myTeam(T), from = T[v.t], x = from.r.find(q => q.n === v.x), out = me.r.filter(q => !q.me && !q.rk && q.ovr <= x.ovr - 2).sort((a, b) => b.ovr - a.ovr).slice(1, 2); from.r.splice(from.r.indexOf(x), 1); me.r.push(x); for (const q of out) { me.r.splice(me.r.indexOf(q), 1); from.r.push(q); } x.bm = Math.max(x.bm || 0, 34); E.rotate(me); E.rotate(from); return out; }
const chem = (S, x) => { const t = E.myTeam(S.T); t.chem = clamp((t.chem || 0) + x, -2.5, 2.5); E.rotate(t); };
const fans = (S, x) => { if (S.phase === 'summer') S.car.fans = clamp(S.car.fans + x, -4, 6); else S.se.fans += x; };

Object.assign(BIG.CALLS, {
rknee: {
  from: 'doc', title: 'It\'s your knee', road: 1,
  begin: S => { const c = S.car, d = S.se.day, w = E.myTeam(S.T); return { left: 82 - d, pos: rk(S), rec: `${w.w}–${w.l}`, min: Math.round(CC().totals(c).min + S.se.min), age: CC().age(S), when: `${MO.month(d)}. Your knee has been swollen for two weeks` }; },
  at: {
    a: (S, v) => ({ s: [`You've played ${v.min.toLocaleString('en-US')} minutes in this league, and the cartilage is wearing through.`, 'I can fix it, but you\'re done until next season. Or you play on it, and it never gets better than it is tonight.'], f: [[String(v.age), 'years old'], [v.rec, `you are, ${th(v.pos)} of 30`], [String(v.left), 'games left']], o: [['Fix it now', 'You miss the rest of this season. After that, your legs are whole', 'fix'], ['Play on it', 'You keep this season. You never jump the same again', 'play'], ['Is there another way?', '', 'other']] }),
    other: () => ({ s: ['There is. A small cleanup, about 25 games out.', 'You lose some of your jump, and you build the rest of your game around your shot. A few guys played ten more years like that.'], o: [['Do that', 'Out 25 games. Less jump, a better shot', 'new'], ['Fix it for real', 'You miss the rest of this season', 'fix'], ['Play on it', 'You never jump the same again', 'play']] }),
    fix: (S, v) => { R(S).knee = { k: 'fix' }; logR(S, 'rknee', 'Fixed the knee'); S.se.knock = null; bad(S.se, 'Knee surgery', 82 - S.se.day, 'choice', 'You chose to fix it for good'); S.se.shut = S.se.day; return { good: 1, s: ['Good. Surgery is tomorrow at seven. Don\'t eat anything tonight.'], end: ['Three months later', 'You jumped on it for the first time. You had forgotten that it isn\'t supposed to hurt.'], fx: [[0, `Out for the last ${v.left} games and the playoffs`], [1, 'You lose none of your skills'], [1, 'You get hurt less for the rest of your career']] }; },
    play: S => { R(S).knee = { k: 'play' }; logR(S, 'rknee', 'Played on the bad knee'); S.car.due = { at: 13, fi: 5, de: 4, re: 3 }; const w = costs(S, () => lose(S, S.car.due)); S.se.knock = null; S.se.en = Math.min(100, S.se.en + 8); return { good: 0, s: ['I\'ll drain it before every game. Some nights it will feel fine. That\'s the needle, not the knee.'], end: ['The next game', 'You felt great. You knew what it was costing you.'], fx: [[1, 'You play the rest of this season'], [0, `From next season: ${w.dn}`], [0, 'Your jump doesn\'t come back']] }; },
    new: S => { R(S).knee = { k: 'new' }; logR(S, 'rknee', 'Rebuilt your game around the shot'); const w = costs(S, () => { lose(S, { at: 10, fi: 3.5, de: 2, re: 1 }); gainS(S, 'sh', 8); gainS(S, 'pl', 4); }, 1); S.se.knock = null; bad(S.se, 'Knee cleanup', Math.min(25, 82 - S.se.day), 'choice', 'You chose the smaller operation'); rewear(S); return { good: 1, s: ['Then we start on Monday. You\'ll shoot from a chair for the first two weeks. I\'m not joking.'], end: ['Two weeks later', 'Four hundred shots a day, sitting down. Your release got quicker, because there was nothing else to do.'], fx: [[0, `Out ${Math.min(25, S.se.out)} games`], ...(w.up ? [[1, w.up]] : []), ...(w.dn ? [[0, w.dn]] : [])] }; }
  }
},
rstar: {
  from: 'gm', title: 'I can get you a star', road: 1,
  begin: S => { const q = starFor(S); if (!q) return null; const o = mineOvr(S), hold = clamp(.45 + (o - q.x.ovr) * .06, .15, .8); return { x: q.x.n, t: q.t, o: Math.round(q.x.ovr), hold, p: F1(pts(q.x)), when: `${MO.month(S.se.day)}. He called you before he called the league office` }; },
  at: {
    a: (S, v) => ({ s: [`I've got a deal on the table for ${v.x}. ${v.p} points a night, and he wants to come here.`, 'But he told me one thing. He wants to be the first option. I need to know what you think before I sign it.'], f: [[String(Math.round(E.oz ? E.oz(v.o) : v.o)), 'his overall'], [String(E.oz ? E.oz(mineOvr(S)) : mineOvr(S)), 'yours'], [th(rk(S)), 'best team right now']], o: [['Give him the ball', 'You win more. It\'s his team, and the MVP votes go to him', 'give'], ['Get him, but it stays my team', 'One of you will be gone by the deadline', 'both'], ['Don\'t. This is my team', 'More shots and more votes for you. You win less', 'no']] }),
    give: (S, v) => { const out = bring(S, v); R(S).star = { k: 'give', n: v.x, t: E.myTeam(S.T).t }; logR(S, 'rstar', `Gave the team to ${v.x}`); chem(S, 1.5); const x = E.myTeam(S.T).r.find(q => q.n === v.x); if (x) x.safe = S.car.year + 4; dress(S, S.se.sty); return { good: 1, s: ['Not many guys in your spot say that. I\'ll make the call.'], end: ['The next morning', `${v.x} walked in, shook every hand, and took the locker next to yours.`], fx: [[1, `${v.x} joins your team`], ...(out.length ? [[0, `${out.map(q => q.n).join(' and ')} ${out.length > 1 ? 'go' : 'goes'} the other way`]] : []), [0, 'Fewer shots for you as long as he is here'], [0, 'Voters see it as his team, not yours']] }; },
    both: (S, v) => { bring(S, v); chem(S, -.6); logR(S, 'rstar', `Told them it was him or ${v.x}`); S.se.due.push({ d: Math.max(S.se.day + 5, Math.min(MO.DEADLINE, S.se.day + 14)), k: 'rstar', x: v.x, hold: v.hold, i: S.se.felt.length }); dress(S, S.se.sty); return { good: 0, s: ['Then we have a problem, because he said the same thing.', 'I\'ll bring him in. You two sort it out. If you can\'t, I will.'], end: ['The first practice', 'You both walked to the same spot to take the last shot. Nobody moved.'], fx: [[1, `${v.x} joins your team`], [2, 'Before the deadline, one of you is gone']] }; },
    no: (S, v) => { const t = E.myTeam(S.T), L = t.r.filter(x => !x.me).sort((a, b) => b.m - a.m).slice(0, 7), y = L.filter(x => (x.yr || 9) <= 6 || x.ovr < 80).slice(0, 4); L.forEach(x => { x.safe = S.car.year + 2; }); y.forEach(x => { CC().shift(x, 1); }); R(S).star = { k: 'mine', n: v.x, t: t.t }; logR(S, 'rstar', `Turned down ${v.x}`); chem(S, .8); fans(S, 2); dress(S, S.se.sty); return { good: 1, s: ['Okay. I hope you\'re right, because I won\'t get a second chance at him.'], end: ['The next practice', 'It got out, like everything does. Nobody said a word about it. They just ran harder.'], fx: [[1, 'More shots for you as long as you stay here'], [1, 'Voters see it as your team'], [1, 'The first seven stay together for two more years'], [0, `${v.x} goes somewhere else`]] }; }
  }
},
rlast: {
  from: 'agent', title: 'You still don\'t have a ring', summer: 1, road: 1,
  begin: S => { const T = S.T, me = E.myTeam(T), c = S.car, by = {}; for (const h of c.hist) by[h.t] = (by[h.t] || 0) + 1; const home = Object.keys(by).sort((a, b) => by[b] - by[a])[0], R0 = E.ranked(T), win = rk(S) <= 2 ? me.t : pick(R0.slice(0, 3).filter(t => t !== me)).t, sh = pick(R0.slice(26).filter(t => t !== me)).t, C = CC().cap(S), val = CC().value(S) * C, r1 = x => Math.round(x * 10) / 10; return { under: c.con.left > 0, age: CC().age(S), n: by[home], home, win, sh, a: r1(Math.max(3, C * .022)), b: r1(Math.max(4, val * .85)), c: r1(Math.max(6, val * 1.12)), when: `July. Dana drove to your house instead of calling` }; },
  at: {
    a: (S, v) => ({ s: [`You're ${v.age}. ${mineOvr(S) >= 76 ? 'You\'ve done almost everything in this league, and you know what\'s missing.' : 'You\'ve lasted longer than most of them, and you\'ve never held the trophy.'}`, v.under ? 'Your team will let you out of your deal if you ask. Three others want you, and they all want a different man.' : 'I have three phones ringing. They all want a different man. So who are you for the last part?'], o: [[`Come off the bench for the ${short(S.T[v.win].n)}`, `Best shot at a ring. About 20 minutes a night, $${v.a}M`, 'bench'], [`${v.home === E.myTeam(S.T).t ? 'Stay with' : 'Go home to'} the ${short(S.T[v.home].n)}`, `You played ${few(v.n)} ${v.n === 1 ? 'season' : 'seasons'} there. They hang up your jersey when you stop. $${v.b}M`, 'legend'], [`Take all the shots for the ${short(S.T[v.sh].n)}`, `Most points and most money, $${v.c}M. They lose a lot`, 'shots']] }),
    bench: (S, v) => go(S, 'bench', v.win, v.a, v.age, { s: ['I\'ll tell them. They\'re going to think I\'m lying.'], end: ['Your first practice', 'The coach gave you a white jersey. White is for the bench. You put it on and said nothing.'], fx: [[1, `You join the ${short(S.T[v.win].n)}, one of the best teams`], [0, 'About 20 minutes a night from now on'], [0, `$${v.a}M a season`]], a: 'Went to the bench for a ring' }),
    legend: (S, v) => go(S, 'legend', v.home, v.b, v.age, { s: ['I hoped you\'d say that. I already told them you might.'], end: ['Opening night', 'They stood up before your name was called. It took four minutes to start the game.'], fx: [[1, `The ${short(S.T[v.home].n)} will retire your jersey, whatever happens now`], [1, 'A lot more fans'], [0, 'A ring is up to the team they have']], a: 'Stayed a legend' }),
    shots: (S, v) => go(S, 'shots', v.sh, v.c, v.age, { s: ['Fine by me. I get four percent.'], end: ['The first road trip', 'You took 29 shots and lost by 17. The kids on the bench asked you to sign their shoes.'], fx: [[1, `$${v.c}M a season`], [1, 'More minutes and more shots'], [0, `The ${short(S.T[v.sh].n)} are one of the worst teams`]], a: 'Went where the shots were' })
  }
}
});
function go(S, k, to, sal, age, n) {
  const c = S.car, was = E.myTeam(S.T).t; R(S).last = { k, t: to }; if (to !== was) CC().move(S, to); const y = Math.min(3, age >= 36 ? 2 : 3); c.con = { yrs: y, left: y, sal, up: .05 }; c.offers = null; c.rfa = false; if (k === 'legend') c.fans = clamp(c.fans + 3, -4, 6); logR(S, 'rlast', n.a); const t = S.T[to]; c.mv = { t: to, h: to === was ? `You stay in ${town(t.n)}` : `Welcome to ${town(t.n)}`, p: `${few(y).replace(/^./, m => m.toUpperCase())} years, $${sal}M a season.` }; return { good: 1, s: n.s, end: n.end, fx: n.fx, go: 'move' };
}
/* him or you */
BIG.after.rstar = (S, x) => {
  const T = S.T, se = S.se, me = E.myTeam(T), p = me.r.find(q => q.n === x.x); if (!p) return; const stay = rnd() < x.hold;
  if (stay) { const q = BIG.trade(S, p) || { to: 'other team', in: 'somebody' }; R(S).star = { k: 'mine', n: x.x, t: me.t }; S.car.con.say = 1; dress(S, se.sty); feed(se, `They chose you. ${x.x} goes to the ${q.to}, and ${q.in} comes back. It's your team now.`, 1, x.i); }
  else { const W = E.ranked(T).filter(t => t !== me).slice(17), to = pick(W).t, k = se.sty, r = MO.X.sent(S, to); R(S).star = { k: 'gone', n: x.x, t: to }; dress(S, k); se.swap = { t: to, h: `Traded to ${town(T[to].n)}`, p: `They chose ${x.x}. ${r.back ? `${r.back.n} and picks` : 'Picks'} went the other way.` }; feed(se, `They chose ${x.x}, not you.`, 0, x.i); }
  const L = S.car.roads.filter(q => q.id === 'rstar').pop(); if (L) L.a = stay ? `Made them choose, and ${x.x} had to go` : `Made them choose, and they chose ${x.x}`;
};

/* ---------- called after every game ---------- */
function step(S) {
  const se = S.se, c = S.car, d = se.day, p = E.meOf(S.T), t = E.myTeam(S.T); if (se.swap) return 'swap'; if (!se.mod || se.mod.t !== t.t) { const w = se.mod && word(se.mod.fit); dress(S, se.sty); const n = word(se.mod.fit); if (w && w !== n) feed(se, `New team, same style. ${STYLE[se.sty].n} is ${n === 'Okay fit' ? 'an okay' : `a ${n.split(' ')[0].toLowerCase()}`} fit here.`, se.mod.fit >= .2); }
  const one = (se.stops || []).some(x => BIG.CALLS[x.id] && BIG.CALLS[x.id].road), ok = !one && !se.scar && !se.out && c.year >= 3, left = c.len - c.hist.length;
  if (ok && !had(S, 'rknee') && left >= 3 && CC().age(S) <= 33 && d >= 26 && d <= 60 && p.m >= 18 && CC().totals(c).min + se.min > 4200 && rk(S) <= 18 && (se.en < 88 || se.knock) && rnd() < .1 && BIG.open(S, 'rknee')) return 'big';
  if (se.knock) { MO.quiet(S); return ''; }
  if (ok && !had(S, 'rstar') && left >= 3 && d >= 16 && d <= 44 && t.r.filter(x => !x.me && x.ovr > p.ovr + 2).length <= (c.year > 5 ? 1 : 0) && p.ovr >= 69 && rk(S) >= 3 && rk(S) <= 27 && rnd() < .06 && BIG.open(S, 'rstar')) return 'big';
  return '';
}
function summer(S) { // may the last one happen now? True when a talk is open
  const c = S.car; if (S.bc) return true; if (!c || CC().over(S) || had(S, 'rlast') || CC().rings(c) || c.scars && c.fresh) return false; const left = c.len - c.hist.length, a = CC().age(S); return left >= 2 && (a >= 34 || a >= 30 && left <= 4) && c.hist.length >= 5 && mineOvr(S) >= 60 && BIG.open(S, 'rlast');
}
/* between book() and the new body: what you owe for playing on the knee */
function settle(S) { const c = S.car; if (c.due) { lose(S, c.due); c.due = null; } }
const care = S => S.car && S.car.road && S.car.road.knee && S.car.road.knee.k === 'fix' ? .7 : S.car && S.car.road && S.car.road.knee && S.car.road.knee.k === 'play' ? 1.3 : 1;

/* ---------- your own moves: one a season, whenever you want it ---------- */
const ODDS = p => p >= .62 ? 'Likely' : p >= .45 ? 'Better than a coin flip' : p >= .28 ? 'Worth asking' : 'Long shot';
function moves(S) {
  const se = S.se, T = S.T, p = E.meOf(T), t = E.myTeam(T), late = se.day > MO.DEADLINE, no = se.moved ? 'You already made your move this season' : se.day < 3 ? 'Play a few games first' : se.out > 0 || se.scar ? 'Not while you\'re hurt' : late ? 'The trade deadline has passed' : '', bench = S.car && S.car.road && S.car.road.last && S.car.road.last.k === 'bench';
  const big = clamp(.32 + (p.ovr - 75) * .028, .12, .85), first = t.r.filter(x => !x.me).sort((a, b) => b.ovr - a.ovr).slice(0, 5), role = clamp(.45 + (p.ovr - sum(first, x => x.ovr) / 5) * .045, .1, .85);
  return [{ k: 'out', n: 'Ask for a trade', w: 'A better team that needs you', l: 'If nobody bites, you lose minutes and the fans turn on you', p: big, no }, { k: 'role', n: 'Ask for a bigger role', w: 'About 5 more minutes and more shots', l: 'If he says no, he gives some of yours away', p: role, no: se.moved || se.day < 3 || se.out > 0 || se.scar ? no : bench ? 'You came here to sit' : p.m >= 35.5 ? 'You already play almost every minute' : '' }, { k: 'him', n: 'Get a teammate traded', w: `They look for somebody who suits ${se.sty ? `a ${STYLE[se.sty].n.toLowerCase()}` : 'you'}`, l: 'If they keep him, he knows it was you', p: big, no }].map(x => ({ ...x, odds: ODDS(x.p) }));
}
const targets = S => E.myTeam(S.T).r.filter(x => !x.me && x.m >= 12).sort((a, b) => b.m - a.m).map(x => ({ n: x.n, pos: x.pos, ovr: x.ovr, p: chanceHim(S, x), odds: ODDS(chanceHim(S, x)) }));
const chanceHim = (S, x) => clamp(.5 + (mineOvr(S) - x.ovr) * .035 - (x.safe >= (S.car ? S.car.year : 1) ? .2 : 0), .08, .85);
const WANT = { mk: hits, sh: x => x.s36[2] * 2, fi: hits, de: x => x.s36[0] * .8, re: x => x.s36[0] * .8 - x.s36[1] };
function swapFor(S, x) { // about as good as he is, and the kind of player your style needs
  const T = S.T, me = E.myTeam(T), f = WANT[S.se.sty] || (y => y.ovr), L = []; for (const k in T) if (T[k] !== me) for (const y of T[k].r) if (!y.me && !y.rk && !y.safe && Math.abs(y.ovr - x.ovr) <= 2.5 && !(S.car.riv && S.car.riv.n === y.n)) L.push({ y, t: T[k] }); const b = L.sort((p, q) => f(q.y) - f(p.y))[Math.floor(rnd() * Math.min(3, L.length))]; if (!b) return null; me.r[me.r.indexOf(x)] = b.y; b.t.r[b.t.r.indexOf(b.y)] = x; E.rotate(me); E.rotate(b.t); return { n: b.y.n, to: short(b.t.n) };
}
function move(S, k, arg) { // returns what happened: ok, title, text, tags
  const m = moves(S).find(x => x.k === k), se = S.se; if (!m || m.no) return null; const T = S.T, p = E.meOf(T), t = E.myTeam(T), w0 = G.proj(S, t.net), sty = se.sty; let r;
  if (k === 'out') { const ok = rnd() < m.p; if (ok) { const L = E.ranked(T).slice(0, 14).filter(q => q !== t).map(q => ({ q, s: E.vsDepth(p, q.r).d * .22 + rnd() * 2.4 })).sort((a, b) => b.s - a.s), to = L[0].q.t, b = MO.X.sent(S, to); dress(S, sty); r = { ok, h: `Traded to ${town(T[to].n)}`, t: `${b.back ? `${b.back.n} and picks` : 'Picks'} went the other way.`, fx: [[1, `The ${short(T[to].n)} are ${th(E.ranked(T).indexOf(T[to]) + 1)} of 30`], [se.mod.fit >= .2 ? 1 : se.mod.fit < -.35 ? 0 : 2, `${STYLE[sty].n}: ${word(se.mod.fit).toLowerCase()} there`]] }; } else { se.role = -6; se.fans -= 2.5; dress(S, sty); r = { ok, h: 'Nobody bit', t: 'It was on television before you got home. The coach heard it there too.', fx: [[0, 'About 6 fewer minutes for the rest of the season'], [0, 'They boo you at home']] }; } }
  if (k === 'role') { const ok = rnd() < m.p, a = p.m; se.role = ok ? 5 : -5; dress(S, sty); r = ok ? { ok, h: 'He said yes', t: '"Then don\'t make me look stupid," he said, and moved a magnet on the board.', fx: [[1, `${Math.round(a)} minutes a night becomes ${Math.round(p.m)}`], [1, 'More shots for you']] } : { ok, h: 'He said no', t: 'He let you finish. Then he showed you the last three games, with the sound off.', fx: [[0, `${Math.round(a)} minutes a night becomes ${Math.round(p.m)}`]] }; }
  if (k === 'him') { const x = t.r.find(q => q.n === arg); if (!x) return null; const ok = rnd() < chanceHim(S, x), y = ok && swapFor(S, x); if (y) { chem(S, -.25); dress(S, sty); r = { ok: true, h: `${last(x.n)} is gone`, t: `${x.n} goes to the ${y.to}, and ${y.n} comes back.`, fx: [[se.mod.fit >= .2 ? 1 : 2, `${STYLE[sty].n}: ${word(se.mod.fit).toLowerCase()} now`]] }; } else { chem(S, -1.7); se.role = Math.min(se.role || 0, -1.5); dress(S, sty); r = { ok: false, h: 'He stays', t: `${x.n} heard about it from somebody in the office. He stopped passing to you in practice.`, fx: [[0, 'The locker room is split'], [0, 'A little less time for you']] }; } }
  const dw = Math.round(G.proj(S, E.myTeam(T).net) - w0); if (k !== 'out' && dw) r.fx.push([dw > 0 ? 1 : 0, `About ${Math.abs(dw)} ${Math.abs(dw) === 1 ? 'win' : 'wins'} ${dw > 0 ? 'better' : 'worse'} over a season`]);
  se.moved = k; se.felt.push({ d: se.day, id: 'move', t: 'Your own move', b: m.n, L: r.fx, v: r.ok ? 1 : -1, after: `${r.h}. ${r.t}` }); return r;
}

/* ---------- for Wrapped: where every road led ---------- */
const Q = { rknee: 'The knee', rstar: 'The star', rlast: 'The last years' };
function story(S) {
  const c = S.car, H = c.hist, avg = A => { const g = sum(A, h => h.gp); return g ? sum(A, h => h.tot[0]) / g : 0; }, rings = A => A.filter(h => h.champ).length, pr = n => n === 1 ? 'one ring' : `${few(n)} rings`;
  return (c.roads || []).map(r => { const A = H.filter(h => h.n >= r.n), B = H.filter(h => h.n < r.n), nx = H.filter(h => h.n > r.n), now = H.find(h => h.n === r.n), n = rings(A); let t = '';
    if (r.id === 'rknee') t = !nx.length ? 'It was your last season.' : `${/^Fixed/.test(r.a) ? 'You lost the year' : now && now.champ ? 'You won it all that year' : 'No ring that year'}. After it: ${F1(avg(nx))} points a night over ${few(nx.length)} ${nx.length === 1 ? 'season' : 'seasons'}, and ${rings(nx) ? pr(rings(nx)) : 'no ring'}.`;
    else if (r.id === 'rstar') t = `${n ? `${pr(n).replace(/^./, m => m.toUpperCase())} after that` : 'No ring after that'}, and ${F1(avg(A))} points a night${B.length ? `, against ${F1(avg(B))} before` : ''}.`;
    else t = n ? `You got it. ${pr(n).replace(/^./, m => m.toUpperCase())}, ${F1(avg(A))} points a night.` : `No ring. ${F1(avg(A))} points a night over ${few(A.length)} ${A.length === 1 ? 'season' : 'seasons'}.`;
    return { y: r.y, q: Q[r.id], a: r.a, t }; });
}
const styles = S => { const by = {}; for (const h of S.car.hist) { const k = id(h.plan); if (STYLE[k]) by[k] = (by[k] || 0) + 1; } return Object.entries(by).sort((a, b) => b[1] - a[1]).map(([k, n]) => [STYLE[k].n, n]); };
const drain = k => (STYLE[id(k)] || {}).drain;
for (const k of KEYS) MO.PLANS['x-' + k] = { n: STYLE[k].n, w: '', l: '', fx: '', drain: STYLE[k].drain };
const api = { STYLE, KEYS, cards, begin, verdict, step, summer, settle, care, moves, targets, move, story, styles, dress, strip, around, value, word };
if (typeof module !== 'undefined') module.exports = api; root.RD = api;
})(typeof window !== 'undefined' ? window : globalThis);
