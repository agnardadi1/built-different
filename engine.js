/* Built Different engine: no DOM in here, so it can be tested in Node. */
(function (root) {
'use strict';
const SK = ['sh', 'fi', 'pl', 're', 'de'];
const PARTS = [
  { k: 'sh', n: 'Shooting' }, { k: 'fi', n: 'Finishing' }, { k: 'pl', n: 'Playmaking' },
  { k: 're', n: 'Rebounding' }, { k: 'de', n: 'Defense' }, { k: 'ht', n: 'Height' }, { k: 'en', n: 'Endurance' }];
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
function init(db) {
  DB = db; KEYS = Object.keys(db.pools);
}
/* pool rows: [person, season, pos, pts,reb,ast,stl,blk, 3p%,3pa,2p%, sh,fi,pl,re,de] */
function card(row) {
  const [n, ht, en] = DB.people[row[0]];
  return { id: row[0], n, y: row[1], pos: row[2], s: row.slice(3, 8), p3: row[8], a3: row[9], p2: row[10], v: { sh: row[11], fi: row[12], pl: row[13], re: row[14], de: row[15], ht, en } };
}
function pool(key) { const p = DB.pools[key]; return { key, team: p.n, abbr: p.t, y: p.y, dec: +key.split('|')[1], players: p.p.map(card) }; }
function spin(avoid) { let k; do k = pick(KEYS); while (avoid && avoid.includes(k)); return k; }

/* ---------- budget mode ---------- */
const BUDGET = 100, RESPIN = 3;
const PRICES = [[54, 1], [60, 2.4], [65, 4], [72, 7], [80, 12], [85, 17], [90, 24], [95, 32], [99, 40]];
// height and endurance cost the same for everyone, so the price never gives them away
const price = (k, v) => k === 'ht' || k === 'en' ? 5 : Math.round(curve(v, PRICES));
let FLOOR = null; // the most the cheapest part of each kind can cost, whatever you spin
function floors() {
  if (FLOOR) return FLOOR; FLOOR = { ht: 5, en: 5 };
  SK.forEach((k, i) => { FLOOR[k] = Math.max(...KEYS.map(q => Math.min(...DB.pools[q].p.map(r => price(k, r[11 + i]))))); });
  return FLOOR;
}
const reserve = open => sum(open, k => floors()[k]);
// what you may spend on part k now and still be sure to fill every other slot
const maxSpend = (money, open, k) => money - reserve(open.filter(x => x !== k));

/* ---------- turning seven parts into a player ---------- */
const posOf = ht => ht <= 75 ? 'PG' : ht <= 77 ? 'SG' : ht <= 80 ? 'SF' : ht <= 82 ? 'PF' : 'C';
function build(v) {
  const h = clamp(v.ht, 66, 90) - 78.5;
  const e = {
    sh: v.sh,
    fi: v.fi + h * .55,
    pl: v.pl - h * .55,
    re: v.re + h * 1.0,
    de: v.de + h * .6
  };
  for (const k of SK) e[k] = clamp(e[k], 25, 99);
  // Elite skills are worth more than the same points spread around.
  const w = { sh: .23, fi: .24, pl: .2, re: .13, de: .2 };
  const avg = sum(SK, k => w[k] * e[k]);
  const peak = SK.map(k => e[k]).sort((a, b) => b - a);
  const mix = avg * .78 + (peak[0] + peak[1]) / 2 * .22;
  const ovr = Math.round(clamp(curve(mix, [[45, 44], [60, 57], [68, 64], [74, 68], [79, 71], [83, 74.5], [86, 78], [89, 82], [91.5, 86.5], [93.5, 91], [95, 95], [97, 99]]), 42, 99));
  const imp = (ovr - 71.5) / 2.45 + Math.max(0, ovr - 84) * .18;                       // total impact per 100 possessions
  const offLean = (e.sh * .37 + e.fi * .33 + e.pl * .3) - (e.de * .7 + e.re * .3);
  const d = clamp(imp * .36 - offLean * .055, -3.5, 5.5);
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
  const usg = clamp(12 + (s36[0] - 8) * .8, 11, 34);
  return { e, ovr, o, d, s36, usg, pos: posOf(v.ht), ht: v.ht, en: v.en };
}
const htStr = i => `${Math.floor(i / 12)}'${i % 12}"`;
const cm = i => Math.round(i * 2.54);

/* ---------- the rest of the class: built with the same seven spins ---------- */
const FIRST = 'Malik,Jordan,Tariq,Devon,Isaiah,Marcus,Elijah,Andre,Cole,Trey,Jaden,Micah,Quincy,Darnell,Xavier,Roman,Theo,Kofi,Luka,Mateo,Nikola,Emil,Oskar,Bilal,Amadou,Sekou,Ousmane,Hugo,Leo,Felix,Terrence,Caleb,Dorian,Rashad,Khalil,Omar,Zion,Kendrick,Silas,Jalen,Brice,Dante,Grant,Owen,Wesley,Tobias,Ivan,Milos,Kaito,Mamadou,Aron,Birkir,Cassius,Deshawn,Ezra,Finn,Gideon,Hakim,Idris,Jericho,Kian,Lamar,Maceo,Nico,Otis,Percy,Remy,Solomon,Tyrell,Ulysses,Vince,Winston,Zane,Booker,Cyrus,Duke,Ellis,Maverick,Rocco,Sterling'.split(',');
const LAST = 'Whitlock,Okafor,Bancroft,Delacroix,Pruitt,Vance,Mbaye,Holloway,Stanković,Rowe,Castellano,Abara,Kincaid,Lindqvist,Merritt,Okonkwo,Sinclair,Tate,Underhill,Varga,Wilder,Yates,Zeller,Ashby,Beaumont,Crowder,Diallo,Ellison,Fontaine,Gaines,Hargrove,Ibarra,Jennings,Keita,Lockhart,Marchetti,Nwosu,Osei,Pemberton,Quarles,Rutledge,Sorrell,Traoré,Upshaw,Valentine,Winslow,Drummer,Bell,Cross,Petrov,Archer,Blackwood,Calloway,Dempsey,Everhart,Frost,Goldwyn,Hawthorne,Jónsson,Kingsley,Langston,Mercer,Northcutt,Overton,Prince,Ransom,Steele,Thorne,Voss,Wolfe,Knight,Baptiste,Sharp,Storm,Bright,Castle,Fields,Rivers,Banks,Stone'.split(',');
let REAL = null; // never hand out the name of somebody in the database
function madeUp(max) {
  if (!REAL) { REAL = new Set(DB.people.map(p => p[0])); for (const t in DB.teams) DB.teams[t].r.forEach(x => REAL.add(x[0])); }
  let n; do n = pick(FIRST) + ' ' + pick(LAST); while (REAL.has(n) || (max && n.length > max)); return n;
}
function rookie(used, budget) {
  let n; do n = madeUp(); while (used.has(n)); used.add(n);
  const savvy = Math.pow(rnd(), 2.6);                    // most of the class spins blind, a few know ball
  const left = PARTS.map(p => p.k), v = {}, from = {}; let money = BUDGET;
  const thrift = budget ? .3 + savvy * .5 + rnd() * .35 : 0;   // how much a price tag bothers him
  while (left.length) {
    const ps = pool(spin()).players;
    let best = null;
    const looks = 1 + Math.floor(savvy * 7);
    for (let i = 0; i < looks; i++) {
      const c = pick(ps), k = pick(left);
      const val = k === 'ht' ? 60 + rnd() * 20 : k === 'en' ? 58 + rnd() * 20 : c.v[k];
      const cost = budget ? price(k, c.v[k]) : 0; if (budget && cost > maxSpend(money, left, k)) continue;
      const worth = val - cost * thrift; if (!best || worth > best.worth) best = { c, k, worth, cost };
    }
    if (!best) { const k = left[0], c = ps.slice().sort((a, b) => price(k, a.v[k]) - price(k, b.v[k]))[0]; best = { c, k, cost: price(k, c.v[k]) }; }
    money -= best.cost;
    v[best.k] = best.c.v[best.k]; from[best.k] = best.c.n; left.splice(left.indexOf(best.k), 1);
  }
  const b = build(v);
  return { n, v, from, b, pos: b.pos };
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
  return Math.min(top, cap);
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
  tm.net = 14 * Math.tanh((O + D + (tm.chem || 0)) / 13) - tm.crowd * .07;
  return tm;
}
const ranked = T => Object.values(T).sort((a, b) => b.net - a.net);

/* ---------- draft night ---------- */
function draftClass(me, budget) {
  const used = new Set([me.n]);
  const c = Array.from({ length: 60 }, () => rookie(used, budget));
  c.push({ n: me.n, v: me.v, b: me.b, pos: me.b.pos, me: true });
  c.forEach(x => { x.look = x.b.ovr + gauss() * 1.6; });    // what scouts think they see
  return c;
}
function runDraft(T, cls) {
  const st = ranked(T).reverse(); const lot = st.slice(0, 14);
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
function asPlayer(c) { const b = c.b; return { n: c.n, pos: c.pos, ht: b.ht, ovr: b.ovr, o: b.o, d: b.d, bm: 0, s36: b.s36, usg: b.usg, rk: true, me: !!c.me, en: b.en }; }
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
  return { day: 0, g, log: [], tot: [0, 0, 0, 0, 0], min: 0, gp: 0, gp20: 0, out: 0, news: [], teams: [myTeam(T).t], trust: 0, fans: 0, inj: null, rest: 0, fine: 0 };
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
function simDay(T, S) {
  const mt = myTeam(T), p = mt.r.find(x => x.me); const d = S.day; let mine = null;
  for (const [h, a] of S.g[d]) {
    const H = T[h], A = T[a]; const isMe = H === mt || A === mt;
    let mg;
    if (isMe) {
      const home = H === mt, opp = home ? A : H;
      const dur = durable(p.en);
      if (!S.out) {
        const pr = (.021 - .0155 * dur) * (p.m / 30) * (S.push ? 1.6 : 1);
        if (rnd() < pr) { S.out = 2 + Math.floor(-Math.log(rnd()) * (9 - 5 * dur)); S.out = Math.min(S.out, 38); S.inj = pick(['Ankle sprain', 'Hamstring strain', 'Knee soreness', 'Bruised hip', 'Back spasms', 'Calf strain']); S.news.push({ d, k: 'inj', t: `${S.inj}. Out ${S.out} game${S.out > 1 ? 's' : ''}.` }); }
      }
      let sit = false, why = '';
      if (S.out > 0) { sit = true; why = S.inj; S.out--; }
      else if (S.rest && d % 9 === 4) { sit = true; why = 'Rest'; }
      else if (S.shut && d > S.shut) { sit = true; why = 'Shut down'; }
      let use = mt.net;
      if (sit) use -= Math.max(-3, (p.o + p.d + 2) * p.m / 48);
      const tired = !sit && p.m > 30 ? (p.m - 30) * .05 * (1 - dur) * (d / 82) * 2 : 0;
      let box = null, m = 0;
      if (!sit) {
        m = clamp(p.m + gauss() * 2.6, 1, 44); box = boxLine(p, m * (1 - tired * .03), mt);
        use += (box[0] / Math.max(1, p.s36[0] * p.m / 36) - 1) * 2.2 * p.m / 36 - tired;
      }
      mg = (use - opp.net) + (home ? 2.2 : -2.2) + gauss() * 12.3;
      mg = Math.round(mg) || (rnd() < .5 ? 1 : -1);
      const base = 114 + gauss() * 9; let my = Math.round(base + mg / 2), op = my - mg;
      if (box && box[0] > my * .72) box[0] = Math.round(my * .72);
      mine = { d, o: opp.t, home, w: mg > 0, my, op, box, m: Math.round(m), sit: why, t: mt.t };
      if (box) { S.gp++; if (m >= 20) S.gp20++; S.min += m; box.forEach((x, i) => S.tot[i] += x); }
      S.log.push(mine);
      if (!home) mg = -mg;
    } else mg = margin(H, A, 2.2);
    if (mg > 0) { H.w++; A.l++; } else { A.w++; H.l++; }
  }
  S.day++; if (S.day === 82 && S.fresh === .5) { p.bonus = (p.bonus || 0) + 4; rotate(mt); } return mine;
}
const avg = S => S.tot.map(x => S.gp ? x / S.gp : 0);
const standings = (T, conf) => Object.values(T).filter(t => !conf || t.conf === conf).sort((a, b) => b.w - a.w || b.net - a.net);
const seedOf = (T, t) => standings(T, T[t].conf).indexOf(T[t]) + 1;

/* ---------- agent calls ---------- */
/* Each call: who is on the line, what they say, three answers. run() applies the effect and returns the result text. */
function storyCall(T, S, slot) {
  const mt = myTeam(T), p = meOf(T), dep = vsDepth(p, mt.r), a = avg(S);
  const last = n => n ? n.split(' ').slice(1).join(' ') || n : 'the starter';
  const seed = seedOf(T, mt.t), pct = mt.w / Math.max(1, mt.w + mt.l);
  const star = p.m >= 30 && p.ovr >= 80;
  if (slot === 0) {
    if (p.m < 27) return {
      id: 'minutes', from: 'agent', title: 'About your minutes',
      lines: [`You're at ${Math.round(p.m)} minutes a night. ${dep.rival && dep.d < 0 ? `${last(dep.rival)} is ahead of you, and the coach isn't hiding it.` : `The coach is bringing you along slowly.`}`, `I can call the front office, or you can handle it yourself. How do you want to play this?`],
      opts: [['coach', 'Talk to the coach', 'You go in, not me'], ['gm', 'Call the GM', 'Faster, but coaches hate it'], ['quiet', 'Stay quiet and work', 'Let your play say it']]
    };
    if (star && p.m >= 32) return {
      id: 'load', from: 'agent', title: 'The medical staff called',
      lines: [`They want to sit you on some back-to-backs. You're playing ${Math.round(p.m)} minutes a night as a rookie.`, `Careful though. You need 65 games to be eligible for MVP and All-NBA.`],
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
      const to = pick(r.slice(16)); return { id: 'dealt', from: 'agent', title: 'Sit down for a second', to: to.t, lines: [`You've been traded to the ${to.n}.`, `They needed your spot to get a veteran for the playoff run. It's not about you. It just never feels that way.`], opts: [['go', 'Pack a bag', 'You report tomorrow'], ['thanks', 'Thank the fans first', 'Leave it on good terms'], ['bitter', 'Let them regret it', 'Say it to a reporter']] };
    }
    if (!contender) return {
      id: 'deadline', from: 'agent', title: 'Deadline call', to: suit.t,
      lines: [`The ${suit.n} asked about you. They're ${suit.w}–${suit.l} and they think they can win it all.`, `You're on a rookie deal, so the team decides, not us. ${p.ovr >= 82 ? `And they won't give up a player like you without a fight.` : `But I can lean on them.`}`],
      opts: [['stay', 'I\'m staying here', 'Build something'], ['push', 'Push for it quietly', 'Private. It might not work.'], ['public', 'Go public', 'More pressure, and a fine']]
    };
    return {
      id: 'reporter', from: 'agent', title: 'A reporter has a story',
      lines: [`Somebody in your locker room says you and a teammate aren't talking. It runs tonight.`, `You're ${mt.w}–${mt.l}. Last thing this team needs is noise.`],
      opts: [['deny', 'Deny it on record', 'Kill the story'], ['talk', 'Sort it out with him', 'Face to face, no press'], ['nocom', 'No comment', 'It might blow over']]
    };
  }
  if (seed > 11 && pct < .4 && !S.out && p.m >= 18) return {
    id: 'tank', from: 'agent', title: 'They want to shut you down',
    lines: [`You're ${mt.w}–${mt.l}. The front office wants a high pick, and you're winning them games they'd rather lose.`, `They'll call it a sore knee. Your knee is fine.`],
    opts: [['sit', 'Go along with it', 'Healthy, and done for the year'], ['fight', 'Refuse to sit', 'You were drafted to play'], ['less', 'Meet in the middle', 'Play, but fewer minutes']]
  };
  return {
    id: 'knock', from: 'agent', title: 'That knock you\'re carrying',
    lines: [`The trainers want you to skip two weeks and be fresh for April.`, `You're ${seed}${['th', 'st', 'nd', 'rd'][seed] || 'th'} in the ${mt.conf}. ${seed <= 6 ? `The seed looks safe.` : `Every game matters from here.`} Your body, your call.`],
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
    team: SHORT(t.n), city: t.n.slice(0, -SHORT(t.n).length - 1), shv: P.sh ? P.sh.val : 0, sh: nm('sh'), fi: nm('fi'), pl: nm('pl'), re: nm('re'), de: nm('de') };
}
const STORY = { minutes: .4, load: .4, role: .35, dealt: 1, deadline: .5, reporter: .3, tank: .6, knock: .3 };
function nextCall(T, S, slot, who = {}) {
  const story = storyCall(T, S, slot), seen = who.seen || [], fresh = !seen.includes(story.id);
  if (rnd() < (STORY[story.id] || .4) * (fresh || story.id === 'dealt' ? 1 : .6)) return story;
  const c = situation(T, S, who), fit = root.CALLS.list.filter(r => r[1].includes(slot) && !(S.news || []).some(x => x.id === r[0]) && r[2](c));
  const unseen = fit.filter(r => !seen.includes(r[0])), list = unseen.length ? unseen : fit;
  // calls that need a special moment come first when that moment is here
  const rare = list.filter(r => r[2] !== list[0][2] && !/^\(\) =>|any/.test(r[2].toString())), row = pick(rare.length && rnd() < .55 ? rare : list), F = s => root.CALLS.fill(s, c);
  return { id: row[0], gen: 1, c, from: 'agent', title: F(row[3]), lines: [F(row[4]), F(row[5])], opts: row[6].map((o, i) => [String(i), F(o[0]), F(o[1])]) };
}
function effect(T, S, fx) {
  const p = meOf(T), t = myTeam(T), out = []; const before = Math.round(p.m); let bonus = 0;
  for (const w of fx.split(' ').filter(Boolean)) {
    const [, k, v] = w.match(/^(\$|[a-z]+)(-?[\d.]*)$/), x = +v || 0;
    if (k === 'm') bonus += x;
    else if (k === 't') { S.trust += x; bonus += x * .5; out.push([x > 0, x > 0 ? 'Coach trusts you more' : 'Coach trusts you less']); }
    else if (k === 'c') { t.chem = (t.chem || 0) + x * .8; out.push([x > 0, x > 0 ? 'Team chemistry up' : 'Team chemistry down']); }
    else if (k === 'f' && x) { S.fans += x * .6; out.push([x > 0, x > 0 ? (x >= 5 ? 'Fans love it' : 'More fans') : 'Fewer fans']); }
    else if (k === 's') { p.s36[0] *= 1 + x / 100; p.o += x * .035; out.push([x > 0, x > 0 ? 'Scoring up' : 'Scoring down']); }
    else if (k === 'a') { p.s36[2] *= 1 + x / 100; p.o += x * .015; out.push([x > 0, 'Assists up']); }
    else if (k === 'r') { p.s36[1] *= 1 + x / 100; out.push([true, 'Rebounds up']); }
    else if (k === 'd') { p.d += x; out.push([x > 0, x > 0 ? 'Defense up' : 'Defense down']); }
    else if (k === '$') { S.cash = (S.cash || 0) + x; out.push([x > 0, `${x > 0 ? '+' : '−'}$${Math.abs(x)}K`]); }
    else if (k === 'out') { if (!(S.out > 0)) S.inj = 'Rest'; S.out = Math.max(S.out, x); out.push([false, `Out ${S.out} game${S.out > 1 ? 's' : ''}`]); }
    else if (k === 'risk') { S.push = 1; out.push([false, 'Higher injury risk']); }
    else if (k === 'rest') { S.rest = 1; out.push([true, 'Rest days, fewer games']); }
    else if (k === 'fresh') { S.fresh = Math.max(S.fresh || 0, .6); out.push([true, 'Fresher for April']); }
  }
  p.bonus = clamp((p.bonus || 0) + bonus, -14, 14); rotate(t); const now = Math.round(p.m);
  if (now !== before) out.unshift([now > before, `${now > before ? '+' : '−'}${Math.abs(now - before)} minute${Math.abs(now - before) > 1 ? 's' : ''} a night`]);
  return out;
}
function trade(T, S, to, sell) {
  const from = myTeam(T), p = meOf(T), dst = T[to];
  from.r.splice(from.r.indexOf(p), 1);
  // the return: a rotation player close to the salary and the value, picks cover the rest
  const back = sell ? dst.r.filter(x => !x.rk && x.ovr >= p.ovr).sort((a, b) => Math.abs(a.ovr - p.ovr - 3) - Math.abs(b.ovr - p.ovr - 3))[0] : dst.r.slice().sort((a, b) => b.ovr - a.ovr).slice(1).filter(x => !x.rk && x.ovr <= Math.max(p.ovr - 5, 66)).sort((a, b) => Math.abs(a.ovr - (p.ovr - 5)) - Math.abs(b.ovr - (p.ovr - 5)))[0];
  if (back) { dst.r.splice(dst.r.indexOf(back), 1); from.r.push(back); }
  p.bonus = 0; dst.r.push(p); rotate(from); rotate(dst); S.teams.push(to);
  S.news.push({ d: S.day, k: 'trade', t: `Traded to the ${dst.n}${back ? ` for ${back.n}${sell ? '' : ' and picks'}` : ''}.` });
  return back;
}
function answer(T, S, call, k) {
  if (call.gen) {
    const o = root.CALLS.list.find(r => r[0] === call.id)[6][+k], won = o.length === 4 || rnd() < o[2], [text, fx] = o.length === 4 ? [o[2], o[3]] : won ? [o[3], o[4]] : [o[5], o[6]];
    const fxl = effect(T, S, fx); S.news.push({ d: S.day, k: 'call', id: call.id, a: k, good: won, t: call.title });
    return { good: won, t: root.CALLS.fill(text, call.c), fx: fxl };
  }
  const mt = myTeam(T), p = meOf(T); const b = n => { p.bonus = (p.bonus || 0) + n; rotate(mt); };
  const before = Math.round(p.m); const now = () => Math.round(p.m);
  const mv = () => now() > before ? `You go from ${before} to ${now()} minutes a night.` : now() < before ? `You drop from ${before} to ${now()} minutes a night.` : `Your minutes stay at ${now()}.`;
  const dep = vsDepth(p, mt.r); let good = true, t = '';
  switch (call.id + ':' + k) {
    case 'minutes:coach': if (rnd() < clamp(.62 + dep.d * .03, .25, .9)) { b(4.5); S.trust++; t = `He respected that you came in yourself. ${mv()}`; } else { b(1); good = false; t = `He heard you out, then told you to defend better. ${mv()}`; } break;
    case 'minutes:gm': if (rnd() < clamp(.5 + dep.d * .035, .15, .85)) { b(6.5); S.trust--; t = `The GM made a call and the coach got the message. He's not happy about it. ${mv()}`; } else { b(-3); S.trust -= 2; good = false; t = `The coach found out who called. ${mv()}`; } break;
    case 'minutes:quiet': { const x = avg(S), pace = p.s36[0] ? x[0] / Math.max(.1, p.s36[0] * p.m / 36) : 1; if (pace > .97 || rnd() < .35) { b(3); S.trust++; t = `Two weeks later the coach brought it up on his own. ${mv()}`; } else { good = false; t = `Nobody noticed. ${mv()}`; } break; }
    case 'load:rest': S.rest = 1; mt.chem = (mt.chem || 0) + .3; rotate(mt); t = `You'll sit roughly one game in nine from here. Keep an eye on 65.`; break;
    case 'load:play': S.push = 1; S.fans++; t = `The fans love it. The trainers don't. Your injury risk goes up.`; break;
    case 'load:some': b(-3); t = `Everyone can live with that. ${mv()}`; break;
    case 'role:shots': p.s36 = p.s36.map((x, i) => i === 0 ? x * 1.12 : i === 2 ? x * .92 : x); p.usg += 2.5; mt.chem = (mt.chem || 0) - .5; rotate(mt); S.fans++; t = `The plays are yours now. More points, and a little less for everybody else.`; break;
    case 'role:glue': p.s36 = p.s36.map((x, i) => i === 0 ? x * .92 : x * 1.1); mt.chem = (mt.chem || 0) + .9; b(1.5); S.trust++; t = `The locker room noticed before the box score did. The team plays better with you.`; break;
    case 'role:whatever': mt.chem = (mt.chem || 0) + .4; b(1); S.trust++; t = `Right answer. ${mv()}`; break;
    case 'deadline:stay': S.fans += 2; mt.chem = (mt.chem || 0) + .5; rotate(mt); t = `You told them you're not going anywhere. It leaked, and the arena stood up for you the next night.`; break;
    case 'deadline:push': case 'deadline:public': {
      const pub = k === 'public'; const pr = clamp((pub ? .72 : .5) - Math.max(0, p.ovr - 78) * .025, .15, .8);
      if (pub) { S.fine = 150000; S.fans -= 2; }
      const fine = pub ? ` The league fined you $150,000.` : '';
      if (rnd() < pr) { const o = mt.n; const back = trade(T, S, call.to); t = `Done. You're heading to the ${T[call.to].n}${back ? ` for ${back.n} and picks` : ''}.${fine} You'll play about ${Math.round(meOf(T).m)} minutes a night.`; }
      else { good = false; if (pub) { b(-3); S.trust -= 2; mt.chem = (mt.chem || 0) - .8; rotate(mt); t = `The deadline passed and you're still here.${fine} They booed you at home. ${mv()}`; } else { t = `They wanted too much and the deadline passed. Nobody outside the building ever knew.`; } } break; }
    case 'dealt:go': case 'dealt:thanks': case 'dealt:bitter': { trade(T, S, call.to, true); const q = meOf(T), M = Math.round(q.m); if (k === 'thanks') { S.fans += 2; t = `They ran a tribute video for a rookie. On your new team you'll play about ${M} minutes.`; } else if (k === 'bitter') { S.fans--; q.s36 = q.s36.map((x, i) => i === 0 ? x * 1.06 : x); t = `The quote went everywhere. Now you have to back it up, in about ${M} minutes a night.`; } else t = `New city, new number, about ${M} minutes a night.`; break; }
    case 'reporter:deny': if (rnd() < .6) { t = `The story died in a day.`; mt.chem = (mt.chem || 0) + .2; } else { good = false; mt.chem = (mt.chem || 0) - .7; t = `Then a teammate confirmed it. Now it looks like you lied.`; } rotate(mt); break;
    case 'reporter:talk': mt.chem = (mt.chem || 0) + .9; S.trust++; rotate(mt); t = `Twenty minutes in the film room and it was over. The team looks looser.`; break;
    case 'reporter:nocom': if (rnd() < .5) t = `By the weekend everyone was talking about something else.`; else { good = false; mt.chem = (mt.chem || 0) - .5; rotate(mt); t = `Silence made it bigger. It hung around for weeks.`; } break;
    case 'tank:sit': S.shut = S.day - 1; t = `Season over after ${S.gp} games. ${S.gp20 < 65 ? `That also ends any shot at All-NBA.` : ''}`; break;
    case 'tank:fight': S.fans += 3; b(2); S.trust--; t = `You played, and the building got loud for the first time in months. ${mv()}`; break;
    case 'tank:less': b(-6); t = `Nobody's thrilled, nobody's angry. ${mv()}`; break;
    case 'knock:skip': if (!S.out) S.inj = 'Rest'; S.out = Math.max(S.out, 6); S.fresh = 1; t = `You'll miss ${S.out} games and go into April with fresh legs.`; break;
    case 'knock:through': S.push = 1; S.fans++; t = S.out ? `You'll be back the day you're cleared, about ${S.out} game${S.out > 1 ? 's' : ''} from now.` : `You're out there every night. If it goes, it goes.`; break;
    case 'knock:manage': b(-4); S.fresh = .5; t = `Sensible. ${mv()}`; break;
  }
  S.news.push({ d: S.day, k: 'call', id: call.id, a: k, good, t: call.title + ': ' + (call.opts.find(o => o[0] === k) || [])[1] });
  return { good, t };
}

/* ---------- league numbers and awards ---------- */
function field(T, S) { // everybody's season line
  const out = [];
  for (const t in T) for (const p of T[t].r) {
    if (p.me) { const a = avg(S); out.push({ me: true, n: p.n, t, rk: true, pos: p.pos, gp: S.gp, m: S.gp ? S.min / S.gp : 0, s: a, o: p.o, d: p.d, ovr: p.ovr, elig: S.gp20 >= 65, st: S.log.filter(g => g.box && g.m >= 24).length }); continue; }
    if (p.m < 8) continue;
    const gp = rnd() < .3 ? 40 + Math.floor(rnd() * 25) : 65 + Math.floor(rnd() * 17);
    const cr = 1 - clamp(T[t].crowd * .006, 0, .16), m = p.m;
    out.push({ n: p.n, t, rk: !!p.rk, pos: p.pos, gp, m, s: p.s36.map((x, i) => x * m / 36 * (i ? 1 : cr) * (1 + gauss() * .05)), o: p.o + gauss() * .5, d: p.d + gauss() * .4, ovr: p.ovr, elig: gp >= 65 });
  }
  return out;
}
function awards(T, S) {
  const F = field(T, S), wins = t => T[t].w;
  F.forEach(x => {
    const box = x.s[0] + x.s[1] * 1.1 + x.s[2] * 1.4 + x.s[3] * 2 + x.s[4] * 2;
    x.val = (x.o + x.d + 1.5) * x.m / 36 * 2.1 + box * .42;
    if (x.me) x.val += S.fans * .25;
    x.mvp = x.val + (wins(x.t) - 41) * .2; x.dp = x.d * 2.6 * x.m / 34 + x.s[3] * 1.2 + x.s[4] * 1.7 + (wins(x.t) - 41) * .05;
  });
  const by = (k, f) => F.filter(f || (() => true)).sort((a, b) => b[k] - a[k]);
  const el = x => x.elig, strip = x => ({ n: x.n, t: x.t, me: x.me, s: x.s.map(v => +v.toFixed(1)), gp: x.gp });
  const mvp = by('mvp', el), dp = by('dp', el), roy = by('val', x => x.rk && x.gp >= 30);
  const nba = F.filter(el).sort((a, b) => (b.val - (b.rk ? 5 : 0)) - (a.val - (a.rk ? 5 : 0))).slice(0, 15); const sixth = by('val', x => x.gp >= 50 && x.m < 28.5 && x.m > 14 && (!x.me || x.st < S.gp / 2));
  const lead = ['Points', 'Rebounds', 'Assists', 'Steals', 'Blocks'].map((n, i) => { const L = F.filter(x => x.gp >= 58).sort((a, b) => b.s[i] - a.s[i]); const r = L.findIndex(x => x.me); return { n, rank: r < 0 ? null : r + 1, top: strip(L[0]), i }; });
  const at = (L) => { const i = L.findIndex(x => x.me); return i < 0 ? null : i + 1; };
  return {
    mvp: mvp.slice(0, 5).map(strip), mvpRank: at(mvp), dpoy: dp.slice(0, 5).map(strip), dpoyRank: at(dp), roy: roy.slice(0, 5).map(strip), royRank: at(roy),
    six: sixth.slice(0, 3).map(strip), sixRank: at(sixth),
    allNba: at(nba) ? Math.ceil(at(nba) / 5) : 0, allDef: at(dp.slice(0, 10)) ? Math.ceil(at(dp.slice(0, 10)) / 5) : 0, allRook: at(roy.slice(0, 10)) ? (at(nba) ? 1 : Math.ceil(at(roy.slice(0, 10)) / 5)) : 0,
    lead, elig: S.gp20 >= 65
  };
}
function allStar(T, S) { // checked at the break
  const F = field(T, S); const t = myTeam(T); const c = F.filter(x => T[x.t].conf === t.conf);
  c.forEach(x => x.val = (x.o + x.d + 1.5) * x.m / 36 * 2.1 + (x.s[0] + x.s[1] * 1.1 + x.s[2] * 1.4 + x.s[3] * 2 + x.s[4] * 2) * .42 + (x.me ? S.fans * .4 - Math.max(0, S.day * .7 - S.gp) * .3 - 2 : 0));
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
function playGame(T, S, P, sr) {
  const n = sr.g.length, homeA = [1, 1, 0, 0, 1, 0, 1][n]; const mt = myTeam(T); const A = T[sr.a], B = T[sr.b];
  let ea = 0, eb = 0, box = null, m = 0;
  const mine = A === mt || B === mt;
  if (mine) {
    const p = meOf(T);
    if (S.shut || S.out > 0) { if (S.out > 0) S.out--; const x = -Math.max(-3, (p.o + p.d + 2) * p.m / 48); if (A === mt) ea += x; else eb += x; }
    else {
    m = clamp(p.m * (p.ovr >= 78 ? 1.08 : .94) + gauss() * 2.4, 0, 45); box = boxLine(p, m, mt);
    const e = (box[0] / Math.max(1, p.s36[0] * p.m / 36) - 1) * 2.6 * m / 36 + (S.fresh || 0) * .9; if (A === mt) ea += e; else eb += e; }
  }
  let mg = Math.round((A.net - B.net) * 1.12 + ea - eb + (homeA ? 2.6 : -2.6) + gauss() * 11.6) || (rnd() < .5 ? 1 : -1);
  const my = Math.round(109 + gauss() * 8 + mg / 2); sr.w[mg > 0 ? 0 : 1]++;
  const g = { a: my, b: my - mg, m: Math.round(m) }; if (box) { g.box = box; P.box = P.box || { gp: 0, t: [0, 0, 0, 0, 0], hi: 0 }; P.box.gp++; box.forEach((x, i) => P.box.t[i] += x); P.box.hi = Math.max(P.box.hi, box[0]); }
  sr.g.push(g); if (Math.max(...sr.w) === 4) sr.win = sr.w[0] === 4 ? sr.a : sr.b;
  return g;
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
  for (const k in DB.pools) for (const r of DB.pools[k].p) { let d = 0; for (let i = 0; i < 5; i++) d += Math.pow((r[3 + i] - a[i]) * w[i], 2); if (!best || d < best.d) best = { d, n: DB.people[r[0]][0], y: r[1], s: r.slice(3, 8), t: DB.pools[k].n }; }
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
  sc = Math.round(clamp(sc, 1, 100));
  const L = [[92, 'The greatest rookie season ever'], [80, 'A legend by April'], [66, 'Franchise player'], [52, 'A star is born'], [40, 'They found a starter'], [28, 'Solid rotation guy'], [17, 'End of the bench'], [0, 'Out of the league by June']];
  return { sc, t: L.find(x => (A.allNba ? Math.max(sc, 40) : sc) >= x[0])[1], add, champ, rounds, inPo };
}
const api = { madeUp, BUDGET, RESPIN, price, reserve, maxSpend, floors, SK, PARTS, POS, POSN, RN, init, pool, spin, card, build, league, draftClass, runDraft, join, myTeam, meOf, vsDepth, earned, rotate, newSeason, simDay, avg, standings, seedOf, nextCall, answer, situation, awards, allStar, bracket, playGame, mySeries, finishRound, twin, verdict, ranked, htStr, cm, clamp, pick, gauss, sum, durable, rnd };
if (typeof module !== 'undefined') { module.exports = api; root.CALLS = require('./calls.js'); } else root.E = api;
})(typeof window !== 'undefined' ? window : globalThis);
