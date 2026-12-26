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
const infl = S => CC().cap(S) / 165, price = (S, k) => r3(Math.round((STAFF[k] || BUY[k]).p * infl(S) * 20) / 20);
const STAFF = {
  train: { n: 'Skills trainer', p: 1.2, s: 'Every summer block teaches you 20% more.' },
  shoot: { n: 'Shooting coach', p: .9, s: 'Your shooting grows 25% faster, summer and season.' },
  body: { n: 'Chef and recovery team', p: 1.5, s: '20% fewer injuries, and age hits you softer.' },
  film: { n: 'Film guy', p: .5, s: 'Your coach trusts you more, and the team clicks better.' }
};
const BUY = {
  house: { n: 'A house for Mom', p: 2.5, s: 'She stops worrying. People love the story.', fans: .03 },
  gym: { n: 'Your own gym', p: 3, s: 'Practice during the season pays off 20% faster, for good.' },
  car: { n: 'A ridiculous car', p: .4, s: 'It does nothing for your game. A few people take pictures.', fans: .008 },
  court: { n: 'Courts for kids', p: 1, s: 'You build a court in the city. Fans notice. Once a year.', fans: .05, again: true }
};
const INV = {
  fund: { n: 'A boring fund', s: 'Goes up a little most years. Take it out any summer.' },
  food: { n: 'A restaurant', s: 'Can make good money. Can also close with your money in it.' },
  app: { n: 'A startup', s: 'Locked for two years. Most of them die. A few get huge.' }
};
function wallet(S) { const c = S.car; if (c.bank === undefined) c.bank = r3(Math.max(0, (c.cash || 0) * .5 - .3 * c.hist.length)); c.staff = c.staff || {}; c.keep = c.keep || {}; c.own = c.own || {}; c.inv = c.inv || {}; return c; }
const bank = S => S.car ? wallet(S).bank : 0;
const has = (S, k) => !!(S.car && S.car.staff && S.car.staff[k] >= S.car.year), owns = (S, k) => !!(S.car && S.car.own && S.car.own[k]);
function hire(S, k) { const c = wallet(S), p = price(S, k); if (has(S, k) || c.bank < p) return false; c.bank = r3(c.bank - p); c.staff[k] = c.year; c.keep[k] = true; note(c, STAFF[k].n, -p); return true; }
const renew = (S, k, on) => { wallet(S).keep[k] = !!on; }; // paid for this year either way
function buy(S, k) { // returns { ok, fans, say }
  const c = wallet(S), b = BUY[k], p = price(S, k); if (c.bank < p || (b.again ? c.own[k] === c.year : c.own[k])) return { ok: false };
  c.bank = r3(c.bank - p); c.own[k] = c.year; if (k === 'court') c.courts = (c.courts || 0) + 1; note(c, b.n, -p); let d = 0; if (b.fans) { const n = fol(S); d = tidy(Math.max(k === 'court' ? 12000 : 3000, n * b.fans)); if (S.se && S.se.fol !== undefined) S.se.fol += d; if (c.fol !== undefined) c.fol += d; }
  return { ok: true, fans: d, say: k === 'house' ? ['mom', LINES.mom[0]] : k === 'court' && c.courts === 1 ? ['mom', LINES.mom[1]] : k === 'car' ? ['mom', LINES.mom[2]] : null };
}
const stake = S => r3(Math.floor(wallet(S).bank * .25 * 100) / 100); // a quarter of what you have
function put(S, k) { const c = wallet(S), a = stake(S); if (a < .05 || c.inv[k]) return false; c.bank = r3(c.bank - a); c.inv[k] = { a, v: a, y: c.year }; return true; }
function out(S, k) { const c = wallet(S), i = c.inv[k]; if (!i || k === 'app') return 0; c.bank = r3(c.bank + i.v); delete c.inv[k]; return i.v; }
const note = (c, n, x) => { c.spent = c.spent || []; c.spent.push([n, r3(x)]); };
function settle(S, h) { // once, right after the season is written down
  if (S.car.bank === undefined) S.car.bank = r3(S.car.hist.length > 1 ? Math.max(0, ((S.car.cash || 0) - h.sal) * .5 - .3 * (S.car.hist.length - 1)) : 0);
  const c = wallet(S), se = S.se, k = infl(S), L = [], add = (n, x) => { if (Math.abs(x) >= .0005) L.push([n, r3(x)]); }, won = x => h.add.some(y => y.startsWith(x));
  if (se.fol === undefined) open(S); if (!h.fol) { se.fol = tidy(se.fol + prizes(se.fol, h)); } c.fol = se.fol; h.fol = c.fol;
  if (h.paid) return c.led; h.paid = 1;
  const before = c.bank, base = (1.5 * Math.pow(c.fol / 1e6, .75) + ((won('MVP') ? 6 : 0) + (won('All-Star') ? 1.5 : 0) + (h.champ ? 2 : 0)) * draw(S)) * k, P = root.SP ? root.SP.pay(S, h) : null, small = P ? base * .1 : base, sp = small + (P ? sum(P.L, x => x[1]) : 0), extra = (se.cash || 0) / 1000 - (se.fine || 0) / 1e6;
  const gross = h.sal + sp; add('Salary', h.sal); if (P) { for (const x of P.L) add(x[0], x[1]); add('Autographs and appearances', small); } else add('Sponsors', sp); add(extra < 0 ? 'Side business, and it cost you' : 'Side business', extra); add('Your agent', -gross * .04); add('Taxes', -gross * .96 * .4); const live = .15 * k + gross * .1 + Math.max(0, gross - 20 * k) * .06; add('Living', -live);
  for (const [n, x] of c.spent || []) if (n && x) L.push([n, x, 1]); c.spent = []; // already paid when you bought it
  c.bank = Math.max(0, r3(c.bank + gross * .96 * .6 + extra - live)); const news = []; let say = null; if (P && P.by) news.push([true, `You never picked a shoe company, so your agent signed ${P.by.b} for one year.`]);
  for (const i in c.inv) { // what your money did
    const v = c.inv[i], was = v.v; if (i === 'fund') { v.v = r3(was * (1 + clamp(.05 + gauss() * .06, -.12, .2))); news.push([v.v >= was, `The fund went ${v.v >= was ? 'up' : 'down'} ${usd(Math.abs(v.v - was))}.`]); }
    if (i === 'food') { if (rnd() < .12) { news.push([false, `The restaurant closed. ${usd(was)} is gone.`]); delete c.inv[i]; say = ['agent', LINES.agent[0]]; } else { v.v = r3(was * (.9 + rnd() * .55)); news.push([v.v >= was, `The restaurant ${v.v >= was ? 'made' : 'lost'} ${usd(Math.abs(v.v - was))}.`]); } }
    if (i === 'app') { if (c.year - v.y < 1) { news.push([true, 'The startup needs one more year.']); continue; } const x = rnd(), m = x < .55 ? 0 : x < .87 ? 1.3 : 6; delete c.inv[i]; const g = r3(v.a * m * (m > 2 ? .7 + rnd() * .6 : 1)); c.bank = r3(c.bank + g); news.push([m > 1, m ? `The startup sold. You got ${usd(g)} for ${usd(v.a)}.` : `The startup shut down. ${usd(v.a)} is gone.`]); if (m > 2) say = ['agent', LINES.agent[1]]; }
  }
  const left = []; if (!CC().over(S)) for (const s of Object.keys(STAFF)) if (c.keep[s]) { const p = r3(Math.round(STAFF[s].p * infl(S) * 1.055 * 20) / 20); if (c.bank >= p) { c.bank = r3(c.bank - p); c.staff[s] = c.year + 1; note(c, STAFF[s].n, -p); } else { c.keep[s] = false; left.push(s); } }
  if (left.length) { news.push([false, `You could not pay ${left.map(s => STAFF[s].n.toLowerCase()).join(' and ')}. Gone.`]); say = say || ['agent', LINES.agent[2]]; }
  c.led = { y: h.y, lines: L, news, say, before, after: c.bank }; h.bank = c.bank; h.sp = r3(sp); return c.led;
}
function fx(S) { const o = { train: 1, sh: 1, care: 1, fade: 1, prac: 1, trust: 0, chem: 0 }; if (!S.car) return o; if (has(S, 'train')) o.train = 1.2; if (has(S, 'shoot')) o.sh = 1.25; if (has(S, 'body')) { o.care = .8; o.fade = .88; } if (has(S, 'film')) { o.trust = 1; o.chem = .5; } if (owns(S, 'gym')) o.prac = 1.2; return o; }
const LINES = {
  mom: ['You bought me a house. I\'m standing in the kitchen. I think it\'s the kitchen.', 'I drove past your court. Twenty kids, one ball. I sat there an hour.', 'It has two seats. Where does your mother sit?'],
  agent: ['The restaurant closed. The food was wonderful. Nobody came.', 'Remember that silly little startup? Sit down. It\'s good news.', 'You\'re out of money. I had to let people go. We\'ll be fine.']
};
const api = { fol, fmt, usd, draftFans, open, game, fromChoice, votes, draw, settle, wallet, bank, money: usd, price, hire, renew, has, owns, buy, stake, put, out, fx, STAFF, BUY, INV, LINES };
if (typeof module !== 'undefined') module.exports = api; root.M = api;
})(typeof window !== 'undefined' ? window : globalThis);
