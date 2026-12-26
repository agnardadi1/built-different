/* Sponsors: who wants you, what they pay and what they ask for. Real companies, by name only. No page code in here. */
(function (root) {
'use strict';
const E = root.E || (typeof require !== 'undefined' ? require('./engine.js') : null), CC = () => root.C, M = () => root.M;
const { rnd, pick, clamp } = E, r2 = x => Math.round(x * 100) / 100;
/* [name, how big you have to be: 0 to 1 on M.draw] */
const BRANDS = {
  shoe: ['Shoes', [['Nike', .3], ['Jordan Brand', .55], ['Adidas', .25], ['New Balance', .15], ['Puma', .05], ['Under Armour', .1], ['Anta', 0], ['Li-Ning', 0], ['Converse', .1], ['Skechers', 0]]],
  drink: ['Drinks', [['Gatorade', .35], ['Powerade', .1], ['BodyArmor', .1], ['Red Bull', .3], ['Sprite', .4], ['Pepsi', .5]]],
  food: ['Food', [['McDonald\'s', .5], ['Subway', .1], ['Chipotle', .2], ['Burger King', .2], ['Taco Bell', .25], ['Wingstop', 0]]],
  tech: ['Tech and games', [['Beats', .35], ['PlayStation', .45], ['Xbox', .3], ['Google Pixel', .3], ['Samsung', .4], ['Logitech', 0]]],
  car: ['Cars', [['Kia', .1], ['Toyota', .2], ['BMW', .5], ['Mercedes-Benz', .6], ['Porsche', .7]]],
  card: ['Money and insurance', [['State Farm', .35], ['American Express', .55], ['Visa', .5], ['Chase', .4]]],
  style: ['Watches and clothes', [['Tissot', .1], ['Rolex', .75], ['Hugo Boss', .45], ['Louis Vuitton', .8], ['Levi\'s', .1]]]
};
const HOME = { IS: ['Icelandair', '66°North'] }; // the ones at home come to you early
/* what they want on top. The last one costs you something */
const TERMS = {
  safe: { x: 1, up: 'The money comes whatever happens', dn: 'No bonus' },
  games: { x: .75, b: .65, up: 'if you play 65 games', dn: 'Less if you get hurt', ok: h => h.gp >= 65 },
  star: { x: .65, b: .9, up: 'if you make the All-Star team', dn: 'Less if you don\'t', ok: h => h.add.includes('All-Star') },
  deep: { x: .65, b: .9, up: 'if you win a playoff series', dn: 'Less if you don\'t', ok: h => h.champ || h.rounds >= 1 },
  busy: { x: 1.4, up: 'They pay a lot more than the others', dn: 'Filming all fall. You start the season with 6% less energy' }
};
const book = S => { const c = S.car; c.sp = c.sp || { on: [], log: [] }; return c.sp; };
const fans = S => M().fol(S), room = S => { const n = fans(S); return n < 1e5 ? 0 : n < 1.2e6 ? 1 : n < 5e6 ? 2 : n < 2e7 ? 3 : 4; }; // deals besides the shoes
const next = S => { const n = fans(S); return [1e5, 1.2e6, 5e6, 2e7].find(x => x > n) || 0; };
const infl = S => CC().cap(S) / 165, worth = S => { const h = S.car.hist[S.car.hist.length - 1], w = x => !!h && h.add.some(y => y.startsWith(x)); return (1.5 * Math.pow(Math.max(.02, fans(S) / 1e6), .75) + ((w('MVP') ? 6 : 0) + (w('All-Star') ? 1.5 : 0) + (h && h.champ ? 2 : 0)) * M().draw(S)) * infl(S); };
const SHARE = { shoe: .5, other: .2 };
const live = S => book(S).on.filter(d => d.to >= S.car.year), shoe = S => live(S).find(d => d.k === 'shoe') || null, others = S => live(S).filter(d => d.k !== 'shoe');
function make(S, k, taken) {
  const d = M().draw(S), had = book(S).log.map(x => x[1]), home = k !== 'shoe' && HOME[S.nat], L = BRANDS[k][1].filter(b => b[1] <= d + .05 && !taken.includes(b[0])), big = L.sort((a, b) => b[1] - a[1]).slice(0, 4), b = home && rnd() < .3 && home.find(n => !taken.includes(n)) || (big.length ? pick(big)[0] : null); if (!b) return null;
  const n = CC().age(S), y = n >= 34 ? 1 : k === 'shoe' ? pick([2, 3, 4]) : pick([1, 2, 3]), t = pick(Object.keys(TERMS)), v = worth(S) * SHARE[k === 'shoe' ? 'shoe' : 'other'] * (.82 + rnd() * .4) * (had.includes(b) ? 1.08 : 1);
  return { b, k: home && home.includes(b) ? 'home' : k, y, t, pay: r2(Math.max(.02, v * TERMS[t].x)), bon: TERMS[t].b ? r2(Math.max(.02, v * TERMS[t].b)) : 0 };
}
/* what is on the table this year. Made once, so looking twice does not bring new ones */
function table(S) {
  const s = book(S), y = S.car.year; if (s.y === y && s.offers) return s.offers; const L = [], used = live(S).map(d => d.b);
  const add = k => { const o = make(S, k, used); if (o) { used.push(o.b); L.push(o); } }; if (!shoe(S)) { for (let i = 0; i < 3; i++) add('shoe'); vary(L); }
  if (others(S).length < room(S)) { const on = others(S).map(d => d.k), ks = Object.keys(BRANDS).filter(k => k !== 'shoe' && !on.includes(k)).sort(() => rnd() - .5).slice(0, 3), i = L.length; ks.forEach(add); const Q = L.slice(i); vary(Q); }
  s.y = y; s.offers = L; s.fresh = L.length ? 1 : 0; return L;
}
const vary = L => { const seen = []; for (const o of L) { if (seen.includes(o.t)) { const t = Object.keys(TERMS).find(x => !seen.includes(x)), v = o.pay / TERMS[o.t].x; o.t = t; o.pay = r2(Math.max(.02, v * TERMS[t].x)); o.bon = TERMS[t].b ? r2(Math.max(.02, v * TERMS[t].b)) : 0; } seen.push(o.t); } }; // three offers never ask for the same thing
const open = (S, o) => o.k === 'shoe' ? !shoe(S) : others(S).length < room(S) && !others(S).some(d => d.k === o.k);
const list = S => table(S).filter(o => open(S, o)), waiting = S => S.car && !CC().over(S) && !S.car.ended ? list(S).length : 0;
function sign(S, i, by) {
  const s = book(S), o = table(S)[i]; if (!o || !open(S, o)) return null; const d = { b: o.b, k: o.k, t: o.t, pay: o.pay, bon: o.bon, from: S.car.year, to: S.car.year + (by ? 1 : o.y) - 1, by: by ? 1 : 0 }; s.on = live(S).concat(d); s.offers.splice(i, 1);
  if (o.t === 'busy' && !by && S.se && S.se.en !== undefined && S.phase === 'season' && S.se.day < 82) S.se.en = Math.max(5, S.se.en - 6); return d;
}
/* nobody plays without shoes: if you never looked, your agent took the best one for a year */
function fill(S) { const L = table(S); if (shoe(S)) return null; const i = L.reduce((a, o, j) => o.k === 'shoe' && o.t !== 'busy' && (a < 0 || o.pay > L[a].pay) ? j : a, -1); return i < 0 ? null : sign(S, i, 1); }
/* the season is over: who pays what. Lines for the books, in millions */
function pay(S, h) { const s = book(S), by = fill(S), L = live(S).map(d => { const T = TERMS[d.t], hit = !!T.ok && T.ok(h), v = r2(d.pay + (hit ? d.bon : 0)); s.log.push([h.y, d.b, d.k, v]); return [d.b + (hit ? ', with the bonus' : ''), v]; }); return { L, by }; }
const drain = S => S.car ? live(S).filter(d => d.t === 'busy' && !d.by).length * 6 : 0;
/* your own shoe: when you are big enough, the shoe deal comes with your name on it */
const own = S => { const d = S.car && S.car.sp && shoe(S); return !!d && fans(S) >= 3e6 && E.meOf(S.T).ovr >= 82; };
const number = S => { const s = book(S); return s.own || 0; };
const years = S => { const o = {}; for (const [, b, k] of (S.car.sp || { log: [] }).log) if (k === 'shoe') o[b] = (o[b] || 0) + 1; return Object.entries(o).sort((a, b) => b[1] - a[1]); };
const NAME = k => k === 'home' ? 'From home' : BRANDS[k][0];
const api = { BRANDS, TERMS, NAME, table, list, waiting, sign, live, shoe, others, room, next, pay, drain, own, number, years, book, worth };
if (typeof module !== 'undefined') module.exports = api; root.SP = api;
})(typeof window !== 'undefined' ? window : globalThis);
