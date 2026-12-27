/* Built Different engine: no DOM in here, so it can be tested in Node. */
(function (root) {
'use strict';
const SK = ['sh', 'fi', 'pl', 're', 'de'];
const PARTS = [
  { k: 'ht', n: 'Height' }, { k: 'sh', n: 'Shooting' }, { k: 'fi', n: 'Finishing' }, { k: 'pl', n: 'Playmaking' },
  { k: 're', n: 'Rebounding' }, { k: 'de', n: 'Defense' }, { k: 'at', n: 'Athleticism' }, { k: 'en', n: 'Endurance' }]; // height first: the body decides what the rest is worth
const POS = ['PG', 'SG', 'SF', 'PF', 'C'];
const POSN = { PG: 'Point guard', SG: 'Shooting guard', SF: 'Small forward', PF: 'Power forward', C: 'Center' };
const EAST = ['ATL', 'BOS', 'BRK', 'CHO', 'CHI', 'CLE', 'DET', 'IND', 'MIA', 'MIL', 'NYK', 'ORL', 'PHI', 'TOR', 'WAS'];
const rnd = Math.random;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const gauss = () => { let u = 0, v = 0; while (!u) u = rnd(); while (!v) v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const pick = a => a[Math.floor(rnd() * a.length)];
const sum = (a, f) => a.reduce((s, x) => s + f(x), 0);
const curve = (x, pts) => { if (x <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const [a, b] = pts[i - 1], [c, d] = pts[i]; return b + (d - b) * (x - a) / (c - a); } return pts[pts.length - 1][1]; };

let DB = null, KEYS = [];
let WHO = null;
const ageOf = (x, y) => { const b = DB.now && DB.now[x.n]; return x.made || !b ? 19 + hash(x.n) % 4 + (x.yr || 1) - 1 : y - b; }; // how old somebody else in the league is. Real birthdays for real players
const rookAge = n => { if (!WHO) { WHO = {}; DB.people.forEach((p, i) => { const a = DB.ages && DB.ages[i]; if (a) WHO[p[0]] = a[0]; }); } return clamp(WHO[n] || 21, 19, 25); };
function init(db) {
  DB = db; WHO = null; KEYS = Object.keys(db.pools);
}
/* pool rows: [person, season, pos, pts,reb,ast,stl,blk, 3p%,3pa,2p%, sh,fi,pl,re,de, how he finished, how much of an athlete he was] */
function card(row) {
  const [n, ht, en] = DB.people[row[0]];
  return { id: row[0], n, y: row[1], pos: row[2], s: row.slice(3, 8), p3: row[8], a3: row[9], p2: row[10], v: { sh: row[11], fi: row[12], pl: row[13], re: row[14], de: row[15], at: row[17] || 62, ht, en }, st: row[16] || 0, r: debut(row) };
}
/* the same player as a rookie: his own first season, or the usual distance when nobody measured it */
const EDGE = [55, 65, 75, 85, 92, 101], GAP = [[1, 4, 8, 13, 17, 15], [0, 0, 4, 8, 10, 10], [1, 4, 5, 6, 8, 10], [0, 0, 1, 4, 9, 12], [0, 2, 5, 8, 13, 19]]; // from tools/build_data.py. Kept here too, so older data still works
function debut(row) {
  const f = DB.people[row[0]][3], o = {}; SK.forEach((k, i) => { const v = row[11 + i]; o[k] = Math.max(30, Math.min(v, f ? f[i] : v - (DB.gap || GAP)[i][EDGE.findIndex(e => v < e)])); }); return o;
}
/* Athleticism is not a sixth skill. Nobody wrote it down properly, so it is only ever shown in words, and it changes what the rest is worth:
   how big you play, how you hold up on heavy minutes, how you test, and how much there is to lose when the legs go. No athleticism at all: a run from before it existed */
const LEGS = [[92, 'Freak'], [82, 'Explosive'], [71, 'Athletic'], [57, 'Average'], [46, 'Grounded'], [0, 'Below the rim']];
const legs = a => a === undefined ? 0 : clamp((a - 69) / 27, -1, 1), SPRING = { fi: [1.6, 1.6], re: [1.2, 1.4], de: [2, 2.6] };
const spring = (a, k) => { const u = legs(a), q = SPRING[k]; return q && u ? Math.round(u * q[u > 0 ? 0 : 1]) : 0; };
/* what a set of parts is worth on day one. Parts without r are finished products */
const startOf = parts => { const v = {}, a = parts.at && parts.at.val; for (const { k } of PARTS) if (parts[k]) v[k] = (parts[k].r === undefined ? parts[k].val : parts[k].r) + spring(a, k); if (!parts.ht.f) v.old = 1; if (parts.ht.f === 2) v.z = 1; v.st = parts.fi.st || 0; return v; }, peakOf = parts => { const v = {}, a = parts.at && parts.at.val; for (const { k } of PARTS) if (parts[k]) v[k] = parts[k].val + spring(a, k); if (!parts.ht.f) v.old = 1; if (parts.ht.f === 2) v.z = 1; v.st = parts.fi.st || 0; return v; };
function pool(key) { const p = DB.pools[key]; return { key, team: p.n, abbr: p.t, y: p.y, dec: +key.split('|')[1], players: p.p.map(card) }; }
const mix = (a, b) => { let h = (a ^ Math.imul(b + 1, 0x9E3779B1)) >>> 0; h = Math.imul(h ^ h >>> 16, 0x85ebca6b) >>> 0; h = Math.imul(h ^ h >>> 13, 0xc2b2ae35) >>> 0; return (h ^ h >>> 16) >>> 0; };
// with a seed, the same seed always gives the same row of teams, whatever you pick on the way
function spin(avoid, seed) { let k, i = 0; do k = seed === undefined ? pick(KEYS) : KEYS[mix(seed + i++ * 7919, avoid.length) % KEYS.length]; while (avoid && avoid.includes(k)); return k; }

/* ---------- budget mode ---------- */
const BUDGET = 100, RESPIN = 3;
const PRICES = [[54, 1], [60, 2.4], [65, 4], [72, 7], [80, 12], [85, 17], [90, 24], [95, 32], [99, 40]];
// height and endurance cost the same for everyone, so the price never gives them away
const price = (k, v) => k === 'ht' || k === 'en' ? 5 : k === 'at' ? Math.max(1, Math.round(curve(v, PRICES) * .35)) : Math.round(curve(v, PRICES));
let FLOOR = null; // the most the cheapest part of each kind can cost, whatever you spin
function floors() {
  if (FLOOR) return FLOOR; FLOOR = { ht: 5, en: 5 };
  SK.forEach((k, i) => { FLOOR[k] = Math.max(...KEYS.map(q => Math.min(...DB.pools[q].p.map(r => price(k, r[11 + i]))))); }); FLOOR.at = Math.max(...KEYS.map(q => Math.min(...DB.pools[q].p.map(r => price('at', r[17] || 62)))));
  return FLOOR;
}
const reserve = open => sum(open, k => floors()[k]);
// what you may spend on part k now and still be sure to fill every other slot
const maxSpend = (money, open, k) => money - reserve(open.filter(x => x !== k));

/* ---------- turning eight parts into a player ---------- */
const posOf = ht => ht <= 75 ? 'PG' : ht <= 77 ? 'SG' : ht <= 80 ? 'SF' : ht <= 82 ? 'PF' : 'C';
/* What a body does to every skill, in points, by inches. Nothing is free: what a giant gains inside he pays for with the ball in his hands */
const FIT = {
  sh: [[66, 3], [73, 3], [76, 1], [78, 0], [81, -1], [84, -5], [87, -12], [91, -19]],
  fi: [[66, -7], [69, -5], [73, -2], [76, -1], [78, 0], [81, 1], [84, 4], [87, 6], [91, 8]],
  pl: [[66, 8], [69, 7], [73, 5], [76, 2], [78, 0], [81, -3], [84, -6], [87, -11], [91, -16]],
  re: [[66, -9], [69, -8], [73, -5], [76, -2], [78, 0], [81, 3], [84, 7], [87, 11], [91, 14]],
  de: [[66, -7], [69, -5], [73, -2], [76, -1], [78, 0], [81, 1], [84, 4], [87, 8], [91, 10]]
};
const FREAK = [[67, 2.2], [70, 1.3], [73, .4], [76, .2], [79, 0], [81, -.4], [83, 0], [85, .7], [87, 1.7], [91, 3.4]]; // too quick or too long to have an answer for
/* The number you see. Inside the game an 83 is one of the ten best in the league, and everybody who has played 2K reads that as a decent starter.
   So overalls are shown on that scale. Nothing is played or decided with it */
const oz = o => Math.round(curve(o, [[40, 52], [55, 64], [62, 70], [68, 74.6], [71, 77.4], [74, 80], [76, 82.4], [78, 84.6], [80, 87], [83, 90], [86, 92.4], [91, 95], [95, 97.4], [99, 99]]));
const shift = (k, ht) => FIT[k] ? Math.round(curve(ht, FIT[k])) : 0, fit = (k, x, ht) => FIT[k] && ht ? clamp(x + shift(k, ht), 25, 99) : x;
/* A skill was earned in a body. Valančiūnas rebounds like that at 6'11", so on a 6'9" body it is worth a little less, and Curry's jumper on a giant a lot less.
   Growing into a better body for it helps, but not all the way: a small body does not make a big man's jumper any prettier */
const UP = { sh: .35, pl: .35, fi: .7, re: .75, de: .7 };
/* Three ways to finish, and none is simply better. 0 is a run from before there were styles, and it plays the way it always did.
   Dunker: the crowd loves him and the dunk contest is his, but it goes when the legs go. Crafty: hardly cares about size and ages best.
   Power: a big body counts for more, a small one for less, and he lives on the free throw line, which hurts */
const STYLE = ['', 'Dunker', 'Crafty', 'Power'], SIZE = [[1, 1], [1, 1], [.6, .4], [1.45, 1.25]]; // what growing and shrinking is multiplied by
const gapOf = (k, ht, from, st) => { if (!FIT[k]) return 0; const d = curve(ht, FIT[k]) - curve(from, FIT[k]), m = k === 'fi' ? SIZE[st || 0][d > 0 ? 0 : 1] : 1; return Math.round((d > 0 ? d * UP[k] : d) * m); }, move = (k, x, ht, from, st) => FIT[k] ? clamp(x + gapOf(k, ht, from, st), 25, 99) : x;
const BODY = FREAK.map(([a, b]) => [a, b + (a > 86 ? .7 : 1.3)]); // skills lose a little on the way over, so a finished player gets a little back
const LINE = [[73, 1], [78, 1.03], [82, 1.07], [86, 1.1]]; // points a power player adds from the line: the bigger he is, the harder it is to stop him cleanly
function build(v) { // v.z: the skills are already moved over to this body
  const h = clamp(v.ht, 66, 90) - 78.5;
  const e = {
    sh: v.sh,
    fi: v.fi + h * .55,
    pl: v.pl - h * .55,
    re: v.re + h * 1.0,
    de: v.de + h * .6
  };
  for (const k of SK) e[k] = v.z ? clamp(v[k], 25, 99) : v.old ? clamp(e[k], 25, 99) : fit(k, v[k], v.ht); // old: a run from before height came first keeps its old numbers
  // Elite skills are worth more than the same points spread around.
  const w = { sh: .23, fi: .24, pl: .2, re: .13, de: .2 };
  const avg = sum(SK, k => w[k] * e[k]);
  const peak = SK.map(k => e[k]).sort((a, b) => b - a);
  const mix = avg * .78 + (peak[0] + peak[1]) / 2 * .22 + (v.old ? 0 : curve(v.ht, v.z ? BODY : FREAK));
  const ovr = Math.round(clamp(curve(mix, [[45, 44], [60, 57], [68, 64], [74, 68], [79, 71], [83, 74.5], [86, 78], [89, 82], [91.5, 86.5], [93.5, 91], [95, 95], [97, 99]]), 42, 99));
  const imp = (ovr - 71.5) / 2.45 + Math.max(0, ovr - 84) * .18;                       // total impact per 100 possessions
  const offLean = (e.sh * .37 + e.fi * .33 + e.pl * .3) - (e.de * .7 + e.re * .3);
  const d = clamp(imp * .26 - offLean * .085, -3.5, 5.5);
  const o = imp - d;
  const best = Math.max(e.sh, e.fi), oth = Math.min(e.sh, e.fi);
  const sc = best * .58 + oth * .3 + e.pl * .12;
  const tall = clamp((v.ht - 78) / 8, -1, 1);
  const s36 = [
    curve(sc, [[45, 8], [60, 12], [70, 15.5], [80, 19], [88, 23.5], [94, 29], [98, 33.5]]),
    curve(e.re, [[25, 2.4], [50, 3.6], [62, 5], [75, 6.8], [88, 9.4], [95, 12.2], [99, 15]]),
    curve(e.pl, [[25, 1], [55, 2], [66, 3.4], [78, 5], [88, 7.6], [95, 10.4], [99, 13]]),
    curve(e.de, [[40, .7], [65, 1], [85, 1.5], [99, 2.3]]) * (1 - tall * .28),
    curve(e.de, [[40, .2], [65, .45], [85, .85], [99, 1.7]]) * (1 + tall * .95)
  ];
  if (v.st === 3) s36[0] *= curve(v.ht, LINE);
  const usg = clamp(12 + (s36[0] - 8) * .8, 11, 34);
  return { e, ovr, o, d, s36, usg, pos: posOf(v.ht), ht: v.ht, en: v.en, st: v.st || 0, at: v.at };
}
const htStr = i => `${Math.floor(i / 12)}'${i % 12}"`;
const cm = i => Math.round(i * 2.54);

/* ---------- the rest of the class: built with the same eight spins ---------- */
const FIRST = 'Malik,Jordan,Tariq,Devon,Isaiah,Marcus,Elijah,Andre,Cole,Trey,Jaden,Micah,Quincy,Darnell,Xavier,Roman,Theo,Kofi,Luka,Mateo,Nikola,Emil,Oskar,Bilal,Amadou,Sekou,Ousmane,Hugo,Leo,Felix,Terrence,Caleb,Dorian,Rashad,Khalil,Omar,Zion,Kendrick,Silas,Jalen,Brice,Dante,Grant,Owen,Wesley,Tobias,Ivan,Milos,Kaito,Mamadou,Aron,Birkir,Cassius,Deshawn,Ezra,Finn,Gideon,Hakim,Idris,Jericho,Kian,Lamar,Maceo,Nico,Otis,Percy,Remy,Solomon,Tyrell,Ulysses,Vince,Winston,Zane,Booker,Cyrus,Duke,Ellis,Maverick,Rocco,Sterling'.split(',');
const LAST = 'Whitlock,Okafor,Bancroft,Delacroix,Pruitt,Vance,Mbaye,Holloway,Stanković,Rowe,Castellano,Abara,Kincaid,Lindqvist,Merritt,Okonkwo,Sinclair,Tate,Underhill,Varga,Wilder,Yates,Zeller,Ashby,Beaumont,Crowder,Diallo,Ellison,Fontaine,Gaines,Hargrove,Ibarra,Jennings,Keita,Lockhart,Marchetti,Nwosu,Osei,Pemberton,Quarles,Rutledge,Sorrell,Traoré,Upshaw,Valentine,Winslow,Drummer,Bell,Cross,Petrov,Archer,Blackwood,Calloway,Dempsey,Everhart,Frost,Goldwyn,Hawthorne,Jónsson,Kingsley,Langston,Mercer,Northcutt,Overton,Prince,Ransom,Steele,Thorne,Voss,Wolfe,Knight,Baptiste,Sharp,Storm,Bright,Castle,Fields,Rivers,Banks,Stone'.split(',');
let REAL = null; // never hand out the name of somebody in the database
function madeUp(max) {
  if (!REAL) { REAL = new Set(DB.people.map(p => p[0])); for (const t in DB.teams) DB.teams[t].r.forEach(x => REAL.add(x[0])); }
  let n; do n = pick(FIRST) + ' ' + pick(LAST); while (REAL.has(n) || (max && n.length > max)); return n;
}
function rookie(used, budget, top, raw) { // top: 0 to 1, a prospect who picked like he had studied for it. raw: he starts where his parts started
  let n; do n = madeUp(); while (used.has(n)); used.add(n);
  const savvy = Math.pow(rnd(), 2.6);                    // most of the class spins blind, a few know ball
  const left = PARTS.map(p => p.k), v = {}, r0 = {}, from = {}, seen = []; let money = BUDGET;
  const thrift = budget ? .3 + savvy * .5 + rnd() * .35 : 0;   // how much a price tag bothers him
  while (left.length) {
    const key = top ? spin(seen) : spin(); seen.push(key); const ps = pool(key).players;
    let best = null;
    const looks = top ? 14 + Math.floor(top * 60) : 1 + Math.floor(savvy * 7);
    for (let i = 0; i < looks; i++) {
      const c = pick(ps), k = v.ht ? pick(left) : 'ht';
      const val = k === 'ht' ? 60 + rnd() * 20 : k === 'en' ? 58 + rnd() * 20 : k === 'at' ? 56 + rnd() * 12 + (c.v.at - 62) * .35 : move(k, c.v[k], v.ht, c.v.ht, c.st);
      const cost = budget ? price(k, c.v[k]) : 0; if (budget && cost > maxSpend(money, left, k)) continue;
      const worth = val - cost * thrift; if (!best || worth > best.worth) best = { c, k, worth, cost };
    }
    if (!best) { const k = v.ht ? left[0] : 'ht', c = ps.slice().sort((a, b) => price(k, a.v[k]) - price(k, b.v[k]))[0]; best = { c, k, cost: price(k, c.v[k]) }; }
    money -= best.cost;
    const on = x => SK.includes(best.k) ? move(best.k, x, v.ht, best.c.v.ht, best.c.st) : x; if (best.k === 'fi') v.st = r0.st = best.c.st; v[best.k] = on(best.c.v[best.k]); r0[best.k] = SK.includes(best.k) ? on(best.c.r[best.k]) : v[best.k]; from[best.k] = best.c.n; left.splice(left.indexOf(best.k), 1);
  }
  v.z = r0.z = 1; for (const k in SPRING) { v[k] += spring(v.at, k); r0[k] += spring(v.at, k); } const b = build(raw ? r0 : v); return { n, v: raw ? r0 : v, pot: raw ? v : undefined, from, b, pos: b.pos };
}

/* ---------- league ---------- */
/* team player: {n,pos,ht,ovr,o,d,m,s36,usg,rk,me} */
function league() {
  const T = {};
  for (const t in DB.teams) {
    const r = DB.teams[t].r.map(x => ({ n: x[0], pos: x[1], ht: x[2], ovr: x[3], o: x[4], d: x[5], bm: x[6], s36: x.slice(7, 12), usg: x[12] }));
    T[t] = { t, n: DB.teams[t].n, conf: EAST.includes(t) ? 'East' : 'West', r, w: 0, l: 0 };
  }
  for (const t in T) rotate(T[t]);
  return T;
}
const NB = { PG: ['SG'], SG: ['PG', 'SF'], SF: ['SG', 'PF'], PF: ['SF', 'C'], C: ['PF'] };
function vsDepth(p, r) {
  const others = r.filter(x => x !== p && !x.out);
  const at = pos => { const c = others.filter(x => x.pos === pos).sort((a, b) => b.ovr - a.ovr); return c[0] ? c[0].ovr : 62; };
  let best = { pos: p.pos, d: p.ovr - at(p.pos) };
  for (const q of NB[p.pos]) { const d = p.ovr - at(q) - 3; if (d > best.d) best = { pos: q, d }; }
  const rival = others.filter(x => x.pos === best.pos).sort((a, b) => b.ovr - a.ovr)[0];
  return { ...best, rival: rival ? rival.n : null, rovr: rival ? rival.ovr : 0 };
}
function earned(p, r) {
  const { d } = vsDepth(p, r);
  const top = 5 + 30.5 / (1 + Math.exp(-(d + 1.2) / 3.6));
  // nobody plays a weak rookie just because the depth chart is thin
  const cap = curve(p.ovr, [[55, 8], [62, 15], [67, 23], [72, 31], [78, 35], [85, 36.5]]);
  // a good player behind a star is the sixth man, not a spectator: among the best on the team, you get a real role
  const spot = r.filter(x => x !== p && !x.out && x.ovr > p.ovr).length, role = [30, 28, 26, 25, 23, 20.5, 17, 13][spot] || 0;
  return Math.min(Math.max(top, role), cap);
}
function rotate(tm) {
  const r = tm.r.filter(x => !x.out);
  tm.r.forEach(x => { if (x.out) x.m = 0; });
  const rk = r.filter(x => x.rk).sort((a, b) => b.ovr - a.ovr);
  const vets = r.filter(x => !x.rk);
  let used = 0;
  rk.forEach(x => { x.m = clamp(earned(x, r) + (x.bonus || 0), 1, 38); used += x.m; });
  const wt = x => { let w = Math.pow(Math.max(x.bm, 3), 1.25); for (const q of rk) if (q.pos === x.pos) w *= 1 - .45 * clamp(q.m / 36, 0, 1) * (x.ovr < q.ovr + 2 ? 1 : .4); return w; };
  vets.sort((a, b) => b.bm - a.bm);
  const on = vets.slice(0, Math.max(6, 10 - rk.filter(x => x.m > 10).length)); vets.forEach(x => x.m = 0);
  let left = 240 - used, open = on.slice();
  for (let g = 0; g < 8 && left > .5 && open.length; g++) {
    const W = sum(open, wt); let given = 0;
    open.forEach(x => { const add = Math.min(left * wt(x) / W, 37 - x.m); x.m += add; given += add; });
    left -= given; open = open.filter(x => x.m < 36.9);
  }
  // one ball: heavy scorers together get diminishing returns
  const O = sum(tm.r, x => x.o * x.m / 48), D = sum(tm.r, x => x.d * x.m / 48), U = sum(tm.r, x => x.usg * x.m / 48);
  tm.crowd = Math.max(0, U - 104);
  tm.net = 14 * (tm.k || 1) * Math.tanh((O + D + (tm.chem || 0)) / 13) - tm.crowd * .07;
  return tm;
}
const ranked = T => Object.values(T).sort((a, b) => b.net - a.net);

/* ---------- draft night ---------- */
/* sixty others. A handful in every class really know ball, and some classes are loaded */
function klass(used, budget, raw) {
  const deep = Math.floor((4 + rnd() * 5) * (budget ? .6 : 1)), good = .6 + rnd() * .5; return Array.from({ length: 60 }, (_, i) => rookie(used, budget, i < deep ? Math.max(.02, good * rnd()) : 0, raw));
}
/* what scouts think they see: mostly today, partly what he could become, and they are often wrong */
const scout = c => (c.pot ? c.b.ovr * .6 + build(c.pot).ovr * .4 : c.b.ovr) + gauss() * 2.6;
function draftClass(me, budget, raw) { // me: { n, v, b, pot }. raw: everybody starts as a real rookie
  const c = klass(new Set([me.n]), budget, raw); c.push({ n: me.n, v: me.v, b: me.b, pot: me.pot, pos: me.b.pos, me: true }); c.forEach(x => { x.look = scout(x); }); return c;
}
function runDraft(T, cls, worst) {
  const st = worst || ranked(T).reverse(); const lot = st.slice(0, 14);
  // lottery: bad teams get better odds, never a guarantee
  const W = [140, 140, 140, 125, 105, 90, 75, 60, 45, 30, 20, 15, 10, 5]; const first = []; const ix = lot.map((_, i) => i);
  while (first.length < 4) { let x = rnd() * sum(ix, i => W[i]); for (const i of ix) { x -= W[i]; if (x <= 0) { first.push(i); break; } } ix.splice(ix.indexOf(first[first.length - 1]), 1); }
  const order1 = [...first.map(i => lot[i]), ...ix.map(i => lot[i]), ...st.slice(14)];
  const order = [...order1, ...st]; const left = cls.slice(), out = [];
  order.forEach((tm, i) => {
    const score = c => {
      const at = tm.r.filter(x => x.pos === c.pos).sort((a, b) => b.ovr - a.ovr);
      const need = clamp((77 - (at[0] ? at[0].ovr : 62)) * .22, -2.2, 3) + clamp((3 - at.length) * .5, -.6, 1);
      return c.look + need + gauss() * .5;
    };
    let best = null; for (const c of left) { const s = score(c); if (!best || s > best.s) best = { c, s }; }
    left.splice(left.indexOf(best.c), 1);
    out.push({ no: i + 1, t: tm.t, c: best.c });
  });
  return { picks: out, undrafted: left[0] };
}
function asPlayer(c) { const b = c.b; return { n: c.n, pos: c.pos, ht: b.ht, ovr: b.ovr, o: b.o, d: b.d, bm: 0, s36: b.s36, usg: b.usg, st: b.st, at: b.at, rk: true, me: !!c.me, en: b.en, ...(c.pot && !c.me ? { pot: build(c.pot).ovr, p36: build(c.pot).s36.map(x => +x.toFixed(2)) } : {}) }; }
function join(T, d) {
  for (const p of d.picks) if (p.no <= 38 || p.c.me) T[p.t].r.push(asPlayer(p.c));
  if (d.undrafted.me) { // nobody called: sign where the depth chart is thinnest
    const pl = asPlayer(d.undrafted); const tm = Object.values(T).sort((a, b) => vsDepth(pl, b.r).d - vsDepth(pl, a.r).d)[0]; tm.r.push(pl);
  }
  for (const t in T) rotate(T[t]);
}
const myTeam = T => { for (const t in T) if (T[t].r.some(x => x.me)) return T[t]; };
const meOf = T => myTeam(T).r.find(x => x.me);

/* ---------- season ---------- */
function newSeason(T) {
  const ts = Object.keys(T); const g = [];
  const a = ts.slice().sort(() => rnd() - .5), n = 30;
  const hc = {};
  for (let d = 0; d < 82; d++) {
    const k = d % 29, rest = a.slice(1), rot = [a[0], ...rest.slice(k), ...rest.slice(0, k)], day = [];
    for (let i = 0; i < 15; i++) { let h = rot[i], w = rot[29 - i]; if (rnd() < .5) [h, w] = [w, h]; if ((hc[h] || 0) > (hc[w] || 0)) [h, w] = [w, h]; hc[h] = (hc[h] || 0) + 1; day.push([h, w]); }
    g.push(day);
  }
  return { day: 0, g, log: [], tot: [0, 0, 0, 0, 0], min: 0, gp: 0, gp20: 0, out: 0, news: [], teams: [myTeam(T).t], trust: 0, fans: 0, inj: null, rest: 0, fine: 0, prom: [], kept: [], texts: [], calls: [] };
}
const margin = (a, b, hca) => (a.net - b.net) + hca + gauss() * 12.3;
function boxLine(p, m, tm) {
  const hot = Math.exp(gauss() * .23 - .026), sh = [1, .97, .97, 1, 1];
  const crowd = 1 - clamp(tm.crowd * .006, 0, .16);
  const out = p.s36.map((x, i) => {
    let mu = x * m / 36 * sh[i] * (i === 0 ? hot * crowd : 1);
    const v = i === 0 ? mu + gauss() * 1.6 * Math.min(1, m / 12) : mu + gauss() * Math.sqrt(Math.max(mu, .1)) * (i < 3 ? .85 : .95);
    return Math.max(0, Math.round(v));
  });
  return out;
}
/* durability: long careers come from bodies that hold up */
const durable = en => clamp((en - 3) / 15, 0, 1);
/* Injuries. One roll a night, and the same roll says why it happened: if you would have been fine without the thing you chose, that thing is the reason */
const REST = .45, PUSH = .85, HIT = 1.12; // HIT: what living on contact costs a power player
function hurt(S, p, d, dur) {
  const base = (.021 - .0155 * dur) * (p.m / 30) * (1 - .15 * (S.care || 0)) * (S.safe || 1) * (p.st === 3 ? HIT : 1) * (1 - .2 * legs(p.at)), nat = S.heavy ? 1.35 : 1, push = 1 + PUSH * Math.min(2, S.push || 0), ease = S.rest ? REST : 1, u = rnd(), now = base * nat * push * ease;
  if (u >= now) { if (S.rest && u < base * nat * push) { S.saved = (S.saved || 0) + 1; credit(S, S.restI, 1.6); } return; }
  const k = S.push && u >= base * nat * ease ? 'push' : S.heavy && u >= base * ease ? 'nat' : !S.rest && p.m >= 32 && u >= base * REST ? 'load' : 'luck'; let n = 2 + Math.floor(-Math.log(rnd()) * (9 - 5 * dur));
  if (k === 'push') { n = Math.round(n * 1.4) + 1; if (rnd() < .25) n = Math.max(n, 18 + Math.floor(rnd() * 20)); credit(S, S.pushI, -n * .3); } // a knock you play on can turn into something real
  S.out = Math.min(n, 50); S.inj = n >= 18 ? pick(['Torn calf muscle', 'Stress fracture', 'Bad high ankle sprain', 'Knee surgery']) : pick(['Ankle sprain', 'Hamstring strain', 'Knee soreness', 'Bruised hip', 'Back spasms', 'Calf strain']);
  const f = S.pushI !== undefined && S.felt[S.pushI], why = k === 'push' ? `You kept playing when your body said no${f ? ` (${f.b})` : ''}` : k === 'nat' ? 'You never really rested after the national team' : k === 'load' ? `${Math.round(p.m)} minutes a night and no rest days` : pick(['Bad luck. You landed on somebody\'s foot', 'Bad luck. Nobody did anything wrong', 'Bad luck, on a play that happens every night']);
  (S.hurt = S.hurt || []).push({ d, inj: S.inj, n: S.out, k, why }); S.news.push({ d, k: 'inj', t: `${S.inj}. Out ${S.out} game${S.out > 1 ? 's' : ''}. ${why}.` });
}
const credit = (S, i, v) => { if (i !== undefined && S.felt && S.felt[i]) { S.felt[i].v += v; S.felt[i][v > 0 ? 'up' : 'dn'] = (S.felt[i][v > 0 ? 'up' : 'dn'] || 0) + 1; } };
const pushOn = S => { S.push = Math.min(2, (S.push || 0) + 1); S.rest = 0; S.pushI = (S.felt || []).length; }, restOn = S => { S.rest = 1; S.push = 0; S.restI = (S.felt || []).length; };
function simDay(T, S) {
  const mt = myTeam(T), p = mt.r.find(x => x.me); const d = S.day; let mine = null;
  for (const [h, a] of S.g[d]) {
    const H = T[h], A = T[a]; const isMe = H === mt || A === mt;
    let mg;
    if (isMe) {
      const home = H === mt, opp = home ? A : H;
      const dur = durable(p.en);
      const Q = S.v5 ? root.MO.before(T, S, p) : null; if (!Q && !S.out) {
        hurt(S, p, d, dur);
      }
      let sit = false, why = '';
      if (Q) { sit = !!Q.sit; why = Q.why || ''; }
      else if (S.out > 0) { sit = true; why = S.inj; S.out--; }
      else if (S.rest && d % 9 === 4) { sit = true; why = 'Rest'; }
      else if (S.shut && d > S.shut) { sit = true; why = 'Shut down'; }
      let use = mt.net;
      if (sit) use -= Math.max(-3, (p.o + p.d + 2) * p.m / 48);
      const tired = Q ? Q.drag || 0 : !sit && p.m > 30 ? (p.m - 30) * .05 * (1 - .7 * legs(p.at)) * (1 - dur) * (d / 82) * 2 : 0;
      let box = null, m = 0;
      if (!sit) {
        m = clamp(p.m + gauss() * 2.6, S.cut ? 20.2 : 1, 44); box = boxLine(p, m * (Q ? Q.f : 1 - tired * .03), mt);
        use += (box[0] / Math.max(1, p.s36[0] * p.m / 36) - 1) * 2.2 * p.m / 36 - tired;
      }
      mg = (use - opp.net) + (home ? 2.2 : -2.2) + gauss() * 12.3;
      mg = Math.round(mg) || (rnd() < .5 ? 1 : -1); if (S.force && S.force.d === d && S.force.mg) mg = S.force.mg; // the last night of the year can already be decided
      const base = 114 + gauss() * 9; let my = Math.round(base + mg / 2), op = my - mg;
      if (box && box[0] > my * .72) box[0] = Math.round(my * .72);
      mine = { d, o: opp.t, home, w: mg > 0, my, op, box, m: Math.round(m), sit: why, t: mt.t };
      if (box) { S.gp++; if (m >= 20) S.gp20++; S.min += m; box.forEach((x, i) => S.tot[i] += x); }
      if (Q && root.MO.tight(T, S, p, mine, mt)) mg = -1;
      S.log.push(mine);
      if (!home) mg = -mg;
    } else mg = margin(H, A, 2.2);
    if (mg > 0) { H.w++; A.l++; } else { A.w++; H.l++; }
  }
  S.day++; if (S.v5) root.MO.after(T, S, p, mine); if (S.day === 82 && S.cut) { p.bonus = (p.bonus || 0) + S.cut; S.cut = 0; rotate(mt); } if (S.day === 82 && S.fresh === .5) { p.bonus = (p.bonus || 0) + 4; rotate(mt); } return mine;
}
const avg = S => S.tot.map(x => S.gp ? x / S.gp : 0);
const standings = (T, conf) => Object.values(T).filter(t => !conf || t.conf === conf).sort((a, b) => b.w - a.w || b.net - a.net);
const seedOf = (T, t) => standings(T, T[t].conf).indexOf(T[t]) + 1;

/* ---------- agent calls ---------- */
/* Each call: who is on the line, what they say, three answers. run() applies the effect and returns the result text. */
const STOPS = [12, 28, 42, 54, 70], PHASE = [0, 0, 1, 1, 2];     // when the phone rings, and which part of the season that is
function storyCall(T, S, slot) {
  const mt = myTeam(T), p = meOf(T), dep = vsDepth(p, mt.r), a = avg(S);
  const last = n => n ? n.split(' ').slice(1).join(' ') || n : 'the starter';
  const seed = seedOf(T, mt.t), pct = mt.w / Math.max(1, mt.w + mt.l);
  const star = p.m >= 30 && p.ovr >= 80;
  if (slot === 0) {
    if (p.m < 27) return {
      id: 'minutes', from: 'agent', title: 'About your minutes',
      lines: [`${dep.rival && dep.d < 0 ? `You're behind somebody, and the coach isn't hiding it.|${Math.round(p.m)} minutes a night, behind ${last(dep.rival)}` : `The coach is bringing you along slowly.|${Math.round(p.m)} minutes a night`}`, `I can call the front office, or you can handle it yourself. How do you want to play this?`],
      opts: [['coach', 'Talk to the coach', 'You go in, not me'], ['gm', 'Call the GM', 'Faster, but coaches hate it'], ['quiet', 'Stay quiet and work', 'Let your play say it']]
    };
    if (star && p.m >= 32) return {
      id: 'load', from: 'agent', title: 'The medical staff called',
      lines: [`They want to sit you on some back-to-backs. ${S.old ? `You're playing heavy minutes, and somebody noticed.` : `You're playing a lot for a rookie.`}|${Math.round(p.m)} minutes a night`, `Careful though. You need 65 games to be eligible for MVP and All-NBA.`],
      opts: [['rest', 'Take the rest days', 'Safer body, fewer games'], ['play', 'Play every game', 'You feel fine. For now.'], ['some', 'Cut my minutes a little', 'Play them all, just less']]
    };
    return {
      id: 'role', from: 'agent', title: 'They want to change your role',
      lines: [`Coach wants to know what you'd rather be. More shots for you, or more of the dirty work.`, `He'll go with what you say.`],
      opts: [['shots', 'Give me the ball', 'More points, more eyes on you'], ['glue', 'I\'ll do the dirty work', 'The team gets better'], ['whatever', 'Whatever wins', 'Leave it to the coach']]
    };
  }
  if (slot === 1) {
    const r = ranked(T); const con = r.slice(0, 7).filter(x => x !== mt); const suit = con.sort((x, y) => vsDepth(p, y.r).d - vsDepth(p, x.r).d)[0];
    const contender = r.indexOf(mt) < 6;
    if (contender && p.ovr < 76 && rnd() < .45) { // no choice: you are the salary that makes it work
      const to = pick(r.slice(16)); return { id: 'dealt', from: 'agent', title: 'Sit down for a second', to: to.t, lines: [`You've been traded.|To the ${to.n}`, `They needed your spot to get a veteran for the playoff run. It's not about you. It just never feels that way.`], opts: [['go', 'Pack a bag', 'You report tomorrow'], ['thanks', 'Thank the fans first', 'Leave it on good terms'], ['bitter', 'Let them regret it', 'Say it to a reporter']] };
    }
    if (!contender) return {
      id: 'deadline', from: 'agent', title: 'Deadline call', to: suit.t,
      lines: [`A contender asked about you. They think they can win it all.|${suit.n}, ${suit.w}–${suit.l}`, `${S.old ? `You're under contract` : `You're on a rookie deal`}, so the team decides, not us. ${p.ovr >= 82 ? `And they won't give up a player like you without a fight.` : `But I can lean on them.`}`],
      opts: [['stay', 'I\'m staying here', 'Build something'], ['push', 'Push for it quietly', 'Private. It might not work.'], ['public', 'Go public', 'More pressure, and a fine']]
    };
    return {
      id: 'reporter', from: 'agent', title: 'A reporter has a story',
      lines: [`Somebody in your locker room says you and a teammate aren't talking. It runs tonight.`, `Last thing this team needs is noise.|${mt.w}–${mt.l}`],
      opts: [['deny', 'Deny it on record', 'Kill the story'], ['talk', 'Sort it out with him', 'Face to face, no press'], ['nocom', 'No comment', 'It might blow over']]
    };
  }
  if (seed > 11 && pct < .4 && !S.out && p.m >= 18) return {
    id: 'tank', from: 'agent', title: 'They want to shut you down',
    lines: [`The front office wants a high pick, and you're winning them games they'd rather lose.|${mt.w}–${mt.l}`, `They'll call it a sore knee. Your knee is fine.`],
    opts: [['sit', 'Go along with it', 'Healthy, and done for the year'], ['fight', 'Refuse to sit', 'You were drafted to play'], ['less', 'Meet in the middle', 'Play, but fewer minutes']]
  };
  return {
    id: 'knock', from: 'agent', title: 'That knock you\'re carrying',
    lines: [`The trainers want you to skip two weeks and be fresh for April.`, `${seed <= 6 ? `The seed looks safe.` : `Every game matters from here.`} Your body, your call.|${NTH(seed)} in the ${mt.conf}`],
    opts: [['skip', 'Take the two weeks', 'Fresh legs in the playoffs'], ['through', 'Play through it', 'Every game, some risk'], ['manage', 'Play, but manage it', 'Fewer minutes until April']]
  };
}
const SHORT = n => /Trail Blazers$/.test(n) ? 'Trail Blazers' : n.split(' ').pop();
const NTH = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
function situation(T, S, who) { // everything a call may ask about or mention
  const t = myTeam(T), p = meOf(T), a = avg(S), L = root.CALLS.last, g = S.log.filter(x => x.box), l5 = g.slice(-5), m5 = l5.length ? sum(l5, x => x.box[0]) / l5.length : 0;
  let run = 0; for (let i = S.log.length - 1; i >= 0 && S.log[i].w === S.log[S.log.length - 1].w; i--) run++; const up = S.log.length && S.log[S.log.length - 1].w;
  const vets = t.r.filter(x => !x.me && !x.rk && x.m > 14).sort((x, y) => y.ovr - x.ovr), sd = seedOf(T, t.t), P = who.parts || {}, nm = k => P[k] ? L(P[k].n) : 'somebody';
  return { m: p.m, ovr: p.ovr, ht: p.ht, hts: htStr(p.ht), pct: t.w / Math.max(1, t.w + t.l), rec: `${t.w}–${t.l}`, seed: sd, seedo: NTH(sd), conf: t.conf, win: up ? run : 0, lose: up ? 0 : run, inj: S.out > 0,
    hot: g.length > 8 && m5 > a[0] * 1.13, cold: g.length > 8 && m5 < a[0] * .87, fansup: S.fans >= 2, vet: vets[0] && vets[0].n, mate: vets[1] && vets[1].n, n: String(p.n).split(' ')[0], no: who.no,
    st: p.st || 0, y: S.car ? S.car.y : 1, oldest: !t.r.some(x => !x.me && S.car && x.yr > S.car.y), rings: S.car ? S.car.rings : 0, homes: S.car ? S.car.homes.length : 1, fading: !!(S.car && S.car.fade), team: SHORT(t.n), city: t.n.slice(0, -SHORT(t.n).length - 1), shv: P.sh ? P.ht && P.ht.f === 1 ? fit('sh', P.sh.val, P.ht.val) : P.sh.val : 0, sh: nm('sh'), fi: nm('fi'), pl: nm('pl'), re: nm('re'), de: nm('de') };
}
const STORY = { minutes: .35, load: .35, role: .3, dealt: 1, deadline: .5, reporter: .25, tank: .6, knock: .25 };
/* what has happened since game `day` */
function since(S, day) {
  const g = S.log.slice(day), b = g.filter(x => x.box), av = i => b.length ? sum(b, x => x.box[i]) / b.length : 0, w = g.filter(x => x.w).length;
  return { pts: av(0), reb: av(1), ast: av(2), stk: av(3) + av(4), gp: b.length, w, l: g.length - w, hi: b.length ? Math.max(...b.map(x => x.box[0])) : 0, dd: b.some(x => x.box.filter(v => v >= 10).length >= 2) };
}
const hash = s => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
/* who is behind each caller this season: teams have their own coach and GM, the rival is a real classmate */
function person(T, S, key) {
  const A = root.ARCS, t = myTeam(T), P = A.PEOPLE[key], out = { key, name: P.name, role: P.role, t: t.t };
  if (key === 'coach' || key === 'gm') out.role = `${SHORT(t.n)} ${P.role.toLowerCase()}`;
  if (key === 'coach') out.name = A.coach[(hash(t.t) + (S.car ? Math.floor((S.car.y + hash(t.t) % 5) / 5) : 0) + ((S.nc || {})[t.t] || 0) * 7) % A.coach.length]; // nobody keeps that job forever
  if (key === 'doc' && root.MO) out.name = root.MO.doctor({ T }).name;
  if (key === 'gm') out.name = A.gm[(hash(t.t + 'gm') + (S.car ? Math.floor((S.car.y + hash(t.t) % 7) / 7) : 0)) % A.gm.length];
  if (key === 'mate') { if (!S.pal || S.pal.t !== t.t || !t.r.some(x => x.n === S.pal.n)) { const v = t.r.filter(x => !x.me && !x.rk && x.m > 12).sort((a, b) => b.m - a.m); S.pal = { t: t.t, n: (v[Math.min(v.length - 1, 1 + hash(S.day + t.t) % 4)] || t.r[0]).n }; } out.name = S.pal.n; }
  if (key === 'rival') { if (S.old) out.role = 'Drafted the same night'; const r = rivalOf(T, S); if (r) { out.name = r.n; out.t = r.t; out.role += S.old ? `, now with the ${SHORT(T[r.t].n)}` : `, plays for the ${SHORT(T[r.t].n)}`; } else if (S.riv) out.name = S.riv; else out.name = 'Your draft night rival'; }
  return out;
}
function rivalOf(T, S) {
  let best = null; for (const t in T) for (const x of T[t].r) if ((x.rk || x.n === S.riv) && !x.me && T[t] !== myTeam(T) && (x.m > 14 || S.old) && (S.riv ? x.n === S.riv : !best || x.ovr > best.x.ovr)) best = { x, t }; if (!best) return null;
  S.riv = best.x.n; return { n: best.x.n, t: best.t, ppg: best.x.s36[0] * best.x.m / 36 };
}
function context(T, S, who, day = 0, goal) {
  const c = situation(T, S, who), a = avg(S), r = rivalOf(T, S), now = since(S, day), t = myTeam(T);
  return { ...c, trust: S.trust, fans: S.fans, chem: t.chem || 0, pick: who.pick, ppg: +a[0].toFixed(1), ppgn: a[0], rival: r && r.n, rppg: r ? r.ppg.toFixed(1) : '', rppgn: r ? r.ppg : 0,
    goal: goal && goal.goal || clamp(Math.round(a[0] * 1.45), 12, 45), up: goal && goal.up || Math.round(a[0] + 1), upn: goal && goal.up || Math.round(a[0] + 1),
    now, nowpts: now.pts.toFixed(1), nowast: now.ast.toFixed(1), nowhi: now.hi, noww: now.w, nowl: now.l };
}
const plain = c => { const o = {}; for (const k in c) if (typeof c[k] !== 'object') o[k] = c[k]; return o; };
const tops = (opts, F) => opts.map((o, i) => [String(i), F(o.b), F(o.s)]);
const GREEN = /rook|draft/i, ROOKIE_ONLY = ['r-wrong', 'losing', 'advisor', 'newguy'], green = r => r.green === undefined ? r.green = /^k-/.test(r[0]) ? false : ROOKIE_ONLY.includes(r[0]) || GREEN.test(JSON.stringify(r)) : r.green; // only makes sense in the first year
function nextCall(T, S, slot, who = {}) {
  const A = root.ARCS, ph = PHASE[slot], seen = who.seen || [], done = id => (S.news || []).some(x => x.id === id), lastFrom = S.calls.length ? S.calls[S.calls.length - 1] : '';
  const ring = c => { c.slot = slot; c.who = person(T, S, c.from); S.calls.push(c.from); return c; };
  const story = storyCall(T, S, ph), fresh = !seen.includes(story.id);
  if (story.id === 'dealt' && !done('dealt') && slot === 3) return ring(story);
  // a promise that has come due always gets its call
  const due = S.prom.find(p => p.due <= slot);
  if (due) {
    S.prom.splice(S.prom.indexOf(due), 1); const B = A.BACK[due.k], c = context(T, S, who, due.day, due); c.was = due.was; c.wasast = due.was.ast.toFixed(1);
    if (B.from !== 'rival' || c.rival) { const ok = !!B.ok(c), side = ok ? B.y : B.n, F = s => root.CALLS.fill(s, c); if (due.k !== 'pat') S.kept.push({ k: due.k, ok, what: F(B.what), from: B.from }); return ring({ id: 'back-' + due.k, back: due.k, ok, ...(due.more ? { more: due.more } : {}), c: plain(c), from: B.from, title: F(B.title), lines: side[0].map(F), opts: tops(side[1], F) }); }
  }
  if (story.id !== 'dealt' && !done(story.id) && rnd() < (STORY[story.id] || .3) * (fresh ? 1 : .6)) return ring(story);
  const c = context(T, S, who), F = s => root.CALLS.fill(s, c);
  if (rnd() < .66) {
    const fit = A.list.filter(r => !(S.old && green(r)) && r[2].includes(ph) && r[1] !== lastFrom && !done(r[0]) && r[3](c)), un = fit.filter(r => !seen.includes(r[0]));
    // people you have not heard from this season go first
    const L = un.length ? un : fit, nw = L.filter(r => !S.calls.includes(r[1])), row = pick(nw.length && rnd() < .7 ? nw : L);
    if (row) return ring({ id: row[0], arc: 1, c: plain(c), from: row[1], title: F(row[4]), lines: row[5].map(F), opts: tops(row[6], F) });
  }
  const fit = root.CALLS.list.filter(r => !(S.old && green(r)) && r[1].includes(ph) && !done(r[0]) && r[2](c));
  const unseen = fit.filter(r => !seen.includes(r[0])), list = unseen.length ? unseen : fit;
  // calls that need a special moment come first when that moment is here
  const rare = list.filter(r => !/^\(\) =>|any/.test(r[2].toString())), row = pick(rare.length && rnd() < .55 ? rare : list);
  return ring({ id: row[0], gen: 1, c: plain(c), from: 'agent', title: F(row[3]), lines: [F(row[4]), F(row[5])], opts: row[6].map((o, i) => [String(i), F(o[0]), F(o[1])]) });
}
/* one real talk a season, and the promise that came out of it. See TALKS in moments.js */
function talk(T, S, ids, ph, who = {}) {
  const A = root.ARCS, c = context(T, S, who), F = s => root.CALLS.fill(s, c), seen = who.seen || [], fit = A.list.filter(r => ids.includes(r[0]) && !(S.old && green(r)) && r[2].includes(ph) && r[3](c)); if (!fit.length) return null;
  const r = fit.map(x => [x, seen.indexOf(x[0]) < 0 ? 99 + rnd() : seen.indexOf(x[0]) + rnd()]).sort((a, b) => b[1] - a[1])[0][0]; S.calls.push(r[1]); return { id: r[0], arc: 1, slot: 1, c: plain(c), from: r[1], who: person(T, S, r[1]), title: F(r[4]), lines: r[5].map(F), opts: tops(r[6], F) };
}
function promise(T, S, due, who = {}) {
  const B = root.ARCS.BACK[due.k], c = context(T, S, who, due.day, due); S.prom.splice(S.prom.indexOf(due), 1); c.was = due.was; c.wasast = due.was.ast.toFixed(1); if (B.from === 'rival' && !c.rival) return null; const ok = !!B.ok(c), side = ok ? B.y : B.n, F = s => root.CALLS.fill(s, c);
  if (due.k !== 'pat') S.kept.push({ k: due.k, ok, what: F(B.what), from: B.from }); S.calls.push(B.from); return { id: 'back-' + due.k, back: due.k, ok, slot: 3, c: plain(c), from: B.from, who: person(T, S, B.from), title: F(B.title), lines: side[0].map(F), opts: tops(side[1], F) };
}
/* the answer a path like "1.0" leads to */
function node(call, path) {
  const A = root.ARCS, top = call.back ? A.BACK[call.back][call.ok ? 'y' : 'n'][1] : (A.list.find(r => r[0] === call.id) || (A.summer || []).find(r => r[0] === call.id) || (/^last-/.test(call.id) ? [,,,,,, A.last[call.id.slice(5)][3]] : []))[6]; if (!top) return null;
  let o = null, opts = top; for (const i of path.split('.')) { o = opts[+i]; opts = o.opts || []; } return o;
}
/* do they push back before it is settled? */
function reply(T, S, call, path) {
  const F = s => root.CALLS.fill(s, call.c || {});
  if (call.arc || call.back) { const o = node(call, path); return o.opts ? { say: F(o.say), opts: o.opts.map((x, i) => [path + '.' + i, F(x.b), F(x.s)]) } : null; }
  if (path.includes('.')) return null;
  const g = call.gen && root.CALLS.list.find(r => r[0] === call.id)[6][+path], risky = g ? g.length === 7 && g[2] <= .55 : ['minutes:gm', 'deadline:public', 'deadline:push', 'load:play', 'tank:fight', 'reporter:deny'].includes(call.id + ':' + path);
  return risky ? { say: pick(root.ARCS.PUSH), opts: [[path + '.sure', 'I\'m sure', 'Do it'], ['back', 'Let me think again', 'Hear the options once more']] } : null;
}
/* you let it ring */
function miss(T, S, call) {
  const A = root.ARCS, [say, fx] = A.MISSED[call.from]; let t = say, fxl = effect(T, S, fx);
  if (call.from === 'agent') {
    if (call.arc) { const k = String([2, 1, 0].find(i => call.opts[i] && !(node(call, String(i)) || {}).opts && (node(call, String(i)) || {}).ch == null && !node(call, String(i)).x) ?? 2), r = answer(T, S, call, k); S.missed = (S.missed || 0) + 1; return { good: false, missed: true, t: say.replace('{pick}', call.opts.find(o => o[0] === k)[1]), fx: r.fx || [] }; }
    const safe = { minutes: 'quiet', load: 'some', role: 'whatever', deadline: 'stay', reporter: 'nocom', tank: 'less', knock: 'manage' }[call.id], row = call.gen && root.CALLS.list.find(r => r[0] === call.id)[6];
    const k = safe || String([2, 1, 0].find(i => row[i].length === 4) ?? 2), r = answer(T, S, call, k); t = say.replace('{pick}', call.opts.find(o => o[0] === k)[1]); fxl = r.fx || [];
  } else { felt(S, call, 'miss', fxl, S.lastV); S.news.push({ d: S.day, k: 'call', id: call.id, a: 'miss', good: false, t: call.title }); }
  S.missed = (S.missed || 0) + 1; return { good: false, missed: true, t, fx: fxl };
}
/* a text that fits last night's game, or an old choice coming back */
function textFor(T, S, g, who = {}) {
  const A = root.ARCS, day = S.day, had = id => S.texts.some(x => x.id === id) || (S.skip || []).includes(id), t = myTeam(T), a = avg(S), lastT = S.texts.length ? S.texts[S.texts.length - 1].d : -9;
  if (day - lastT < (S.v5 ? 6 : 4)) return null;
  const say = (id, from, s, c) => { const x = { id, d: day, who: person(T, S, from), s: root.CALLS.fill(s, c || {}) }; S.texts.push(x); return x; };
  for (const e of A.ECHO) { const id = 'echo-' + e[0]; if (had(id)) continue; const n = S.news.find(x => x.id === e[0] && x.a === String(e[1])); if (n && day - n.d >= e[2]) return say(id, e[3], e[4]); }
  if (S.texts.length > 12) return null;
  let run = 0; for (let i = S.log.length - 1; i >= 0 && S.log[i].w === g.w; i--) run++; const prev = S.log[S.log.length - 2], b = g.box || [-1, -1, -1, -1, -1];
  const c = { yr: S.year || 1, age: S.age || 22, day, b, m: g.m, w: g.w, mg: Math.abs(g.my - g.op), win: g.w ? run : 0, lose: g.w ? 0 : run, dbl: b.filter(x => x >= 10).length, pts: b[0], reb: b[1], ast: b[2], stl: b[3], hurt: S.out >= 4 && S.news.some(x => x.k === 'inj' && x.d === g.d), backs: g.box && prev && !prev.box && prev.sit !== 'Rest' && prev.sit !== 'At home', old: S.teams.length > 1 && g.o === S.teams[S.teams.length - 2],
    pick: who.pick, ppg: a[0].toFixed(1), trust: S.trust, fans: S.fans, seed: seedOf(T, t.t), patted: S.news.some(x => x.id === 'p-loan' && /^[01]/.test(x.a) && x.a !== '1.1') };
  const L = A.TEXTS.filter(x => !had(x[0]) && !(S.old && GREEN.test(x[3])) && x[2]({ ...c, b: g.box ? b : [99, 0, 0, 0, 0].map(() => -1), m: g.box ? g.m : 0 }) && (!x[4] || x[4](c)) && (x[1] !== 'rival' || rivalOf(T, S))); if (!L.length) return null;
  const x = pick(L); return say(x[0], x[1], x[3], c);
}
const SOFT = 1.1;
/* a picture of everything a call can move, before and after, so the game can say what really changed */
function snap(T, S) {
  const t = myTeam(T), p = meOf(T), c = 1 - clamp((t.crowd || 0) * .006, 0, .16);
  return { t: t.t, m: p.m, l: p.s36.map((x, i) => x * p.m / 36 * (i ? 1 : c)), net: t.net, d: p.d, trust: S.trust || 0, fans: S.fans || 0, push: S.push || 0, rest: S.rest || 0, fresh: S.fresh || 0, out: S.out || 0, cash: S.cash || 0, fine: S.fine || 0, en: S.en || 0 };
}
const one = x => `${x > 0 ? '+' : '−'}${Math.abs(x).toFixed(1)}`;
function changed(T, S, a, extra = []) { // returns [lines for the screen, how good it was]
  const b = snap(T, S), L = [], put = (x, min, s) => { if (Math.abs(x) >= min) L.push([x > 0, s]); }; let v = 0;
  if (b.t !== a.t) { L.push([true, `New team: ${T[b.t].n}`]); v += (b.net - a.net) * .6 + (b.l[0] - a.l[0]) * .5; }
  const dl = b.l.map((x, i) => x - a.l[i]), stk = dl[3] + dl[4], w = (b.net - a.net) * 2.66;
  put(b.m - a.m, .35, `${one(b.m - a.m)} minutes a night`); put(dl[0], .1, `${one(dl[0])} points a game`); put(dl[1], .1, `${one(dl[1])} rebounds a game`); put(dl[2], .1, `${one(dl[2])} assists a game`); put(stk, .1, `${one(stk)} steals and blocks`);
  if (b.t === a.t) { put(b.d - a.d, .05, b.d > a.d ? 'Better on defense' : 'Worse on defense'); put(w, .25, `${one(w)} wins over a season`); }
  put(b.trust - a.trust, .1, b.trust > a.trust ? 'Coach trusts you more' : 'Coach trusts you less');
  if (b.fans !== a.fans && !extra.some(x => /fans/.test(x[1]))) extra = extra.concat([root.M ? root.M.fromChoice(S, (b.fans - a.fans) / .6) : [b.fans > a.fans, b.fans > a.fans ? 'More fans' : 'Fewer fans']]);
  L.push(...extra); if (b.cash !== a.cash) { const x = b.cash - a.cash; L.push([x > 0, `${x > 0 ? '+' : '−'}$${Math.abs(x)}K`]); } if (b.fine > a.fine) L.push([false, `−$${(b.fine - a.fine) / 1000}K fine`]);
  if (Math.abs(b.en - a.en) >= 3) L.push([b.en > a.en, `${b.en > a.en ? '+' : '−'}${Math.round(Math.abs(b.en - a.en))}% energy`]); if (b.push > a.push) { const k = (1 + PUSH * b.push) / (1 + PUSH * a.push) / (a.rest ? REST : 1); L.push([false, k > 3 ? 'No more rest days. Injury risk four times higher' : k > 1.7 ? 'Injury risk almost doubled' : 'Injury risk up by half']); } if (b.rest > a.rest) L.push([true, 'Less than half the injury risk'], [false, 'One game off in nine']); if (b.fresh > a.fresh) L.push([true, 'Fresher for the playoffs']); if (b.out > a.out) L.push([false, `Out ${b.out} game${b.out > 1 ? 's' : ''}`]);
  if (b.t === a.t) v += dl[0] + dl[1] * .6 + dl[2] * .9 + stk * 1.3 + (b.m - a.m) * .12 + w * .8; v += (b.trust - a.trust) * .25 + (b.fans - a.fans) * .15 + (b.fresh > a.fresh ? .4 : 0) - Math.max(0, b.push - a.push) * .3 - (b.fine > a.fine ? .5 : 0) - Math.max(0, b.out - a.out) * .1;
  return [L, v];
}
function felt(S, call, k, L, v) { // kept for the pause page and the end of the season
  const o = k === 'miss' ? 'You let it ring' : (call.opts.find(x => x[0] === String(k).split('.')[0]) || [])[1] || ''; (S.felt = S.felt || []).push({ d: S.day, id: call.id, t: call.title, b: o, L, v });
}
const FUN = [[2, 'Just for fun. Nothing changed.']];
/* the best and the worst answer of the season, once everything that came of it is known */
function calls(S) { const F = (S.felt || []).filter(x => Math.abs(x.v) >= .35), b = F.slice().sort((x, y) => y.v - x.v); return { best: b[0] && b[0].v > 0 ? b[0] : null, worst: b.length && b[b.length - 1].v < 0 ? b[b.length - 1] : null }; }
function effect(T, S, fx) {
  if (S.carry && fx) S.carry.push(fx); // in the summer: do it again when the season starts
  const p = meOf(T), t = myTeam(T), out = [], a = snap(T, S), chem0 = t.chem; let bonus = 0;
  for (const w of fx.split(' ').filter(Boolean)) {
    const [, k, v] = w.match(/^(\$|[a-z]+)(-?[\d.]*)$/), x = (+v || 0) * (k === '$' || k === 'out' ? 1 : SOFT);
    if (k === 'm') bonus += x;
    else if (k === 't') { S.trust += x; bonus += x * .5; }
    else if (k === 'c') t.chem = clamp((t.chem || 0) + x * .5, -2, 2); // no other team gets this, so it can't be worth ten wins
    else if (k === 'f' && x) { S.fans += x * .6; out.push(root.M ? root.M.fromChoice(S, x) : [x > 0, x > 0 ? 'More fans' : 'Fewer fans']); }
    else if (k === 's') { p.s36[0] *= 1 + x / 100; p.o += x * .035; }
    else if (k === 'a') { p.s36[2] *= 1 + x / 100; p.o += x * .015; }
    else if (k === 'r') p.s36[1] *= 1 + x / 100;
    else if (k === 'd') { p.d += x; for (const i of [3, 4]) p.s36[i] *= 1 + x * .16; }
    else if (k === '$') S.cash = (S.cash || 0) + x;
    else if (k === 'out') { if (!(S.out > 0)) S.inj = 'Rest'; S.out = Math.max(S.out, x); }
    else if (S.v5 && /^(risk|rest|fresh)$/.test(k)) S.en = clamp(S.en + { risk: -9, rest: 9, fresh: 9 }[k], 5, 100);
    else if (k === 'risk') pushOn(S);
    else if (k === 'rest') restOn(S);
    else if (k === 'fresh') S.fresh = Math.max(S.fresh || 0, .6);
  }
  p.bonus = clamp((p.bonus || 0) + bonus, -14, 14); rotate(t); const [L, v] = changed(T, S, a, out); S.lastV = v; if (S.carry) { t.chem = chem0; rotate(t); } return L;
}
function trade(T, S, to, sell) {
  const from = myTeam(T), p = meOf(T), dst = T[to];
  from.r.splice(from.r.indexOf(p), 1);
  // the return: a rotation player close to the salary and the value, picks cover the rest
  const back = sell ? dst.r.filter(x => !x.rk && x.ovr >= p.ovr).sort((a, b) => Math.abs(a.ovr - p.ovr - 3) - Math.abs(b.ovr - p.ovr - 3))[0] : dst.r.slice().sort((a, b) => b.ovr - a.ovr).slice(1).filter(x => !x.rk && x.ovr <= Math.max(p.ovr - 5, 66)).sort((a, b) => Math.abs(a.ovr - (p.ovr - 5)) - Math.abs(b.ovr - (p.ovr - 5)))[0];
  if (back) { dst.r.splice(dst.r.indexOf(back), 1); from.r.push(back); }
  S.prom = (S.prom || []).filter(x => !['coach', 'gm', 'mate'].includes(root.ARCS.BACK[x.k].from)); S.trust = Math.round(S.trust / 3); p.bonus = 0; dst.r.push(p); rotate(from); rotate(dst); S.teams.push(to);
  S.news.push({ d: S.day, k: 'trade', t: `Traded to the ${dst.n}${back ? ` for ${back.n}${sell ? '' : ' and picks'}` : ''}.` });
  return back;
}
const SLAM = [.5, .72, .2, .4]; // the dunk contest, by how he finishes
function answer(T, S, call, path) {
  let k = path;
  if (call.arc || call.back) {
    const o = node(call, path), won = o.ch == null || rnd() < o.ch, F = s => root.CALLS.fill(s, call.c); const fxl = effect(T, S, (won ? o.fx : o.fx2).replace(/\$200\b/, m => call.back && call.ok && call.more ? '$' + (200 + call.more) : m));
    if (o.p && call.slot < 4) { const w = since(S, 0); S.prom.push({ k: o.p, day: S.day, due: Math.min(4, call.slot + 2), was: { pts: w.pts, ast: w.ast, stk: w.stk }, goal: call.c.goal, up: call.c.upn, ...(o.more && won ? { more: o.more } : {}) }); }
    S.news.push({ d: S.day, k: 'call', id: call.id, a: path, good: won, t: call.title });
    felt(S, call, path, fxl, S.lastV); const bad = !won || /(^| )[tcf]-/.test(o.fx); return { good: !bad, t: F(won ? o.r : o.r2), fx: fxl.length ? fxl : FUN, p: !!o.p && call.slot < 4, x: won ? o.x : '' };
  }
  k = k.split('.')[0];
  if (call.gen) {
    const o = root.CALLS.list.find(r => r[0] === call.id)[6][+k], won = o.length === 4 || rnd() < (call.id === 'dunk' && k === '0' ? SLAM[meOf(T).st || 0] + .14 * legs(meOf(T).at) : o[2]), [text, fx] = o.length === 4 ? [o[2], o[3]] : won ? [o[3], o[4]] : [o[5], o[6]];
    const fxl = effect(T, S, fx); felt(S, call, k, fxl, S.lastV); S.news.push({ d: S.day, k: 'call', id: call.id, a: k, good: won, t: call.title });
    return { good: won, t: root.CALLS.fill(text, call.c), fx: fxl.length ? fxl : FUN };
  }
  const was = snap(T, S), mt = myTeam(T), p = meOf(T); const b = n => { p.bonus = (p.bonus || 0) + n; rotate(mt); };
  const before = Math.round(p.m); const now = () => Math.round(p.m);
  const mv = () => now() > before ? `|${before} to ${now()} minutes a night` : now() < before ? `|Down from ${before} to ${now()} minutes` : `|Still ${now()} minutes a night`;
  const dep = vsDepth(p, mt.r); let good = true, t = '';
  switch (call.id + ':' + k) {
    case 'minutes:coach': if (rnd() < clamp(.62 + dep.d * .03, .25, .9)) { b(4.5); S.trust++; t = `He respected that you came in yourself. ${mv()}`; } else { b(1); good = false; t = `He heard you out, then told you to defend better. ${mv()}`; } break;
    case 'minutes:gm': if (rnd() < clamp(.5 + dep.d * .035, .15, .85)) { b(6.5); S.trust--; t = `The GM made a call and the coach got the message. He's not happy about it. ${mv()}`; } else { b(-3); S.trust -= 2; good = false; t = `The coach found out who called. ${mv()}`; } break;
    case 'minutes:quiet': { const x = avg(S), pace = p.s36[0] ? x[0] / Math.max(.1, p.s36[0] * p.m / 36) : 1; if (pace > .97 || rnd() < .35) { b(3); S.trust++; t = `Two weeks later the coach brought it up on his own. ${mv()}`; } else { good = false; t = `Nobody noticed. ${mv()}`; } break; }
    case 'load:rest': restOn(S); mt.chem = (mt.chem || 0) + .3; rotate(mt); t = `You'll sit roughly one game in nine from here. That cuts your injury risk by more than half. Keep an eye on 65.`; break;
    case 'load:play': pushOn(S); S.fans++; t = `The fans love it. The trainers don't. Your injury risk goes up.`; break;
    case 'load:some': b(-3); t = `Everyone can live with that. ${mv()}`; break;
    case 'role:shots': p.s36 = p.s36.map((x, i) => i === 0 ? x * 1.12 : i === 2 ? x * .92 : x); p.usg += 2.5; mt.chem = (mt.chem || 0) - .5; rotate(mt); S.fans++; t = `The plays are yours now. More points, and a little less for everybody else.`; break;
    case 'role:glue': p.s36 = p.s36.map((x, i) => i === 0 ? x * .92 : x * 1.1); mt.chem = (mt.chem || 0) + .9; b(1.5); S.trust++; t = `The locker room noticed before the box score did. The team plays better with you.`; break;
    case 'role:whatever': mt.chem = (mt.chem || 0) + .4; b(1); S.trust++; t = `Right answer. ${mv()}`; break;
    case 'deadline:stay': S.fans += 2; mt.chem = (mt.chem || 0) + .5; rotate(mt); t = `You told them you're not going anywhere. It leaked, and the arena stood up for you the next night.`; break;
    case 'deadline:push': case 'deadline:public': {
      const pub = k === 'public'; const pr = clamp((pub ? .72 : .5) - Math.max(0, p.ovr - 78) * .025, .15, .8);
      if (pub) { S.fine = 150000; S.fans -= 2; }
      const fine = pub ? ` The league fined you $150,000.` : '';
      if (rnd() < pr) { const o = mt.n; const back = trade(T, S, call.to); t = `Done. You're heading to a contender.${fine}|${T[call.to].n}${back ? `, for ${back.n} and picks` : ''}. About ${Math.round(meOf(T).m)} minutes a night`; }
      else { good = false; if (pub) { b(-3); S.trust -= 2; mt.chem = (mt.chem || 0) - .8; rotate(mt); t = `The deadline passed and you're still here.${fine} They booed you at home. ${mv()}`; } else { t = `They wanted too much and the deadline passed. Nobody outside the building ever knew.`; } } break; }
    case 'dealt:go': case 'dealt:thanks': case 'dealt:bitter': { trade(T, S, call.to, true); const q = meOf(T), M = Math.round(q.m); if (k === 'thanks') { S.fans += 2; t = `${S.old ? `They ran a tribute video. The whole building stood up.` : `They ran a tribute video for a rookie.`}|About ${M} minutes a night on your new team`; } else if (k === 'bitter') { S.fans--; q.s36 = q.s36.map((x, i) => i === 0 ? x * 1.06 : x); t = `The quote went everywhere. Now you have to back it up.|In about ${M} minutes a night`; } else t = `New city, new locker.|About ${M} minutes a night`; break; }
    case 'reporter:deny': if (rnd() < .6) { t = `The story died in a day.`; mt.chem = (mt.chem || 0) + .2; } else { good = false; mt.chem = (mt.chem || 0) - .7; t = `Then a teammate confirmed it. Now it looks like you lied.`; } rotate(mt); break;
    case 'reporter:talk': mt.chem = (mt.chem || 0) + .9; S.trust++; rotate(mt); t = `Twenty minutes in the film room and it was over. The team looks looser.`; break;
    case 'reporter:nocom': if (rnd() < .5) t = `By the weekend everyone was talking about something else.`; else { good = false; mt.chem = (mt.chem || 0) - .5; rotate(mt); t = `Silence made it bigger. It hung around for weeks.`; } break;
    case 'tank:sit': S.shut = S.day - 1; t = `Season over. Get some rest.|${S.gp} games${S.gp20 < 65 ? `, too few for All-NBA` : ''}`; break;
    case 'tank:fight': S.fans += 3; b(2); S.trust--; t = `You played, and the building got loud for the first time in months. ${mv()}`; break;
    case 'tank:less': b(-6); t = `Nobody's thrilled, nobody's angry. ${mv()}`; break;
    case 'knock:skip': if (!S.out) S.inj = 'Rest'; S.out = Math.max(S.out, 6); S.push = 0; S.fresh = 1; t = `You'll go into April with fresh legs.|${S.out} games off`; break;
    case 'knock:through': pushOn(S); S.fans++; t = S.out ? `You'll be back the day you're cleared.|About ${S.out} game${S.out > 1 ? 's' : ''} from now` : `You're out there every night. If it goes, it goes.`; break;
    case 'knock:manage': b(-4); S.fresh = .5; t = `Sensible. ${mv()}`; break;
  }
  S.news.push({ d: S.day, k: 'call', id: call.id, a: k, good, t: call.title + ': ' + (call.opts.find(o => o[0] === k) || [])[1] });
  const [L, v] = changed(T, S, was); felt(S, call, k, L, v); const show = /minutes/.test(t) ? L.filter(x => !/minutes a night/.test(x[1])) : L; return { good, t, fx: show.length ? show : L.length ? [] : FUN };
}

/* ---------- league numbers and awards ---------- */
/* luck that belongs to a player for the whole season, so the race in January and the vote in April agree */
const luck = (S, n, k) => { S.nz = S.nz || 1 + Math.floor(rnd() * 1e6); return (Math.imul(hash(`${n}|${k}|${S.nz}`) ^ 0x5bd1e995, 0x9E3779B1) >>> 0) / 4294967296; };
const nudge = (S, n, k) => clamp(Math.sqrt(-2 * Math.log(Math.min(1, luck(S, n, k + 'a') + 1e-6))) * Math.cos(6.28318 * luck(S, n, k + 'b')), -2.6, 2.6);
function field(T, S) { // everybody's season line, as of today
  const out = [], part = S.day / 82;
  for (const t in T) for (const p of T[t].r) {
    if (p.me) { const a = avg(S); out.push({ me: true, n: p.n, t, rk: !p.old, pos: p.pos, gp: S.gp, m: S.gp ? S.min / S.gp : 0, s: a, o: p.o, d: p.d, ovr: p.ovr, elig: S.gp20 + 82 - S.day >= 65, st: S.log.filter(g => g.box && g.m >= 24).length }); continue; }
    if (p.m < 8) continue;
    const all = luck(S, p.n, 'h') < .3 ? 40 + Math.floor(luck(S, p.n, 'g') * 25) : 65 + Math.floor(luck(S, p.n, 'g') * 17), gp = Math.round(all * part);
    const cr = 1 - clamp(T[t].crowd * .006, 0, .16), m = p.m;
    out.push({ n: p.n, t, rk: !!p.rk, pos: p.pos, gp, m, s: p.s36.map((x, i) => x * m / 36 * (i ? 1 : cr) * (1 + nudge(S, p.n, i) * .05)), o: p.o + nudge(S, p.n, 'o') * .5, d: p.d + nudge(S, p.n, 'd') * .4, ovr: p.ovr, elig: S.day - gp <= 17 });
  }
  return out;
}
function score(T, S) { // the votes, whenever you ask
  const F = field(T, S), left = 1 - S.day / 82, wins = t => T[t].w + left * 82 * (T[t].w + 5) / (T[t].w + T[t].l + 10);
  F.forEach(x => {
    const box = x.s[0] + x.s[1] * 1.1 + x.s[2] * 1.4 + x.s[3] * 2 + x.s[4] * 2;
    x.val = (x.o + x.d + 1.5) * x.m / 36 * 2.1 + box * .42; x.q = x.val; // before anybody votes
    if (x.me) x.val += root.M ? root.M.votes(S) * .6 : S.fans * .25;
    x.mvp = x.val + (wins(x.t) - 41) * .2; x.dp = x.d * 2.6 * x.m / 34 + x.s[3] * 1.2 + x.s[4] * 1.7 + (wins(x.t) - 41) * .05;
    const w = (S.won || {})[x.n] || [0, 0]; x.mvp += nudge(S, x.n, 'v') * 2 - Math.min(3, w[0]) * 4; x.dp += nudge(S, x.n, 'w') * 1.5 - Math.min(3, w[1]) * 3.2; if (x.me && S.plan === 'award') x.mvp += 2.5; if (x.me && S.vote) x.mvp += S.vote; // voters get tired of the same man
  });
  return F;
}
const PO = ['mvp', 'dp', 'roy'];
/* who is winning what right now: the top five and where you stand */
function race(T, S) {
  const F = score(T, S), out = {}, few = Math.min(30, S.day * .4);
  for (const k of PO) { const L = F.filter(x => k === 'roy' ? x.rk && x.gp >= few : x.elig).sort((a, b) => k === 'roy' ? b.val - a.val : b[k] - a[k]), i = L.findIndex(x => x.me), row = (x, j) => ({ no: j + 1, n: x.n, t: x.t, me: x.me, s: x.s.map(v => +v.toFixed(1)) }); out[k] = { top: L.slice(0, 5).map(row), rank: i < 0 ? null : i + 1, mine: i > 4 ? row(L[i], i) : null }; }
  out.miss = 17 - (S.day - S.gp20); return out; // how many more nights you can sit and still be on the ballot
}
function awards(T, S) {
  const F = score(T, S);
  const by = (k, f) => F.filter(f || (() => true)).sort((a, b) => b[k] - a[k]);
  const el = x => x.elig, strip = x => ({ n: x.n, t: x.t, me: x.me, s: x.s.map(v => +v.toFixed(1)), gp: x.gp });
  const mvp = by('mvp', el), dp = by('dp', el), roy = by('val', x => x.rk && x.gp >= 30);
  const nba = F.filter(el).sort((a, b) => (b.val - (b.rk ? 5 : 0)) - (a.val - (a.rk ? 5 : 0))).slice(0, 15); const sixth = by('val', x => T[x.t].r.filter(y => y.m > x.m).length >= 5 && x.gp >= 50 && x.m < 28.5 && x.m > 14 && (!x.me || x.st < S.gp / 2));
  const lead = ['Points', 'Rebounds', 'Assists', 'Steals', 'Blocks'].map((n, i) => { const L = F.filter(x => x.gp >= 58).sort((a, b) => b.s[i] - a.s[i]); const r = L.findIndex(x => x.me); return { n, rank: r < 0 ? null : r + 1, top: strip(L[0]), i }; });
  const bd = by('q'), my = bd.findIndex(x => x.me), from = clamp(my - 3, 0, bd.length - 7);
  const at = (L) => { const i = L.findIndex(x => x.me); return i < 0 ? null : i + 1; };
  return {
    mvp: mvp.slice(0, 5).map(strip), mvpRank: at(mvp), dpoy: dp.slice(0, 5).map(strip), dpoyRank: at(dp), roy: roy.slice(0, 5).map(strip), royRank: at(roy),
    six: sixth.slice(0, 3).map(strip), sixRank: at(sixth),
    allNba: at(nba) ? Math.ceil(at(nba) / 5) : 0, allDef: at(dp.slice(0, 10)) ? Math.ceil(at(dp.slice(0, 10)) / 5) : 0, allRook: at(roy.slice(0, 10)) ? (at(nba) ? 1 : Math.ceil(at(roy.slice(0, 10)) / 5)) : 0,
    nba: nba.map(x => [x.n, x.t, x.me ? 1 : 0]), df: dp.slice(0, 10).map(x => [x.n, x.t, x.me ? 1 : 0]), lead, elig: S.gp20 >= 65, board: { rank: my + 1, of: bd.length, from: from + 1, rows: bd.slice(from, from + 7).map(strip) }
  };
}
function allStar(T, S) { // checked at the break
  const F = field(T, S); const t = myTeam(T); const c = F.filter(x => T[x.t].conf === t.conf && x.gp > S.day * .5);
  c.forEach(x => x.val = (x.o + x.d + 1.5) * x.m / 36 * 2.1 + (x.s[0] + x.s[1] * 1.1 + x.s[2] * 1.4 + x.s[3] * 2 + x.s[4] * 2) * .42 + (x.me ? (root.M ? root.M.votes(S) : S.fans * .4) - Math.max(0, S.day * .7 - S.gp) * .3 - 2 : 0));
  c.sort((a, b) => b.val - a.val); const r = c.findIndex(x => x.me) + 1; return { in: r <= 12, start: r <= 5, rank: r };
}

/* ---------- playoffs ---------- */
function bracket(T) {
  const P = { round: 0, r: [[]], alive: true };
  const g1 = (a, b) => margin(a, b, 2.6) > 0 ? [a, b] : [b, a]; P.playin = [];
  const seeds = {};
  for (const c of ['East', 'West']) {
    const s = standings(T, c); const [w7, l7] = g1(s[6], s[7]), [w9] = g1(s[8], s[9]), [w8] = g1(l7, w9);
    P.playin.push({ c, teams: s.slice(6, 10).map(x => x.t), in: [w7.t, w8.t] });
    seeds[c] = [...s.slice(0, 6), w7, w8].map(x => x.t);
  }
  P.seeds = seeds;
  for (const c of ['East', 'West']) for (const [a, b] of [[0, 7], [3, 4], [2, 5], [1, 6]]) P.r[0].push({ a: seeds[c][a], b: seeds[c][b], sa: a + 1, sb: b + 1, w: [0, 0], g: [] });
  return P;
}
const RN = ['First round', 'Conference semifinals', 'Conference finals', 'NBA Finals'];
/* a game is final: into the series, and into your playoff numbers */
function putGame(P, sr, g) {
  sr.w[g.a > g.b ? 0 : 1]++; if (g.box) { P.box = P.box || { gp: 0, t: [0, 0, 0, 0, 0], hi: 0 }; P.box.gp++; g.box.forEach((x, i) => P.box.t[i] += x); P.box.hi = Math.max(P.box.hi, g.box[0]); }
  sr.g.push(g); if (Math.max(...sr.w) === 4) sr.win = sr.w[0] === 4 ? sr.a : sr.b; return g;
}
function playGame(T, S, P, sr, who) { // who: the whole save, when somebody is there to play the last minute himself
  const n = sr.g.length, homeA = [1, 1, 0, 0, 1, 0, 1][n]; const mt = myTeam(T); const A = T[sr.a], B = T[sr.b];
  let ea = 0, eb = 0, box = null, m = 0;
  const mine = A === mt || B === mt;
  if (mine) {
    const p = meOf(T);
    if (S.shut !== undefined || S.nextOut || S.scar || S.out > 0) { if (S.out > 0) S.out--; const x = -Math.max(-3, (p.o + p.d + 2) * p.m / 48); if (A === mt) ea += x; else eb += x; }
    else {
    const X = root.PO ? root.PO.extra(sr) : { v: 0, s: 1, m: 0, en: 0 }; if (X.en && S.en !== undefined) S.en = Math.max(5, S.en - X.en);
    m = clamp(p.m * (p.ovr >= 78 ? 1.08 : .94) + X.m + gauss() * 2.4, 0, 46); box = boxLine(p, m * X.s * (S.v5 ? root.MO.legs(S) * (S.play ? .93 : 1) : 1), mt);
    const e = (S.v5 ? (S.en - 75) * .022 * m / 36 : 0) + (box[0] / Math.max(1, p.s36[0] * p.m / 36) - 1) * 2.6 * m / 36 + (S.fresh || 0) * .9 * m / 36 + X.v - clamp((p.ovr - 76) * .24, 0, 3.8); if (A === mt) ea += e; else eb += e; } // in the playoffs they build their whole defense around a star
  }
  let mg = Math.round((A.net - B.net) * 1.75 + ea - eb + (homeA ? 2.6 : -2.6) + gauss() * 10.6) || (rnd() < .5 ? 1 : -1);
  const my = Math.round(109 + gauss() * 8 + mg / 2);
  const g = { a: my, b: my - mg, m: Math.round(m) }; if (box) g.box = box;
  if (who && mine && root.PO.isClose(who, sr, g)) { root.PO.begin(who, sr, g); return null; }
  putGame(P, sr, g); if (who && mine && !who.nx) root.PO.check(who, sr); return g;
}
const mySeries = (T, P) => { const t = myTeam(T).t; return P.r[P.round] && P.r[P.round].find(s => s.a === t || s.b === t); };
function finishRound(T, S, P) {
  const cur = P.r[P.round]; for (const s of cur) while (!s.win) playGame(T, S, P, s);
  if (cur.length === 1) { P.champ = cur[0].win; return P; }
  const nx = []; for (let i = 0; i < cur.length; i += 2) { const [x, y] = [cur[i], cur[i + 1]]; const sx = x.win === x.a ? x.sa : x.sb, sy = y.win === y.a ? y.sa : y.sb; const fl = cur.length === 2 ? T[y.win].w > T[x.win].w : sy < sx; nx.push(fl ? { a: y.win, b: x.win, sa: sy, sb: sx, w: [0, 0], g: [] } : { a: x.win, b: y.win, sa: sx, sb: sy, w: [0, 0], g: [] }); }
  P.r.push(nx); P.round++; return P;
}

/* ---------- how good was it ---------- */
function twin(T, S) { // closest real season line in the database
  const a = avg(S), w = [1 / 6, 1 / 2.6, 1 / 2.2, 1 / .6, 1 / .6]; let best = null;
  for (const k in DB.pools) for (const r of DB.pools[k].p) { let d = 0; for (let i = 0; i < 5; i++) d += Math.pow((r[3 + i] - a[i]) * w[i], 2); if (!best || d < best.d) best = { d, n: DB.people[r[0]][0], y: r[1], s: r.slice(3, 8), t: DB.pools[k].n, k: DB.pools[k].t }; }
  return best;
}
function verdict(T, S, A, P) {
  const mt = myTeam(T), t = mt.t, a = avg(S); const champ = P.champ === t; let rounds = 0;
  P.r.forEach(r => { const s = r.find(x => x.a === t || x.b === t); if (s && s.win === t) rounds++; });
  const inPo = P.r[0].some(x => x.a === t || x.b === t);
  let sc = clamp((a[0] + a[1] * 1.1 + a[2] * 1.4 + a[3] * 2 + a[4] * 2) * .6, 0, 34) * clamp(S.gp / 65, .3, 1) + mt.w * .16;
  const add = [];
  const pl = (v, n) => { sc += v; add.push([n, v]); };
  if (A.mvpRank === 1) pl(16, 'MVP'); if (A.dpoyRank === 1) pl(7, 'Defensive Player of the Year'); if (A.royRank === 1) pl(7, 'Rookie of the Year');
  if (A.sixRank === 1) pl(5, 'Sixth Man of the Year');
  if (A.allNba) pl([0, 7, 5, 4][A.allNba], `All-NBA ${['', 'First', 'Second', 'Third'][A.allNba]} Team`);
  if (A.allDef) pl([0, 3, 2][A.allDef], `All-Defensive ${['', 'First', 'Second'][A.allDef]} Team`);
  if (A.allRook) pl([0, 2, 1][A.allRook], `All-Rookie ${['', 'First', 'Second'][A.allRook]} Team`);
  if (S.as && S.as.in) pl(3, 'All-Star'); A.lead.forEach(l => { if (l.rank === 1) pl(3, `Led the league in ${l.n.toLowerCase()}`); });
  if (champ) pl(14, 'NBA champion'); else if (rounds) sc += rounds * 2;
  const big = n => n === 'NBA champion' ? 0 : n === 'MVP' ? 1 : 2; add.sort((x, y) => big(x[0]) - big(y[0])); // biggest first, everywhere they are listed
  sc = Math.round(clamp(sc, 1, 100));
  const L = [[92, 'The greatest rookie season ever'], [80, 'A legend by April'], [66, 'Franchise player'], [52, 'A star is born'], [40, 'They found a starter'], [28, 'Solid rotation guy'], [17, 'End of the bench'], [0, 'Out of the league by June']];
  const mpg = S.gp ? S.min / S.gp : 0, low = A.allNba || add.some(x => x[0] === 'Rookie of the Year') || (mpg >= 30 && S.gp >= 50) ? 40 : mpg >= 22 && S.gp >= 40 ? 28 : mpg >= 13 ? 17 : 0; // the title never argues with the minutes
  return { sc, t: L.find(x => Math.max(sc, low) >= x[0])[1], add, champ, rounds, inPo };
}
/* ---------- what kind of season was it ---------- */
const TYPES = {
  mvpring: ['The Glitch', 'MVP and a ring, as a rookie. This is not supposed to be possible.'],
  ghost: ['The Ghost', 'Everybody else made the decisions this year. You just showed up for the games.'],
  iron: ['The Iron Man', '82 games. You did not miss a single one.'],
  glass: ['The Glass Cannon', 'Unstoppable for {gp} games. The other {out} were spent in ice.'],
  unicorn: ['The Unicorn', '{hts} with a jumper like that. Scouts are drawing diagrams.'],
  bigpg: ['The Tall Tale', 'A {hts} man running the offense. Nobody has a plan for that.'],
  pocket: ['The Pocket Rocket', '{hts}, and the biggest thing on the floor.'],
  lock: ['The Locksmith', 'You close doors. {stk} steals and blocks a night.'],
  vacuum: ['The Vacuum', '{reb} rebounds a night. If it bounced, it was yours.'],
  maestro: ['The Conductor', '{ast} assists a night. Everybody looked good because of you.'],
  micro: ['The Microwave', 'Cold off the bench, hot in thirty seconds.'],
  star: ['The Main Character', 'You were in every highlight, every meme and one cereal meeting.'],
  villain: ['The Villain', 'They booed you in four time zones, and you kept shooting.'],
  problem: ['The Problem', 'Your coach has started talking to himself. It is about you.'],
  pet: ['The Chosen One', 'Your coach would trust you with his car. He has said so.'],
  glue: ['The Glue', 'The box score missed it. Your teammates did not.'],
  suit: ['The Suitcase', 'Two cities, one season. You still have boxes to open.'],
  tycoon: ['The Closer', 'Seven seconds left, your ball, and it went in.'],
  rider: ['The Passenger', 'You averaged {ppg} and you have a ring. Nobody can take it off you.'],
  bucket: ['The Bucket', '{ppg} a night. Everything else was somebody else\'s job.'],
  knife: ['The Swiss Army Knife', 'No weak spot. Coaches could put you anywhere, so they did.'],
  odd: ['The Science Project', 'One part is elite and one part is a cry for help. It worked, sort of.'],
  bench: ['The Towel Guy', '{min} minutes a night, and the best seat in the house.'],
  word: ['The Man of His Word', 'You made {kept} promises and kept every one.'],
  pro: ['The Working Man', 'You clocked in, did the job and clocked out. Eighty two times, more or less.']
};
function typeOf(T, S, A, P, b) {
  const a = avg(S), t = myTeam(T), m = S.gp ? S.min / S.gp : 0, champ = P.champ === t.t, e = b.e, sk = SK.map(k => e[k]), mn = Math.min(...sk), mx = Math.max(...sk), kept = (S.kept || []).filter(x => x.ok).length, brk = (S.kept || []).length - kept, L = [];
  const add = (k, ok, w) => ok && L.push([k, w]);
  add('mvpring', champ && A.mvpRank === 1, 99); add('ghost', S.auto || (S.missed || 0) >= 3, S.v5 ? 13.1 : 30); add('rider', champ && a[0] < 9, 28); add('glass', b.ovr >= 78 && S.gp <= 58, 24); add('villain', S.fans <= -2.4, 22); add('problem', S.trust <= -2.6, 21);
  add('word', kept >= (S.v5 ? 1 : 2) && !brk, S.v5 ? 12.1 : 20); add('unicorn', b.ht >= 84 && e.sh >= 90, 19); add('bigpg', b.ht >= 81 && e.pl >= 86 && a[2] >= 6.5, 14.8); add('pocket', b.ht <= 73 && a[0] >= 14, 18); add('suit', S.teams.length > 1, 17); add('micro', m < 27 && m > 12 && a[0] / m * 36 >= 17, 16.5);
  add('lock', a[3] + a[4] >= 3.6, 16); add('vacuum', a[1] >= 11.5, 15.5); add('maestro', a[2] >= 7.5, 15.4); add('bucket', a[0] >= 21 && a[2] < 5.5, 15); add('star', S.fans >= 4 && a[0] >= 18, 15.3); add('tycoon', S.v5 ? S.clutch : (S.cash || 0) >= 250, 13.5); add('iron', S.gp === 82, 13); add('pet', S.trust >= 2.6, 14.5); add('knife', mn >= 76, 12);
  add('bench', m < 13, 11); add('glue', (t.chem || 0) >= 1 && a[0] < 18, 13.2); add('odd', mx - mn >= 38, 12.2); add('pro', true, 1);
  const past = S.past || []; for (const x of L) if (x[0] !== 'mvpring' && x[0] !== 'pro') past.forEach((n, i) => { if (n === TYPES[x[0]][0]) x[1] -= [5, 3, 2][i] || 0; }); // nobody writes the same story two years in a row
  L.sort((x, y) => y[1] - x[1]); const k = L[0][0], v = { missed: S.missed, gp: S.gp, out: 82 - S.gp, hts: htStr(b.ht), stk: (a[3] + a[4]).toFixed(1), reb: a[1].toFixed(1), ast: a[2].toFixed(1), ppg: a[0].toFixed(1), min: Math.round(m), cash: S.cash, kept };
  return { k, n: TYPES[k][0], s: root.CALLS.fill(TYPES[k][1], v), also: L.slice(1).filter(x => x[0] !== 'pro').slice(0, 2).map(x => TYPES[x[0]][0]) };
}
/* the call after which the season changed the most */
function turning(S) {
  let best = null; for (const n of S.news) { if (n.k !== 'call' || n.a === 'miss') continue; const pre = since({ log: S.log.slice(0, n.d) }, Math.max(0, n.d - 15)), post = since({ log: S.log.slice(0, n.d + 15) }, n.d); if (post.w + post.l < 8 || pre.w + pre.l < 8 || post.gp < 5 || pre.gp < 5) continue;
    const dw = post.w / (post.w + post.l) - pre.w / (pre.w + pre.l), dp = (post.pts - pre.pts) / 10, s = Math.abs(dw) + Math.abs(dp) * .8; if (!best || s > best.s) best = { s, id: n.id, d: n.d, pre, post, dw, dp }; } return best;
}
const nickOf = n => /Trail Blazers$/.test(n) ? 'Trail Blazers' : n.split(' ').pop();
const api = { putGame, nickOf, score, ageOf, rookAge, snap, changed, trade, since, talk, promise, LEGS, legs, spring, STYLE, SIZE, oz, move, gapOf, race, calls, FIT, shift, fit, posOf, startOf, peakOf, klass, scout, STOPS, reply, miss, textFor, person, typeOf, turning, TYPES, hash, madeUp, BUDGET, RESPIN, price, reserve, maxSpend, floors, SK, PARTS, POS, POSN, RN, init, pool, spin, card, build, league, draftClass, runDraft, join, myTeam, meOf, vsDepth, earned, rotate, newSeason, simDay, avg, standings, seedOf, nextCall, answer, situation, awards, allStar, bracket, playGame, mySeries, finishRound, twin, verdict, ranked, htStr, cm, clamp, pick, gauss, sum, durable, rnd, rookie, asPlayer, rotate, earned, effect, years: () => Object.fromEntries(DB.people.map(p => [p[0], p[2]])) };
if (typeof module !== 'undefined') { module.exports = api; root.CALLS = require('./calls.js'); root.ARCS = require('./arcs.js'); require('./moments.js'); require('./moments-more.js'); } else root.E = api;
})(typeof window !== 'undefined' ? window : globalThis);
