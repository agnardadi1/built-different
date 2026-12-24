/* Plays whole careers without the page: node tools/career.js 300 */
const fs = require('fs'), path = require('path'), D = path.join(__dirname, '..'), E = require(D + '/engine.js'); globalThis.E = E; require(D + '/arcs-career.js'); const C = require(D + '/career.js'); E.init(JSON.parse(fs.readFileSync(D + '/data.json')));
const N = +process.argv[2] || 100, avg = a => a.reduce((x, y) => x + y, 0) / a.length, q = (a, p) => a.slice().sort((x, y) => x - y)[Math.floor(a.length * p)];
function build(skill) { const parts = {}, left = E.PARTS.map(p => p.k), seen = []; while (left.length) { const key = E.spin(seen); seen.push(key); const ps = E.pool(key).players; let b = null; const looks = skill === 'expert' ? 99 : skill === 'casual' ? 6 : 1; for (let i = 0; i < looks; i++) { const c = looks > 50 ? ps[i % ps.length] : E.pick(ps); for (const k of looks > 1 ? left : [E.pick(left)]) { const v = k === 'ht' ? 62 + E.rnd() * 16 : k === 'en' ? 62 + E.rnd() * 14 : c.v[k]; if (!b || v > b.v) b = { c, k, v }; } } parts[b.k] = { n: b.c.n, val: b.c.v[b.k] }; left.splice(left.indexOf(b.k), 1); } return parts; }
const RANG = {};
function ring(S, k) { RANG[k.id] = (RANG[k.id] || 0) + 1; let p = E.pick(k.opts)[0], q; while ((q = E.reply(S.T, S.se, k, p))) p = q.opts.filter(o => o[0] !== 'back')[0][0]; const a = E.answer(S.T, S.se, k, p); if (a.x) C.act(S, a.x); if (/undefined|NaN|\{/.test(a.t + k.lines.join() + k.title)) console.log('BAD TEXT', k.id, a.t, k.lines); }
function career(skill, quit) {
  const parts = build(skill), v = Object.fromEntries(E.PARTS.map(p => [p.k, parts[p.k].val])), S = { n: 'Test Man', parts }; const me = { n: S.n, v, b: E.build(v) }; const T = E.league(), cls = E.draftClass(me, false), d = E.runDraft(T, cls); E.join(T, d); S.T = T; const mine = d.picks.find(p => p.c.me); S.pick = mine ? mine.no : 0;
  C.start(S); const lg = [];
  for (;;) {
    C.next(S); S.se.day = 0; let slot = S.car.year > 1 ? 1 : 0; while (S.se.day < 82) { E.simDay(S.T, S.se); if (S.se.day === E.STOPS[slot]) { const k = E.nextCall(S.T, S.se, slot, { parts: S.parts, no: '1', pick: S.pick, seen: S.heard || [] }); S.heard = [k.id].concat(S.heard || []).slice(0, 125); ring(S, k); slot += S.car.year > 1 ? 2 : 1; } } S.se.as = E.allStar(S.T, S.se); S.A = E.awards(S.T, S.se); S.P = E.bracket(S.T); while (!S.P.champ) E.finishRound(S.T, S.se, S.P);
    const nets = Object.values(S.T).map(t => t.net), o = []; for (const t in S.T) for (const x of S.T[t].r) if (!x.me) o.push(x.ovr); o.sort((a, b) => b - a); lg.push({ y: S.car.year, hi: Math.max(...nets), lo: Math.min(...nets), w: Math.max(...Object.values(S.T).map(t => t.w)), l: Math.min(...Object.values(S.T).map(t => t.w)), t15: avg(o.slice(0, 15)), t200: avg(o.slice(0, 200)), n: o.length, c: S.P.champ, size: Math.max(...Object.values(S.T).map(t => t.r.length)) });
    C.book(S); C.summer(S); S.se.carry = []; const k = C.callFor(S); if (k) { if (k.forced) { S.said = k.id; ring(S, k); break; } ring(S, k); } S.car.carry = S.se.carry; if (quit && C.fade(S.car.len, S.car.year) > 3) break;
    if (S.car.con.left < 1) { const L = C.offers(S); S.of = S.of || []; S.of.push(L.map(x => ({ ...x }))); C.sign(S, Math.floor(E.rnd() * L.length)); } }
  return { S, lg, L: C.legacy(S) };
}
module.exports = { career, build };
if (require.main === module) {
  for (const k of ['random', 'casual', 'expert']) {
    const R = Array.from({ length: N }, () => career(k)), bad = R.filter(r => r.S.car.hist.length !== r.S.car.len).length, lv = {}; R.forEach(r => lv[r.L.k] = (lv[r.L.k] || 0) + 1); const sc = R.map(r => r.L.sc);
    console.log(`\n${k}: wrong length ${bad} | seasons ${avg(R.map(r => r.S.car.hist.length)).toFixed(1)} | legacy p10/50/90/99 ${[.1, .5, .9, .99].map(p => q(sc, p))} | ${C.LEVEL.map(l => l[1] + ' ' + Math.round((lv[l[1]] || 0) / N * 100) + '%').join(' ')}`);
    const ends = {}; R.forEach(r => ends[r.S.said] = (ends[r.S.said] || 0) + 1); console.log('  last call', JSON.stringify(ends));
    const f = (fn) => avg(R.map(fn)).toFixed(2), T = r => C.totals(r.S.car); console.log(`  pts ${f(r => T(r).tot[0])} ppg ${f(r => T(r).a[0])} rings ${f(r => C.rings(r.S.car))} MVP ${f(r => C.count(r.S.car).MVP || 0)} AS ${f(r => C.count(r.S.car)['All-Star'] || 0)} teams ${f(r => new Set(r.S.car.hist.map(h => h.t)).size)} earned $${f(r => r.S.car.cash)}M`);
    const lt = {}; R.forEach(r => { const h = r.S.car.hist, n = h.length; if (n >= 10) h.forEach((x, i) => { const z = n - 1 - i; if (z < 7) (lt[z] = lt[z] || []).push([x.a[0], x.ovr, x.m]); }); }); console.log('  ppg/ovr/min counting down to the end: ' + [6, 5, 4, 3, 2, 1, 0].map(z => lt[z] ? `${avg(lt[z].map(x => x[0])).toFixed(1)}/${avg(lt[z].map(x => x[1])).toFixed(0)}/${avg(lt[z].map(x => x[2])).toFixed(0)}` : '-').join('  '));
    if (k === 'casual') { const G = {}; R.forEach(r => r.lg.forEach(g => (G[g.y] = G[g.y] || []).push(g))); console.log('  league by year: best/worst net, most/fewest wins, top15, top200, roster'); for (const y of [1, 2, 3, 5, 8, 12, 16, 20]) if (G[y]) console.log(`   ${y}: ${['hi', 'lo', 'w', 'l', 't15', 't200', 'n', 'size'].map(z => avg(G[y].map(g => g[z])).toFixed(1)).join('  ')}  n=${G[y].length}`); const ex = R.find(r => r.S.of && r.S.of.length > 1); console.log('  offers', JSON.stringify(ex.S.of.slice(0, 3))); console.log('  json KB', JSON.stringify(ex.S).length / 1024 | 0); }
  }
}
if (require.main === module) { const A = globalThis.ARCS, ids = A.summer.map(r => r[0]).concat(A.list.filter(r => /^k-/.test(r[0])).map(r => r[0])); console.log('\ncalls: ' + ids.map(i => i + ' ' + (RANG[i] || 'NEVER')).join('  ')); }
