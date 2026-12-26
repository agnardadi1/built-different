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
  const t = mine(S); if (!t || S.car && S.car.ended) return []; const now = t.r.filter(x => !x.me), key = t.t + '|' + now.map(x => x.n).join('|'), y = S.car ? S.car.year : 1, was = S.crew; if (was && was.key === key) { if (S.se && S.se.deals && !was.deals) { was.map = where(S); was.deals = 1; } return []; }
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
const now = S => { const se = S.se; if (!se || !se.gp && !se.day || S.car && S.car.hist.some(h => h.y === year(S))) return null; const a = E.avg(se), t = mine(S); if (!t || S.phase === 'summer') return null; return { y: year(S), n: S.car ? S.car.year : 1, t: t.t, tn: t.n, ts: se.teams, gp: se.gp, m: se.gp ? Math.round(se.min / se.gp) : 0, a, tot: se.tot, w: t.w, l: t.l, ovr: E.meOf(S.T).ovr, hi: Math.max(0, ...se.log.map(g => g.box ? g.box[0] : 0)), add: [], live: 1, po: S.P && S.P.box ? { gp: S.P.box.gp, t: S.P.box.t, hi: S.P.box.hi } : null }; };
const seasons = S => { const n = now(S); return (S.car ? S.car.hist : []).concat(n || []); };
/* your playoffs, series by series */
function run(S) {
  const P = S.P, t = mine(S).t; if (!P) return null; const L = []; for (const r of P.r) { const s = r.find(x => x.a === t || x.b === t); if (!s || !s.g.length) break; const me = s.a === t, g = s.g.filter(x => x.box), sum = [0, 0, 0, 0, 0]; g.forEach(x => x.box.forEach((v, i) => sum[i] += v)); L.push({ o: me ? s.b : s.a, w: me ? s.w[0] : s.w[1], l: me ? s.w[1] : s.w[0], won: s.win === t ? 1 : 0, gp: g.length, a: sum.map(v => g.length ? Math.round(v / g.length * 10) / 10 : 0) }); }
  if (!L.length) return null; const m = P.r.flat().filter(s => s.a === t || s.b === t).flatMap(s => s.g).filter(g => g.box), b = P.box || { gp: 0, t: [0, 0, 0, 0, 0], hi: 0 };
  return { gp: b.gp, t: b.t.slice(), hi: b.hi || 0, m: m.length ? Math.round(m.reduce((s, g) => s + (g.m || 0), 0) / m.length) : 0, s: L };
}

const api = { watch, say, seasons, now, run, mine, year, short };
if (typeof module !== 'undefined') module.exports = api; root.LG = api;
})(typeof window !== 'undefined' ? window : globalThis);
