/* What there is to look up: who came and went, every season you played, who won what, and where you stand all time. No DOM in here. */
(function (root) {
'use strict';
const E = root.E || require('./engine.js'), C = root.C || require('./career.js');
const year = S => S.car ? C.year(S) : C.FIRST, short = t => E.nickOf ? E.nickOf(t) : /Trail Blazers$/.test(t) ? 'Trail Blazers' : t.split(' ').pop();

/* ---------- who joined, who left ---------- */
const mine = S => S.T && Object.values(S.T).find(t => t.r.some(x => x.me));
const inSeason = S => !!(S.se && S.se.day > 0 && S.se.day < 82 && S.phase !== 'summer' && S.phase !== 'cwrap');
/* called every time the game is saved. It compares your team with what it looked like last time, so nobody slips through, whatever moved him */
function watch(S) {
  const t = mine(S); if (!t || S.car && S.car.ended) return []; const away = S.se && S.se.away && S.se.away.t === t.t ? [S.se.away.x] : [], now = t.r.concat(away).filter(x => !x.me).sort((a, b) => a.n < b.n ? -1 : 1), key = t.t + '|' + now.map(x => x.n).join('|'), y = S.car ? S.car.year : 1, was = S.crew; if (was && was.key === key) { if (S.se && S.se.deals && !was.deals) { was.map = where(S); was.deals = 1; } return []; }
  const map = where(S), out = [], d = inSeason(S) ? S.se.day : 0; S.crew = { key, t: t.t, y, r: now.map(x => [x.n, Math.round(x.ovr), x.pos]), map, deals: S.se && S.se.deals && d ? 1 : 0 }; if (!was) return []; S.moves = S.moves || [];
  if (was.t !== t.t) { S.moves.unshift({ y, d, me: 1, t: t.t, f: was.t }); S.moves.length = Math.min(60, S.moves.length); return []; }
  const had = was.r.map(x => x[0]);
  for (const x of now) if (!had.includes(x.n)) { const f = was.map[x.n]; out.push({ y, d, in: 1, n: x.n, v: Math.round(x.ovr), p: x.pos, o: f && f !== t.t ? f : '', k: f ? '' : x.rk || x.yr === 1 ? 'draft' : 'sign' }); }
  for (const [n, v, p] of was.r) if (!now.some(x => x.n === n)) out.push({ y, d, in: 0, n, v, p, o: map[n] || '', k: map[n] ? '' : S.car && (S.car.quit || []).includes(n) ? 'quit' : 'cut' });
  out.sort((a, b) => b.in - a.in || b.v - a.v); S.moves.unshift(...out); S.moves.length = Math.min(60, S.moves.length);
  if (d && S.se.v5) { const L = S.se.feed.slice(-2).map(x => x.t).concat(S.se.felt.slice(-2).map(x => x.t + ' ' + (x.after || '')), S.se.swap ? S.se.swap.p : '').join(' '), miss = out.filter(x => !L.includes(x.n)); if (miss.length) S.se.feed.push({ d, t: miss.map(x => say(S, x)).join(' '), good: miss.some(x => x.in) ? 1 : 0 }); }
  return out;
}
const where = S => { const m = {}; for (const t in S.T) for (const x of S.T[t].r) if (!x.me) m[x.n] = t; return m; };
const say = (S, x) => x.in ? `${x.n} joins your team${x.o ? ` from the ${short(S.T[x.o].n)}` : x.k === 'draft' ? ' out of the draft' : ''}.` : x.o ? `${x.n} leaves for the ${short(S.T[x.o].n)}.` : x.k === 'quit' ? `${x.n} retires.` : `${x.n} is let go.`;

/* ---------- every season, the one you are in too ---------- */
const now = S => { const se = S.se; if (!se || !se.gp && !se.day || S.car && (S.car.ended || S.phase === 'cwrap' || S.phase === 'summer') || S.car && S.car.hist.some(h => h.y === year(S))) return null; const a = E.avg(se), t = mine(S); if (!t || S.phase === 'summer') return null; return { y: year(S), n: S.car ? S.car.year : 1, t: t.t, tn: t.n, ts: se.teams, gp: se.gp, m: se.gp ? Math.round(se.min / se.gp) : 0, a, tot: se.tot, w: t.w, l: t.l, ovr: E.meOf(S.T).ovr, hi: Math.max(0, ...se.log.map(g => g.box ? g.box[0] : 0)), his: [0, 1, 2, 3, 4].map(i => Math.max(0, ...se.log.map(g => g.box ? g.box[i] : 0))), add: [], live: 1, po: S.P && S.P.box ? { gp: S.P.box.gp, t: S.P.box.t, hi: S.P.box.hi } : null }; };
const seasons = S => { const n = now(S); return (S.car ? S.car.hist : []).concat(n || []); };
/* the best night so far in each of the five. And: was this game one of them? */
const NAMES = ['points', 'rebounds', 'assists', 'steals', 'blocks'], FLOOR = [20, 10, 7, 4, 4];
const highs = log => [0, 1, 2, 3, 4].map(i => { let b = null; for (const g of log) if (g.box && g.box[i] > (b ? b.v : 0)) b = { v: g.box[i], d: g.d, o: g.o, w: g.w }; return b; });
function high(S, g) { // after a game: [{i, v, career}] for every new season high worth stopping for
  if (!g || !g.box) return []; const L = S.se.log, before = L.filter(x => x !== g && x.d < g.d && x.box); if (before.length < 4) return [];
  return [0, 1, 2, 3, 4].filter(i => g.box[i] >= FLOOR[i] && before.every(x => x.box[i] < g.box[i])).map(i => { const H = S.car ? S.car.hist : [], old = H.map(h => h.his ? h.his[i] : i ? null : h.hi); return { i, v: g.box[i], n: NAMES[i], career: H.length > 0 && old.every(x => x !== null && x < g.box[i]) }; });
}
/* your playoffs, series by series */
function run(S) {
  const P = S.P, t = mine(S).t; if (!P) return null; const L = []; for (const r of P.r) { const s = r.find(x => x.a === t || x.b === t); if (!s || !s.g.length) break; const me = s.a === t, g = s.g.filter(x => x.box), sum = [0, 0, 0, 0, 0]; g.forEach(x => x.box.forEach((v, i) => sum[i] += v)); L.push({ o: me ? s.b : s.a, w: me ? s.w[0] : s.w[1], l: me ? s.w[1] : s.w[0], won: s.win === t ? 1 : 0, gp: g.length, a: sum.map(v => g.length ? Math.round(v / g.length * 10) / 10 : 0) }); }
  if (!L.length) return null; const m = P.r.flat().filter(s => s.a === t || s.b === t).flatMap(s => s.g).filter(g => g.box), b = P.box || { gp: 0, t: [0, 0, 0, 0, 0], hi: 0 };
  return { gp: b.gp, t: b.t.slice(), hi: b.hi || 0, m: m.length ? Math.round(m.reduce((s, g) => s + (g.m || 0), 0) / m.length) : 0, s: L };
}

/* ---------- who won what, every year since you came in ---------- */
function record(S, h) {
  const c = S.car, A = S.A, P = S.P, T = S.T, w = x => x ? [x.n, x.t, x.me ? 1 : 0, x.s] : null, ct = T[P.champ]; c.log = c.log || []; if (c.log.some(x => x.y === h.y)) return;
  const best = ct.r.slice().sort((a, b) => (b.o + b.d + 1) * b.m - (a.o + a.d + 1) * a.m), fm = h.add.includes('Finals MVP') ? best.find(x => x.me) : best.find(x => !x.me);
  c.log.push({ y: h.y, c: P.champ, r: P.r[3] && (P.r[3][0].a === P.champ ? P.r[3][0].b : P.r[3][0].a), mvp: w(A.mvp[0]), dp: w(A.dpoy[0]), roy: w(A.roy[0]), six: w(A.six[0]), fm: fm ? [fm.n, P.champ, fm.me ? 1 : 0] : null, nba: A.nba, df: A.df, lead: A.lead.map((l, i) => [l.top.n, l.top.t, l.top.me ? 1 : 0, l.top.s[i]]), me: { r: A.lead.map(l => l.rank), mvp: A.mvpRank, q: A.board.rank } });
  // everybody else's career keeps running too, so the all-time lists stay alive
  const M = c.sim = c.sim || {}, on = new Set(), F = E.score(T, S.se); for (const x of F) if (!x.me) { on.add(x.n); const q = M[x.n] = M[x.n] || [0, 0, 0, 0, 0, 0]; q[0] += x.gp; x.s.forEach((v, i) => q[i + 1] += Math.round(v * x.gp)); }
  for (const n in M) if (!on.has(n)) { const q = M[n], b = H && real[n]; const t = i => q[i] + (b ? b[i + 1] : 0); if (t(1) < 9000 && t(2) < 4500 && t(3) < 3000 && t(4) < 700 && t(5) < 600 && t(0) < 750) delete M[n]; }
}

/* ---------- all time. Real totals up to 2025-26, and your league's seasons after that ---------- */
let H = null, real = {};
function load(j) { H = j; real = {}; for (const p of j.people) if (p[10]) real[p[0]] = p; } // only the men still playing go on collecting
const STATS = ['Games', 'Points', 'Rebounds', 'Assists', 'Steals', 'Blocks'];
const myTot = S => { const o = [0, 0, 0, 0, 0, 0]; for (const h of seasons(S)) { o[0] += h.gp; h.tot.forEach((x, i) => o[i + 1] += x); } return o; };
function list(S, i) { // [name, value, me, plays in your league]
  if (!H) return []; const M = S.car && S.car.sim || {}, on = where(S); if (S.se && S.se.away) on[S.se.away.x.n] = 1; const L = H.people.map(p => [p[0], p[i + 1] + (p[10] && M[p[0]] ? M[p[0]][i] : 0), 0, p[10] && on[p[0]] ? 1 : 0]); for (const n in M) if (!real[n]) L.push([n, M[n][i], 0, on[n] ? 1 : 0]);
  const v = myTot(S)[i]; if (v) L.push([S.n, v, 1, 1]); return L.filter(x => x[1] > 0).sort((a, b) => b[1] - a[1] || b[2] - a[2]);
}
function place(S, i, L) { const v = myTot(S)[i]; if (!H || !v) return null; L = L || list(S, i); const at = L.findIndex(x => x[2]) + 1, sure = H.tail[i][0]; if (v >= sure) return { n: at, sure: 1 }; const k = H.tail[i].findIndex(x => x <= v); return { n: k < 0 ? H.top + H.tail[i].length * 25 : H.top + k * 25, sure: 0, low: k < 0 ? 1 : 0 }; }
/* the same number of trophies as whom? */
const COUNT = { MVP: 7, 'All-Star': 8, 'All-NBA': 9 };
const peers = (k, n) => !H || !n ? [] : H.people.filter(p => p[COUNT[k]] === n).slice(0, 2).map(p => p[0]);

/* ---------- a finished career, kept for good ---------- */
const KEEP = ['his', 'y', 'n', 't', 'tn', 'w', 'l', 'gp', 'm', 'a', 'tot', 'hi', 'add', 'champ', 'rounds', 'inPo', 'sc', 'ovr', 'sal', 'e', 'po', 'seed', 'ty'];
function keep(S, F) {
  const c = S.car, b = C.born(S); return { v: 1, h: c.hist.map(h => Object.fromEntries(KEEP.filter(k => h[k] !== undefined).map(k => [k, k === 'tot' ? h.tot.map(Math.round) : h[k]]))), age: C.age(S, 1), pick: S.pick || 0, ht: b.ht, pos: b.pos, o0: b.ovr, no: S.no, nat: S.nat || '', end: c.ended, cash: Math.round(c.cash), shoes: root.SP ? root.SP.years(S) : [], worth: root.M ? Math.round(root.M.net(S)) : 0, life: root.M ? root.M.after(S) : null, fans: root.M ? root.M.fol(S) : 0,
    parts: E.PARTS.map(p => [p.k, S.parts[p.k] ? S.parts[p.k].n : '', S.parts[p.k] ? Math.round(S.parts[p.k].val) : 0]), all: STATS.map((_, i) => place(S, i)), rk: (c.log || []).map(x => [x.y, x.me.r, x.me.mvp]), scars: (c.scars || []).map(x => [x.y, x.inj]), nats: (c.nats || []).map(x => [x.ev, x.y, x.out, x.medal || 0]), riv: c.riv ? [c.riv.n, c.riv.rings] : null, up: F.leg.up };
}

const api = { highs, high, NAMES, record, load, list, place, myTot, peers, keep, STATS, get ready() { return !!H; }, watch, say, seasons, now, run, mine, year, short };
if (typeof module !== 'undefined') module.exports = api; root.LG = api;
})(typeof window !== 'undefined' ? window : globalThis);
