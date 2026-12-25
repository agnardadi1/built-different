/* The combine: what the tape measure and the stopwatch say. Rules only, no page code.
   Everything comes from the parts you picked, plus one real day of good or bad luck. */
(function (root) {
'use strict';
const E = root.E || (typeof require !== 'undefined' ? require('./engine.js') : null);
const { clamp } = E, half = x => Math.round(x * 2) / 2, to = (x, p) => +x.toFixed(p);
const curve = (x, p) => { if (x <= p[0][0]) return p[0][1]; for (let i = 1; i < p.length; i++) if (x <= p[i][0]) { const [a, b] = p[i - 1], [c, d] = p[i]; return b + (d - b) * (x - a) / (c - a); } return p[p.length - 1][1]; };
/* the same name on the same day always tests the same */
const roll = (id, k) => { const u = s => (E.hash(id + '|' + k + '|' + s) % 1000003 + 1) / 1000005; return clamp(Math.sqrt(-2 * Math.log(u('a'))) * Math.cos(6.28318 * u('b')), -2.4, 2.4); };
/* k, name, low is better, unit */
const LIST = [['ht', 'Height', 0, 'len'], ['wing', 'Wingspan', 0, 'len'], ['reach', 'Standing reach', 0, 'len'], ['sv', 'Standing vertical', 0, 'in'], ['mv', 'Max vertical', 0, 'in'], ['lane', 'Lane agility', 1, 's'], ['run', 'Three-quarter sprint', 1, 's'], ['shot', 'Spot-up shooting', 0, 'of']];
const LUCK = ['mv', 'sv', 'lane', 'run', 'shot']; // the part of the day that is not bone
function measure(v, id) {
  const g = k => roll(id, k), h = v.ht, r = {}, l = {}; for (const k of LUCK) l[k] = g(k);
  r.ht = h; r.wing = half(h + 4.2 + (v.de - 70) * .035 + g('wing') * 1.8); r.reach = half(h * 1.325 + (r.wing - h - 4) * .45 + g('reach') * .6);
  const A = v.at !== undefined, up = A ? (v.at - 62) * .19 + (v.fi - 70) * .03 : (v.fi - 70) * .16, mv = 35.2 + up - (h - 78) * .55 + [0, A ? 1 : 2.2, A ? -.6 : -1.2, 0][v.st || 0] + l.mv * (A ? 1.4 : 1.9); r.mv = half(clamp(mv, 23, 46)); r.sv = half(clamp(mv * .62 + 7.6 + l.sv * .9, 19, Math.min(38.5, r.mv - 1.5)));
  r.lane = to(clamp(11.25 - (A ? (v.de - 70) * .006 + (v.at - 62) * .008 : (v.de - 70) * .012) + (h - 78) * .072 - l.lane * .19, 10.05, 12.95), 2); r.run = to(clamp(3.27 - (A ? (v.at - 62) * .0038 : (v.fi - 70) * .0025) + (h - 78) * .014 - l.run * .05, 2.95, 3.7), 2);
  r.shot = Math.round(clamp(curve(v.old || v.z ? v.sh : E.fit('sh', v.sh, v.ht), [[30, 7], [50, 10], [65, 13], [78, 16], [90, 19], [99, 21.5]]) + l.shot * 1.7, 2, 25));
  return { r, luck: LUCK.reduce((a, k) => a + l[k], 0) / Math.sqrt(LUCK.length) };
}
const spots = c => { const L = c.slice().sort((a, b) => b.look - a.look); return p => L.indexOf(p) + 1; };
/* cls: what E.draftClass gives. Moves every look a little and returns your sheet, small enough to save */
function run(cls, seed) {
  const me = cls.find(c => c.me), was = spots(cls)(me); for (const c of cls) { const m = measure(c.v, c.n + '|' + (seed || 0)); c.cb = m.r; c.luck = m.luck; }
  const rank = {}, of = cls.length; let flash = {}; for (const [k, , low] of LIST) { const a = cls.map(c => c.cb[k]), mean = a.reduce((x, y) => x + y, 0) / of, sd = Math.sqrt(a.reduce((x, y) => x + (y - mean) ** 2, 0) / of) || 1; rank[k] = 1 + a.filter(x => low ? x < me.cb[k] : x > me.cb[k]).length; cls.forEach((c, i) => { flash[i] = (flash[i] || 0) + (low ? -1 : 1) * (a[i] - mean) / sd / LIST.length; }); }
  const d = cls.map((c, i) => clamp(c.luck * .85 + flash[i] * .75, -2.4, 2.4)), mid = d.reduce((x, y) => x + y, 0) / of; cls.forEach((c, i) => { c.look += d[i] - mid; delete c.luck; });
  const now = spots(cls)(me), out = { r: me.cb, rank, of, was, now, step: 0 }; out.say = verdict(me, out); cls.forEach(c => { delete c.cb; }); return out;
}
function verdict(me, o) {
  const r = o.r, arm = r.wing - r.ht, by = (a, b) => o.rank[a] - o.rank[b], up = o.was - o.now; // length only counts when it is more, or less, than his height explains
  const top = [...LUCK, ...(arm >= 6 ? ['wing'] : []), ...(o.rank.reach <= 4 ? ['reach'] : [])].sort(by)[0], low = arm <= 1.5 ? 'wing' : LUCK.filter(k => k !== top).sort(by).pop();
  const GOOD = { wing: 'Arms for days', reach: 'He can almost dunk standing still', sv: 'He gets off the floor in a hurry', mv: 'The jump made people look up from their phones', lane: 'His feet never get lost', run: 'He runs like he left the oven on', shot: 'The net barely moved' };
  const BAD = { wing: 'short arms for his size', sv: 'slow off the floor', mv: 'gravity won', lane: 'the cones won', run: 'the stopwatch was patient', shot: 'the rim asked him to stop' };
  if (o.rank[top] > 22) return `Nothing jumped out. ${BAD[low][0].toUpperCase() + BAD[low].slice(1)}, and the rest was fine.`;
  if (o.rank[low] < 28) return `${GOOD[top]}. Nobody found a weak number.`;
  return up >= 3 ? `${GOOD[top]}. Phones came out all over the gym.` : up <= -3 ? `${GOOD[top]}, but ${BAD[low]}. Teams wrote that down.` : `${GOOD[top]}, but ${BAD[low]}.`;
}
const show = (k, x) => { const u = LIST.find(q => q[0] === k)[3], n = v => v % 1 ? v.toFixed(1) : String(v); return u === 'len' ? [`${Math.floor(x / 12)}'${n(x % 12)}"`, `${Math.round(x * 2.54)} cm`] : u === 'in' ? [`${n(x)}"`, `${Math.round(x * 2.54)} cm`] : u === 's' ? [x.toFixed(2), 'seconds'] : [String(x), 'of 25']; };
/* the class goes to the save without anything that can be worked out again */
const pack = cls => cls.map(c => ({ n: c.n, v: c.v, pot: c.pot, look: +c.look.toFixed(2), me: c.me ? 1 : undefined })), unpack = L => L.map(c => { const b = E.build(c.v); return { ...c, b, pos: b.pos, me: !!c.me }; });
const api = { LIST, measure, run, show, pack, unpack, RIM: 120 }; root.CB = api; if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
