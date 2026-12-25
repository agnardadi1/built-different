/* Plays many full seasons with different kinds of builder to check the balance. node tools/balance.js [n] */
const E = require('../engine.js'); E.init(JSON.parse(require('fs').readFileSync(__dirname + '/../data.json', 'utf8')));
const N = +process.argv[2] || 300; let SEEN = []; const PRO = [0, 0]; const RK = {}, CT = {}, TX = {}, TY = {};
const THR = +process.argv[3] || .55; let money;
function make(kind) {
  const bud = kind.startsWith('$'); if (bud) kind = kind.slice(1); money = E.BUDGET;
  const left = E.PARTS.map(p => p.k), v = {}, seen = [];
  while (left.length) {
    const k0 = E.spin(seen); seen.push(k0); const ps = E.pool(k0).players; let best = null;
    for (const c of kind === 'random' ? [E.pick(ps)] : kind === 'casual' ? ps.slice().sort(() => E.rnd() - .5).slice(0, 6) : ps) for (const k of v.ht ? left : ['ht']) {
      let val = k === 'ht' ? 70 + 9 * E.rnd() : k === 'en' ? 55 + c.v.en * 1.7 : k === 'at' ? 64 + (c.v.at - 62) * .42 : E.move(k, c.v[k], v.ht, c.v.ht, c.st);
      val += (kind === 'casual' ? 6 : 1.5) * E.gauss(); if (kind === 'random') val = E.rnd(); if (bud) { const p = E.price(k, c.v[k]); if (p > E.maxSpend(money, left, k)) continue; val -= p * (kind === 'casual' ? .6 : kind === 'random' ? 0 : THR); }
      if (!best || val > best.val) best = { val, k, c };
    }
    if (!best) { const k = v.ht ? left[0] : 'ht'; best = { k, c: ps.slice().sort((a, b) => E.price(k, a.v[k]) - E.price(k, b.v[k]))[0] }; }
    if (bud) { money -= E.price(best.k, best.c.v[best.k]); if (money < 0) throw Error('over budget'); }
    v[best.k] = E.SK.includes(best.k) ? E.move(best.k, best.c.v[best.k], v.ht, best.c.v.ht, best.c.st) : best.c.v[best.k]; v.z = 1; if (best.k === 'fi') v.st = best.c.st; left.splice(left.indexOf(best.k), 1);
  }
  for (const k of ['fi', 're', 'de']) v[k] += E.spring(v.at, k);
  return v;
}
for (const kind of process.argv[4] === 'ranks' ? ['casual', '$casual'] : ['random', 'casual', 'expert', '$random', '$casual', '$expert']) {
  let left$ = 0;
  const R = [];
  for (let i = 0; i < N; i++) {
    const me = { n: 'Me', v: make(kind) }; left$ += money / N; me.b = E.build(me.v);
    const T = E.league(), D = E.runDraft(T, E.draftClass(me, kind[0] === '$')); E.join(T, D);
    const no = (D.picks.find(p => p.c.me) || { no: 61 }).no, S = E.newSeason(T); const m0 = E.meOf(T).m;
    const who = { parts: { sh: { n: 'Ray Allen', val: me.v.sh }, fi: { n: 'Karl Malone' }, de: { n: 'Ben Wallace' }, re: { n: 'Dennis Rodman' }, pl: { n: 'Jason Kidd' } }, no: 7, pick: no < 61 ? no : 0, seen: SEEN };
    const bad = x => /undefined|NaN|\{|\bnull\b/.test(x), play = () => { const g = E.simDay(T, S), x = E.textFor(T, S, g, who); if (x) { if (bad(x.s + x.who.name)) throw Error('text ' + x.id + x.s); TX[x.id] = (TX[x.id] || 0) + 1; } };
    E.STOPS.forEach((x, j) => { while (S.day < x) play(); if (j === 3) S.as = E.allStar(T, S);
      let c = JSON.parse(JSON.stringify(E.nextCall(T, S, j, who))); SEEN = [c.id, ...SEEN.filter(q => q !== c.id)].slice(0, 120); const id = c.back ? c.id + (c.ok ? '+' : '-') : c.id; CT[id] = (CT[id] || 0) + 1;
      let r; if (E.rnd() < .04 && c.id !== 'dealt') r = E.miss(T, S, c); else { let k = E.pick(c.opts)[0], p; while ((p = E.reply(T, S, c, k))) { if (bad(p.say)) throw Error(c.id + p.say); k = E.pick(p.opts.filter(o => o[0] !== 'back'))[0]; } r = E.answer(T, S, c, k); }
      if (!r.t || bad(r.t + c.lines + c.title + c.opts + c.who.name + (r.fx || []))) throw Error(c.id + ' ' + r.t + c.lines); });
    while (S.day < 82) play(); const PRE = 1;
    const A = E.awards(T, S), P = E.bracket(T); while (!P.champ) E.finishRound(T, S, P); const V = E.verdict(T, S, A, P), a = E.avg(S), ty = E.typeOf(T, S, A, P, me.b); if (/undefined|NaN|\{/.test(ty.s)) throw Error(ty.s); if (/casual/.test(kind)) TY[ty.k] = (TY[ty.k] || 0) + 1; E.turning(S); PRO[0] += S.kept.filter(x => x.ok).length; PRO[1] += S.kept.length;
    R.push({ no, m0, ovr: me.b.ovr, gp: S.gp, a, w: E.myTeam(T).w, mvp: A.mvpRank === 1, roy: A.royRank === 1, nba: !!A.allNba, as: S.as.in, ch: V.champ, dream: V.champ && (kind[0] === '$' ? A.royRank === 1 : A.mvpRank === 1), sc: V.sc, top: A.mvp[0], hi: Math.max(...S.log.map(g => g.box ? g.box[0] : 0)), best: Math.max(...Object.values(T).map(t => t.w)), worst: Math.min(...Object.values(T).map(t => t.w)), cls: Math.max(...D.picks.filter(p => !p.c.me).map(p => p.c.b.ovr)), lead: A.lead.map(l => l.top.s[l.i]) });
  }
  if (/casual/.test(kind)) { const s = R.map(r => r.sc).sort((x, y) => x - y); RK[kind[0] === '$' ? 'budget' : 'classic'] = Array.from({ length: 101 }, (_, i) => +(100 * s.filter(x => x < i).length / N).toFixed(1)); }
  const av = f => (R.reduce((s, r) => s + f(r), 0) / N).toFixed(1), pc = k => (100 * R.filter(r => r[k]).length / N).toFixed(1) + '%'; const q = (f, p) => R.map(f).sort((a, b) => a - b)[Math.floor(p * N)];
  console.log(`\n${kind}${kind[0] === '$' ? ' ($' + left$.toFixed(0) + ' unspent)' : ''}: ovr p10/50/90/99 ${[.1, .5, .9, .99].map(p => q(r => r.ovr, p))} | pick med ${q(r => r.no, .5)} | min ${av(r => r.m0)} gp ${av(r => r.gp)} | line ${[0, 1, 2, 3, 4].map(i => av(r => r.a[i])).join('/')} pts p99 ${q(r => r.a[0], .99).toFixed(1)} | hi med ${q(r => r.hi, .5)} max ${q(r => r.hi, .999)}`);
  console.log(`  wins ${av(r => r.w)} (league best ${av(r => r.best)} worst ${av(r => r.worst)}) | roy ${pc('roy')} AS ${pc('as')} allnba ${pc('nba')} mvp ${pc('mvp')} ring ${pc('ch')} dream ${pc('dream')} | score p10/50/90/99 ${[.1, .5, .9, .99].map(p => q(r => r.sc, p))} | best classmate ${av(r => r.cls)} | leaders ${[0, 1, 2, 3, 4].map(i => av(r => r.lead[i])).join('/')}`);
  if (kind === 'random') { const c = {}; R.forEach(r => c[r.top.n] = (c[r.top.n] || 0) + 1); console.log('  mvps', Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 8).join('  ')); }
}

const all = globalThis.ARCS.list.map(r => r[0]).concat(globalThis.CALLS.list.map(r => r[0]), Object.keys(globalThis.ARCS.BACK).flatMap(k => ['back-' + k + '+', 'back-' + k + '-']));
console.log('\ncalls seen', Object.keys(CT).length, '| never', all.filter(x => !CT[x]).join(' ') || 'none', '| promises kept', PRO.join(' of '));
console.log('texts never', globalThis.ARCS.TEXTS.map(x => x[0]).filter(x => !TX[x]).join(' ') || 'none', '| echoes never', globalThis.ARCS.ECHO.map(x => 'echo-' + x[0]).filter(x => !TX[x]).join(' ') || 'none', '| per season', (Object.values(TX).reduce((a, b) => a + b, 0) / N / 6).toFixed(1));
const tt = Object.values(TY).reduce((a, b) => a + b, 0); console.log('types', Object.entries(TY).sort((a, b) => b[1] - a[1]).map(x => x[0] + ' ' + (100 * x[1] / tt).toFixed(1)).join('  '), '| never', Object.keys(E.TYPES).filter(x => !TY[x]).join(' '));
if (process.argv[4] === 'ranks') require('fs').writeFileSync(__dirname + '/../ranks.json', JSON.stringify({ n: N, ...RK, types: Object.fromEntries(Object.entries(TY).map(([k, v]) => [k, +(100 * v / Object.values(TY).reduce((a, b) => a + b, 0)).toFixed(2)])) }));
