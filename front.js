/* The front office: what your team is missing, and how much the general manager cares what you think. No page code in here.
   Everything it remembers sits in S.car.gm = { last, flops, wins, picks, log }. */
(function (root) {
'use strict';
const E = root.E || (typeof require !== 'undefined' ? require('./engine.js') : null);
const C = () => root.C || require('./career.js');
const { rnd, clamp, gauss, pick, sum } = E, LAST_DAY = 54, WINS = 2.66; // one point of net rating is worth this many wins
const store = S => { const c = S.car; return c.gm = c.gm || { last: '', flops: 0, wins: 0, picks: 0, log: [] }; };

/* ---------- small copies of the roster maths in career.js ---------- */
const cost = x => Math.pow(Math.max(0, x.ovr - 60), 1.75), bill = tm => sum(tm.r, cost);
const minutes = tm => tm.r.filter(x => !x.rk).sort((a, b) => b.ovr - a.ovr).forEach((x, i) => { x.bm = Math.max(3, [35, 33.5, 32, 30.5, 28, 24, 21, 18, 15, 12, 9, 6, 5, 4, 3][i] || 3); });
const fix = tm => { minutes(tm); E.rotate(tm); };
let YRS = null; const yr = x => x.yr || (x.rk ? 1 : (YRS = YRS || E.years())[x.n] || 5);
const worth = x => cost(x) * (yr(x) <= 3 ? 1.25 : yr(x) <= 9 || x.ovr >= 87 ? 1 : yr(x) <= 12 ? .75 : .5); // what another team would pay
/* what a roster would be worth if these players changed places */
function tryNet(tm, out, inn) { const t = { ...tm, r: tm.r.filter(x => !out.includes(x)).concat(inn).map(x => ({ ...x })) }; fix(t); return t.net; }
const nowNet = tm => tryNet(tm, [], []);

/* ---------- what kind of player is he ---------- */
let P3 = null;
const three = x => { // real shooting from the database, a fixed made-up number for the made-up players
  if (!P3) { P3 = {}; const seen = []; for (let i = 0; i < 1500; i++) { const k = E.spin(seen.slice(-120)); seen.push(k); const p = E.pool(k); if (p.dec >= 2010) for (const c of p.players) if (c.p3 > 0 && (!P3[c.n] || c.y > P3[c.n][1])) P3[c.n] = [c.a3 >= 1.5 ? c.p3 : 29, c.y]; } }
  return P3[x.n] ? P3[x.n][0] : 29 + E.hash(x.n) % 11 - (x.pos === 'C' ? 5 : 0);
};
const KIND = {
  big: { n: 'A big man', need: 'size inside', is: x => x.pos === 'C' || (x.pos === 'PF' && x.ht >= 81) },
  scorer: { n: 'A scorer', need: 'scoring', is: x => x.s36[0] >= 18.5 },
  shooter: { n: 'A shooter', need: 'shooting', is: x => x.pos !== 'C' && three(x) >= 36.5 },
  play: { n: 'A playmaker', need: 'passing', is: x => x.s36[2] >= 5.2 },
  def: { n: 'A defender', need: 'defense', is: x => x.d >= 1.1 }
};
const kinds = x => Object.keys(KIND).filter(k => KIND[k].is(x));
const TEAMSTAT = { big: t => sum(t.r, x => x.s36[1] * x.m) + sum(t.r, x => x.s36[4] * x.m) * 2, scorer: t => sum(t.r, x => x.s36[0] * x.m), shooter: t => sum(t.r, x => x.pos === 'C' ? 0 : Math.max(0, three(x) - 30) * x.m), play: t => sum(t.r, x => x.s36[2] * x.m), def: t => sum(t.r, x => x.d * x.m) };
function needs(S) { // worst first. rank is out of 30
  const T = Object.values(S.T), t = E.myTeam(S.T), out = [], rank = f => { const me = f(t); return 1 + T.filter(q => f(q) > me).length; };
  for (const p of E.POS) { const f = q => { const a = q.r.filter(x => x.pos === p).sort((a, b) => b.ovr - a.ovr); return (a[0] ? a[0].ovr : 60) + (a[1] ? a[1].ovr : 60) * .35; }; out.push({ k: p, pos: 1, rank: rank(f), n: E.POSN[p].toLowerCase() }); }
  for (const k in KIND) out.push({ k, rank: rank(TEAMSTAT[k]), n: KIND[k].need });
  for (const x of out) x.t = x.rank >= 25 ? `One of the worst in the league at ${x.n}` : x.rank >= 18 ? `Below average at ${x.n}` : x.rank >= 11 ? `About average at ${x.n}` : `Strong at ${x.n}`;
  return out.sort((a, b) => b.rank - a.rank);
}

/* ---------- does he listen ---------- */
const MEAN = [[80, 'He asks you before he does anything.'], [60, 'He wants you in the room.'], [40, 'He will make a call or two for you.'], [20, 'He listens, then does what he had planned.'], [0, 'He says “noted” and forgets it.']];
function say(S) {
  const c = S.car, t = E.myTeam(S.T), p = E.meOf(S.T); let v = [[60, 3], [70, 14], [76, 26], [80, 36], [85, 50], [90, 64], [96, 76]].reduce((a, q, i, A) => p.ovr >= q[0] ? (A[i + 1] ? q[1] + (A[i + 1][1] - q[1]) * clamp((p.ovr - q[0]) / (A[i + 1][0] - q[0]), 0, 1) : q[1]) : a, 0);
  v -= Math.min(3, t.r.filter(x => !x.me && x.ovr > p.ovr).length) * 6; const se = S.se || {}; v += clamp((se.trust || 0) * 2.5, -10, 10) + clamp((se.fans || 0) * 1.2, -6, 7);
  const h = c ? c.hist : [], here = h.filter(x => x.t === t.t).length, g = c && c.gm || { flops: 0, wins: 0 }; v += Math.min(15, here * 3) - (h.length ? 0 : 20) - (h.length === 1 ? 5 : 0);
  const w = S.phase !== 'summer' && se.day > 10 ? t.w / se.day * 82 : h.length && h[h.length - 1].t === t.t ? h[h.length - 1].w : 41; v += clamp((w - 41) * .35, -8, 9) - g.flops * 12 + Math.min(3, g.wins) * 5; v = Math.round(clamp(v, 2, 98));
  return { v, t: MEAN.find(x => v >= x[0])[1] };
}
/* one talk in the summer, one before the deadline */
function open(S) {
  const c = S.car; if (!c || c.ended) return { ok: false, when: '' }; const g = store(S), sm = S.phase === 'summer'; if (S.nx && !sm) return { ok: false, when: 'During the season you make your own moves. Pause, and tap Make a move.' }; const key = (sm ? 's' : 'w') + c.year;
  if (sm) { if (c.con.left < 1) return { ok: false, when: 'Sign a deal first. Then he will talk about the team.' }; return g.last === key ? { ok: false, when: 'You had your talk this summer. Try him again before the trade deadline.' } : { ok: true, key, summer: true }; }
  if (!S.se || S.se.day > LAST_DAY) return { ok: false, when: 'The trade deadline has passed. Talk to him in the summer.' };
  return g.last === key ? { ok: false, when: 'You had your talk this season. Try him again in the summer.' } : { ok: true, key, summer: false };
}

/* ---------- trades that both teams could live with ---------- */
const MOVES = { push: 1, type: 1, rec: 1 }, mood = S => store(S).log.some(l => l.ok && MOVES[l.kind] && l.y === S.car.year) ? .1 : S.car.con && S.car.con.say ? .85 : .52; // he makes one real move for you a year, if that
const PICK = 34, safe = (S, x) => x.me || x.safe === S.car.year; // what a first-round pick is worth in a trade
function why(o, sent, got, picks) { // their side of it
  const rebuild = E.ranked(o.T).indexOf(o.tm) >= 19, at = o.tm.r.filter(x => x !== got && x.pos === sent[0].pos).sort((a, b) => b.ovr - a.ovr)[0];
  if (sent.length > 1) return 'They get two players who can help right away.';
  if (yr(sent[0]) + 3 < yr(got)) return 'They get younger.';
  if (picks) return rebuild ? 'They are rebuilding and want the pick.' : 'They want the pick more than the player.';
  if (!at || at.ovr < sent[0].ovr) return `They need a ${E.POSN[sent[0].pos].toLowerCase()}.`;
  return sent[0].ovr > got.ovr ? 'They get the better player in the deal.' : 'They like how he fits their style.';
}
function ideas(S, kind, n = 3, reach = 1) {
  const T = S.T, t = E.myTeam(T), g = store(S), base = nowNet(t), out = [], mine = t.r.filter(x => !safe(S, x) && x.ovr >= 62).sort((a, b) => b.ovr - a.ovr), canPick = g.picks < 2, want = new Set(needs(S).slice(0, 4).map(x => x.k));
  for (const o in T) { const tm = T[o]; if (tm === t) continue; let ob = null;
    for (const x of tm.r) {
      if (x.me || x.ovr < 68 || (kind && !KIND[kind].is(x)) || (x.yr > 14 && x.ovr < 74)) continue; const wx = worth(x); let best = null;
      for (let i = 0; i < mine.length; i++) for (let j = i; j < mine.length; j++) {
        const send = j === i ? [mine[i]] : [mine[i], mine[j]]; if (send.length > 1 && (tm.r.length > 14 || t.r.length < 14)) continue; if (send.some(y => y.n === x.n)) continue;
        if (Math.max(...send.map(y => y.ovr)) < x.ovr - (x.ovr >= 85 ? 2 : x.ovr >= 80 ? 4 : 7)) continue; // no stars for scraps
        const ws = sum(send, worth) * (send.length > 1 ? .85 : 1), gap = wx - ws, picks = gap <= wx * .03 ? 0 : canPick && gap <= PICK ? 1 : 9; if (picks > 1 || ws > wx * 1.3) continue;
        const fit = (want.has(x.pos) ? 5 : 0) + kinds(x).filter(k => want.has(k)).length * 4 + x.ovr - send[0].ovr * .6 - picks * 4 - Math.abs(gap) / 14; if (!best || fit > best.fit) best = { send, picks, fit, gap };
      }
      if (best && (!ob || best.fit > ob.fit)) ob = { ...best, x, tm };
    }
    if (ob) out.push(ob);
  }
  const good = []; for (const q of out.sort((a, b) => b.fit - a.fit).slice(0, 14)) {
    const d = tryNet(t, q.send, [q.x]) - base; if (d < .12 || d > .95 * reach) continue; const od = tryNet(q.tm, [q.x], q.send) - nowNet(q.tm), sweet = -q.gap / 40 + q.picks * .9 + od * .5;
    if (od < -1.7 && !q.picks) continue; good.push({ ...q, d, sweet, why: why({ T, tm: q.tm }, q.send, q.x, q.picks) });
  }
  good.sort((a, b) => b.d - a.d); const res = [], used = {}; for (const q of good) { if (res.length === n) break; const k = q.send[0].n; if ((used[k] || 0) > 1) continue; used[k] = (used[k] || 0) + 1; res.push(q); }
  const v = say(S).v; return res.map(q => { const p = clamp((.06 + v * .0072 + q.sweet * .1) * mood(S), .03, .7); return { to: q.tm.t, out: q.send.map(x => x.n), in: q.x.n, picks: q.picks, d: +q.d.toFixed(2), p: +p.toFixed(2), odds: odds(p), why: q.why }; });
}
const odds = p => p >= .65 ? 'Likely' : p >= .45 ? 'Better than a coin flip' : p >= .28 ? 'Worth asking' : p >= .14 ? 'Long shot' : 'He will laugh';
/* stars on other teams who might leave. Their team has to be going nowhere, or they have been there a while */
function targets(S) {
  const T = S.T, t = E.myTeam(T), me = E.meOf(T), c = S.car, R = E.ranked(T), my = R.indexOf(t), v = say(S).v, L = [], bills = Object.values(T).map(bill).sort((a, b) => a - b), lim = bills[15] * 1.55;
  for (const o in T) if (T[o] !== t) for (const x of T[o].r) if (x.ovr >= 76 && x.ovr <= Math.max(80, me.ovr - 1) && yr(x) >= 4) {
    const at = R.indexOf(T[o]), room = lim - bill(t) - cost(x); let back = null;
    if (room < 0) { back = t.r.filter(y => !safe(S, y) && y.ovr >= x.ovr - 13 && y.ovr < x.ovr && cost(y) >= -room * .7).sort((a, b) => a.ovr - b.ovr)[0]; if (!back) continue; }
    const p = clamp(-.16 + v * .0046 + clamp((at - my) * .009, -.14, .16) + clamp((S.se.fans || 0) * .02, -.06, .1) - (x.ovr - 78) * .022, .02, .5) * mood(S) / .72; L.push({ n: x.n, to: o, ovr: x.ovr, pos: x.pos, back: back && back.n, p, s: x.ovr * .5 + at * .35 + E.hash(x.n + c.year) % 9 });
  }
  return L.sort((a, b) => b.s - a.s).slice(0, 3).map(({ s, ...q }) => ({ ...q, p: +q.p.toFixed(2), odds: q.p < .14 ? 'Very unlikely' : odds(q.p) }));
}
/* what is on the table right now. Kept, so asking twice does not deal new cards */
function table(S) {
  const g = store(S), o = open(S); if (!o.ok) return null; if (g.tab && g.tab.key === o.key && g.tab.t === E.myTeam(S.T).t) { const me = E.myTeam(S.T); g.tab.push = g.tab.push.filter(q => S.T[q.to].r.some(x => x.n === q.in) && q.out.every(n => me.r.some(x => x.n === n))); g.tab.back = g.tab.back.filter(n => me.r.some(x => x.n === n)); if (g.tab.rec) g.tab.rec = g.tab.rec.filter(q => !q.t || !S.T[q.t] || S.T[q.t].r.some(x => x.n === (q.n || q.in))); return g.tab; } // somebody may have been traded since he had the idea
  return g.tab = { key: o.key, t: E.myTeam(S.T).t, summer: o.summer, push: ideas(S), rec: o.summer ? targets(S) : [], back: E.myTeam(S.T).r.filter(x => !x.me && x.m > 8 && x.safe !== S.car.year).sort((a, b) => b.ovr - a.ovr).slice(0, 4).map(x => x.n) };
}

/* ---------- making it happen ---------- */
const find = (tm, n) => tm.r.find(x => x.n === n);
function filler(S, lo, hi, kind) { // somebody from outside the league, or off the street
  const used = new Set(); for (const t in S.T) S.T[t].r.forEach(x => used.add(x.n)); let b = null; for (let i = 0; i < 24; i++) { const x = E.asPlayer(E.rookie(used, false)), miss = Math.max(0, lo - x.ovr) + Math.max(0, x.ovr - hi) + (kind && !KIND[kind].is(x) ? 6 : 0); if (!b || miss < b.miss) b = { x, miss }; if (!miss) break; }
  const x = b.x, k = Math.round(clamp(x.ovr, lo, hi)) - x.ovr; if (k) { x.ovr += k; x.o += k * .25; x.d += k * .14; x.s36 = x.s36.map((s, i) => Math.max(.1, s * (1 + k * (i ? .011 : .016)))); } x.rk = false; x.rv = x.ovr; x.yr = 5 + Math.floor(rnd() * 5); x.made = 1; x.en = Math.max(x.en || 8, x.yr + 2); return x;
}
function even(S, tm, max = 15) { while (tm.r.length < 13) tm.r.push(filler(S, 60, 65)); while (tm.r.length > max) { const x = tm.r.filter(q => !q.me && !(S.car && q.safe >= S.car.year)).sort((a, b) => a.ovr - b.ovr)[0]; tm.r.splice(tm.r.indexOf(x), 1); } fix(tm); }
function swap(S, to, out, inn) {
  const t = E.myTeam(S.T), o = S.T[to], a = out.map(n => find(t, n)), b = inn.map(n => find(o, n)); if (a.some(x => !x || x.me) || b.some(x => !x)) return false; const n0 = Math.max(15, t.r.length);
  t.r = t.r.filter(x => !a.includes(x)).concat(b); o.r = o.r.filter(x => !b.includes(x)).concat(a); t.chem = (t.chem || 0) - .15; even(S, t, n0); even(S, o); return true;
}
const proj = (S, net) => { const T = Object.values(S.T); return clamp(41 + (net - sum(T, q => q.net) / T.length) * WINS * .93, 8, 72); }; // wins over 82 games against this league
function done(S, kind, r) { const g = store(S); g.last = open(S).key || g.last; g.tab = null; g.log.push({ y: S.car.year, kind, ok: r.ok ? 1 : 0, t: E.myTeam(S.T).t, ...(r.log || {}) }); g.log = g.log.slice(-24); return r; }
const card = (S, to, out, inn, picks) => ({ to: S.T[to].n, out: out.map(n => peek(E.myTeam(S.T), n)), in: inn.map(n => peek(S.T[to], n)), picks });
const peek = (tm, n) => { const x = find(tm, n); return { n: x.n, ovr: x.ovr, pos: x.pos }; };
/* do(S, what, choice): what is 'type' (choice: a key of KIND), 'push' or 'rec' (index in the table) or 'back' (a name).
   Returns { ok, say (a key of LINES), card, note } */
function act(S, what, v) {
  const tab = table(S); if (!tab) return null; const lv = say(S).v, t = E.myTeam(S.T), g = store(S), was = nowNet(t), exp = proj(S, was);
  if (what === 'back') { const x = find(t, v); if (!x) return null; x.safe = S.car.year; t.chem = (t.chem || 0) + .45; E.rotate(t); return done(S, 'back', { ok: true, say: 'back', note: `${x.n} stays all year. Team chemistry up`, log: { n: x.n } }); }
  const deal = (q, k) => { if (!S.T[q.to].r.some(x => x.n === q.in) || !q.out.every(n => E.myTeam(S.T).r.some(x => x.n === n))) return null; const c = card(S, q.to, q.out, [q.in], q.picks); if (!swap(S, q.to, q.out, [q.in])) return null; g.picks += q.picks; return done(S, k, { ok: true, say: k === 'push' ? 'pushYes' : 'typeYes', card: c, log: { exp: +(exp + q.d * WINS * .4).toFixed(1), in: q.in, out: q.out[0], day: S.phase === 'summer' ? 0 : S.se.day } }); };
  if (what === 'push') { const q = tab.push[v]; if (!q) return null; if (rnd() < q.p) { const r = deal(q, 'push'); if (r) return r; } return done(S, 'push', { ok: false, say: lv < 25 ? 'pushLow' : 'pushNo', note: `The ${S.T[q.to].n} keep ${q.in}` }); }
  if (what === 'type') {
    const L = ideas(S, v, 1), q = L[0], yes = clamp(.1 + lv * .0072, .1, .75) * mood(S);
    if (q && rnd() < yes * (.55 + q.p * .6)) { const r = deal(q, 'type'); if (r) return r; }
    if (rnd() < yes) { const x = filler(S, 67, 71, v), cut = t.r.filter(y => !y.me && !safe(S, y)).sort((a, b) => a.ovr - b.ovr)[0]; if (cut && cut.ovr < x.ovr) { const c = { to: '', out: [{ n: cut.n, ovr: cut.ovr, pos: cut.pos }], in: [{ n: x.n, ovr: x.ovr, pos: x.pos }], picks: 0 }; if (t.r.length >= 15) t.r.splice(t.r.indexOf(cut), 1); else c.out = []; t.r.push(x); fix(t); return done(S, 'type', { ok: true, say: 'typeSmall', card: c, log: { in: x.n } }); } }
    return done(S, 'type', { ok: false, say: lv < 25 ? 'typeLow' : q ? 'typeNo' : 'none', note: 'No deal this time' });
  }
  if (what === 'rec') {
    const q = tab.rec[v]; if (!q) return null; const o = S.T[q.to];
    if (rnd() < q.p && find(o, q.n)) { const back = q.back && find(t, q.back) ? [q.back] : [], c = card(S, q.to, back, [q.n], 0), x = find(o, q.n); o.r.splice(o.r.indexOf(x), 1); if (back.length) { const y = find(t, back[0]); t.r.splice(t.r.indexOf(y), 1); o.r.push(y); } t.r.push(x); even(S, t); even(S, o); return done(S, 'rec', { ok: true, say: 'recYes', card: c, log: { in: q.n } }); }
    return done(S, 'rec', { ok: false, say: lv < 30 ? 'recLow' : 'recNo', note: `${q.n} stays with the ${o.n}` });
  }
  return null;
}
/* the season is over: was your trade any good? Call after C.book(). Returns a line of news, or '' */
function judge(S) {
  const c = S.car; if (!c || !c.gm) return ''; const g = c.gm, t = E.myTeam(S.T), h = c.hist[c.hist.length - 1]; let out = '';
  for (const l of g.log) if (l.exp && !l.done && l.y <= h.n) { l.done = 1; if (l.t !== t.t) continue; const share = l.day ? 1 - l.day / 82 : 1, sc = (h.w - l.exp) * share / 6 + gauss() * .35;
    if (sc < -.9) { l.r = 'flop'; g.flops = Math.min(3, g.flops + (l.kind === 'push' ? 1 : .5)); out = `The ${l.in} trade did not work. Your GM remembers whose idea it was.`; } else if (sc > .7) { l.r = 'hit'; g.wins++; g.flops = Math.max(0, g.flops - 1); out = `The ${l.in} trade worked. Your GM is taking half the credit.`; } }
  g.flops = Math.max(0, g.flops - .25); if (c.year % 3 === 0) g.picks = Math.max(0, g.picks - 1); return out; // nobody stays angry forever
}
const greet = S => { const g = store(S), l = g.log.filter(x => x.r).pop(), v = say(S).v; return l && l.y >= S.car.year - 1 && l.r === 'flop' ? 'afterFlop' : l && l.y >= S.car.year - 1 && l.r === 'hit' ? 'afterHit' : v < 30 ? 'hiLow' : v < 60 ? 'hi' : 'hiHigh'; };

/* everything he says out loud. Fixed text, so it can be recorded. Names and numbers go in the small print */
const LINES = {
  hiLow: ['I have two minutes. You just used one.', 'Make it quick. I\'m on hold with somebody important.'],
  hi: ['Door\'s open. Close it behind you. What\'s on your mind?', 'Sit down. Not that chair. That chair\'s for bad news.'],
  hiHigh: ['I was about to call you. What do we do?', 'I don\'t start my day without asking you anymore. Go ahead.'],
  afterFlop: ['Last time you had an idea, I had to explain it to the owner. With slides.'],
  afterHit: ['Your last idea worked. I\'ve decided it was our idea. What else?'],
  askType: ['Tell me what we\'re missing. Not a name. A kind of person.'],
  askPush: ['I\'ve got a few things on the whiteboard. One of them isn\'t stupid.'],
  askBack: ['You want to stick up for somebody. Who?'],
  askRec: ['I can get us a meeting. You\'d do the talking. Who do you want?'],
  typeYes: ['You were right about the hole. I filled it.', 'Done. He lands tonight. Be nice, he doesn\'t know anybody.'],
  typeSmall: ['I couldn\'t get the big one. I got a useful one.'],
  typeNo: ['I called around. Everybody asked about you instead. I hung up.', 'Nobody\'s selling that right now. I checked twice.'],
  typeLow: ['Noted. I wrote it down. I write a lot of things down.'],
  pushYes: ['It\'s done. If it goes wrong, I\'m telling people it was you.', 'They said yes. Fast. That always worries me.'],
  pushNo: ['They laughed. Politely, but I heard it.', 'They want more than I\'m willing to give. So, no.'],
  pushLow: ['It\'s not a bad idea. It\'s also still my job.'],
  back: ['Fine. He\'s off the table. You vouched for him, so make sure he shows up.', 'Good to hear. I\'ll stop picking up when they ask about him.'],
  recYes: ['He\'s coming. He says it was you. He may also have said it was the weather.'],
  recNo: ['He\'s staying put. He said nice things about you on the way out.', 'He picked the beach. I can\'t trade for a beach.'],
  recLow: ['He asked who was asking. I said your name. There was a pause.'],
  none: ['There\'s nothing out there that helps both sides. I\'d rather do nothing than something stupid.'],
  bye: ['Good talk. Go shoot something.']
};
const line = (k, S) => { const L = LINES[k]; return L[(E.hash(k + S.car.year + S.phase)) % L.length]; };
const api = { three, proj, KIND, needs, say, open, table, ideas, targets, act, judge, greet, line, LINES, LAST_DAY, yr, kinds };
if (typeof module !== 'undefined') module.exports = api; root.G = api;
})(typeof window !== 'undefined' ? window : globalThis);
