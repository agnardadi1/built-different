/* The career: everything that happens between one season and the next. No page code in here, so tools/career.js can test it.
   S is the whole save. S.car is the career: year (1 is the rookie year), len (seasons in the body you picked), hist, contract. */
(function (root) {
'use strict';
const E = root.E || (typeof require !== 'undefined' ? require('./engine.js') : null);
const { rnd, gauss, clamp, pick, sum, SK } = E;
const curve = (x, p) => { if (x <= p[0][0]) return p[0][1]; for (let i = 1; i < p.length; i++) if (x <= p[i][0]) { const [a, b] = p[i - 1], [c, d] = p[i]; return b + (d - b) * (x - a) / (c - a); } return p[p.length - 1][1]; };
const FIRST = 2027, year = S => FIRST + S.car.year - 1;

/* ---------- your body ---------- */
/* How many skill points are gone in a season. Nothing for most of a career, then the last years bite.
   left = seasons still in the body after this one. The player never sees that number. */
function fade(len, yr) {
  const left = len - yr, span = len >= 17 ? 5 : len >= 12 ? 4 : len >= 7 ? 3 : len >= 4 ? 2 : 0;
  return left < 0 ? 9 : left >= span ? 0 : [6.6, 4.4, 2.7, 1.5, .7][left + (5 - Math.max(span, 3)) * 0];
}
const WEAR = { sh: .45, pl: .6, fi: 1.25, re: 1.05, de: 1.2 }; // the jumper goes last
/* your age, and what it takes. You start as old as the man whose endurance you took was as a rookie.
   Measured on every NBA player since 1985 with 600 minutes two years in a row: flat from 26 to 28, a slow drop from 29, faster from 33, and free throws and rebounds go before the jumper */
const age = (S, n) => { const c = S.car, a = c && c.age0 || E.rookAge(S.parts.en && S.parts.en.n); if (c && !c.age0) { c.age0 = a; if (c.hist && c.hist.length) c.saved = Math.max(0, aged(a + c.year - 1) - 1); } return a + (n || (c ? c.year : 1)) - 1; }; // a career from before there were ages starts getting old from here, not all at once
const YEARLY = [[28, .1], [29, .35], [30, .5], [31, .65], [32, .75], [33, .95], [34, 1.2], [35, 1.45], [36, 1.7], [37, 2], [38, 2.3], [40, 2.8]];
const aged = a => { let s = 0; for (let i = 28; i <= a; i++) s += curve(i, YEARLY); return s; };
const slow = S => age(S) >= 31 || worn(S) > 1.5; // from here on nobody promises you growth
const old = S => { const a = age(S); return a >= 35 ? 2 : a >= 32 ? 1 : 0; }; // how a front office sees you: 1 is getting there, 2 is a year at a time
const NO = { train: 1, sh: 1, care: 1, fade: 1, prac: 1, trust: 0, chem: 0, drain: 1 }, AT = S => S.parts.at && Math.max(30, S.parts.at.val - (S.car && S.car.lost && S.car.lost.at || 0)), how = (S, k) => (k === 'fi' ? (S.parts.at ? [1.25, 1.4, .8, 1.25] : [1.25, 1.65, .7, 1.25])[S.parts.fi.st || 0] : WEAR[k]) * (k === 'sh' || k === 'pl' ? 1 : 1 + .4 * E.legs(AT(S))), help = S => root.M ? root.M.fx(S) : NO; // what his money buys, see money.js
const raw = S => S.parts.sh.r !== undefined, base0 = (S, k) => (raw(S) ? S.parts[k].r : S.parts[k].val) + E.spring(AT(S), k) - (S.car && S.car.lost && S.car.lost[k] || 0); // a real rookie, or (older saves, and careers that began as a single season) a finished product
const worn = S => Math.max(0, aged(age(S)) - (S.car.saved || 0) + fade(S.car.len, S.car.year) * .4) * (1 - Math.min(.35, (S.car.care || 0) * .04)) * help(S).fade; // recovery work softens the end, it never moves it
function body(S) { // what your eight parts are worth this season
  const c = S.car, f = worn(S), g = c.gain || {}, v = {}; for (const k of SK) v[k] = clamp(base0(S, k) + (g[k] || 0) - f * how(S, k), 25, 99);
  v.ht = S.parts.ht.val; v.en = c.len; if (!S.parts.ht.f) v.old = 1; if (S.parts.ht.f === 2) v.z = 1; v.st = S.parts.fi.st || 0; v.at = AT(S); return E.build(v);
}
function wearIt(S) { // put this season's body on the player in the league
  const p = E.meOf(S.T), b = body(S); Object.assign(p, { ovr: b.ovr, o: b.o, d: b.d, s36: b.s36.slice(), usg: b.usg, st: b.st, at: b.at, bonus: 0, en: b.en, old: S.car.year > 1 }); E.rotate(E.myTeam(S.T)); return b;
}

/* ---------- getting better ----------
   Three blocks of work every summer, and one skill to practice during the season. A skill can end up CAP points over what you picked, no more. */
const CAP = 8, BLOCKS = 3, blocks = S => BLOCKS - (root.N && root.N.tired(S) ? 1 : 0), MORE = [0, 1, 1.75, 2.3];
const born = S => E.build(E.startOf(S.parts)), peak = S => E.build(E.peakOf(S.parts)); // the player from draft night
const top = (S, k) => S.parts[k].val + E.spring(AT(S), k) - (S.car.lost && S.car.lost[k] || 0) + (raw(S) ? 0 : CAP); // as good as the season you picked, and not better
const room = (S, k) => { const c = S.car, now = base0(S, k) + ((c.gain || {})[k] || 0) - worn(S) * how(S, k); return Math.max(0, Math.min(top(S, k) - now, 99 - body(S).e[k])); };
const left = (S, k) => raw(S) ? Math.max(0, S.parts[k].val - S.parts[k].r - ((S.car.gain || {})[k] || 0)) : 0; // talent that has not come out yet
function pace(S, k) { // points one block is worth on average: weak skills and young legs grow fastest
  const c = S.car, y = c.hist.length, a = age(S), g = (y <= 3 ? 1.1 : y <= 6 ? .8 : y <= 10 ? .5 : .35) * (a >= 34 ? .4 : a >= 31 ? .6 : 1), by = curve(body(S).e[k], [[40, 2.1], [60, 1.75], [70, 1.45], [80, .95], [86, .6], [90, .36], [94, .2], [98, .1]]);
  return (raw(S) ? by * .7 + Math.min(1.5, left(S, k) * .085) : by) * g * (k === 'sh' ? help(S).sh : 1);
}
/* what comes by itself: a share of the talent that is still in there, more if you played */
function ripen(S) {
  const c = S.car, out = []; if (!raw(S)) return out; const h = c.hist[c.hist.length - 1], use = clamp(.45 + h.min / 2300 * .6, .45, 1.08), a = body(S); c.gain = c.gain || {};
  for (const k of SK) { const l = left(S, k); if (l > .3) c.gain[k] = (c.gain[k] || 0) + l * clamp(.24 * use * (h.plan === 'grow' ? 1.75 : 1) * (.8 + rnd() * .4), 0, 1); }
  const b = body(S); for (const k of SK) { const x = Math.round(a.e[k]), y = Math.round(b.e[k]); if (y > x) out.push({ k, a: x, b: y }); } return out;
}
const upTo = (S, k, n) => n ? Math.min(8, Math.floor(room(S, k) + .001), Math.floor(pace(S, k) * help(S).train * MORE[n] * 1.55 + ((S.car.prac || {})[k] || 0))) : 0; // work that did not make a full point is kept for later
function train(S, plan) { // plan: { sh: 2, rec: 1 }. Returns what came of it
  const c = S.car, out = [], a = body(S); c.gain = c.gain || {}; c.prac = c.prac || {}; for (const k of SK) { const n = plan[k] || 0; if (!n) continue; const x = pace(S, k) * help(S).train * MORE[n] * (rnd() < .12 ? 0 : .55 + rnd()), full = (c.prac[k] || 0) + x, g = Math.min(8, Math.floor(room(S, k) + .001), Math.floor(full)); c.prac[k] = clamp(full - g, 0, .95); c.gain[k] = (c.gain[k] || 0) + g; out.push({ k, n, g, x, left: c.prac[k] }); }
  c.rec = plan.rec || 0; c.care = (c.care || 0) + c.rec; c.trained = c.year; const b = wearIt(S); for (const o of out) { o.a = Math.round(a.e[o.k]); o.b = Math.round(b.e[o.k]); } return { out, rec: c.rec, a: a.ovr, b: b.ovr };
}
function best(S) { // what a good coach would do: help where it moves the overall, and look after an old body
  const c = S.car, p = {}, W = { sh: .23, fi: .24, pl: .2, re: .13, de: .2 }; if (old(S)) p.rec = 1;
  for (let i = p.rec || 0; i < blocks(S); i++) { const L = SK.map(k => { const n = p[k] || 0; return { k, v: room(S, k) >= 1 ? pace(S, k) * (MORE[n + 1] - MORE[n]) * (W[k] + (body(S).e[k] >= 84 ? .1 : 0)) : 0 }; }).sort((a, b) => b.v - a.v); const k = L[0].v ? L[0].k : 'rec'; p[k] = (p[k] || 0) + 1; } return p;
}
function practice(S) { // one game of extra work on the skill in focus. True when it pays off
  const c = S.car, k = c.focus; if (!k || room(S, k) < 1) return false; c.prac = c.prac || {}; c.prac[k] = (c.prac[k] || 0) + pace(S, k) * help(S).prac * (S.se.grow || 1) * .75 / 82; if (c.prac[k] < 1) return false;
  c.prac[k] = 0; S.se.got = (S.se.got || 0) + 1; const p = E.meOf(S.T), a = body(S); c.gain = c.gain || {}; c.gain[k] = (c.gain[k] || 0) + 1; const b = body(S); Object.assign(p, { ovr: b.ovr, o: p.o + b.o - a.o, d: p.d + b.d - a.d, usg: b.usg, s36: p.s36.map((x, i) => x * b.s36[i] / a.s36[i]) }); E.rotate(E.myTeam(S.T)); return true;
}

/* ---------- money: shares of a cap that grows ---------- */
const cap = S => 165 * Math.pow(1.055, S.car.year - 1);
const maxShare = yr => yr >= 10 ? .35 : yr >= 7 ? .3 : .25;
const worth = ovr => curve(ovr, [[55, .013], [63, .016], [68, .035], [72, .065], [76, .115], [80, .175], [84, .235], [88, .29], [92, .33], [96, .35]]);
const rnd1 = x => Math.round(x * 10) / 10;
function firstDeal(S) {
  const n = S.pick, sal = n && n <= 30 ? curve(n, [[1, 14.2], [5, 9.4], [10, 6.1], [20, 3.6], [30, 2.6]]) : n ? 2.1 : 1.3;
  return { yrs: n && n <= 30 ? 4 : n ? 3 : 2, left: n && n <= 30 ? 4 : n ? 3 : 2, sal: rnd1(sal), up: .05, rookie: true };
}
const pay = S => rnd1(S.car.con.sal * Math.pow(1 + S.car.con.up, S.car.con.yrs - S.car.con.left));

/* ---------- start ---------- */
function start(S) { // turn a drafted rookie into a career
  S.car = { year: 1, len: Math.max(1, S.parts.en.val), hist: [], cash: 0, fans: 0, form: 0, news: [], done: [], teams: [], base: base(S.T) }; S.car.con = firstDeal(S);
  const Y = E.years(); for (const t in S.T) for (const x of S.T[t].r) if (!x.me) { x.rv = x.ovr; if (x.rk) { x.yr = 1; x.made = 1; } else x.yr = Y[x.n] || 1 + E.hash(x.n) % 3; }
  return S.car;
}
const others = T => { const a = []; for (const t in T) for (const x of T[t].r) if (!x.me) a.push(x); return a.sort((x, y) => y.ovr - x.ovr); };
const mean = a => a.length ? sum(a, x => x.ovr) / a.length : 0;
const base = T => { const a = others(T); return [mean(a.slice(0, 15)), mean(a.slice(0, 200))]; };

/* an injury that changes you. What it takes stays gone, and now and then it is the end.
   In the studies 84% come back from an ACL and 87% from an Achilles, and it gets harder with every year */
const SCAR = { ach: { at: 13, fi: 3, de: 2.4, re: 2, end: .13 }, acl: { at: 8, fi: 2, de: 1.8, re: 1, end: .1 }, leg: { at: 5, fi: 1.4, de: 1, re: 1, end: .07 }, back: { at: 5, fi: 1.4, de: 1.4, re: 1.6, sh: .8, end: .12 } };
function scarred(S) {
  const c = S.car, se = S.se, k = se.scar.k, d = SCAR[k], a = age(S), before = body(S), was = AT(S), m = (a >= 33 ? 1.35 : a >= 29 ? 1.1 : .85) * (.75 + rnd() * .5), n = (c.scars || []).length, L = {};
  c.lost = c.lost || {}; for (const q of ['at', 'sh', 'fi', 're', 'de']) if (d[q]) { L[q] = Math.round(d[q] * m * (q === 'at' ? 1 : 10)) / (q === 'at' ? 1 : 10); c.lost[q] = (c.lost[q] || 0) + L[q]; }
  const b = body(S), x = { y: year(S), k, inj: se.scar.inj, L, was: SK.map(q => Math.round(before.e[q])), now: SK.map(q => Math.round(b.e[q])), at: [was, AT(S)] };
  c.scars = (c.scars || []).concat(x); c.fresh = 1; if (rnd() < .75 * d.end * (a >= 36 ? 2.6 : a >= 33 ? 1.8 : a >= 29 ? 1 : .55) * (n ? 1.7 : 1) * (se.scar.push ? 1.25 : 1)) c.broke = 1;
}
/* take your time and more of it comes back, but you miss games for it */
function rehab(S, slow) { const c = S.car, x = c.scars[c.scars.length - 1]; if (!c.fresh) return x; c.fresh = 0; x.slow = slow ? 1 : 0; if (slow) { for (const q in x.L) { const g = x.L[q] * .4; c.lost[q] -= g; x.L[q] -= g; } if (c.outNext) c.outNext.n = Math.min(75, c.outNext.n + 24); else c.outNext = { n: 24, inj: x.inj }; const b = body(S); x.now = SK.map(q => Math.round(b.e[q])); x.at[1] = AT(S); } if (S.T) wearIt(S); return x; }

/* ---------- the season is over: write it down ---------- */
function book(S) {
  const c = S.car, se = S.se, A = S.A, P = S.P, t = E.myTeam(S.T), V = S.V || E.verdict(S.T, se, A, P), a = E.avg(se), add = V.add.map(x => x[0]);
  if (V.champ && P.box) { const p = E.meOf(S.T), mates = t.r.filter(x => !x.me).sort((x, y) => (y.o + y.d) * y.m - (x.o + x.d) * x.m)[0]; if (P.box.t[0] / P.box.gp >= 17 && (p.o + p.d + 1) * p.m >= ((mates.o + mates.d) + 1) * mates.m) add.splice(1, 0, 'Finals MVP'); }
  if (se.contest) add.push(se.contest);
  const h = { y: year(S), n: c.year, t: t.t, tn: t.n, ts: se.teams.slice(), w: t.w, l: t.l, gp: se.gp, min: se.min, tot: se.tot.slice(), a: a.map(rnd1), hi: Math.max(0, ...se.log.map(g => g.box ? g.box[0] : 0)), his: [0, 1, 2, 3, 4].map(i => Math.max(0, ...se.log.map(g => g.box ? g.box[i] : 0))), add, champ: V.champ, rounds: V.rounds, inPo: V.inPo, sc: V.sc, ovr: E.meOf(S.T).ovr, m: se.gp ? Math.round(se.min / se.gp) : 0, sal: pay(S), e: SK.map(k => Math.round(body(S).e[k])), po: root.LG ? root.LG.run(S) : P.box ? { gp: P.box.gp, t: P.box.t.slice() } : null, plan: se.plan, shut: se.shut !== undefined ? 1 : 0, c: P.champ, mvp: A.mvp[0] && A.mvp[0].n, seed: E.seedOf(S.T, t.t) };
  if (root.MO && se.plan) h.pv = root.MO.verdict(S); c.outNext = se.nextOut || null; if (V.champ && c.gave === c.year) c.gaveRing = 1; if (se.scar) scarred(S); if (se.plan === 'body') { h.yr = curve(age(S) + 1, YEARLY); c.saved = (c.saved || 0) + h.yr * .55 * (se.scar ? .3 : 1); } if (se.soft) c.soft = 1;
  const r = se.riv; if (r) { c.riv = c.riv || { n: r, rings: 0, nba: 0 }; if (c.riv.n === r) { const at = Object.values(S.T).find(x => x.r.some(y => y.n === r)); if (at && at.t === P.champ) c.riv.rings++; } }
  if (root.MO && se.log) { const m = root.MO.missed(se); if (m) h.ms = m; } c.hist.push(h); if (root.LG) root.LG.record(S, h); c.cash += h.sal + (se.cash || 0) / 1000 - (se.fine || 0) / 1e6; c.fans = clamp(c.fans * .6 + se.fans * .6, -4, 6); c.con.left--; if (c.con.left < 1 && c.con.next) c.con = c.con.next; c.trust = se.trust; c.tx = c.tx || {}; for (const x of se.texts || []) c.tx[x.id] = c.year; if (root.M) root.M.settle(S, h); return h;
}
const totals = c => { const o = { gp: 0, min: 0, tot: [0, 0, 0, 0, 0], pgp: 0, ptot: [0, 0, 0, 0, 0], w: 0, hi: 0 }; for (const h of c.hist) { o.gp += h.gp; o.min += h.min; o.w += h.w; o.hi = Math.max(o.hi, h.hi); h.tot.forEach((x, i) => o.tot[i] += x); if (h.po) { o.pgp += h.po.gp; h.po.t.forEach((x, i) => o.ptot[i] += x); } } o.a = o.tot.map(x => o.gp ? x / o.gp : 0); return o; };
const count = c => { const o = {}; for (const h of c.hist) for (const x of h.add) o[x] = (o[x] || 0) + 1; return o; };
const rings = c => c.hist.filter(h => h.champ).length;

/* ---------- one summer for the other 400 players ---------- */
function shift(x, d) { x.rv = clamp(x.rv + d, 40, 99); const n = Math.round(x.rv), k = n - x.ovr; if (!k) return; x.ovr = n; x.o += k * .25; x.d += k * .14; x.s36 = x.s36.map((s, i) => Math.max(.1, s * (1 + k * (i ? .011 : .016)))); x.usg = clamp(x.usg + k * .3, 9, 36); }
function older(x) {
  x.yr++; if (x.rk) x.rk = false;
  if (x.made) { const left = x.en - x.yr, far = x.pot ? Math.max(0, x.pot - x.rv) : 0; shift(x, (left < 0 ? -5 : left < 3 ? [-5, -3, -1.5][left] : x.pot ? far * .36 : x.yr <= 4 ? 1.1 : 0) + gauss() * .9); if (x.p36 && x.yr <= 7) x.s36 = x.s36.map((s, i) => s + (x.p36[i] - s) * .36); if (x.yr > 7) delete x.p36; } // the talent comes out over about five years
  else shift(x, (x.yr <= 4 ? 1.5 : x.yr <= 7 ? .5 : x.yr <= 10 ? -.1 : x.yr <= 13 ? -.8 : x.yr <= 16 ? -1.7 : -2.6) + gauss() * 1.2);
}
const quits = x => x.made ? x.yr > x.en || (x.ovr < 57 && x.yr > 2 && !(x.pot > 63 && x.yr < 6)) : (x.ovr < 57 && x.yr > 3 && rnd() < .7) || (x.yr >= 10 && rnd() < 1 / (1 + Math.exp(-((x.yr - 18) * .6 + (69 - x.ovr) * .2))));
const cost = x => Math.pow(Math.max(0, x.ovr - 60), 1.75);
const bill = tm => sum(tm.r, cost);
function minutes(tm) { tm.r.filter(x => !x.rk).sort((a, b) => b.ovr - a.ovr).forEach((x, i) => { x.bm = Math.max(3, [35, 33.5, 32, 30.5, 28, 24, 21, 18, 15, 12, 9, 6, 5, 4, 3][i] || 3); }); }
function need(tm, x) { const at = tm.r.filter(y => y.pos === x.pos).sort((a, b) => b.ovr - a.ovr); return clamp((x.ovr - (at[0] ? at[0].ovr : 60)) * .25, -2, 4) + clamp(3 - at.length, -2, 3); }
function turnover(S) { // retirements, free agents, the draft. Your own team keeps you until your contract says otherwise
  const T = S.T, c = S.car, ts = Object.values(T), news = [], gone = [], pool = [], order = ts.slice().sort((a, b) => a.w - b.w);
  for (const tm of ts) for (const x of tm.r) if (!x.me) older(x);
  const all = others(T), [b15, b200] = c.base, up = clamp(b200 - mean(all.slice(0, 200)), -1.5, 1.5), top = clamp(b15 - mean(all.slice(0, 15)), -2, 2); // keeps year 15 as strong as year 1
  all.forEach((x, i) => shift(x, i < 15 ? top : i < 40 ? (top + up) / 2 : up));
  for (const tm of ts) { const keep = []; for (const x of tm.r) { if (x.me) keep.push(x); else if (quits(x)) gone.push(x); else if (!(x.safe >= c.year) && rnd() < (x.ovr >= 86 ? .06 : x.ovr >= 78 ? .13 : .2) * (1.35 - .3 * ((c.pull || {})[tm.t] || 0))) { x.from = tm.t; pool.push(x); } else keep.push(x); } tm.r = keep; }
  // a new class. The top is real, the rest has to earn it
  const used = new Set(others(T).map(x => x.n).concat(pool.map(x => x.n), S.n)), cls = raw(S) ? E.klass(used, false, true) : Array.from({ length: 60 }, () => E.rookie(used, false)).sort((a, b) => b.b.ovr - a.b.ovr);
  if (raw(S)) cls.forEach(x => { x.look = E.scout(x); }); else cls.forEach((x, i) => { if (i > 1) { const k = Math.min(11, 1.5 + i * .28) + rnd() * 2; for (const s of SK) x.v[s] = Math.max(25, x.v[s] - k); x.b = E.build(x.v); } x.look = x.b.ovr + gauss() * 1.6; });
  for (const tm of ts) { tm.k = 1.18; E.rotate(tm); } const d = E.runDraft(T, cls, order); c.first = { n: d.picks[0].c.n, t: d.picks[0].t };
  for (const p of d.picks) if (p.no <= 36) { const x = E.asPlayer(p.c); x.rv = x.ovr; x.yr = 1; x.made = 1; T[p.t].r.push(x); }
  // free agents go to whoever needs them and can still pay
  pool.sort((a, b) => b.ovr - a.ovr); const bills = ts.map(bill).sort((a, b) => a - b), lim = bills[15] * 1.55;
  c.pull = c.pull || {}; for (const tm of ts) c.pull[tm.t] = clamp((c.pull[tm.t] === undefined ? gauss() * 1.3 : c.pull[tm.t] * .82) + gauss() * .75, -3, 3); // some front offices are simply better, for a while
  for (const x of pool) {
    const can = ts.filter(tm => tm.r.length < 15 && (bill(tm) + cost(x) <= lim || x.ovr < 68)), L = (can.length ? can : ts.filter(tm => tm.r.length < 16)).map(tm => ({ tm, s: need(tm, x) + (lim - bill(tm)) / lim * 1.2 + c.pull[tm.t] * 1.5 + gauss() * .9 })).sort((a, b) => b.s - a.s); if (!L.length) continue;
    L[0].tm.r.push(x); if (x.ovr >= 84 && L[0].tm.t !== x.from) news.push({ k: 'sign', t: `${x.n} signs with the ${L[0].tm.n}.`, v: x.ovr });
  }
  for (const tm of ts) {
    while (tm.r.length < 13) { const x = E.asPlayer(E.rookie(used, false)); x.rk = false; x.rv = x.ovr; x.yr = 2; x.made = 1; shift(x, Math.min(0, 60 - x.ovr)); tm.r.push(x); }
    const me = tm.r.filter(x => x.me), rest = tm.r.filter(x => !x.me).sort((a, b) => b.ovr - a.ovr).slice(0, me.length ? 14 : 15); const rv = c.riv && tm.r.find(x => x.n === c.riv.n); if (rv && !rest.includes(rv)) rest[rest.length - 1] = rv; tm.r = me.concat(rest); tm.chem = (tm.chem || 0) * .3; tm.w = tm.l = 0; minutes(tm);
  }
  // now and then a big name moves, and it is not always you
  if (rnd() < .55) { const st = others(T).slice(0, 25).filter(q => !(q.safe >= c.year)), x = pick(st), a = ts.find(tm => tm.r.includes(x)), b = pick(ts.filter(tm => tm !== a)), y = b.r.filter(q => !q.me && !(q.safe >= c.year) && q.ovr < x.ovr).sort((p, q) => q.ovr - p.ovr)[0]; if (y && y.ovr > x.ovr - 12) { a.r.splice(a.r.indexOf(x), 1, y); b.r.splice(b.r.indexOf(y), 1, x); minutes(a); minutes(b); news.push({ k: 'trade', t: `${x.n} is traded to the ${b.n} for ${y.n} and picks.`, v: x.ovr + 1 }); } }
  for (const x of gone) if (x.ovr >= 74 || (x.yr >= 14 && x.ovr >= 68) || (c.riv && x.n === c.riv.n)) news.push({ k: 'quit', n: x.n, t: `${x.n} retires after ${x.yr - 1} seasons.`, v: x.ovr + 8 + (c.riv && x.n === c.riv.n ? 40 : 0) });
  for (const tm of ts) E.rotate(tm); c.quit = gone.map(x => x.n); c.news = news.sort((a, b) => b.v - a.v).slice(0, 3); c.rivOut = !!(c.riv && gone.some(x => x.n === c.riv.n)); return c.news;
}

/* ---------- where next ---------- */
const rankOf = (T, t) => E.ranked(T).indexOf(T[t]) + 1;
const starDeal = S => { const h = S.car.hist[S.car.hist.length - 1]; return !!h && h.add.some(x => /^MVP$|^All-NBA|^Defensive Player/.test(x)); }; // All-NBA, MVP or DPOY: the league lets your team pay you five points more of the cap
const most = S => Math.min(.35, maxShare(S.car.year - 1) + (starDeal(S) ? .05 : 0)), ceiling = S => rnd1(most(S) * cap(S) * 1.055);
function value(S) { const c = S.car, b = body(S), h = c.hist[c.hist.length - 1], hurt = h && h.gp < 45 && !h.shut ? .8 : 1; return Math.min(most(S), worth(b.ovr) * hurt * (old(S) > 1 ? .8 : 1)); } // nobody pays full price for a season in a suit
function move(S, to, from, keep) { const T = S.T, a = E.myTeam(T), p = E.meOf(T); if (a.t === to) return null; a.r.splice(a.r.indexOf(p), 1); const b = T[to]; let back = null;
  if (from) { back = b.r.filter(x => x.n !== keep && x.ovr <= Math.max(p.ovr - 3, 66)).sort((x, y) => Math.abs(x.ovr - p.ovr + 4) - Math.abs(y.ovr - p.ovr + 4))[0]; if (back) { b.r.splice(b.r.indexOf(back), 1); a.r.push(back); } }
  if (b.r.length > 14) { const rv = S.car.riv && b.r.find(x => x.n === S.car.riv.n); b.r.sort((x, y) => y.ovr - x.ovr).length = 14; if (rv && !b.r.includes(rv)) b.r[13] = rv; }
  if (!from) while (a.r.length < 13) { const x = E.asPlayer(E.rookie(new Set(others(T).map(y => y.n).concat(p.n)), false)); x.rk = false; x.rv = x.ovr; x.yr = 2; x.made = 1; shift(x, Math.min(0, 60 - x.ovr)); a.r.push(x); }
  p.bonus = 0; b.r.push(p); minutes(a); minutes(b); E.rotate(a); E.rotate(b); S.car.trust = 0; return back; }
function tryOn(S, t) { // how many minutes would he get there
  const p = E.meOf(S.T); return E.earned(p, S.T[t].r.filter(x => x !== p).concat(p)); }
/* Up to four offers, and every one is another life. Each one has a good side and a price, and both are true.
   stay: your own team, the longest deal. win: a real contender that pays a lot less. build: a bad team that gives you everything. bet: one year, then you choose again */
function offers(S) {
  const c = S.car, T = S.T, home = E.myTeam(T), mine = home.t, v = value(S), p = E.meOf(T), C = cap(S), slip = old(S), out = [], long = slip > 1 ? 1 : slip ? 2 : 4, min = 2.2 * C / 165, used = new Set([mine]);
  const L = Object.keys(T).map(t => ({ t, m: tryOn(S, t), rk: rankOf(T, t) })), me = L.find(x => x.t === mine), pull = p.ovr >= 74 ? 1 : p.ovr >= 66 ? .6 : .3, fam = root.M ? root.M.draw(S) : 0;
  const nick = t => T[t].n.split(' ').slice(/Trail Blazers$/.test(T[t].n) ? -2 : -1).join(' '), star = t => T[t].r.filter(x => !x.me).sort((a, b) => b.ovr - a.ovr)[0], few = n => ['no', 'one', 'two', 'three', 'four', 'five'][n] || n;
  const put = (x, k, sal, yrs, why, but) => { used.add(x.t); out.push({ t: x.t, k, rk: x.rk, m: Math.round(x.m), yrs: Math.max(1, yrs), sal: rnd1(Math.min(most(S) * C, Math.max(min, sal))), why, but }); }, best = (f, s) => L.filter(x => !used.has(x.t) && f(x)).sort((a, b) => s(b) - s(a))[0];
  if (me.m > 11 || c.year < 4 || c.hist.filter(h => h.t === mine).length > 6) { const y = long + (long > 2 ? 1 : 0), n = c.hist.filter(h => h.t === mine).length; put(me, 'stay', C * v * (.88 + rnd() * .1), y, y > 2 ? 'The longest deal anybody can give you. You know everybody here.' : n > 1 ? `You've played ${few(n)} seasons here. They know what you can still do.` : 'You know the coach, and he knows you.', me.rk <= 8 ? 'They\'re good already, so they won\'t change much for you.' : me.rk <= 18 ? `They were ${me.rk <= 12 ? 'good' : 'average'} last year, and it's mostly the same team.` : 'It\'s the same team that lost all those games.'); }
  const win = best(x => x.rk <= 6 && x.m >= (pull < 1 ? 12 : 0), x => x.m * .06 - x.rk * .3 + gauss() * .8); if (win && (pull === 1 || rnd() < pull + fam)) { const s = star(win.t), less = win.m < me.m - 3; put(win, 'win', C * v * (.58 + rnd() * .1), Math.min(2, long), `Your best shot at a ring. You'd play with ${s.n}.`, `Much less money${less ? ', and fewer minutes' : ''}. ${s.ovr >= p.ovr ? `It's ${s.n.split(' ').slice(1).join(' ') || s.n}'s team, not yours.` : 'Everybody there took less to do this.'}`); }
  const build = best(x => x.rk >= 20 && x.m >= 14, x => x.m * .08 + x.rk * .06 + gauss() * .8); if (build && (pull > .3 || rnd() < .6)) put(build, 'build', C * v * (1 + rnd() * .04), Math.min(3, long), `It's your team. Their GM listens to you: your trade ideas work more often there.`, `They're ${rnk(build.rk)} of 30. You're going to lose a lot at first.`);
  const bet = best(x => x.rk > 6 && x.rk < 20 && x.m >= 12, x => x.m * .1 - Math.abs(x.rk - 10) * .05 + gauss() * .8); if (bet) put(bet, 'bet', C * v * (.8 + rnd() * .08), 1, slip ? 'One year, no pressure. You decide again next summer.' : 'One year. Play well, and you name your price next summer.', slip ? 'If your body says no, there may not be another offer.' : 'Get hurt, and nobody owes you anything.');
  if (!out.length) put(me, 'stay', C * v * .85, 1, 'They\'ll keep a place for you.', 'Nobody else called.');
  c.offers = out; c.rfa = !!c.con.rookie && c.con.yrs === 4; return out;
}
const rnk = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
/* the name on top of every offer */
const KIND = { stay: 'Stay', win: 'Win now', build: 'Your own team', bet: 'Bet on yourself' }, tags = L => L.map(o => KIND[o.k] || 'An offer');
function sign(S, i) { // returns what happened: rookies on their first deal can be matched
  const c = S.car, o = c.offers[i], mine = E.myTeam(S.T).t, p = E.meOf(S.T); let matched = false;
  if (c.rfa && o.t !== mine && rnd() < clamp(.3 + (p.ovr - 72) * .04, .15, .8)) matched = true;
  c.con = { yrs: o.yrs, left: o.yrs, sal: o.sal, up: .06, ...(o.k === 'build' && !matched ? { say: 1 } : {}) }; const to = matched ? mine : o.t; if (to !== mine) move(S, to); c.offers = null; c.moved = to !== mine ? 'signed' : ''; return { matched, t: to, o };
}
function extend(S, k = 1) { const c = S.car, v = value(S), yrs = old(S) > 1 ? 1 : old(S) ? 2 : 4; c.con.next = { yrs, left: yrs, sal: rnd1(Math.min(most(S), v * .92 * k) * cap(S) * 1.055), up: .06 }; return c.con.next; }
function demand(S) { // you may ask. They decide where
  const c = S.car, T = S.T, p = E.meOf(T), from = E.myTeam(T), won = rnd() < clamp(.42 + (p.ovr - 74) * .025, .2, .82); c.asked = c.year;
  if (!won) { c.fans = clamp(c.fans - 1, -4, 6); c.trust = Math.min(c.trust || 0, -1); return { won }; }
  const L = Object.keys(T).filter(t => t !== from.t).map(t => ({ t, s: tryOn(S, t) / 9 - rankOf(T, t) * .05 + gauss() * 1.1 })).sort((a, b) => b.s - a.s), to = L[0].t, back = move(S, to, true); c.moved = 'traded'; return { won, t: to, back: back && back.n };
}
function shipped(S) { // traded without asking
  const c = S.car, p = E.meOf(S.T), slip = old(S); if (c.road && c.road.home && c.road.home.k === 'life' && c.road.home.t === E.myTeam(S.T).t) return null; if (c.con.left < 1 || c.moved || rnd() > (p.ovr >= 86 ? .02 : .06) + (slip > 0 ? .06 : 0)) return null;
  const from = E.myTeam(S.T).t, to = pick(E.ranked(S.T).slice(0, 14).filter(t => t.t !== from)).t, back = move(S, to, true); c.moved = 'traded'; return { t: to, back: back && back.n };
}

/* ---------- into the summer, and out of it ---------- */
const over = S => !!S.car.broke || S.car.hist.length >= S.car.len; // every season in the body has been played. Ask after book()
function summer(S) { // call once, right after book()
  const c = S.car; c.moved = ''; c.ship = null; c.call = null; c.offers = null; if (over(S)) return; // the body has no more seasons in it
  c.riv && (c.rivGone = c.rivOut); if (S.nx) root.RD.settle(S); if (root.BIG) root.BIG.leave(S); turnover(S); c.year++; c.grew = ripen(S); { const h = c.hist[c.hist.length - 1]; if (h.plan === 'grow' && h.pv) { const n = (S.se.got || 0) + c.grew.reduce((s, x) => s + x.b - x.a, 0); h.pv = { ...h.pv, ok: n >= 9, t: n ? `${n} skill point${n > 1 ? 's' : ''} this year, with what came out in the summer.${n >= 9 ? '' : ' You hoped for more.'}` : 'Nothing came of it. The minutes were not there.' }; } } c.form = 0; wearIt(S); c.ship = shipped(S);
}
function next(S) { // start the season you are standing in front of
  const c = S.car; wearIt(S); for (const t in S.T) { S.T[t].w = S.T[t].l = 0; } S.se = E.newSeason(S.T); S.se.trust = Math.round((c.trust || 0) * .5); S.se.fans = c.fans * .7; S.se.won = {}; S.se.past = c.hist.slice(-3).reverse().map(h => h.ty); for (const l of (c.log || []).slice(-4)) [l.mvp, l.dp].forEach((w, i) => { if (w) (S.se.won[w[0]] = S.se.won[w[0]] || [0, 0])[i]++; }); S.se.old = c.year > 1; S.se.care = (c.rec || 0) + (c.soft ? 1 : 0); c.rec = c.soft = 0; if (root.N && root.N.tired(S)) S.se.heavy = 1; if (root.M) { const x = help(S); root.M.open(S); S.se.safe = x.care; S.se.trust += x.trust; if (x.chem) { const t = E.myTeam(S.T); t.chem = (t.chem || 0) + x.chem; E.rotate(t); } } if (c.riv) S.se.riv = c.riv.n;
  S.se.car = { y: c.year, rings: rings(c), fade: old(S) > 0, age: age(S), scars: (c.scars || []).length, pts: totals(c).tot[0], last: c.hist.length ? c.hist[c.hist.length - 1].t : '', homes: [...new Set(c.hist.map(h => h.t))] };
  for (const f of c.carry || []) E.effect(S.T, S.se, f); c.carry = []; S.slot = 0; S.A = S.P = S.V = S.X = S.call = null; c.moved = '';
}

/* ---------- how it is remembered ---------- */
const POINTS = { 'MVP': 21, 'NBA champion': 11, 'Finals MVP': 9, 'Defensive Player of the Year': 7, 'Rookie of the Year': 4, 'Sixth Man of the Year': 3, 'All-NBA First Team': 7.5, 'All-NBA Second Team': 5.5, 'All-NBA Third Team': 4, 'All-Defensive First Team': 2.5, 'All-Defensive Second Team': 1.5, 'All-Star': 3 };
const LEVEL = [[88, 'goat', 'The greatest of all time'], [70, 'inner', 'First-ballot Hall of Famer'], [54, 'hall', 'Hall of Famer'], [42, 'rafters', 'A franchise legend'], [29, 'star', 'A very good career'], [16, 'pro', 'A solid pro'], [7, 'role', 'A working man\'s career'], [0, 'cup', 'A cup of coffee']];
function legacy(S) {
  const c = S.car, o = totals(c), k = count(c); let p = o.tot[0] / 1000 * 1.05 + o.tot[1] / 1000 * .9 + o.tot[2] / 1000 * 1.3 + (o.tot[3] + o.tot[4]) / 1000 * 1.6;
  for (const x in k) p += k[x] * (POINTS[x] || (/^Led the league/.test(x) ? 2 : 0)); const peak = c.hist.map(h => h.sc).sort((a, b) => b - a).slice(0, 5); p += sum(peak, x => x) / 5 * .22; if (root.N) p += root.N.points(c); if (c.own && c.own.school) p += 9; p *= 1.1; // titles and awards are harder to win since 5.5, so each one is worth a bit more
  const sc = Math.round(clamp(curve(p, [[0, 0], [10, 7], [25, 15], [50, 24], [80, 33], [115, 41], [160, 49], [230, 59], [330, 71], [450, 82], [600, 91], [850, 100]]), 1, 100)), l = LEVEL.find(x => sc >= x[0]);
  const by = {}; for (const h of c.hist) { const q = by[h.t] = by[h.t] || { t: h.t, tn: h.tn, n: 0, v: 0 }; q.n++; q.v += h.sc * .1 + (h.champ ? 9 : 0) + (h.add.includes('MVP') ? 9 : 0); }
  const up = Object.values(by).filter(q => q.n >= 4 && q.v >= 26 || q.v >= 40).sort((a, b) => b.v - a.v).map(q => q.t); { const L = c.road && c.road.last; if (L && L.k === 'legend' && by[L.t] && !up.includes(L.t)) up.unshift(L.t); const H = c.road && c.road.home; if (H && H.k === 'life' && by[H.t] && !up.includes(H.t)) up.unshift(H.t); if (H && H.k === 'left' && up.includes(H.was)) up.splice(up.indexOf(H.was), 1); } return { sc, k: l[1], t: l[2], hall: sc >= 54, up, by: Object.values(by) };
}
/* a contract with a last year that is yours to decide */
const canLeave = S => !!(S.car.con.opt && S.car.con.left === 1 && !S.car.con.next), optOut = S => { if (canLeave(S)) { S.car.con.left = 0; S.car.con.opt = 0; S.car.offers = null; } };
const api = { canLeave, optOut, shift, slow, age, aged, old, at: AT, rehab, SCAR, ceiling, raw, top, left, ripen, peak, CAP, BLOCKS, blocks, born, room, pace, upTo, train, best, practice, worn, FIRST, year, fade, body, wearIt, cap, worth, firstDeal, pay, start, book, totals, count, rings, turnover, value, offers, tags, sign, extend, demand, shipped, over, summer, next, legacy, rankOf, move, LEVEL };
if (typeof module !== 'undefined') module.exports = api; root.C = api;
})(typeof window !== 'undefined' ? window : globalThis);
/* ---------- who calls in the summer ---------- */
(function (root) {
'use strict';
const C = root.C || module.exports, E = root.E || require('./engine.js');
const MILES = [30000, 25000, 20000, 15000, 10000, 5000];
function ctx(S) {
  const c = S.car, h = c.hist, l = h[h.length - 1], me = E.meOf(S.T), t = E.myTeam(S.T), tot = C.totals(c).tot[0], was = tot - (l ? l.tot[0] : 0), m = MILES.find(x => tot >= x && was < x), rv = c.riv && !c.rivOut && !c.rivGone && !t.r.some(x => x.n === c.riv.n) && Object.values(S.T).some(q => q.r.some(x => x.n === c.riv.n));
  const iv = root.N && root.N.invite(S); return { nat: !!(iv && iv.ok), natl: iv ? `${iv.ev.n} ${iv.ev.y}${S.nat ? `, for ${root.N.name(S.nat)}` : ''}` : '', y: c.year, left: c.con.left, ovr: me.ovr, champ: l && l.champ, lostFinals: l && !l.champ && l.rounds === 3, wins: l ? l.w : 41, rings: C.rings(c), rank: C.rankOf(S.T, t.t), rival: rv, rivOut: c.rivOut, mile: m ? m.toLocaleString('en-US') : '', fading: C.old(S) > 0, riv2: c.done.includes('s-join'), ship: !!c.ship, age: C.age(S), fans: c.fans, mvp: l && l.add.includes('MVP'), scar: (c.scars || []).some(q => l && q.y === l.y), missed: l && l.gp < 45 && !l.shut, fresh: !!(l && l.ts && l.ts.length > 1 && l.t === t.t), twice: h.length > 1 && l && l.champ && h[h.length - 2].champ && h[h.length - 2].t === l.t, played: !!(c.nats && c.nats.length), big20: m >= 20000, twomiles: MILES.filter(q => was >= q).length >= 1, lostTo: l && l.po && l.po.s && !l.champ ? E.nickOf(S.T[l.po.s[l.po.s.length - 1].o].n) : '' };
}
function wrap(S, id, from, title, lines, opts, x) {
  const F = s => root.CALLS.fill(s, x || {}), who = from === 'doc' ? root.MO.doctor(S) : E.person(S.T, { ...S.se, old: true, riv: (S.car.riv || {}).n }, from); if (from === 'rival') { who.name = (S.car.riv || {}).n || who.name; }
  return { id, arc: 1, slot: 9, c: x || {}, from, who, title: F(title), lines: lines.map(F), opts: opts.map((o, i) => [String(i), F(o.b), F(o.s)]) };
}
function callFor(S) {
  if (S.nx) { if (C.over(S)) return goodbye(S); S.car.natQ = root.N && root.N.invite(S) && root.N.invite(S).ok ? 1 : 0; return null; } // nobody rings just to ring
  const A = root.ARCS, c = S.car; if (C.over(S)) return goodbye(S); const x = ctx(S), seen = c.done, last = c.lastCall; c.natQ = x.nat && (c.callY || {})['s-flag'] ? 1 : 0; // the first time somebody calls. After that it is just a question
  const heard = c.callY = c.callY || {}, WAIT = { 's-flag': 0, 's-ext': 3, 's-number': 0, 's-rivalout': 0, 's-champ': 2, 'n-scar': 0, 'n-mvp': 2, 'n-ringchase': 2, 'n-newteam': 2 }, does = r => { const f = o => o.x && o.x !== 'join' || (o.opts || []).some(f); return r[6].some(f); }, once = ['s-flag', 's-ext'], fit = A.summer.filter(r => !(r[0] === 's-flag' && heard['s-flag']) && does(r) && (once.includes(r[0]) || !heard[r[0]]) && r[2](x) && (r[0] !== last || r[0] === 's-flag') && !(heard[r[0]] && c.year - heard[r[0]] <= (WAIT[r[0]] === undefined ? 5 : WAIT[r[0]])) && (r[3] > 4 || E.rnd() < .85)); if (!fit.length) return null;
  const top = fit.map(r => [r, r[3] + E.rnd() * 3 - seen.filter(i => i === r[0]).length * (r[0] === 's-ext' || r[0] === 's-champ' ? .4 : 2.2)]).sort((a, b) => b[1] - a[1])[0]; if (top[1] < 1) return null;
  const r = top[0]; c.done.push(r[0]); c.lastCall = r[0]; heard[r[0]] = c.year; const V = (A.VAR || {})[r[0]], i = V && root.MOV ? root.MOV.choose(S, r[0], V.length + 1, j => !j || !V[j - 1][2] || V[j - 1][2](x)) : 0, v = i ? V[i - 1] : [r[4], r[5]]; return wrap(S, r[0], r[1], v[0], v[1], r[6], x);
}
function goodbye(S, chose) { const n = S.car.year, k = chose ? 'choice' : n >= 12 ? 'long' : n >= 5 ? 'mid' : 'short', L = root.ARCS.last[k], w = wrap(S, 'last-' + k, L[0], L[1], L[2], L[3]); w.forced = 1; S.car.ended = chose ? 'choice' : 'body'; return w; }
/* an answer that does something: returns a line of small print */
function act(S, x) {
  const c = S.car; if (x === 'extend' || x === 'more') { const k = C.extend(S, x === 'more' ? 1.12 : 1); return `${k.yrs} year${k.yrs > 1 ? 's' : ''}, $${k.sal}M a season, after next season`; }
  if (x === 'join') { const was = E.myTeam(S.T).t, t = Object.values(S.T).find(q => q.r.some(y => c.riv && y.n === c.riv.n)); if (!t) return ''; C.move(S, t.t, true, c.riv.n); c.moved = 'traded'; if (t.t !== was) c.mv = { t: t.t, h: `Same team as ${c.riv.n}`, p: `The ${t.n} made it happen. Nobody saw this coming, least of all you two.` }; return `You join the ${t.n}`; }
  if (x === 'demand') { const d = C.demand(S); if (d.won) c.mv = { t: d.t, h: 'You got your trade', p: `The ${S.T[d.t].n} sent ${d.back ? d.back + ' and picks' : 'picks'} for you.` }; return d.won ? `Traded to the ${S.T[d.t].n}${d.back ? ` for ${d.back} and picks` : ''}` : 'Nobody made a serious offer. You stay'; }
  if (x === 'flag') { c.natGo = 1; return ''; }
  return '';
}
/* what if he had not stopped? Play the seasons that were left, on a copy */
function whatif(S0) {
  const S = JSON.parse(JSON.stringify(S0)), k = S.car; if (k.broke) { const x = k.scars.pop(); for (const q in x.L) k.lost[q] -= x.L[q]; k.broke = k.fresh = 0; k.outNext = null; S.se.scar = null; C.summer(S); } while (S.car.hist.length < S.car.len) {
    if (S.car.con.left < 1) { const L = C.offers(S); C.sign(S, L.findIndex(o => o.m === Math.max(...L.map(x => x.m)))); }
    if (S.car.trained !== S.car.year) C.train(S, C.best(S)); C.next(S); while (S.se.day < 82) E.simDay(S.T, S.se); S.se.as = E.allStar(S.T, S.se); S.A = E.awards(S.T, S.se); S.P = E.bracket(S.T); while (!S.P.champ) E.finishRound(S.T, S.se, S.P); S.se.scar = S.se.nextOut = null; C.book(S); if (C.over(S)) break; C.summer(S);
  }
  const o = C.totals(S.car); return { a: o.a, p: o.tot[0], r: C.rings(S.car) };
}
const caller = (S, k) => { const p = E.person(S.T, { ...S.se, old: true, riv: (S.car.riv || {}).n }, k); if (k === 'rival' && S.car.riv) p.name = S.car.riv.n; return p; };
Object.assign(C, { ctx, callFor, goodbye, act, whatif, caller });
})(typeof window !== 'undefined' ? window : globalThis);
