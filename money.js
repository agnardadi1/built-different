/* Followers and money. No page code in here, so it can be tested in Node.
   Followers: S.se.fol while a season is on, S.car.fol between seasons. Money: S.car.bank, in millions of dollars. */
(function (root) {
'use strict';
const E = root.E || (typeof require !== 'undefined' ? require('./engine.js') : null), CC = () => root.C;
const { rnd, gauss, clamp, sum } = E;
const curve = (x, p) => { if (x <= p[0][0]) return p[0][1]; for (let i = 1; i < p.length; i++) if (x <= p[i][0]) { const [a, b] = p[i - 1], [c, d] = p[i]; return b + (d - b) * (x - a) / (c - a); } return p[p.length - 1][1]; };
const tidy = n => { n = Math.max(0, Math.round(n)); const k = n >= 1e6 ? 1e4 : n >= 1e4 ? 100 : 10; return Math.round(n / k) * k; };
const r3 = x => Math.round(x * 1000) / 1000;

/* ---------- fans ---------- */
const START = 40000, draftFans = pick => pick ? Math.round(curve(pick, [[1, 600000], [3, 380000], [8, 180000], [14, 95000], [30, 32000], [60, 8000]])) : 4000;
const fol = S => S.se && S.se.fol !== undefined ? S.se.fol : S.car && S.car.fol !== undefined ? S.car.fol : S.car && S.car.hist.length ? guess(S) : draftFans(S.pick);
function guess(S) { let n = draftFans(S.pick); for (const h of S.car.hist) n += h.gp * per(h.a) + prizes(n, h); return tidy(n); } // a save from before followers existed
const per = b => 105 * Math.exp(.145 * Math.min(48, b[0] + b[1] * .4 + b[2] * .6)); // what one game like this is worth
function prizes(n, h) { n /= 1 + n / 9e6; // the more people know you, the fewer are left to win over
  const has = x => h.add.some(y => y.startsWith(x)); return (has('MVP') ? 5e5 + n * .1 : 0) + (h.champ ? 2e5 + n * .06 : 0) + (has('All-Star') ? 5e4 + n * .02 : 0) + (has('Rookie of the Year') ? 15e4 : 0) + (has('All-NBA') ? 4e4 : 0); }
function open(S) { const se = S.se; if (se.fol === undefined) se.fol = S.car ? (S.car.fol === undefined ? fol(S) : S.car.fol) : draftFans(S.pick); se.fol0 = se.fol; return se.fol; } // at the start of a season, before anything else moves the number
function game(S, g) { // after every game. Returns how many he won or lost
  const se = S.se; if (se.fol === undefined) open(S); let d = -se.fol * .0006; if (g && g.box) d += per(g.box) * (S.parts && S.parts.fi && S.parts.fi.st === 1 ? 1.3 : 1) * (g.w ? 1.15 : .85) * (1 + clamp(se.fans || 0, -4, 6) * .04); se.fol = Math.max(500, se.fol + d); return d;
}
function fromChoice(se, x) { // the f in a call. se is the season, x is the old size of the effect
  if (se.fol === undefined) se.fol = START; const d = tidy(Math.abs(x) * Math.max(1500, .016 * se.fol / (1 + se.fol / 2e7))) * Math.sign(x); se.fol = Math.max(500, se.fol + d); return [d > 0, `${d > 0 ? '+' : '−'}${fmt(Math.abs(d))} fans`];
}
const votes = se => (se.fans || 0) * .2 + (se.fol === undefined ? 0 : clamp((Math.log10(Math.max(1000, se.fol)) - 5.7) * .8, -.5, 1.5)); // same size as the old hidden number
const draw = S => clamp((Math.log10(Math.max(1000, fol(S))) - 4.5) / 3.2, 0, 1);
const fmt = n => { const a = Math.abs(n), f = (x, u) => (x >= 100 ? Math.round(x) : Math.round(x * 10) / 10).toString() + u; return a >= 999500 ? f(n / 1e6, 'M') : a >= 1000 ? f(n / 1000, 'K') : String(Math.round(n)); };

/* ---------- money ---------- */
const usd = x => { const a = Math.abs(x), s = x < 0 ? '−' : ''; return a >= 99.95 ? `${s}$${a >= 999.5 ? (a / 1000).toFixed(2) + 'B' : Math.round(a) + 'M'}` : a >= .9995 ? `${s}$${a.toFixed(1)}M` : a < .0005 ? '$0' : `${s}$${Math.round(a * 1000)}K`; };
const infl = S => CC().cap(S) / 165, STEP = [0, 1, 3.5, 9], level = (S, k) => { const c = S.car; return c && c.staff && c.staff[k] >= c.year ? (c.lvl || {})[k] || 1 : 0; }, price = (S, k, l) => r3(Math.round((STAFF[k] || BUY[k]).p * (STAFF[k] ? STEP[l || Math.min(3, level(S, k) + 1)] - STEP[l ? 0 : level(S, k)] : 1) * infl(S) * 20) / 20); // staff comes in three levels. Moving up costs the difference
const STAFF = {
  train: { n: ['Skills trainer', 'Two trainers, all year', 'Your own training camp'], p: 1.2, s: l => `Summer training teaches you ${[0, 20, 32, 42][l]}% more.` },
  shoot: { n: ['Shooting coach', 'The best shooting coach there is', 'A shooting lab with cameras'], p: .9, s: l => `Your shooting grows ${[0, 25, 40, 55][l]}% faster.` },
  body: { n: ['Chef and recovery team', 'A doctor of your own', 'A whole medical team'], p: 1.5, s: l => `${[0, 20, 28, 35][l]}% fewer injuries. Age takes ${[0, 12, 18, 24][l]}% less.` },
  film: { n: ['Film guy', 'A scout for every opponent', 'Your own analytics office'], p: .5, s: l => ['', 'Your coach trusts you more, and the team clicks better.', 'More trust, and the team clicks clearly better.', 'Your coach plans the season with you.'][l] }
};
const BUY = {
  house: { n: 'A house for Mom', p: 2.5, s: 'She stops worrying. People love the story.', fans: .03 },
  gym: { n: 'Your own gym', p: 3, s: 'Practice during the season pays off 20% faster, for good.' },
  cryo: { n: 'A recovery room at home', p: 9, s: 'Ice, heat, massage and a quiet bed. Games take 6% less energy, for good.' },
  jet: { n: 'A private jet', p: 45, s: 'You sleep at home after road games. Games take 10% less energy, for good.', keep: 2 },
  camp: { n: 'A summer camp for the whole team', p: .8, s: 'Two weeks together in August. The team plays better all next season.', again: true },
  court: { n: 'Courts for kids', p: 1, s: 'You build a court in the city. Fans notice. Once a year.', fans: .05, again: true },
  school: { n: 'A school', p: 30, s: 'Three hundred kids, no tuition, your name over the door. New fans every year, and people remember it when they judge your career.', fans: .06 }
};
const INV = {
  fund: { n: 'A boring fund', s: 'Goes up a little most years. Take it out any summer.' },
  food: { n: 'A restaurant', s: 'Can make good money. Can also close with your money in it.' },
  club: { n: 'A piece of a football club', s: 'Needs $20M. Grows most years, and faster when you have a lot of fans.', min: 20 },
  app: { n: 'A startup', s: 'Locked for two years. Most of them die. A few get huge.' }
};
function wallet(S) { const c = S.car; if (c.bank === undefined) c.bank = r3(Math.max(0, (c.cash || 0) * .5 - .3 * c.hist.length)); c.staff = c.staff || {}; c.keep = c.keep || {}; c.own = c.own || {}; c.inv = c.inv || {}; return c; }
const bank = S => S.car ? wallet(S).bank : 0;
const has = (S, k) => !!(S.car && S.car.staff && S.car.staff[k] >= S.car.year), owns = (S, k) => !!(S.car && S.car.own && S.car.own[k]);
const title = (S, k, l) => STAFF[k].n[Math.max(0, (l || level(S, k) || 1) - 1)];
function hire(S, k) { const c = wallet(S), l = level(S, k), p = price(S, k); if (l > 2 || c.bank < p) return false; c.lvl = c.lvl || {}; c.bank = r3(c.bank - p); c.staff[k] = c.year; c.lvl[k] = l + 1; c.keep[k] = true; note(c, title(S, k), -p); return true; }
const renew = (S, k, on) => { wallet(S).keep[k] = !!on; }; // paid for this year either way
function buy(S, k) { // returns { ok, fans, say }
  const c = wallet(S), b = BUY[k], p = price(S, k); if (c.bank < p || (b.again ? c.own[k] === c.year : c.own[k])) return { ok: false };
  c.bank = r3(c.bank - p); c.own[k] = c.year; if (!b.again) { c.put = c.put || {}; c.put[k] = p; } if (k === 'court') c.courts = (c.courts || 0) + 1; note(c, b.n, -p); let d = 0; if (b.fans) { const n = fol(S); d = tidy(Math.max(k === 'court' ? 12000 : 3000, n * b.fans)); if (S.se && S.se.fol !== undefined) S.se.fol += d; if (c.fol !== undefined) c.fol += d; }
  return { ok: true, fans: d, say: k === 'house' ? ['mom', LINES.mom[0]] : k === 'court' && c.courts === 1 ? ['mom', LINES.mom[1]] : k === 'car' ? ['mom', LINES.mom[2]] : null };
}
const stake = S => r3(Math.floor(wallet(S).bank * .25 * 100) / 100); // a quarter of what you have
const need = (S, k) => (INV[k].min || .05) * (INV[k].min ? infl(S) : 1), canPut = (S, k) => { const c = wallet(S), i = c.inv[k]; return stake(S) >= (i ? .05 : need(S, k)) && !(i && (k === 'app' || i.last === c.year)); }; // once a summer you can add to what is already in
function put(S, k) { const c = wallet(S), a = stake(S), i = c.inv[k]; if (!canPut(S, k)) return false; c.bank = r3(c.bank - a); if (i) { i.a = r3(i.a + a); i.v = r3(i.v + a); i.last = c.year; } else c.inv[k] = { a, v: a, y: c.year, last: c.year }; return true; }
function out(S, k) { const c = wallet(S), i = c.inv[k]; if (!i || k === 'app') return 0; c.bank = r3(c.bank + i.v); delete c.inv[k]; return i.v; }
const note = (c, n, x) => { c.spent = c.spent || []; c.spent.push([n, r3(x)]); };
function settle(S, h) { // once, right after the season is written down
  if (S.car.bank === undefined) S.car.bank = r3(S.car.hist.length > 1 ? Math.max(0, ((S.car.cash || 0) - h.sal) * .5 - .3 * (S.car.hist.length - 1)) : 0);
  const c = wallet(S), se = S.se, k = infl(S), L = [], add = (n, x) => { if (Math.abs(x) >= .0005) L.push([n, r3(x)]); }, won = x => h.add.some(y => y.startsWith(x));
  if (se.fol === undefined) open(S); if (!h.fol) { se.fol = tidy(se.fol + prizes(se.fol, h)); } c.fol = se.fol; h.fol = c.fol;
  if (h.paid) return c.led; h.paid = 1;
  const before = c.bank, base = (1.5 * Math.pow(c.fol / 1e6, .75) + ((won('MVP') ? 6 : 0) + (won('All-Star') ? 1.5 : 0) + (h.champ ? 2 : 0)) * draw(S)) * k, P = root.SP ? root.SP.pay(S, h) : null, small = P ? base * .1 : base, sp = small + (P ? sum(P.L, x => x[1]) : 0), extra = (se.cash || 0) / 1000 - (se.fine || 0) / 1e6;
  const gross = h.sal + sp; add('Salary', h.sal); if (P) { for (const x of P.L) add(x[0], x[1]); add('Autographs and appearances', small); } else add('Sponsors', sp); add(extra < 0 ? 'Side business, and it cost you' : 'Side business', extra); add('Your agent', -gross * .04); add('Taxes', -gross * .96 * .4); const live = .15 * k + gross * .1 + Math.max(0, gross - 20 * k) * .06; add('Living', -live); const up = (c.own.jet ? BUY.jet.keep * k : 0); add('The jet', -up);
  for (const [n, x] of c.spent || []) if (n && x) L.push([n, x, 1]); c.spent = []; // already paid when you bought it
  c.bank = Math.max(0, r3(c.bank + gross * .96 * .6 + extra - live - up)); const news = []; let say = null; if (P && P.by) news.push([true, `You never picked a shoe company, so your agent signed ${P.by.b} for one year.`]);
  for (const i in c.inv) { // what your money did
    const v = c.inv[i], was = v.v; if (i === 'fund') { v.v = r3(was * (1 + clamp(.05 + gauss() * .06, -.12, .2))); news.push([v.v >= was, `The fund went ${v.v >= was ? 'up' : 'down'} ${usd(Math.abs(v.v - was))}.`]); }
    if (i === 'club') { v.v = r3(was * (1 + clamp(.05 + draw(S) * .06 + gauss() * .07, -.12, .25))); news.push([v.v >= was, `Your piece of the football club is ${v.v >= was ? 'up' : 'down'} ${usd(Math.abs(v.v - was))}.`]); }
    if (i === 'food') { if (rnd() < .12) { news.push([false, `The restaurant closed. ${usd(was)} is gone.`]); delete c.inv[i]; say = ['agent', LINES.agent[0]]; } else { v.v = r3(was * (.9 + rnd() * .55)); news.push([v.v >= was, `The restaurant ${v.v >= was ? 'made' : 'lost'} ${usd(Math.abs(v.v - was))}.`]); } }
    if (i === 'app') { if (c.year - v.y < 1) { news.push([true, 'The startup needs one more year.']); continue; } const x = rnd(), m = x < .55 ? 0 : x < .87 ? 1.3 : 6; delete c.inv[i]; const g = r3(v.a * m * (m > 2 ? .7 + rnd() * .6 : 1)); c.bank = r3(c.bank + g); news.push([m > 1, m ? `The startup sold. You got ${usd(g)} for ${usd(v.a)}.` : `The startup shut down. ${usd(v.a)} is gone.`]); if (m > 2) say = ['agent', LINES.agent[1]]; }
  }
  const left = []; if (!CC().over(S)) for (const s of Object.keys(STAFF)) if (c.keep[s]) { let l = (c.lvl || {})[s] || 1, p = 0; const at = l; for (; l > 0; l--) { p = r3(Math.round(STAFF[s].p * STEP[l] * infl(S) * 1.055 * 20) / 20); if (c.bank >= p) break; } if (l) { c.bank = r3(c.bank - p); c.staff[s] = c.year + 1; (c.lvl = c.lvl || {})[s] = l; note(c, STAFF[s].n[l - 1], -p); if (l < at) news.push([false, `You could only pay for less: ${STAFF[s].n[l - 1].toLowerCase()}.`]); } else { c.keep[s] = false; left.push(s); } }
  if (c.own.school) { const d = tidy(Math.max(8000, c.fol * .025)); c.fol += d; news.push([true, `Your school brought you ${fmt(d)} new fans.`]); }
  if (left.length) { news.push([false, `You could not pay ${left.map(s => STAFF[s].n[0].toLowerCase()).join(' and ')}. Gone.`]); say = say || ['agent', LINES.agent[2]]; }
  c.led = { y: h.y, lines: L, news, say, before, after: c.bank }; h.bank = c.bank; h.sp = r3(sp); return c.led;
}
function fx(S) { const o = { train: 1, sh: 1, care: 1, fade: 1, prac: 1, trust: 0, chem: 0, drain: 1 }, L = k => level(S, k); if (!S.car) return o; o.train = [1, 1.2, 1.32, 1.42][L('train')]; o.sh = [1, 1.25, 1.4, 1.55][L('shoot')]; o.care = [1, .8, .72, .65][L('body')]; o.fade = [1, .88, .82, .76][L('body')]; o.trust = [0, 1, 1.4, 1.8][L('film')]; o.chem = [0, .4, .6, .8][L('film')] + (S.car.own && S.car.own.camp === S.car.year ? .4 : 0); if (owns(S, 'cryo')) o.drain *= .94; if (owns(S, 'jet')) o.drain *= .9; if (owns(S, 'gym')) o.prac = 1.2; return o; }
/* ---------- less money for you, a better team around you ----------
   Your team can only pay so much. Give up part of your salary, and the GM can take on somebody good. Once a summer */
function helpers(S) {
  const c = S.car, T = S.T, t = E.myTeam(T), CX = CC(); if (!c.con || c.con.left < 1 || c.con.rookie || c.gave === c.year || S.phase !== 'summer') return []; if (c.hl && c.hl.y === c.year && c.hl.t === t.t) return c.hl.L.map(o => real(S, o)).filter(Boolean);
  const cap = CX.cap(S), sal = CX.pay(S), out = [], sent = t.r.filter(x => !x.me && !x.rk && x.safe !== c.year && x.ovr >= 60);
  for (const o in T) if (T[o] !== t) for (const x of T[o].r) { if (x.rk || x.yr < 3 || x.ovr < 74 || x.ovr > 86) continue; const y = sent.filter(q => q.ovr < x.ovr - 3).sort((a, b) => (b.pos === x.pos) - (a.pos === x.pos) || a.ovr - b.ovr)[0]; if (!y) continue; const p = Math.round((CX.worth(x.ovr) - CX.worth(y.ovr)) * cap * 10) / 10, w = gain(S, t, x, y); if (p >= 2 && p <= sal * .45 && w >= 1.2) out.push({ n: x.n, t: o, y: y.n, p, w: Math.round(w * 10) / 10 }); }
  out.sort((a, b) => b.w - a.w); const L = [], top = out.slice(0, 24); while (L.length < 3 && top.length) { const o = top.splice(Math.floor(rnd() * Math.min(8, top.length)), 1)[0]; if (!L.some(q => q.n === o.n)) L.push(o); } c.hl = { y: c.year, t: t.t, L: L.sort((a, b) => b.w - a.w) }; return c.hl.L.map(o => real(S, o)).filter(Boolean);
}
const real = (S, o) => { const x = S.T[o.t].r.find(q => q.n === o.n), y = E.myTeam(S.T).r.find(q => q.n === o.y); return x && y ? { ...o, x, z: y } : null; };
function gain(S, t, x, y) { const r = t.r, i = r.indexOf(y), n = t.net; r[i] = x; const m = r.map(q => q.m); E.rotate(t); const w = (t.net - n) * 2.66; r[i] = y; const k = x.m; r.forEach((q, j) => { q.m = m[j]; }); E.rotate(t); x.m = k; return w; }
function give(S, n) {
  const o = helpers(S).find(q => q.n === n), c = S.car; if (!o) return null; const a = S.T[o.t], t = E.myTeam(S.T); a.r[a.r.indexOf(o.x)] = o.z; t.r[t.r.indexOf(o.z)] = o.x; o.x.safe = c.year; E.rotate(a); E.rotate(t);
  const f = 1 - o.p / CC().pay(S); c.con.sal = r3(c.con.sal * f); c.gave = c.year; c.gifts = r3((c.gifts || 0) + o.p * c.con.left); return o;
}
/* ---------- what you are worth, and what becomes of you ---------- */
const net = S => { const c = S.car; if (!c) return 0; wallet(S); let n = c.bank; for (const k in c.inv) n += c.inv[k].v; for (const k in c.put || {}) if (k === 'house' || k === 'jet' || k === 'gym') n += c.put[k] * .7; return r3(n); };
const RICH = [[1000, 'A billionaire'], [400, 'Rich enough to own a part of a team'], [150, 'Your grandchildren never have to work'], [50, 'You never have to work again'], [10, 'Comfortable'], [0, 'Getting started']];
const rich = n => RICH.find(x => n >= x[0]), nextRich = n => RICH.slice().reverse().find(x => x[0] > n);
function after(S) { // the life after basketball. [headline, what happened]
  const c = S.car, n = net(S), by = {}; for (const h of c.hist) by[h.t] = (by[h.t] || 0) + 1; const t = Object.keys(by).sort((a, b) => by[b] - by[a])[0], tn = E.nickOf(S.T[t].n), city = S.T[t].n.slice(0, -tn.length - 1), sc = c.own.school ? ` His school in ${city} keeps growing.` : c.courts ? ` ${c.courts === 1 ? 'The court' : `The ${c.courts} courts`} he built ${c.courts === 1 ? 'is' : 'are'} full every evening.` : '';
  if (n >= 1000) return ['He bought the team', `Three years later he led the group that bought the ${tn}. He sits next to the bench and says he doesn't miss playing.${sc}`];
  if (n >= 400) return ['He owns a part of it', `The ${tn} sold him a piece of the team. He goes to every home game, and he never calls the coach.${sc}`];
  if (n >= 150) return ['A second career', `He runs three companies out of ${city}, and he still shoots every morning.${sc}`];
  if (n >= 50) return ['Nothing he has to do', `He takes the kids to school and picks them up again. That's the whole plan.${sc}`];
  if (n >= 10) return ['On television', `He talks about games two nights a week, and he's good at it.${sc}`];
  if (n >= 1.5) return ['Back in the gym', `He coaches a high school team, and he sold the big house.${sc}`];
  return ['Back to work', `The money ran out in four years. He runs basketball camps in the summer, and he picks up the phone himself.${sc}`];
}
const LINES = {
  mom: ['You bought me a house. I\'m standing in the kitchen. I think it\'s the kitchen.', 'I drove past your court. Twenty kids, one ball. I sat there an hour.', 'It has two seats. Where does your mother sit?'],
  agent: ['The restaurant closed. The food was wonderful. Nobody came.', 'Remember that silly little startup? Sit down. It\'s good news.', 'You\'re out of money. I had to let people go. We\'ll be fine.']
};
const api = { fol, fmt, usd, draftFans, open, game, fromChoice, votes, draw, settle, wallet, bank, money: usd, price, level, title, STEP, canPut, need, helpers, give, net, rich, nextRich, after, hire, renew, has, owns, buy, stake, put, out, fx, STAFF, BUY, INV, LINES };
if (typeof module !== 'undefined') module.exports = api; root.M = api;
})(typeof window !== 'undefined' ? window : globalThis);
