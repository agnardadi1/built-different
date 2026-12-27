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
const skills = S => (S.car ? CC().body(S) : E.build(E.startOf(S.parts))).e;
function value(S, k, a) { // how good you are at it, and how well the team suits it. Both about -1.5 to 1.5
  const e = skills(S), s = STYLE[k].sk, avg = sum(E.SK, q => e[q]) / 5, own = clamp((e[s] - 78) / 12 * .55 + (e[s] - avg) / 9 * .45, -1.6, 1.4), fit0 = clamp(STYLE[k].fit(a || around(S)), -1.6, 1.6), g = S.car && S.car.road && S.car.road.game || {}, top = g.k === 'top' && g.s === s, fit = g.k === 'fix' && fit0 < 0 ? fit0 * .3 : g.k === 'top' && !top ? fit0 - .3 : fit0; return { own, fit, mine: top, team: clamp((top ? .9 : .2) + 1.15 * own + 1.45 * fit, -3.2, 3.4) };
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
const own = v => v.mine ? 'what you are known for' : v.own >= .55 ? 'one of your best skills' : v.own >= -.35 ? '' : 'not what you are good at';

/* ---------- putting it on, and taking it off ---------- */
function strip(S) { const m = S.se.mod, p = E.meOf(S.T); if (!m) return; p.s36 = p.s36.map((x, i) => x / m.mul[i]); p.o -= m.o; p.d -= m.d; if (E.myTeam(S.T).t === m.t) p.bonus = (p.bonus || 0) - m.b; S.se.mod = null; }
function dress(S, k) {
  const se = S.se, t = E.myTeam(S.T), p = E.meOf(S.T); strip(S); const m = { mul: [1, 1, 1, 1, 1], o: 0, d: 0, b: 0, t: t.t }, R = S.car && S.car.road || {}, x = (i, v) => { m.mul[i] *= v; };
  if (R.star && R.star.k === 'give' && t.r.some(q => q.n === R.star.n)) { x(0, .84); x(2, .96); m.o += 1.3; m.d += .4; } // it is his team
  if (R.star && R.star.k === 'mine' && t.t === R.star.t) { x(0, 1.15); x(2, 1.04); m.o -= .7; }
  se.vote = R.star && R.star.k === 'give' && t.r.some(q => q.n === R.star.n) ? -14 : R.star && R.star.k === 'mine' && t.t === R.star.t ? 3 : 0; const L = R.last && R.last.t === t.t ? R.last.k : '';
  if (L === 'shots') { x(0, 1.14); m.b += 5; } if (L === 'legend') m.b += 1;
  const H = R.home && R.home.t === t.t ? R.home.k : '', kid = R.heir && t.r.some(q => q.n === R.heir.n) && R.heir.k === 'teach';
  if (H === 'life') { m.o += .8; m.d += .5; } if (H === 'left') { x(0, .88); x(2, .96); }
  if (R.spot && R.spot.k === 'role') { m.b += 5; x(0, .86); } if (R.spot && R.spot.k === 'start' && R.spot.t === t.t) m.b += 4;
  if (R.heir && R.heir.k === 'keep' && R.heir.t === t.t) { m.b += 3; x(0, 1.1); }
  if (se.role) { m.b += se.role; if (se.role > 0) x(0, 1.05); }
  if (k) { const v = value(S, k), s = STYLE[k]; s.mul(v.own + (v.mine ? 1.3 : 0), v.fit).forEach((q, i) => x(i, q)); const d = k === 'de' ? .8 : k === 're' ? .45 : .1; m.d += v.team * d * 1.05; m.o += v.team * (1 - d) * 1.05; m.fit = v.fit; m.own = v.own; }
  p.s36 = p.s36.map((q, i) => q * m.mul[i]); p.o += m.o; p.d += m.d; p.bonus = (p.bonus || 0) + m.b; E.rotate(t);
  const top = L === 'bench' ? 21 : kid ? 25 : 99; if (p.m > top) { const w = top - p.m; m.b += w; p.bonus += w; E.rotate(t); }
  const pt = p.s36[0] * p.m / 36; if (pt > 30) { const q = (30 + (pt - 30) * .4) / pt; m.mul[0] *= q; p.s36[0] *= q; } // nobody averages forty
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
/* four more: somebody has your spot, one summer to rebuild your game, stay for good, and the kid who wants your place */
const ST = s => STYLE[KEYS.find(k => STYLE[k].sk === s)].n.toLowerCase();
const near = (a, b) => Math.abs(E.POS.indexOf(a) - E.POS.indexOf(b)) <= 1, plays = (S, t) => Math.round(E.earned(E.meOf(S.T), S.T[t].r.filter(x => !x.me).concat(E.meOf(S.T)))), learn = (S, L) => { const o = {}; for (const k in L) o[k] = -L[k]; lose(S, o); }, best = S => { const e = CC().body(S).e; return E.SK.slice().sort((a, b) => e[b] - e[a]); }, Up = s => s.charAt(0).toUpperCase() + s.slice(1);
const tags = w => [...(w.up ? [[1, w.up]] : []), ...(w.dn ? [[0, w.dn]] : [])], kidOf = S => E.myTeam(S.T).r.filter(x => !x.me && E.ageOf(x, CC().year(S)) <= 24 && x.ovr >= 60).sort((a, b) => b.ovr - a.ovr)[0];
const here = c => { let n = 0; for (let i = c.hist.length - 1; i >= 0 && c.hist[i].t === c.hist[c.hist.length - 1].t; i--) n++; return n; };
function better(S, x, d) { // he goes out, and somebody about d points better comes in
  const T = S.T, me = E.myTeam(T), L = []; for (const k in T) if (T[k] !== me) for (const y of T[k].r) if (!y.me && !y.rk && !y.safe && near(y.pos, x.pos) && y.ovr >= x.ovr + d - 2 && y.ovr <= x.ovr + d + 2 && !(S.car.riv && S.car.riv.n === y.n)) L.push({ y, t: T[k] }); const b = L.length && pick(L); if (!b) return null; me.r[me.r.indexOf(x)] = b.y; b.t.r[b.t.r.indexOf(b.y)] = x; E.rotate(me); E.rotate(b.t); return { n: b.y.n, to: short(b.t.n) };
}
const deal = (S, yrs, sal) => { const c = S.car; c.con = { yrs, left: yrs, sal, up: .05 }; c.offers = null; c.rfa = false; }, r1 = x => Math.round(x * 10) / 10;
Object.assign(BIG.CALLS, {
rspot: {
  from: 'coach', title: 'He plays, you sit', road: 1,
  begin: S => { const t = E.myTeam(S.T), p = E.meOf(S.T), x = t.r.filter(q => !q.me && near(q.pos, p.pos) && q.m > p.m + 3 && q.ovr > p.ovr).sort((a, b) => b.m - a.m)[0]; if (!x) return null; const L = E.ranked(S.T).slice(14).filter(q => q !== t).map(q => ({ t: q.t, m: plays(S, q.t) })).sort((a, b) => b.m - a.m)[0]; if (!L || L.m < p.m + 6) return null; return { x: x.n, xm: Math.round(x.m), m: Math.round(p.m), to: L.t, m2: Math.min(35, L.m + 3), left: 82 - S.se.day, when: `${MO.month(S.se.day)}. He asked you to close the door` }; },
  at: {
    a: (S, v) => ({ s: [`You play behind ${v.x}, and that isn't going to change. He's better than you right now. I'm not saying it to hurt you.`, 'So decide what you want to be here. Or somewhere else.'], f: [[String(v.xm), `minutes for ${last(v.x)}`], [String(v.m), 'minutes for you'], [String(v.left), 'games left']], o: [['Do the job nobody wants', 'Defend and hit open threes. More minutes on any team, but fewer shots', 'role'], ['Send me where I start', `The ${short(S.T[v.to].n)} have a hole. About ${v.m2} minutes, and a lot of losing`, 'start'], [`Let me learn from ${last(v.x)}`, 'You sit this year. You get better for good', 'learn']] }),
    role: S => { R(S).spot = { k: 'role' }; logR(S, 'rspot', 'Took the job nobody wanted'); const a = E.meOf(S.T).m, w = costs(S, () => learn(S, { de: 5, sh: 4, fi: -5, pl: -5 }), 1); rewear(S); return { good: 1, s: ['Good. Then you guard their best man tomorrow. All night. Don\'t expect a thank you.'], end: ['The next game', 'You took three shots, and he held their star to nine points in the second half. Coach said "again tomorrow" and nothing else.'.replace('he held', 'you held')], fx: [[1, `${Math.round(a)} minutes a night becomes ${Math.round(E.meOf(S.T).m)}`], ...tags(w), [0, 'Fewer shots, on every team you play for']] }; },
    start: (S, v) => { R(S).spot = { k: 'start', t: v.to }; logR(S, 'rspot', 'Left to play'); const k = S.se.sty, w = R0(S, v.to), r = MO.X.sent(S, v.to); dress(S, k); S.se.swap = { t: v.to, h: `Traded to ${town(S.T[v.to].n)}`, p: `${r.back ? `${r.back.n} and picks` : 'Picks'} went the other way. You start tomorrow.` }; return { good: 1, s: ['I\'d have asked the same thing at your age. Go play.'], end: ['Two days later', 'New city, new playbook, and your name on the board under "starters".'], fx: [[1, `${v.m} minutes a night becomes ${Math.round(E.meOf(S.T).m)}`], [0, `The ${short(S.T[v.to].n)} are ${th(w)} of 30`]] }; },
    learn: (S, v) => { R(S).spot = { k: 'learn' }; logR(S, 'rspot', `Sat and learned from ${v.x}`); const b = best(S), w = costs(S, () => learn(S, { [b[0]]: 3, [b[1]]: 3, [b[2]]: 2 }), 1), x = E.myTeam(S.T).r.find(q => q.n === v.x); if (x) x.safe = S.car.year; S.se.role = -3; rewear(S); return { good: 1, s: ['Most guys your age slam the door here. He\'s in the gym at six. Bring coffee.'], end: ['Six in the morning', `${v.x} didn't say a word for a week. Then he moved your left foot with his shoe and said "there".`], fx: [...tags(w), [0, 'A little less time this season']] }; }
  }
},
rgame: {
  from: 'agent', title: 'One summer', summer: 1, road: 1,
  begin: S => { const b = best(S); return { b: b[0], w: b[4], w2: b[3], legs: !!S.parts.at, age: CC().age(S), when: 'July. Dana has a gym key on the table' }; },
  at: {
    a: (S, v) => ({ s: ['There\'s an old coach in a gym outside Las Vegas. No phone, no windows. He takes one player a summer, and he said yes to you.', 'He only works on one thing. You have to tell him which.'], o: [[`Make my ${NM[v.b]} the best there is`, `You become a ${ST(v.b)} for life. You let two other skills go`, 'top'], [`Fix my ${NM[v.w]}`, 'No more holes, and you can play any style. Your best skill drops', 'fix'], ...(v.legs ? [['Give me new legs', 'Faster and stronger, around the rim and on defense. Your shot pays for it, and so do your knees', 'legs']] : [])] }),
    top: (S, v) => { R(S).game = { k: 'top', s: v.b }; logR(S, 'rgame', `Went all in on ${NM[v.b]}`); const w = costs(S, () => learn(S, { [v.b]: 8, [v.w]: -7, [v.w2]: -6 }), 1); return { good: 1, s: ['He said you\'d pick that. He said the good ones always do.'], end: ['September', 'You did one thing eleven thousand times. He nodded once, on the last day.'], fx: [...tags(w), [1, `Playing as a ${ST(v.b)} works much better, for good`], [0, 'Every other style fits a little worse']], go: 'sum' }; },
    fix: (S, v) => { R(S).game = { k: 'fix' }; logR(S, 'rgame', `Fixed the ${NM[v.w]}`); const w = costs(S, () => learn(S, { [v.w]: 8, [v.w2]: 3, [v.b]: -6 }), 1); return { good: 1, s: ['Ouch. Okay. He\'s going to enjoy this more than you are.'], end: ['September', 'You were the worst player in that gym for six weeks. Then you weren\'t.'], fx: [...tags(w), [1, 'A style that fits badly hardly hurts you anymore']], go: 'sum' }; },
    legs: S => { R(S).game = { k: 'legs' }; logR(S, 'rgame', 'Built new legs'); const w = costs(S, () => learn(S, { at: 8, fi: 2.5, de: 2, re: 2, sh: -8 }), 1); return { good: 1, s: ['Then eat something tonight. You won\'t want to tomorrow.'], end: ['September', 'You touched a spot on the backboard you had only looked at before. The jumper felt like somebody else\'s.'], fx: [...tags(w), [1, 'You jump higher'], [0, 'You get hurt a little more often']], go: 'sum' }; }
  }
},
rhome: {
  from: 'gm', title: 'Stay for good', summer: 1, road: 1,
  begin: S => { const T = S.T, t = E.myTeam(T), c = S.car, C = CC().cap(S), val = CC().value(S) * C, W = E.ranked(T).filter(q => q !== t).slice(0, 3); return { t: t.t, y: here(c), win: pick(W).t, yrs: Math.min(5, c.len - c.hist.length), a: r1(val), b: r1(val * .72), c: r1(val * 1.06), rings: CC().rings(c), when: 'July. His office, and he turned his own phone off' }; },
  at: {
    a: (S, v) => ({ s: [`${Up(few(v.y))} seasons. You're the only thing people here agree on.`, v.yrs > 1 ? `I'll tear up your deal and give you ${few(v.yrs)} years. Every trade I make will be for you. But I need to know that you're not going anywhere.` : 'I need to know that you\'re not going anywhere.'], o: [['I\'m yours until I stop', `$${v.a}M a season. They build around you and retire your jersey. No trades, ever`, 'life'], [`I want to win. Send me to the ${short(S.T[v.win].n)}`, `One of the best teams, $${v.b}M. People here never forgive you`, 'left'], ['One year. Then show me again', `$${v.c}M, and they have to get you help right now. You choose again every summer`, 'year']] }),
    life: (S, v) => { R(S).home = { k: 'life', t: v.t }; deal(S, v.yrs, v.a); logR(S, 'rhome', 'Stayed for good'); const t = E.myTeam(S.T), L = t.r.filter(x => !x.me).sort((a, b) => b.m - a.m), y = L[4] && better(S, L[4], 4); L.slice(0, 3).forEach(x => { x.safe = S.car.year + 2; }); S.car.fans = clamp(S.car.fans + 2, -4, 6); S.car.mv = { t: v.t, h: `You stay in ${town(t.n)}`, p: `${Up(few(v.yrs))} ${v.yrs === 1 ? 'year' : 'years'}, $${v.a}M a season. For good.` }; return { good: 1, s: ['Okay. Okay. I had a whole speech ready.'], end: ['The next morning', 'Somebody had already painted you on the side of a parking garage. They got the nose wrong.'], fx: [[1, 'They will retire your jersey'], ...(y ? [[1, `${y.n} joins your team`]] : []), [1, 'The team plays better around you as long as you are here'], [0, 'You can never ask for a trade again']], go: 'move' }; },
    left: (S, v) => { const y = Math.min(3, v.yrs), n = town(S.T[v.t].n), to = S.T[v.win]; R(S).home = { k: 'left', t: v.win, was: v.t }; logR(S, 'rhome', `Left for the ${short(to.n)}`); CC().move(S, v.win); deal(S, y, v.b); S.car.fans = clamp(S.car.fans - 3, -4, 6); S.car.mv = { t: v.win, h: `Welcome to ${town(to.n)}`, p: `${Up(few(y))} ${y === 1 ? 'year' : 'years'}, $${v.b}M a season.` }; return { good: 0, s: ['I turned my phone off for this.', 'Go win one, then. You\'d better.'], end: ['The same night', `They burned your jersey outside the arena in ${n}. A kid was crying, and his dad was filming.`], fx: [[1, `The ${short(to.n)} are one of the best teams`], [0, `${n} will not retire your jersey`], [0, 'A lot fewer fans'], [0, 'Fewer shots for you there']], go: 'move' }; },
    year: (S, v) => { R(S).home = { k: 'year', t: v.t }; deal(S, 1, v.c); logR(S, 'rhome', 'Made them prove it'); const t = E.myTeam(S.T), L = t.r.filter(x => !x.me).sort((a, b) => b.m - a.m), y = [2, 4, 6].map(i => L[i] && better(S, L[i], 6)).filter(Boolean); S.car.mv = { t: v.t, h: 'One more year', p: `One year, $${v.c}M. Then you choose again.` }; return { good: 1, s: ['You know what that does to me, right? I don\'t sleep until next July.'], end: ['Three weeks later', 'He had traded for help before the end of the month. He stopped wearing a tie.'], fx: [...(y.length ? [[1, `${y.map(q => q.n).join(', ').replace(/, ([^,]*)$/, ' and $1')} ${y.length > 1 ? 'join' : 'joins'} your team`]] : []), [1, 'Your own moves work more often here'], [0, 'You are a free agent again next summer']], go: 'move' }; }
  }
},
rheir: {
  from: 'gm', title: 'The kid', summer: 1, road: 1,
  begin: S => { const x = kidOf(S); if (!x) return null; return { x: x.n, xa: E.ageOf(x, CC().year(S)), xo: E.oz ? E.oz(x.ovr) : Math.round(x.ovr), age: CC().age(S), t: E.myTeam(S.T).t, when: 'July. He walked you around the practice court, slowly' }; },
  at: {
    a: (S, v) => ({ s: [`You see ${v.x} over there? He's ${v.xa}. He was here before the lights went on.`, `You're ${v.age}. I can't build for both of you. He can take over with your help, or I can trade him for somebody who helps you now.`], f: [[String(v.age), 'your age'], [String(v.xa), 'his age'], [String(v.xo), 'his overall']], o: [['I\'ll teach him', 'About 25 minutes a night. Your body lasts longer, and he gets good fast', 'teach'], ['Trade him. It\'s still my team', 'More minutes, more shots, and help right now. Your body pays', 'keep']] }),
    teach: (S, v) => { const c = S.car, x = E.myTeam(S.T).r.find(q => q.n === v.x); R(S).heir = { k: 'teach', n: v.x, t: v.t }; logR(S, 'rheir', `Taught ${v.x}`); if (x) { CC().shift(x, 6); x.safe = c.year + 4; } c.saved = (c.saved || 0) + 3.5; chem(S, 1.4); fans(S, 1); return { good: 1, s: ['You know how many guys have said that to me? You\'re the second.'], end: ['October', `${v.x} was in your parking spot on the first day. You let him have it.`], fx: [[1, `${last(v.x)} gets much better`], [1, 'Your body lasts longer'], [0, 'About 25 minutes a night as long as he is here'], [0, 'Fewer big nights']], go: 'sum' }; },
    keep: (S, v) => { const c = S.car, x = E.myTeam(S.T).r.find(q => q.n === v.x), y = x && better(S, x, 5); R(S).heir = { k: 'keep', n: v.x, t: v.t }; logR(S, 'rheir', `Had ${v.x} traded`); c.saved = (c.saved || 0) - 1.6; return { good: 0, s: ['All right. He\'ll be good somewhere, you know. Everybody is going to remind you.'], end: ['The same week', `He left a note in your locker. "Thanks for the shoes." You had forgotten that you gave him any.`], fx: [...(y ? [[1, `${y.n} joins your team`]] : []), [1, 'More minutes and more shots'], [0, 'You get old faster'], [0, `${last(v.x)} is gone`]], go: 'sum' }; }
  }
}
});
function R0(S, t) { return E.ranked(S.T).indexOf(S.T[t]) + 1; }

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
  if (!c) { if (se.knock) MO.quiet(S); return ''; }
  const one = (se.stops || []).some(x => BIG.CALLS[x.id] && BIG.CALLS[x.id].road), ok = !one && !se.scar && !se.out && c.year >= 3, left = c.len - c.hist.length;
  if (ok && !had(S, 'rknee') && left >= 3 && CC().age(S) <= 33 && d >= 26 && d <= 60 && p.m >= 18 && CC().totals(c).min + se.min > 4200 && rk(S) <= 18 && (se.en < 88 || se.knock) && rnd() < .1 && BIG.open(S, 'rknee')) return 'big';
  if (se.knock) { MO.quiet(S); return ''; }
  if (!one && !se.scar && !se.out && !had(S, 'rspot') && c.year >= 2 && c.year <= 6 && left >= 4 && d >= 10 && d <= 42 && p.m < 23 && rnd() < .08 && BIG.open(S, 'rspot')) return 'big';
  if (ok && !had(S, 'rstar') && left >= 3 && d >= 16 && d <= 44 && t.r.filter(x => !x.me && x.ovr > p.ovr + 2).length <= (c.year > 5 ? 1 : 0) && p.ovr >= 69 && rk(S) >= 3 && rk(S) <= 27 && rnd() < .06 && BIG.open(S, 'rstar')) return 'big';
  return '';
}
function summer(S) { // one a summer, if there is a reason. True when a talk is open
  const c = S.car; if (S.bc) return true; if (!c || CC().over(S) || c.roadY === c.year || c.scars && c.fresh) return false;
  const left = c.len - c.hist.length, a = CC().age(S), n = c.hist.length, o = mineOvr(S), ring = CC().rings(c), go = k => { if (had(S, k) || !BIG.open(S, k)) return false; c.roadY = c.year; return true; }, L = c.road || {};
  if (!ring && left >= 2 && (a >= 34 || a >= 30 && left <= 4) && n >= 5 && o >= 60 && go('rlast')) return true;
  if (n >= 1 && n <= 4 && a <= 28 && left >= 4 && !c.due && rnd() < (n > 2 ? .8 : .45) && go('rgame')) return true;
  if (n >= 5 && a >= 25 && a <= 33 && left >= 3 && o >= 75 && here(c) >= 3 && !(L.star && L.star.k === 'gone') && c.hist[n - 1].t === E.myTeam(S.T).t && rnd() < .55 && go('rhome')) return true;
  return n >= 6 && a >= 30 && left >= 2 && left <= 6 && !(L.last && L.last.k === 'bench') && E.meOf(S.T).m >= 20 && rnd() < .6 && go('rheir');
}
/* between book() and the new body: what you owe for playing on the knee */
function settle(S) { const c = S.car; if (c.due) { lose(S, c.due); c.due = null; } }
const care = S => (S.car && S.car.road && S.car.road.game && S.car.road.game.k === 'legs' ? 1.12 : 1) * care0(S), care0 = S => S.car && S.car.road && S.car.road.knee && S.car.road.knee.k === 'fix' ? .7 : S.car && S.car.road && S.car.road.knee && S.car.road.knee.k === 'play' ? 1.3 : 1;

/* ---------- your own moves: one a season, whenever you want it ---------- */
const ODDS = p => p >= .62 ? 'Likely' : p >= .45 ? 'Better than a coin flip' : p >= .28 ? 'Worth asking' : 'Long shot';
function moves(S) {
  const se = S.se, T = S.T, p = E.meOf(T), t = E.myTeam(T), late = se.day > MO.DEADLINE, no = se.moved ? 'You already made your move this season' : se.day < 3 ? 'Play a few games first' : se.out > 0 || se.scar ? 'Not while you\'re hurt' : late ? 'The trade deadline has passed' : '', bench = S.car && S.car.road && S.car.road.last && S.car.road.last.k === 'bench';
  const RO = S.car && S.car.road || {}, H = RO.home && RO.home.t === t.t ? RO.home.k : '', plus = H === 'year' ? .3 : 0, big = clamp(.32 + (p.ovr - 75) * .028 + plus, .12, .9), first = t.r.filter(x => !x.me).sort((a, b) => b.ovr - a.ovr).slice(0, 5), role = clamp(.45 + (p.ovr - sum(first, x => x.ovr) / 5) * .045, .1, .85);
  return [{ k: 'out', n: 'Ask for a trade', w: 'A better team that needs you', l: 'If nobody bites, you lose minutes and the fans turn on you', p: big, no: no || (H === 'life' ? 'You told them you were staying for good' : '') }, { k: 'role', n: 'Ask for a bigger role', w: 'About 5 more minutes and more shots', l: 'If he says no, he gives some of yours away', p: role, no: se.moved || se.day < 3 || se.out > 0 || se.scar ? no : bench ? 'You came here to sit' : RO.heir && RO.heir.k === 'teach' && t.r.some(q => q.n === RO.heir.n) ? 'You gave those minutes to somebody else' : p.m >= 35.5 ? 'You already play almost every minute' : '' }, { k: 'him', n: 'Get a teammate traded', w: `They look for somebody who suits ${se.sty ? `a ${STYLE[se.sty].n.toLowerCase()}` : 'you'}`, l: 'If they keep him, he knows it was you', p: big, no }].map(x => ({ ...x, odds: ODDS(x.p) }));
}
const targets = S => E.myTeam(S.T).r.filter(x => !x.me && x.m >= 12).sort((a, b) => b.m - a.m).map(x => ({ n: x.n, pos: x.pos, ovr: x.ovr, p: chanceHim(S, x), odds: ODDS(chanceHim(S, x)) }));
const chanceHim = (S, x) => clamp(.5 + (mineOvr(S) - x.ovr) * .035 - (x.safe >= (S.car ? S.car.year : 1) ? .2 : 0) + (S.car && S.car.road && S.car.road.home && S.car.road.home.k === 'year' && S.car.road.home.t === E.myTeam(S.T).t ? .3 : 0), .08, .9);
const WANT = { mk: hits, sh: x => x.s36[2] * 2, fi: hits, de: x => x.s36[0] * .8, re: x => x.s36[0] * .8 - x.s36[1] };
function swapFor(S, x) { // about as good as he is, and the kind of player your style needs
  const T = S.T, me = E.myTeam(T), f = WANT[S.se.sty] || (y => y.ovr), L = []; for (const k in T) if (T[k] !== me) for (const y of T[k].r) if (!y.me && !y.rk && !y.safe && Math.abs(y.ovr - x.ovr) <= 2.5 && !(S.car && S.car.riv && S.car.riv.n === y.n)) L.push({ y, t: T[k] }); const b = L.sort((p, q) => f(q.y) - f(p.y))[Math.floor(rnd() * Math.min(3, L.length))]; if (!b) return null; me.r[me.r.indexOf(x)] = b.y; b.t.r[b.t.r.indexOf(b.y)] = x; E.rotate(me); E.rotate(b.t); return { n: b.y.n, to: short(b.t.n) };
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
const Q = { rknee: 'The knee', rstar: 'The star', rlast: 'The last years', rspot: 'The bench', rgame: 'One summer', rhome: 'The city', rheir: 'The kid' };
function story(S) {
  const c = S.car, H = c.hist, avg = A => { const g = sum(A, h => h.gp); return g ? sum(A, h => h.tot[0]) / g : 0; }, rings = A => A.filter(h => h.champ).length, pr = n => n === 1 ? 'one ring' : `${few(n)} rings`;
  return (c.roads || []).map(r => { const A = H.filter(h => h.n >= r.n), B = H.filter(h => h.n < r.n), nx = H.filter(h => h.n > r.n), now = H.find(h => h.n === r.n), n = rings(A); let t = '';
    if (r.id === 'rknee') t = !nx.length ? 'It was your last season.' : `${/^Fixed/.test(r.a) ? 'You lost the year' : now && now.champ ? 'You won it all that year' : 'No ring that year'}. After it: ${F1(avg(nx))} points a night over ${few(nx.length)} ${nx.length === 1 ? 'season' : 'seasons'}, and ${rings(nx) ? pr(rings(nx)) : 'no ring'}.`;
    else if (r.id === 'rstar') t = `${n ? `${pr(n).replace(/^./, m => m.toUpperCase())} after that` : 'No ring after that'}, and ${F1(avg(A))} points a night${B.length ? `, against ${F1(avg(B))} before` : ''}.`;
    else if (r.id === 'rspot') t = `${/^Sat/.test(r.a) ? 'From then on' : /^Left/.test(r.a) ? 'You played a lot more' : 'You always had a job'}: ${Math.round(sum(nx, h => h.min) / Math.max(1, sum(nx, h => h.gp)))} minutes and ${F1(avg(nx))} points a night${n ? `, and ${pr(n)}` : ''}.`;
    else if (r.id === 'rgame') t = `${F1(avg(B))} points a night before that summer, ${F1(avg(A))} after it.`;
    else if (r.id === 'rhome') t = /^Stayed/.test(r.a) ? `${Up(few(H.filter(h => h.t === r.t).length))} seasons in one jersey, and ${n ? pr(n) : 'no ring'} after you said yes.` : /^Left/.test(r.a) ? n ? `It worked. ${Up(pr(n))}, and they still boo you back there.` : 'You never won there, and they still boo you back in the old city.' : `${Up(n ? pr(n) : 'no ring')} after that, with ${few(new Set(A.map(h => h.t)).size)} ${new Set(A.map(h => h.t)).size === 1 ? 'team' : 'teams'}.`;
    else if (r.id === 'rheir') t = `${n ? Up(pr(n)) : 'No ring'} after that, and ${F1(avg(A))} points a night, against ${F1(avg(B))} before.`;
    else t = n ? `You got it. ${pr(n).replace(/^./, m => m.toUpperCase())}, ${F1(avg(A))} points a night.` : `No ring. ${F1(avg(A))} points a night over ${few(A.length)} ${A.length === 1 ? 'season' : 'seasons'}.`;
    return { y: r.y, q: Q[r.id], a: r.a, t }; });
}
const styles = S => { const by = {}; for (const h of S.car.hist) { const k = id(h.plan); if (STYLE[k]) by[k] = (by[k] || 0) + 1; } return Object.entries(by).sort((a, b) => b[1] - a[1]).map(([k, n]) => [STYLE[k].n, n]); };
const drain = k => (STYLE[id(k)] || {}).drain;
for (const k of KEYS) MO.PLANS['x-' + k] = { n: STYLE[k].n, w: '', l: '', fx: '', drain: STYLE[k].drain };
const api = { STYLE, KEYS, cards, begin, verdict, step, summer, settle, care, moves, targets, move, story, styles, dress, strip, around, value, word };
if (typeof module !== 'undefined') module.exports = api; root.RD = api;
})(typeof window !== 'undefined' ? window : globalThis);
