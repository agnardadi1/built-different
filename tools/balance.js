/* Plays many full seasons with different kinds of builder to check the balance. node tools/balance.js [n] */
const E = require('../engine.js'); E.init(JSON.parse(require('fs').readFileSync(__dirname + '/../data.json', 'utf8')));
const N = +process.argv[2] || 300;
const THR = +process.argv[3] || .55; let money;
function make(kind) {
  const bud = kind.startsWith('$'); if (bud) kind = kind.slice(1); money = E.BUDGET;
  const left = E.PARTS.map(p => p.k), v = {}, seen = [];
  while (left.length) {
    const k0 = E.spin(seen); seen.push(k0); const ps = E.pool(k0).players; let best = null;
    for (const c of kind === 'random' ? [E.pick(ps)] : kind === 'casual' ? ps.slice().sort(() => E.rnd() - .5).slice(0, 6) : ps) for (const k of left) {
      let val = k === 'ht' ? 70 + (c.v.ht - 78) * 2.2 : k === 'en' ? 55 + c.v.en * 1.7 : c.v[k];
      val += (kind === 'casual' ? 6 : 1.5) * E.gauss(); if (kind === 'random') val = E.rnd(); if (bud) { const p = E.price(k, c.v[k]); if (p > E.maxSpend(money, left, k)) continue; val -= p * (kind === 'casual' ? .6 : kind === 'random' ? 0 : THR); }
      if (!best || val > best.val) best = { val, k, c };
    }
    if (!best) { const k = left[0]; best = { k, c: ps.slice().sort((a, b) => E.price(k, a.v[k]) - E.price(k, b.v[k]))[0] }; }
    if (bud) { money -= E.price(best.k, best.c.v[best.k]); if (money < 0) throw Error('over budget'); }
    v[best.k] = best.c.v[best.k]; left.splice(left.indexOf(best.k), 1);
  }
  return v;
}
for (const kind of ['random', 'casual', 'expert', '$random', '$casual', '$expert']) {
  let left$ = 0;
  const R = [];
  for (let i = 0; i < N; i++) {
    const me = { n: 'Me', v: make(kind) }; left$ += money / N; me.b = E.build(me.v);
    const T = E.league(), D = E.runDraft(T, E.draftClass(me, kind[0] === '$')); E.join(T, D);
    const no = (D.picks.find(p => p.c.me) || { no: 61 }).no, S = E.newSeason(T); const m0 = E.meOf(T).m;
    [20, 52, 68].forEach((x, j) => { while (S.day < x) E.simDay(T, S); if (j === 1) S.as = E.allStar(T, S); const c = E.nextCall(T, S, j, { parts: { sh: { n: 'Ray Allen', val: me.v.sh } }, no: 7, seen: [] }); global.CT = global.CT || {}; CT[c.id] = (CT[c.id] || 0) + 1; const r = E.answer(T, S, c, E.pick(c.opts)[0]); if (!r.t || /undefined|NaN|\{|null/.test(r.t + c.lines + c.title + (r.fx || []))) throw Error(c.id + r.t); });
    while (S.day < 82) E.simDay(T, S);
    const A = E.awards(T, S), P = E.bracket(T); while (!P.champ) E.finishRound(T, S, P); const V = E.verdict(T, S, A, P), a = E.avg(S);
    R.push({ no, m0, ovr: me.b.ovr, gp: S.gp, a, w: E.myTeam(T).w, mvp: A.mvpRank === 1, roy: A.royRank === 1, nba: !!A.allNba, as: S.as.in, ch: V.champ, dream: V.champ && (kind[0] === '$' ? A.royRank === 1 : A.mvpRank === 1), sc: V.sc, top: A.mvp[0], hi: Math.max(...S.log.map(g => g.box ? g.box[0] : 0)), best: Math.max(...Object.values(T).map(t => t.w)), worst: Math.min(...Object.values(T).map(t => t.w)), cls: Math.max(...D.picks.filter(p => !p.c.me).map(p => p.c.b.ovr)), lead: A.lead.map(l => l.top.s[l.i]) });
  }
  const av = f => (R.reduce((s, r) => s + f(r), 0) / N).toFixed(1), pc = k => (100 * R.filter(r => r[k]).length / N).toFixed(1) + '%'; const q = (f, p) => R.map(f).sort((a, b) => a - b)[Math.floor(p * N)];
  console.log(`\n${kind}${kind[0] === '$' ? ' ($' + left$.toFixed(0) + ' unspent)' : ''}: ovr p10/50/90/99 ${[.1, .5, .9, .99].map(p => q(r => r.ovr, p))} | pick med ${q(r => r.no, .5)} | min ${av(r => r.m0)} gp ${av(r => r.gp)} | line ${[0, 1, 2, 3, 4].map(i => av(r => r.a[i])).join('/')} pts p99 ${q(r => r.a[0], .99).toFixed(1)} | hi med ${q(r => r.hi, .5)} max ${q(r => r.hi, .999)}`);
  console.log(`  wins ${av(r => r.w)} (league best ${av(r => r.best)} worst ${av(r => r.worst)}) | roy ${pc('roy')} AS ${pc('as')} allnba ${pc('nba')} mvp ${pc('mvp')} ring ${pc('ch')} dream ${pc('dream')} | score p10/50/90/99 ${[.1, .5, .9, .99].map(p => q(r => r.sc, p))} | best classmate ${av(r => r.cls)} | leaders ${[0, 1, 2, 3, 4].map(i => av(r => r.lead[i])).join('/')}`);
  if (kind === 'random') { const c = {}; R.forEach(r => c[r.top.n] = (c[r.top.n] || 0) + 1); console.log('  mvps', Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 8).join('  ')); }
}

const ids = Object.entries(global.CT).sort((a, b) => b[1] - a[1]); console.log('\ndifferent calls seen', ids.length, 'of', 8 + globalThis.CALLS.count, '| most', ids.slice(0, 6).join(' '), '| never', globalThis.CALLS.list.map(r => r[0]).filter(x => !global.CT[x]).join(' '));
