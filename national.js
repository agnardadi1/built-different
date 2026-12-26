/* The national team: who you play for, which tournament it is, and how it went. No page code in here.
   A country's number is roughly how many points better it is than a weak national team, without you. */
(function (root) {
'use strict';
const E = root.E || (typeof require !== 'undefined' ? require('./engine.js') : null), CC = () => root.C;
const { rnd, gauss, clamp, sum, pick } = E;
const curve = (x, p) => { if (x <= p[0][0]) return p[0][1]; for (let i = 1; i < p.length; i++) if (x <= p[i][0]) { const [a, b] = p[i - 1], [c, d] = p[i]; return b + (d - b) * (x - a) / (c - a); } return p[p.length - 1][1]; };
// E Europe, M the Americas, F Africa, A Asia and Oceania
const RAW = 'US United_States M 30,RS Serbia E 22,CA Canada M 21,FR France E 21,DE Germany E 21,ES Spain E 18,AU Australia A 17,TR Turkey E 17,LT Lithuania E 16,GR Greece E 16,SI Slovenia E 15,LV Latvia E 15,IT Italy E 14,BR Brazil M 14,AR Argentina M 12,FI Finland E 12,PL Poland E 11,HR Croatia E 11,PR Puerto_Rico M 11,IL Israel E 11,SS South_Sudan F 11,DO Dominican_Republic M 10,ME Montenegro E 10,GE Georgia E 10,NZ New_Zealand A 9,BS Bahamas M 8,CZ Czechia E 8,BA Bosnia_and_Herzegovina E 8,JP Japan A 8,NG Nigeria F 7,CN China A 7,BE Belgium E 6,UA Ukraine E 6,PH Philippines A 6,LB Lebanon A 6,IR Iran A 5,SN Senegal F 6,PT Portugal E 5,VE Venezuela M 5,MX Mexico M 5,JO Jordan A 5,AO Angola F 5,CV Cape_Verde F 4,EG Egypt F 4,EE Estonia E 4,SE Sweden E 4,CM Cameroon F 4,KR South_Korea A 4,IS Iceland E 3,GB Great_Britain E 3,NL Netherlands E 3,HU Hungary E 3,CI Ivory_Coast F 3,TN Tunisia F 3,UY Uruguay M 3,MK North_Macedonia E 2,ML Mali F 2,JM Jamaica M 2,PA Panama M 2,CO Colombia M 1,CD DR_Congo F 1,BG Bulgaria E 1,DK Denmark E 1,CH Switzerland E 1,CU Cuba M 0,AT Austria E 0,RO Romania E -1,SK Slovakia E -2,GH Ghana F -3,IE Ireland E -4,NO Norway E -5,IN India A -5';
const LAND = RAW.split(',').map(x => { const [c, n, z, s] = x.split(' '); return { c, n: n.replace(/_/g, ' '), z, s: +s }; }), BY = Object.fromEntries(LAND.map(x => [x.c, x]));
const THE = { US: 1, PH: 1, NL: 1, BS: 1, DO: 1 }, name = c => (THE[c] ? 'the ' : '') + BY[c].n;
const flag = c => String.fromCodePoint(...[...c].map(x => 0x1F1A5 + x.charCodeAt(0)));
const CUP = { E: 'EuroBasket', M: 'AmeriCup', F: 'AfroBasket', A: 'Asia Cup' };
/* which summers have a tournament: the World Cup 2027 and 2031, the Olympics 2028 and 2032, your own continent the year after */
function event(y, c) { const k = y % 4; return k === 3 ? { k: 'wc', n: 'World Cup', y } : k === 0 ? { k: 'oly', n: 'Olympics', y } : k === 1 ? { k: 'cup', n: CUP[(BY[c] || BY.US).z], y } : null; }
const now = S => CC().year(S) - 1; // the summer you are standing in
const bar = c => curve(BY[c].s, [[-5, 45], [0, 50], [6, 61], [11, 68], [15, 72], [20, 76], [24, 79], [30, 85]]); // how good you must be to make the team
/* is there a call this summer? ovr is you, today */
function invite(S) { const c = S.car, ev = c && event(now(S), S.nat); if (!ev || c.natSum === now(S) || CC().over(S) || ev.k === 'cup' && E.hash(`${S.n}${ev.y}`) % 10 < 6) return null; const o = E.meOf(S.T).ovr; return S.nat ? { ev, ok: o >= bar(S.nat), bar: Math.round(bar(S.nat)) } : { ev, ok: o >= 68, bar: 68 }; }
const FIELD = { wc: 24, oly: 12, cup: 16 }, STRAIGHT = { wc: { E: 8, M: 5, F: 3, A: 5 }, cup: { E: 15, M: 8, F: 8, A: 8 } };
function game(st, opp, me, p, str) { // one night. str is your team with you in it
  const mg0 = str - opp.s + gauss() * 10.5, use = 1 + clamp((14 - me.s) * .014, -.12, .28), m = clamp(p.nm + gauss() * 2.5, 6, 38), hot = Math.exp(gauss() * .24 - .03);
  const box = p.s36.map((x, i) => { const mu = x * m / 36 * (i ? 1.02 : use * hot * .93); return Math.max(0, Math.round(mu + gauss() * (i ? Math.sqrt(Math.max(mu, .1)) * .85 : 1.6))); });
  let mg = Math.round(mg0 + (box[0] / Math.max(4, p.s36[0] * m / 36) - 1) * 3) || (rnd() < .5 ? 1 : -1); mg = clamp(mg, -48, 58); const my = Math.round(84 + gauss() * 6 + mg / 2);
  if (box[0] > my * .6) box[0] = Math.round(my * .6); return { st, o: opp.c, my, op: my - mg, w: mg > 0, box, m: Math.round(m) };
}
/* the whole summer, decided at once. The page shows it one game at a time */
function play(S) {
  const c = S.car, me = BY[S.nat], ev = event(now(S), S.nat), P = E.meOf(S.T), lift = clamp((P.ovr - bar(S.nat)) * .36 + 2, 1.5, 14) * (1 - Math.max(0, me.s - 12) / 40);
  const p = { s36: P.s36.slice(), nm: clamp(20 + (P.ovr - bar(S.nat)) * .9, 14, 35) }, form = gauss() * 1.6, best = x => ev.k === 'oly' && x.c === 'US' ? 7 : 0, str = me.s + best(me) + form + lift; // the US sends everybody to the Olympics
  const world = LAND.filter(x => x !== me).map(x => ({ ...x, s: x.s + best(x) + gauss() * 1.8 })).sort((a, b) => b.s - a.s), zone = world.filter(x => x.z === me.z), pool = ev.k === 'cup' ? zone : world;
  const G = [], q = [], play1 = (st, opp, into = G) => { const g = game(st, opp, me, p, str); into.push(g); return g.w; };
  const ahead = (ev.k === 'oly' ? world : zone).filter(x => x.s > me.s).length, cut = ev.k === 'oly' ? 7 : STRAIGHT[ev.k][me.z], safe = ahead < cut; let inn = safe;
  if (!safe) { // the small countries have to win their way in
    const near = (ev.k === 'oly' ? world : zone).slice(cut, cut + 7), D = near.slice().sort(() => rnd() - .5), need = Math.min(2, D.length); let w = 0; for (let i = 0; i < Math.min(3, D.length) && w < need && i - w < (ev.k === 'oly' ? 1 : 2); i++) w += play1('Qualifying', D[i], q) ? 1 : 0; inn = w >= need;
  }
  const r = { y: ev.y, k: ev.k, ev: ev.n, c: S.nat, team: c.hist.length, safe, inn, q, g: G, medal: 0, out: '' };
  if (!inn) r.out = 'Did not qualify';
  else {
    const F = pool.slice(0, FIELD[ev.k] - 1), top = F.length, used = new Set(q.map(g => g.o)), draw = (a, b) => { const L = F.slice(a, Math.min(b, top)).filter(x => !used.has(x.c)), x = pick(L.length ? L : F.filter(x => !used.has(x.c))); used.add(x.c); return x; };
    let w = 0; for (const o of [draw(Math.floor(top * .55), top), draw(0, Math.ceil(top * .25)), draw(Math.floor(top * .25), Math.ceil(top * .6))]) w += play1('Group', o) ? 1 : 0;
    if (w < 2 && !(w === 1 && rnd() < (ev.k === 'oly' ? .55 : .35))) r.out = 'Out in the group';
    else if (!play1('Quarterfinal', draw(0, 8))) r.out = 'Out in the quarterfinals';
    else if (play1('Semifinal', draw(0, 5))) { const f = play1('Final', draw(0, 3)); r.medal = f ? 1 : 2; r.out = f ? 'Gold' : 'Silver'; }
    else { const b = play1('Bronze game', draw(1, 7)); r.medal = b ? 3 : 0; r.out = b ? 'Bronze' : 'Fourth place'; }
  }
  const all = q.concat(G), avg = [0, 1, 2, 3, 4].map(i => +(sum(all, g => g.box[i]) / Math.max(1, all.length)).toFixed(1)); r.gp = all.length; r.a = avg; r.w = all.filter(g => g.w).length; r.hi = Math.max(...all.map(g => g.box[0]));
  r.mvp = r.medal && r.medal < 3 && avg[0] + avg[1] * .6 + avg[2] * .8 > 27 && rnd() < (r.medal === 1 ? .85 : .3); return r;
}
const METAL = ['', 'gold', 'silver', 'bronze'], prize = r => r.medal ? `${r.k === 'oly' ? 'Olympic' : r.ev} ${METAL[r.medal]}` : '';
const WORTH = { oly: [0, 6, 3, 2], wc: [0, 6, 3, 2], cup: [0, 3, 1.5, 1] };
const points = c => sum(c.nats || [], r => WORTH[r.k][r.medal] * (r.medal ? 1 + clamp((14 - BY[r.c].s) * .05, 0, .8) : 0) + (r.mvp ? 3 : 0)); // winning with a small country is remembered longer
/* go, write it down, and pay for it: tired legs next season and one training block less */
function go(S) {
  const c = S.car, r = api.play(S), h = c.hist[c.hist.length - 1], t = prize(r); c.natSum = r.y; c.natR = r; (c.nats = c.nats || []).push({ y: r.y, k: r.k, ev: r.ev, c: r.c, out: r.out, medal: r.medal, mvp: r.mvp, gp: r.gp, w: r.w, a: r.a, hi: r.hi, inn: r.inn });
  if (t) h.add.push(t); if (r.mvp) h.add.push(`${r.k === 'oly' ? 'Olympic' : r.ev} MVP`); r.tired = r.gp > 3; if (r.tired) { c.natTired = c.year; }
  const f = (root.M ? root.M.fol(S) : 0), big = r.k === 'cup' ? .6 : 1; r.fans = Math.round((f * (.01 + [0, .09, .05, .035][r.medal]) + (r.inn ? 15000 : 4000) + [0, 220000, 110000, 70000][r.medal]) * big / 1000) * 1000; if (S.se && S.se.fol !== undefined) S.se.fol += r.fans; if (c.fol !== undefined) c.fol += r.fans; return r;
}
const tired = S => !!(S.car && S.car.natTired === S.car.year);
const totals = c => { const L = c.nats || [], gp = sum(L, r => r.gp); return { n: L.length, gp, w: sum(L, r => r.w), a: [0, 1, 2, 3, 4].map(i => gp ? sum(L, r => r.a[i] * r.gp) / gp : 0), gold: L.filter(r => r.medal === 1).length, silver: L.filter(r => r.medal === 2).length, bronze: L.filter(r => r.medal === 3).length }; };
const api = { LAND, BY, name, flag, event, now, bar, invite, play, go, prize, points, tired, totals };
if (typeof module !== 'undefined') module.exports = api; root.N = api;
})(typeof window !== 'undefined' ? window : globalThis);
