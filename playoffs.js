/* The playoffs you play yourself: the final minute of a close game, and what to change when you are behind in a series. No page code in here. */
(function (root) {
'use strict';
const E = root.E || (typeof require !== 'undefined' ? require('./engine.js') : null), { rnd, pick, clamp, gauss } = E;
const last = n => String(n).split(' ').slice(1).join(' ') || n, short = t => E.nickOf(t.n);
const side = (S, sr) => { const t = E.myTeam(S.T), a = sr.a === t.t; return { t, o: S.T[a ? sr.b : sr.a], a, w: a ? sr.w[0] : sr.w[1], l: a ? sr.w[1] : sr.w[0] }; };
const top = (t, me) => t.r.filter(x => !x.me && x.m > 14).sort((a, b) => b.ovr - a.ovr)[0] || t.r[0];
const sk = S => S.car ? root.C.body(S).e : E.build(E.startOf(S.parts)).e;

/* ---------- the final minute ----------
   g is a game that ended within four points. We go back to 48 seconds left, and you play the rest */
const CLOSE = 4;
const isClose = (S, sr, g) => !!g.box && g.m >= 18 && Math.abs(g.a - g.b) <= CLOSE && ((sr.fin || 0) < 1 || Math.max(...sr.w) === 3);
function begin(S, sr, g) {
  const q = side(S, sr), my = q.a ? g.a : g.b, op = q.a ? g.b : g.a, up = clamp(Math.round((my - op) / 2), -2, 2), base = Math.min(my, op) - 2; sr.fin = (sr.fin || 0) + 1;
  S.P.fin = { g, my: base + Math.max(0, up), op: base + Math.max(0, -up), t: 48, ball: up < 0 || up === 0 && rnd() < .5 ? 'us' : 'them', n: 0, add: [0, 0, 0, 0, 0], mate: top(q.t).n, mo: Math.round(top(q.t).ovr), star: top(q.o).n, so: Math.round(top(q.o).ovr), o: q.o.t, say: `48 seconds left. ${up < 0 ? 'You are behind, and it\'s your ball.' : up > 0 ? 'You are ahead, and they have the ball.' : 'All even.'}` }; return S.P.fin;
}
const P2 = n => n === 1 ? '1 point' : `${n} points`;
/* what you can do right now. Every option says what is good and what is bad about it */
function opts(S) {
  const f = S.P.fin, d = f.my - f.op, late = f.t <= 24; if (f.done) return [];
  if (f.ball === 'us') {
    if (d > 0 && late) return [['line', 'Hold on to the ball yourself', 'They have to foul you, and you shoot free throws', 'Miss them, and they get another chance'], ['pass', `Give it to ${last(f.mate)}`, 'He shoots the free throws', 'They can go for a steal on the pass'], ['drive', 'Attack anyway', 'Score, and it\'s over', 'Miss, and they have time left']];
    return [['three', 'Pull up for three', d === -3 ? 'It ties the game' : d < 0 ? 'It puts you ahead' : 'Three points at once', 'The hardest shot there is'], ['drive', 'Drive to the rim', 'Two points, and maybe a foul', d === -3 ? 'You would still be behind' : 'Their big man is waiting'], ['pass', `Find ${last(f.mate)}`, 'Two men are on you, so he has room', 'It\'s his shot, not yours']];
  }
  const L = [['lock', `Guard ${last(f.star)} yourself`, 'The better your defense, the harder his shot', 'You can foul him'], ['help', `Send two men at ${last(f.star)}`, 'He won\'t get a good shot', 'Somebody else is open, for three']];
  if (d < 0 && late) L.push(['foul', 'Foul right away', 'The clock stops, and you get the ball back', 'They get two free throws']); else L.push(['steal', 'Go for the ball', 'Get it, and you run the other way', 'Miss it, and he walks to the rim']); return L;
}
function act(S, k) { // one possession. Returns the line that says what happened
  const f = S.P.fin, e = sk(S), p = E.meOf(S.T), n = S.se && S.se.v5 ? (S.se.en - 60) * .0012 : 0, mt = last(f.mate), st = last(f.star), us = f.ball === 'us', d0 = f.my - f.op, ft = clamp(.52 + e.sh * .0042, .55, .93); let t = '', good = 0, used = 13 + rnd() * 7;
  const me = x => { f.my += x; f.add[0] += x; }, free = (pr, name) => { let m = 0; for (let i = 0; i < 2; i++) if (rnd() < pr) m++; return [m, m === 2 ? `${name} made both free throws.` : m ? `${name} made one of two free throws.` : `${name} missed both free throws.`]; };
  if (d0 > 0 && us && f.t <= 24 && k !== 'drive') used = 4 + rnd() * 3; if (k === 'foul') used = 3 + rnd() * 3; if (us && f.t < 24 && d0 <= 0) used = Math.max(used, f.t - 2 - rnd() * 3); if (!us && d0 <= 0 && f.t < 24 && k !== 'foul') used = f.t;
  if (us) {
    if (k === 'three') { const mk = rnd() < clamp(.2 + (e.sh - 60) * .0062 + n, .1, .48); if (mk) { me(3); good = 1; t = pick(['From deep. It went in.', 'You stepped back behind the line, and it dropped.', 'A hand in your face, and it still went in. Three.']); } else t = pick(['Off the front of the rim.', 'It looked good. It was long.', 'Short. They got the rebound.']); }
    if (k === 'drive') { const u = rnd(), foul = .16 + (e.fi - 70) * .002; if (u < foul) { const [m, w] = free(ft, 'You'); me(m); good = m > 0; t = `They fouled you at the rim. ${w}`; } else if (rnd() < clamp(.42 + (e.fi - 65) * .0062 + n, .25, .68)) { me(2); good = 1; t = pick(['You got past him and laid it in.', 'Two men jumped. You went under both and scored.', 'High off the glass, and in.']); } else t = pick(['Their center got a hand on it.', 'You got to the rim, and it rolled out.', 'Too much traffic. It didn\'t fall.']); }
    if (k === 'line') { const [m, w] = free(ft, 'You'); me(m); good = m > 0; t = `They fouled you right away. ${w}`; }
    if (k === 'pass') { if (d0 > 0 && f.t <= 24) { if (rnd() < .05) t = 'They got a hand on the pass, and they have the ball.'; else { const [m, w] = free(clamp(.66 + (f.mo - 70) * .006, .6, .86), mt); f.my += m; good = m > 0; t = w; } } else { const three = rnd() < .35, mk = rnd() < clamp((three ? .3 : .44) + (e.pl - 65) * .0036 + (f.mo - 76) * .006, .2, .64); if (mk) { f.my += three ? 3 : 2; f.add[2]++; good = 1; t = three ? `${mt} was alone in the corner. Three points.` : `Two men came to you, and ${mt} scored easily.`; } else t = `${mt} was open. He missed.`; } }
    f.ball = 'them';
  } else {
    const sp = (f.so - 80) * .004, hit = x => { f.op += x; };
    if (k === 'lock') { if (rnd() < .1) { const [m, w] = free(.82, st); hit(m); good = m === 0; t = `You got him on the arm. ${w}`; } else if (rnd() < clamp(.6 - (e.de - 60) * .0056 + sp - n, .28, .68)) { const x = rnd() < .25 ? 3 : 2; hit(x); t = x === 3 ? `${st} made a three with your hand in his face.` : `${st} scored over you. Nothing you could do.`; } else { good = 1; if (rnd() < .3) { f.add[4]++; t = `You blocked ${st}'s shot, and you got the ball.`; } else { f.add[1]++; t = `You stayed in front of ${st}. He missed, and you got the rebound.`; } } }
    if (k === 'help') { if (rnd() < .45) { const mk = rnd() < .45; if (mk) { hit(3); t = `${st} passed out of it, and the open man made a three.`; } else { good = 1; t = `${st} passed to the open man, and he missed.`; } } else if (rnd() < clamp(.45 + sp, .3, .55)) { hit(2); t = `${st} scored over two of you.`; } else { good = 1; t = `${st} couldn't see the rim. He missed.`; } }
    if (k === 'steal') { if (rnd() < clamp(.1 + (e.de - 60) * .0052 + n, .06, .36)) { f.add[3]++; me(2); good = 1; t = 'You got it, and you dunked it at the other end.'; f.t = Math.max(0, f.t - used * .5 - 4); f.n++; f.good = 1; f.say = t; f.ball = 'them'; return done(S, t); } if (rnd() < .66) { hit(2); t = `You reached and missed. ${st} walked to the rim.`; } else { good = 1; t = 'You reached and missed, and he missed too. You were lucky.'; } }
    if (k === 'foul') { const [m, w] = free(.77, pick([st, 'Their guard'])); hit(m); good = m < 2; t = w; }
    f.ball = 'us';
  }
  f.t = Math.max(0, Math.round(f.t - used)); if (f.t < 3) f.t = 0; f.n++; f.good = good ? 1 : 0; return done(S, t);
}
function done(S, t) { // is it over? A tie means overtime, and that one plays itself
  const f = S.P.fin; f.say = t; if (f.n >= 7) f.t = 0; if (f.t > 0) { if (Math.abs(f.my - f.op) < (f.t < 10 ? 4 : 9)) return f; f.t = 0; }
  if (f.my === f.op) { const T = S.T, w = rnd() < clamp(.5 + (E.myTeam(T).net - T[f.o].net) * .018 + (S.se.v5 ? (S.se.en - 60) * .002 : 0), .22, .78), x = 2 + Math.floor(rnd() * 7), pts = 7 + Math.floor(rnd() * 7), mine = Math.floor(rnd() * 7); f.ot = 1; f.my += pts + (w ? x : 0); f.op += pts + (w ? 0 : x); f.add[0] += mine; f.say2 = w ? `Overtime. You won it by ${x}.` : `Overtime. They won it by ${x}.`; }
  f.done = 1; f.win = f.my > f.op ? 1 : 0; return f;
}
/* put the result where it belongs, and go on with the series */
function close(S) { const P = S.P, f = P.fin, sr = E.mySeries(S.T, P); if (!f || !f.done) return null; const a = side(S, sr).a, g = f.g; g.a = a ? f.my : f.op; g.b = a ? f.op : f.my; g.box = g.box.map((x, i) => Math.max(0, x + f.add[i])); g.fin = 1; P.fin = null; E.putGame(P, sr, g); if (f.win && S.se) { S.se.clutch = (S.se.clutch || 0) + 1; } check(S, sr); return g; }

/* ---------- behind in the series ----------
   Asked once in a series. What you change stays for the rest of the series */
function check(S, sr) { const q = side(S, sr); if (sr.win || !(q.l > q.w && q.l >= 2) || sr.asked || !(S.se && !S.nextOut)) return; const h = S.se; if (h.nextOut || h.shut !== undefined || h.out > 0 || h.scar) return; sr.asked = q.l; const x = top(q.o), m = top(q.t), gs = sr.g.length; S.P.ask = { d: `${q.w}–${q.l}`, star: x.n, so: Math.round(x.ovr), mate: m.n, mo: Math.round(m.ovr), pts: Math.round(x.s36[0] * x.m / 36 + 2 + gauss() * 1.5), n: gs }; }
function asks(S) {
  const a = S.P.ask, e = sk(S), p = E.meOf(S.T), big = p.m >= 30, L = []; const sr = E.mySeries(S.T, S.P), had = (sr.adj || []).map(x => x.k);
  L.push(['guard', `I'll guard ${last(a.star)}`, e.de >= 80 ? 'You\'re one of the few who can stop him' : e.de >= 68 ? 'You might slow him down' : 'He has to work for it, at least', 'Less left for your own shot']);
  L.push(big ? ['mate', `Play through ${last(a.mate)}`, 'They have no plan for that', 'Fewer points for you'] : ['more', 'Play me more', 'More of you on the floor', 'You\'ll be tired by game six']);
  if (big && p.m < 38 && a.n % 2) L.push(['more', 'I don\'t come out of the game', 'You play 43 minutes', 'It costs you 8% energy every game']); L.push(['fast', 'Go small and run', 'If it works, they can\'t keep up', 'If it doesn\'t, they kill you under the basket']); return L.filter(x => !had.includes(x[0])).slice(0, 3);
}
function change(S, k) {
  const a = S.P.ask, sr = E.mySeries(S.T, S.P), e = sk(S), p = E.meOf(S.T), x = { k, n: sr.g.length, star: a.star, mate: a.mate, v: 0, s: 1, m: 0 };
  if (k === 'guard') { x.v = clamp((e.de - 66) * .08, -.4, 2); x.s = .9; } if (k === 'mate') { x.v = clamp((a.mo - 77) * .15 + .2, -.8, 1.7); x.s = .8; } if (k === 'more') { x.m = Math.min(6, 43 - p.m); x.v = clamp((p.o + p.d + 2) * x.m / 48, 0, 1.3); } if (k === 'fast') x.v = rnd() < .5 ? 3.4 : -2;
  sr.adj = (sr.adj || []).concat(x); S.P.ask = null; const l = last(a.star); return S.P.told = { guard: `"Then he's yours," the coach said. "From the first minute."`, mate: `He drew six new plays before practice. ${last(a.mate)} is in all of them.`, more: 'The coach looked at the doctor. The doctor looked at the floor. "Okay," he said.', fast: 'Your center sits down, and four guards run. Tomorrow you know if it was a good idea.' }[k];
}
const extra = sr => (sr.adj || []).reduce((o, x) => ({ v: o.v + x.v, s: o.s * x.s, m: o.m + x.m, en: o.en + (x.k === 'more' ? 8 : 0) }), { v: 0, s: 1, m: 0, en: 0 });
/* one line after the first game with a change: did it work? */
function verdict(S, sr) { const x = (sr.adj || []).slice(-1)[0]; if (!x || x.told || sr.g.length <= x.n) return ''; x.told = 1; const q = side(S, sr), g = sr.g[x.n], w = q.a ? g.a > g.b : g.b > g.a, l = last(x.star), m = last(x.mate), good = x.v > .4;
  if (x.k === 'guard') return good ? `${l} hated every minute with you on him.${w ? '' : ' It wasn\'t enough this time.'}` : `You did what you could. ${l} still got his points.`;
  if (x.k === 'mate') return good ? `${m} was open all night. They have no answer for it${w ? '.' : ' yet, but they still won.'}` : `${m} took the shots, and he missed a lot of them.`;
  if (x.k === 'more') return w ? 'You hardly sat down, and it won you the game.' : 'You hardly sat down. In the fourth quarter everybody could see it.';
  return x.v > 0 ? `They couldn't keep up with the small lineup.${w ? '' : ' One more shot, and you win it.'}` : 'The small lineup got pushed around under the basket.'; }
const api = { isClose, begin, opts, act, close, check, asks, change, extra, verdict, side };
if (typeof module !== 'undefined') module.exports = api; root.PO = api;
})(typeof window !== 'undefined' ? window : globalThis);
