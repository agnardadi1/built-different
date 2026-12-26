/* The big calls: conversations that branch, cost you something and come back. One or two a season, and never the same one twice in a career.
   Every number that is said is true in the season you are having. Only made-up players do anything they could be ashamed of. No page code.
   S.bc is the call you are in: at (where), v (what it is about), log (what was said), n (what you can do now). It is saved, so a reload brings you back to the same line. */
(function (root) {
'use strict';
const E = root.E || require('./engine.js'), MO = root.MO || require('./moments.js'), { rnd, clamp, pick } = E, { feed, credit, last, short, town, few, cap1, bad } = MO.X, CC = () => root.C;
const F1 = x => (Math.round(x * 10) / 10).toFixed(1), usd = x => `$${F1(x)}M`, num = n => Math.round(n).toLocaleString('en-US'), nth = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th'), low = s => s.charAt(0).toLowerCase() + s.slice(1);
const cnt = n => `${few(n)} game${n === 1 ? '' : 's'}`, ppg = x => x.s36[0] * x.m / 36, eff = (S, fx) => E.effect(S.T, S.se, fx), had = (S, id) => !!(S.car && S.car.big && S.car.big[id]);
const made = (S, m, f) => E.myTeam(S.T).r.filter(x => !x.me && (x.made || x.rk) && x.m >= m && (!f || f(x))).sort((a, b) => b.m - a.m), mateBy = (S, n) => E.myTeam(S.T).r.find(x => x.n === n);
const later = (S, d, k, x) => S.se.due.push({ d: S.se.day + d, k, i: S.se.felt.length, t: E.myTeam(S.T).t, from: S.se.day, ...x });
const losing = se => { let n = 0; for (let i = se.log.length - 1; i >= 0 && !se.log[i].w && se.log[i].t === se.teams[se.teams.length - 1]; i--) n++; return n; };
/* one man leaves, somebody as good comes back */
function trade(S, x) { const me = E.myTeam(S.T); let b = null; for (const t in S.T) if (S.T[t] !== me) for (const y of S.T[t].r) if (!y.me && !y.rk && !y.safe && Math.abs(y.ovr - x.ovr) <= 2 && !(S.car && S.car.riv && y.n === S.car.riv.n) && (!b || rnd() < .06)) b = { y, t: S.T[t] }; if (!b || !me.r.includes(x)) return null; me.r[me.r.indexOf(x)] = b.y; b.t.r[b.t.r.indexOf(b.y)] = x; E.rotate(me); E.rotate(b.t); return { in: b.y.n, to: short(b.t.n) }; }
const off = (S, x, n) => { const t = E.myTeam(S.T); S.se.away = { x, t: t.t, d: Math.min(80, S.se.day + n) }; t.r.splice(t.r.indexOf(x), 1); E.rotate(t); };
const canGo = S => !S.se.away && E.myTeam(S.T).r.length >= 12;

/* s: what is said. A line can be [who, text]. o: [button, small print, where it goes, tag]. t: seconds to answer, late: where silence takes you.
   f: facts. paper: a headline. end: [when, what came of it]. good and fx: how it went. A node runs once, when you get there. */
const CALLS = {
quote: {
  from: 'press', title: 'Somebody talked', how: .5, if: (S, c) => c.d >= 18 && c.d <= 46 && c.exp >= 16 && c.p.m >= 26 && c.pct < .53 && !c.se.log[c.se.log.length - 1].w && made(S, 14, x => x.yr >= 3 && ppg(x) <= 12.5).length > 0,
  begin: S => { const x = made(S, 14, x => x.yr >= 3 && ppg(x) <= 12.5)[0]; return { x: x.n, age: E.ageOf(x, S.car ? CC().year(S) : 2027), pts: Math.round(MO.look(S).exp), when: `${MO.month(S.se.day)}. The story runs tomorrow at six` }; },
  at: {
    a: (S, v) => ({ s: [`I've got a player on your team saying you play for your numbers. His words: "He gets his ${v.pts}, and we get the loss."`, 'I\'m printing it. You can have a line next to it.'], o: [['Who said it?', '', 'who'], ['"He\'s right. We lose, and I have the ball"', 'On the record', 'own'], ['No comment', '', 'nc']] }),
    who: () => ({ s: ['You know I can\'t tell you that. I\'ll say this: he plays every night, and he used to like you.'], o: [['Ask around in the locker room', 'Before practice', 'ask'], ['Then print it. I don\'t care', '', 'nc']] }),
    ask: (S, v) => ({ s: [['Equipment room', 'It wasn\'t the young guys. They\'re scared of you.'], ['Equipment room', `Look at ${last(v.x)}'s last three games. Four shots. Five shots. Four shots. And he needs a contract.`]], o: [[`Talk to ${last(v.x)} alone`, 'He might deny it', 'he'], ['Say it in front of everybody', '"If you\'ve got something to say, say it here"', 'all'], ['Leave it alone', 'You know now. That\'s enough', 'drop']] }),
    he: (S, v) => ({ s: [[v.x, 'Yeah. It was me.'], [v.x, `I'm ${v.age}. ${v.age >= 28 ? 'I need one more contract' : 'I\'m trying to get paid for the first time'}, and I haven't seen the ball in weeks. What was I supposed to do?`]], o: [['"Come to me next time. You\'ll get your shots"', 'Fewer for you', 'shots'], ['"Not to a reporter. We\'re done"', '', 'done']] }),
    shots: (S, v) => { const x = mateBy(S, v.x); if (x) { x.s36[0] *= 1.16; x.o += .5; } later(S, 12, 'quote', { x: v.x }); S.se.kept.push({ k: 'shots', ok: true, what: `You told ${v.x} he would get his shots.`, from: 'mate' }); return { good: 1, s: [[v.x, 'Okay. Okay. I\'ll call him and take my name off it.']], end: ['Tomorrow at six', 'The story never ran.'], fx: [...eff(S, 's-5 a7 c1.6'), [1, `More shots for ${v.x}`]] }; },
    done: (S, v) => { later(S, Math.max(3, MO.DEADLINE + 1 - S.se.day), 'quit', { x: v.x }); return { good: 0, s: ['You walked out. He was still sitting there with one shoe on.'], end: ['The same evening', `${v.x} called his agent. He wants to be gone by the deadline.`], fx: [...eff(S, 'c-.8'), [2, `${last(v.x)} asks for a trade`]] }; },
    all: S => ({ good: 0, s: ['Nobody said anything. Eleven grown men looked at their shoes.', [E.person(S.T, S.se, 'coach').name, 'Next time you want to run a meeting, ask me first.']], end: ['A week later', 'Nobody ever admitted it. Two of the young guys stopped sitting at your table.'], fx: eff(S, 'c-1.6 t-1.4') }),
    drop: S => ({ good: 1, s: ['The story ran. You read it on the bus, two rows behind him.'], end: ['The next practice', 'He got the ball in the corner, wide open, and passed it straight back to you.'], fx: eff(S, 'f-2.4 c.4') }),
    own: (S, v) => ({ good: 1, s: ['Huh. I came for a fight, and you gave me a better story.'], end: ['The next morning', `The headline is about you, not about him. ${v.x} came to your locker before practice and said it was him.`], fx: eff(S, 'f3 c1 s-2') }),
    nc: S => ({ good: 0, s: ['Your choice. It runs at six.'], end: ['The next home game', 'They booed when you took your first shot. You made it. They booed the second one too.'], fx: eff(S, 'f-4') })
  }
},
night: {
  from: 'mate', title: '2:14 in the morning', how: .5, if: (S, c) => c.d >= 14 && c.d <= 70 && c.p.m >= 22 && canGo(S) && made(S, 14, x => x.ovr < c.p.ovr + 3).length > 0,
  begin: S => { const x = pick(made(S, 14, x => x.ovr < E.meOf(S.T).ovr + 3).slice(0, 4)); return { x: x.n, when: `${MO.month(S.se.day)}. Your phone is ringing, and you play tomorrow` }; },
  at: {
    a: (S, v) => ({ s: [`${v.x} is calling.`], t: 12, late: 'miss', o: [['Pick up', '', 'up'], ['Let it ring', '', 'miss']] }),
    up: () => ({ s: ['You awake? Good. Listen. I\'m at a bar on Fifth. I\'ve had too many, my car\'s outside, and a guy here is filming me.', 'Don\'t tell Coach.'], o: [['"Stay there. I\'m coming"', 'You sleep three hours before a game', 'go'], ['"Give the bartender your keys. I\'m sending a car"', '', 'car'], ['Call team security', 'He asked you not to tell', 'sec']] }),
    go: (S, v) => { const se = S.se, x = mateBy(S, v.x); se.en = Math.max(5, se.en - 15); (se.form = se.form || []).push({ to: se.day + 1, f: .74 }); if (x && S.car) x.safe = S.car.year; later(S, 1, 'night', { x: v.x }); return { good: 1, s: [`You found him on the curb with his shoes in his hand. He didn't say a word until your exit.`], end: ['In the car', '"My brother\'s back in the hospital," he said. "I didn\'t know who to call."'], fx: [[0, '−15% energy, and a bad night of sleep'], ...eff(S, 'c1.5'), ...(S.car ? [[1, `${v.x} stays with you this summer`]] : [])] }; },
    car: (S, v) => { const x = mateBy(S, v.x); if (x) off(S, x, 1); return { good: 1, s: ['He gave up the keys. The car got him home at three.'], end: ['The next morning', 'The video came out anyway. Eleven seconds, no driving, nothing to see. He was fined. "Thanks for the car," he said.'], fx: [...eff(S, 'c.5'), [0, `${last(v.x)} sits out one game`]] }; },
    sec: (S, v) => { const x = mateBy(S, v.x); if (x) off(S, x, 3); return { good: 0, s: ['They had him home in twenty minutes. It\'s their job. It\'s also their job to write it down.'], end: ['The next morning', 'The front office knew by breakfast, and they suspended him. He knows only one person had the address.'], fx: [...eff(S, 't1.6 c-1.1'), [0, `${last(v.x)} misses three games`]] }; },
    miss: (S, v) => { const x = mateBy(S, v.x); if (x) off(S, x, 5); return { good: 0, s: ['It stopped after nine rings. Then a text: "nvm".'], end: ['Eight in the morning', 'He hit a parked car. Nobody was hurt. The team suspended him, and he told them he had tried to call somebody.'], fx: [...eff(S, 'c-.7'), [0, `${last(v.x)} misses five games`]] }; }
  }
},
bonus: {
  from: 'mate', title: 'He needs it tonight', how: 1, last: 1, if: (S, c) => c.d === 81 && !c.se.out && c.se.shut === undefined && c.p.m >= 20 && c.pct > .33 && made(S, 16, x => ppg(x) >= 8 && x.ovr < c.p.ovr).length > 0,
  begin: S => { for (const x of made(S, 16, x => ppg(x) >= 8 && x.ovr < E.meOf(S.T).ovr)) for (const g of [74, 71, 77, 69, 72, 75, 70, 73, 76, 68]) { const a = ppg(x), tot = Math.round(a * g), goal = Math.ceil((tot + 1) / 50) * 50, need = goal - tot; if (need >= a * 1.55 && need <= a * 2.2 && need >= 16) { const c = MO.look(S), up = c.t.w + 1; return { x: x.n, tot, goal, need, avg: Math.round(a), rec: c.rec, seed: c.seed, conf: c.t.conf, when: 'April. The last game of the season' }; } } return null; },
  at: {
    a: (S, v) => ({ s: [`This is embarrassing. I get a million dollars if I score ${num(v.goal)} points this year. I've got ${num(v.tot)}.`, `I've done the math four times. I need ${v.need} tonight.`], f: [[num(v.tot), 'points he has'], [String(v.need), 'he needs tonight'], [nth(v.seed), `you are, in the ${v.conf}`]], o: [['"Then you\'re getting the ball"', 'You give up your shots, and maybe the game', 'give'], ['"If we\'re up ten, it\'s all yours"', 'Win first', rnd() < clamp(.5 + E.myTeam(S.T).net * .035, .25, .78) ? 'ten' : 'nine'], ['"Not tonight. We need this one"', '', 'no']] }),
    give: (S, v) => ({ s: [`He took ${Math.round(v.need * .8)} shots. He has ${v.need - 1} points with nine seconds left. You're down one, and you have the ball.`], o: [['Pass it to him', '', 'p'], ['Take it yourself', '', 'm']] }),
    p: (S, v) => { S.se.force = { d: S.se.day, mg: -4, f: .55 }; word(S, v); keep(S, v); return { good: 1, s: ['He got fouled. He made the first, and nobody in the arena knew why he was crying.', 'He missed the second. You lost in overtime.'], end: ['The locker room', 'He gave the ball to his mother. Then he found you and couldn\'t say anything.'], fx: [[1, `${last(v.x)} gets his $1,000,000`], [0, 'You lose the last game'], ...stays(S, v), ...eff(S, 'c1.2')] }; },
    m: (S, v) => { S.se.force = { d: S.se.day, mg: 1, f: .8 }; if (S.car) (S.car.leave = S.car.leave || []).push(v.x); return { good: 0, s: ['You hit it at the buzzer. Everybody ran at you. Almost everybody.'], end: ['The locker room', `He finished ${num(v.goal - 1)} points into the season, one short. He shook your hand and said "Good shot."`], fx: [[1, 'You win the last game'], [0, `${last(v.x)} loses $1,000,000 by one point`], ...(S.car ? [[0, 'He leaves this summer']] : []), ...eff(S, 'f1.5 c-1')] }; },
    ten: (S, v) => { S.se.force = { d: S.se.day, mg: 11, f: .7 }; word(S, v); keep(S, v); return { good: 1, s: ['You were up twelve after three quarters. You told the bench, and the whole team started throwing him the ball.', `He got to ${v.need} on a layup so ugly that Coach had to turn around.`], end: ['The locker room', 'Somebody drew a check for $1,000,000 on the whiteboard and made him pose with it.'], fx: [[1, 'You win the last game'], [1, `${last(v.x)} gets his $1,000,000`], ...stays(S, v), ...eff(S, 'c1.8')] }; },
    nine: (S, v) => ({ good: 1, s: ['You were never up ten. You looked at him in the fourth quarter, and he shook his head and passed.'], end: ['After the game', `He finished with ${v.avg + 3}. "You'd have done it," he said. "I know that."`], fx: [[0, `${last(v.x)} misses his bonus`], ...eff(S, 'c.4')] }),
    no: (S, v) => { S.se.force = { d: S.se.day, f: 1.12 }; return { good: 0, s: ['"No, yeah. Of course," he said. "Forget I asked."'], end: ['After the game', `He had ${v.avg}. He didn't ask for the ball once.`], fx: [[1, 'You keep all your shots tonight'], [0, `${last(v.x)} loses the bonus`], ...eff(S, 't1 c-.8')] }; }
  }
},
room: {
  from: 'press', title: 'Three questions', how: .75, if: (S, c) => c.d >= 12 && c.d <= 78 && c.p.m >= 24 && losing(c.se) >= 5 && !!c.se.log[c.se.log.length - 1].box,
  begin: S => { const se = S.se, g = se.log[se.log.length - 1], n = losing(se); return { n, pts: g.box[0], op: short(S.T[g.o].n), sc: `${g.op}–${g.my}`, hot: g.box[0] >= MO.look(S).exp * .95, k: [], when: `The press room, after your ${n < 10 ? ['fifth', 'sixth', 'seventh', 'eighth', 'ninth'][n - 5] : nth(n)} loss in a row` }; },
  at: {
    a: (S, v) => ({ s: [v.hot ? `You had ${v.pts} tonight, and you lost ${v.sc}. Do those points mean anything?` : `You had ${v.pts} tonight, and you lost ${v.sc}. Where were you?`], t: 7, late: 'b', o: v.hot ? [['"Somebody has to score"', '', 'b', 'ego'], ['"No. They don\'t"', '', 'b', 'own'], ['"Next question"', '', 'b', 'cold']] : [['"Ask who had the ball"', '', 'b', 'ego'], ['"I was bad. That\'s on me"', '', 'b', 'own'], ['"Next question"', '', 'b', 'cold']] }),
    b: () => ({ s: ['Your coach just stood here and said that some of you quit tonight. Was he talking about you?'], t: 7, late: 'c', o: [['"Ask him"', '', 'c', 'cold'], ['"If he means me, he can tell me"', '', 'c', 'war'], ['"I didn\'t quit. We were just worse"', '', 'c', 'own']] }),
    c: () => ({ s: ['Last one. Do you still want to be here?'], t: 7, late: 'z', o: [['"Yes"', '', 'z', 'stay'], ['"I want to win"', 'He notices that you didn\'t say yes', 'z', 'war'], ['"I\'m here, aren\'t I?"', '', 'z', 'cold']] }),
    z: (S, v) => {
      const n = k => v.k.filter(x => x === k).length, q = v.k.filter(Boolean).length, L = cap1(few(v.n)), co = E.person(S.T, S.se, 'coach').name, gm = E.person(S.T, S.se, 'gm').name, busy = S.se.due.some(x => x.k === 'coach');
      const R = q < 2 ? ['He had nothing to say', `Star leaves the questions open after ${low(L)} straight losses`, co, 'You can be angry. You can\'t be silent. The young guys had to answer for you.', 'f-3 t-1.4', 0]
        : n('own') === 2 ? ['"That\'s on us"', 'The star takes the blame, and the room goes quiet', co, 'I meant you too. I don\'t anymore. Practice is at ten.', 'f3 t2.2 c1', 1]
        : n('war') ? ['Coach and star at war', `"He can tell me": ${low(L)} losses, and now this`, gm, 'One of you has to go home happy, and it won\'t be both. Give me a few days.', 'f.8 t-2.4 c-.5', 0]
        : n('ego') ? [v.hot ? `He got his ${v.pts}` : '"Ask who had the ball"', `And the team got its ${low(L)}${v.n < 11 ? '' : '-game'} losses`, 'Dana Reyes', 'I read it. Next time, say "we". Even if you don\'t mean it.', 's4 c-1.1 f-1', 0]
        : n('stay') ? ['"Yes"', `One word. After ${low(L)} losses, the city will take it`, gm, 'Thank you for the last answer. I needed somebody to say it.', 'f3 c.7', 1]
        : ['Ice cold', `${L} losses, three questions, no answers`, 'Dana Reyes', 'That went well. I\'m joking.', 'f-2 s2', 0];
      if (n('war') && q > 1 && !busy) S.se.due.push({ d: S.se.day + 6 + Math.floor(rnd() * 3), k: 'coach', i: S.se.felt.length, go: rnd() < .5, said: 'turn', n: co });
      return { good: R[5], s: [], paper: [R[0], R[1]], end: [`Text from ${R[2]}, 23:41`, R[3]], fx: [...eff(S, R[4]), ...(n('war') && q > 1 && !busy ? [[2, 'In a week, you or the coach has won']] : [])] };
    }
  }
},
knee: {
  from: 'doc', title: 'Two doctors', how: 0, if: () => false, // it opens from a sore knee: see step() in moments.js
  begin: S => { const q = S.se.knock, c = S.car, n = 16 + Math.floor(rnd() * 6); q.bad = 1; return { n, last: c.con.left === 1 && !c.con.next, gp: S.se.gp, when: `${MO.month(S.se.day)}, after game ${S.se.day}` }; },
  at: {
    a: (S, v) => ({ s: ['There\'s fluid in the knee. I drain it, you rest one game, and you play after that. I\'ve seen it a hundred times.'], f: [[String(v.gp), 'games you\'ve played'], ['65', 'you need for awards'], v.last ? ['July', 'your contract ends'] : [String(82 - S.se.day), 'games left']], o: [['"Drain it"', '', 'drain'], ['Get another doctor to look', '', 'two']] }),
    two: (S, v) => ({ s: [['Dr. Ines Halvorsen, your own doctor', `That's not only fluid. There's a small tear. Rest it for ${few(v.n)} games, and it heals by itself.`], ['Dr. Ines Halvorsen, your own doctor', 'If you play, it might hold. It might not. I wouldn\'t bet a career on it.']], o: [[`Sit for ${v.n} games`, S.se.gp20 + 82 - S.se.day - v.n < 65 ? 'No awards this year' : '', 'sit'], ['Play on it', 'The team needs you now', 'play'], ['Put both of them on the phone', '', 'both']] }),
    both: S => ({ s: [['Dr. Halvorsen', 'Did you see the tear?'], [MO.doctor(S).name, '...I saw something. I wrote it down. I was told the next game mattered.'], [MO.doctor(S).name, 'If he was my son, I\'d sit him.']], o: [['"Who told you it mattered?"', '', 'told'], [`Sit for ${S.bc.v.n} games`, '', 'sit']] }),
    told: (S, v) => { const c = S.car; rest(S, v); c.owe = E.myTeam(S.T).t; return { good: 1, s: [[MO.doctor(S).name, 'You know who. He has his own contract to worry about.']], end: ['The next morning', `${E.person(S.T, S.se, 'gm').name} called before you got out of bed. You sit, and it's announced as his idea. He owes you, and both of you know it.`], fx: [[0, `You miss ${v.n} games`], [1, 'The knee heals fully'], [1, 'He goes higher in your next contract talk']] }; },
    sit: (S, v) => { rest(S, v); return { good: 1, s: ['"Good," she said. "Most of you don\'t listen."'], end: ['The first week', 'You learned what daytime TV looks like.'], fx: [[0, `You miss ${v.n} games`], [1, 'The knee heals fully']] }; },
    play: (S, v) => { on(S, v); return { good: 0, s: ['She gave you her number on a piece of paper. "For when it goes," she said.'], end: ['Before the next game', 'Two rolls of tape and one pill. Nobody on the bench asked.'], fx: [...eff(S, 't1 f1'), [0, 'You play worse while it hurts'], [0, 'It can tear at any time']] }; },
    drain: (S, v) => { on(S, v); return { good: 0, s: ['It took him four minutes. "See you at the game," he said.'], end: ['The next morning', 'The knee was warm again. You didn\'t tell anybody.'], fx: [...eff(S, 't1'), [0, 'You play worse while it hurts'], [2, 'Nobody else looked at it']] }; }
  }
},
/* ---- summer ---- */
join: {
  from: 'rival', title: 'Both of us, one team', summer: 1,
  begin: S => { const c = S.car, T = S.T, me = E.myTeam(T), at = Object.values(T).find(t => t.r.some(x => x.n === c.jn)), top = Math.max(...c.offers.map(o => o.sal)), R = E.ranked(T).filter(t => t !== me && t !== at), to = pick(R.slice(4, 16)); return { r: c.jn, from: at.t, to: to.t, top, sal: Math.round(top * .74 * 10) / 10, home: Math.round(top * .7 * 10) / 10, when: 'July 1st, 40 minutes before free agency opens' }; },
  at: {
    a: (S, v) => ({ s: ['Don\'t hang up. I\'m a free agent. You\'re a free agent. I\'m sick of losing to you, and I\'m really sick of losing with these guys.', `The ${short(S.T[v.to].n)} can fit both of us if you take ${usd(v.sal)}.`], f: [[usd(v.top), 'you can get alone'], [usd(v.sal), 'he wants you to take'], [usd((v.top - v.sal) * 3), 'it costs you in three years']], o: [['"I\'m in"', `You both go to ${town(S.T[v.to].n)}`, 'in'], ['"Same idea. My city"', 'He has to move, not you', 'mine'], ['"I\'d rather beat you"', '', 'beat'], ['"Why should I trust you?"', '', 'why']] }),
    why: (S, v) => ({ s: [`You shouldn't. I told the ${short(S.T[v.from].n)} I was staying, and I'm calling you from their parking lot.`, 'But I\'ve guarded you for years. Nobody knows better what you can\'t do. I can do those things.'], o: [['"I\'m in"', `You both go to ${town(S.T[v.to].n)}`, 'in'], ['"I\'d rather beat you"', '', 'beat']] }),
    in: (S, v) => { const c = S.car, T = S.T, was = E.myTeam(T); CC().move(S, v.to); him(S, v, v.to); deal(S, v.sal); c.fans = clamp(c.fans - 2.2, -4, 6); c.mv = { t: v.to, h: `Welcome to ${town(T[v.to].n)}`, p: `You and ${v.r}. Three years, ${usd(v.sal)} a season.` }; return { good: 1, s: ['Then turn your phone off and don\'t read anything until August.'], end: ['The same night', `They burned your jersey outside the arena in ${town(was.n)}. It was on the news twice.`], fx: [[1, `${v.r} is on your team`], [0, `−${usd((v.top - v.sal) * 3)} over three years`], [0, 'Fewer fans. You\'re the villain now']], go: 'move' }; },
    mine: (S, v) => { const c = S.car, me = E.myTeam(S.T); him(S, v, me.t); deal(S, v.home); c.fans = clamp(c.fans + 1.4, -4, 6); c.mv = { t: me.t, h: `He's coming to ${town(me.n)}`, p: `You and ${v.r}. Three years, ${usd(v.home)} a season.` }; return { good: 1, s: ['...', 'You really want me to live there? Give me an hour.'], end: ['58 minutes later', `"Okay. But you take ${usd(v.home)}, because I'm not taking less than you. And I'm keeping my number."`], fx: [[1, `${v.r} is on your team`], [1, 'More fans'], [0, `−${usd((v.top - v.home) * 3)} over three years`]], go: 'move' }; },
    beat: (S, v) => { const c = S.car; him(S, v, v.to); c.fans = clamp(c.fans + 1.2, -4, 6); return { good: 1, s: ['Yeah. I figured. I had to ask.', 'See you in the spring.'], end: ['The next day', `He signed with the ${short(S.T[v.to].n)} anyway, without you.`], fx: [[1, 'More fans. You stayed yourself'], [1, 'You can still get your full price'], [0, `The ${short(S.T[v.to].n)} got a lot better`]], go: 'offers' }; }
  }
},
contract: {
  from: 'agent', title: 'He says that\'s the number', summer: 1,
  begin: S => { const c = S.car, T = S.T, i = c.offers.findIndex(o => o.k === 'stay'), o = c.offers[i], b = c.offers.filter(x => x.k !== 'stay').sort((p, q) => q.sal - p.sal)[0], cap = CC().ceiling(S) / 1.055, owe = c.owe === o.t ? 1.08 : 1; c.owe = null; const lim = Math.max(o.sal, Math.min(cap, o.sal * (1.04 + rnd() * .15) * owe)), st = o.sal >= 14 ? .5 : .1, step = Math.max(st, Math.round(o.sal * .06 / st) * st); return { of: o.sal, first: o.sal, lim, left: 3, opt: 0, yrs: o.yrs, step, best: b ? b.sal : 0, by: b ? b.t : '', owe: owe > 1, gm: E.person(T, S.se, 'gm').name, when: `July. Dana is in ${E.person(T, S.se, 'gm').name}'s office, with you on speaker` }; },
  at: {
    a: (S, v) => ({ s: [`${last(v.gm)} just offered ${v.yrs === 1 ? 'one year' : few(v.yrs) + ' years'} at ${usd(v.of)} a season. He says that's the number.`, v.owe ? 'He hasn\'t forgotten the knee. I can see it on his face. What do I say?' : pick(['It\'s never the number. What do I say?', 'He practiced saying it, too. What do I say?', 'He slid the paper over like it was a gift. What do I say?'])], f: [[usd(v.of), 'his offer, a season'], ...(v.best ? [[usd(v.best), `the ${short(S.T[v.by].n)} would pay`]] : []), [String(v.yrs), v.yrs === 1 ? 'year' : 'years']], o: ask(S, v) }),
    take: (S, v) => done(S, v, ['"Good," he said, much too fast.']),
    opt: (S, v) => { v.opt = 1; v.left--; return { s: [[v.gm, 'Fine. The last year is yours to decide. But then I\'m done being generous.'], 'That was cheap for him, and it\'s worth a lot to you if you get better.'], o: ask(S, v) }; },
    m1: (S, v) => push(S, v, 1), m2: (S, v) => push(S, v, 2),
    walk: (S, v) => { const c = S.car; if (c.offers.length > 1) c.offers = c.offers.filter(o => o.k !== 'stay'); return { good: v.best > v.lim, s: ['Dana closed her folder. He looked at the door for a long time after you hung up.'], end: ['Tonight', `${v.best > v.lim ? `The ${short(S.T[v.by].n)} pay ${usd(v.best)}. He would never have gone over ${usd(v.lim)}.` : `The best offer out there is ${usd(v.best)}. He would have gone to ${usd(v.lim)}.`}`], fx: [[2, 'You are free to choose'], [0, 'Your old team is out']], go: 'offers' }; }
  }
}
};
/* ---- small parts of the calls above ---- */
function word(S, v) { S.se.kept.push({ k: 'bonus', ok: true, what: `You told ${v.x} he would get the ball.`, from: 'mate' }); }
function keep(S, v) { const x = mateBy(S, v.x); if (x && S.car) x.safe = S.car.year; }
const stays = (S, v) => S.car ? [[1, `${last(v.x)} stays with you this summer`]] : [];
function rest(S, v) { S.se.knock = null; bad(S.se, 'Small tear in the knee', v.n, 'luck', 'You gave it time to heal'); }
function on(S, v) { const se = S.se; se.knock = null; bad(se, 'Sore knee', 1, 'luck', 'They drained the knee'); se.play = { k: 'knee', bad: 1, left: v.n, d: se.day, i: se.felt.length }; }
function him(S, v, to) { const a = S.T[v.from], b = S.T[to], x = a.r.find(q => q.n === v.r); if (!x || a === b) return; const y = b.r.filter(q => !q.me).sort((p, q) => p.ovr - q.ovr)[0]; a.r.splice(a.r.indexOf(x), 1); b.r.push(x); if (y) { b.r.splice(b.r.indexOf(y), 1); a.r.push(y); } x.bm = Math.max(x.bm || 0, 32); E.rotate(a); E.rotate(b); }
function deal(S, sal) { const c = S.car; c.con = { yrs: 3, left: 3, sal, up: .06 }; c.offers = null; c.rfa = false; }
const ask = (S, v) => { const L = [[`Take ${usd(v.of)}`, 'Signed today', 'take']], cap = CC().ceiling(S) / 1.055, r1 = x => Math.round(x * 10) / 10; if (v.left > 0) { if (v.of + v.step <= cap + .05) L.push([`Ask for ${usd(r1(v.of + v.step))}`, '', 'm1']); if (v.of + v.step * 2 <= cap + .05) L.push([`Ask for ${usd(r1(v.of + v.step * 2))}`, 'It costs you more of his patience', 'm2']); if (!v.opt && v.yrs >= 3) L.push([`"I want to be able to leave after year ${few(v.yrs - 1)}"`, 'Same money, and the last year is your choice', 'opt']); } if (v.best) L.push(['Walk away', 'Your old team is out of it', 'walk']); return L.length > 4 ? L.filter(o => o[2] !== 'm1' || v.left < 2).slice(0, 5) : L; };
function done(S, v, s) {
  const c = S.car, i = c.offers.findIndex(o => o.k === 'stay'), o = c.offers[i], t = S.T[o.t], more = (v.of - v.first) * v.yrs; o.sal = Math.round(v.of * 10) / 10; CC().sign(S, i); if (v.opt) c.con.opt = 1; c.mv = { t: o.t, h: `You stay in ${town(t.n)}`, p: `${v.yrs} year${v.yrs > 1 ? 's' : ''}, ${usd(o.sal)} a season${v.opt ? ', and the last one is your choice' : ''}.` };
  return { good: 1, s, end: ['Signed', `${more > .05 ? `That's ${usd(more)} more than his first offer.` : 'You took his first offer.'} He could have gone to ${usd(v.lim)}.`], fx: [[1, `${usd(o.sal * v.yrs)} over ${v.yrs === 1 ? 'one year' : few(v.yrs) + ' years'}`], ...(v.opt ? [[1, `You can leave after year ${few(v.yrs - 1)}`]] : []), ...(v.left < 1 && more > .05 ? [[2, 'He is tired of you, but he signed']] : [])], go: 'move' };
}
function push(S, v, n) {
  const a = v.of + v.step * n; v.left -= n; if (a <= v.lim + .01) { v.of = a; return v.left <= 0 || v.lim - a < v.step * .6 ? done(S, v, [[v.gm, `${usd(a)}. Okay. Tell him to sign it before I change my mind.`]]) : { s: [[v.gm, `${usd(a)}? ...I can do ${usd(a)}.`], 'That was too easy. There\'s more in there.'], o: ask(S, v) }; }
  const c = Math.max(v.of, Math.floor((v.of + v.lim) / 2 * 10) / 10), up = c > v.of + .05; v.of = c; v.left = Math.max(0, v.left); return { s: [[v.gm, up ? `No. ${usd(c)}. And I had to call somebody to get that.` : `No. It's still ${usd(c)}.`], v.left < 1 ? 'He\'s standing up. This is the last one.' : 'He\'s sweating a little. Your move.'], o: ask(S, v) };
}

/* ---------- what comes back later in the season ---------- */
const after = {
  quote(S, x) { const g = S.se.log.slice(x.from), w = g.filter(q => q.w).length, l = g.length - w; if (!mateBy(S, x.x)) return; feed(S.se, `You're ${w}–${l} since you talked to ${x.x}. ${w > l ? 'He gets his shots, and nobody has called a reporter.' : 'He gets his shots now. The losing is still there.'}`, w >= l, x.i); credit(S.se, x.i, (w - l) * .12); },
  quit(S, x) { const p = mateBy(S, x.x), r = p && trade(S, p); if (!r) return; feed(S.se, `${x.x} got his trade. He goes to the ${r.to}, and ${r.in} joins your team.`, 0, x.i); credit(S.se, x.i, -.2); },
  night(S, x) { const g = S.se.log[x.from]; if (g && g.box) { feed(S.se, `${g.box[0]} points on three hours of sleep. ${last(x.x)} set every screen for you like it was game seven.`, 1, x.i); credit(S.se, x.i, .5); } }
};
/* before the summer moves: somebody you let down goes */
function leave(S) { const c = S.car, L = c.leave || []; c.leave = null; for (const n of L) { const x = mateBy(S, n); if (x) trade(S, x); } }

/* ---------- the machinery ---------- */
const who = (S, id, v) => { const f = CALLS[id].from, p = f === 'doc' ? MO.doctor(S) : E.person(S.T, S.phase === 'summer' ? { ...S.se, old: true, riv: (S.car.riv || {}).n } : S.se, f); if (v.x && f === 'mate') p.name = v.x; if (v.r) { p.name = v.r; p.t = v.from; if (!S.car.riv || v.r !== S.car.riv.n) p.role = `Star in ${town(S.T[v.from].n)}`; } return p; };
function open(S, id) {
  const v = CALLS[id].begin(S); if (!v) return false; const b = S.bc = { id, who: who(S, id, v), title: CALLS[id].title, v, log: [], d: S.phase === 'summer' ? 0 : S.se.day };
  if (S.car) (S.car.big = S.car.big || {})[id] = S.car.year; if (!CALLS[id].summer) S.se.stops.push({ id, d: S.se.day }); enter(S, 'a'); return !!b;
}
function enter(S, k) {
  const b = S.bc, n = CALLS[b.id].at[k](S, b.v); b.at = k; b.n = { ...n, s: n.s.map(x => Array.isArray(x) ? x : ['', x]) }; for (const x of b.n.s) b.log.push(x); b.new = b.n.s.length;
  if (n.fx) { const A = n.fx.filter((x, i, A) => A.findIndex(y => y[1] === x[1]) === i && !(/rebounds a game|assists a game|steals and blocks/.test(x[1]) && Math.abs(parseFloat(String(x[1]).replace('−', '-'))) < .5)), two = A.filter(x => x[0] === 2), L = A.filter(x => x[0] !== 2).slice(0, 5 - two.length).concat(two); b.n.fx = L.length ? L : [[2, 'Nothing changes for now']]; const v = L.reduce((s, x) => s + (x[0] === 1 || x[0] === true ? .5 : x[0] === 2 ? 0 : -.5), 0), said = b.said || ''; if (!CALLS[b.id].summer) { S.se.felt.push({ d: b.d, id: b.id, t: b.title, b: said, L: b.n.fx, v }); S.se.news.push({ d: b.d, k: 'call', id: b.id, a: k, good: !!n.good, t: b.title }); (S.calls = S.calls || []).push({ id: b.id, who: b.who, t: b.title, a: said, r: n.end ? n.end[1] : '', good: !!n.good }); } }
}
/* your answer: a number, or nothing at all when you ran out of time */
function answer(S, i) { const b = S.bc; if (!b || !b.n || b.n.fx) return; const o = b.n.o[i]; if (!o && !b.n.late) return; const t = o ? o[0] : 'You said nothing'; if (b.v.k) b.v.k.push(o ? o[3] || '' : ''); b.said = t; b.log.push(['me', t]); enter(S, o ? o[2] : b.n.late); }
function end(S) { const b = S.bc, g = b && b.n && b.n.go; S.bc = null; return g || ''; }
/* may this one happen now? */
function step(S, c, year) { // called by MO.step when the season has room for a stop
  if (!S.car && S.se.stops.some(x => CALLS[x.id])) return false; const se = S.se; se.br = se.br || {};
  for (const id of ['bonus', 'room', 'quote', 'night']) { const q = CALLS[id]; if (had(S, id) || se.stops.some(x => x.id === id)) continue; if (se.br[id] === undefined) se.br[id] = rnd() < q.how; if (se.br[id] && q.if(S, c) && open(S, id)) return true; } return false;
}
function summer(S) { // on the way to the offers
  const c = S.car; if (S.bc) return true; if (c.con.left > 0 || !c.offers || !c.offers.length) return false; const p = E.meOf(S.T), rv = c.riv && !c.rivOut && !c.rivGone && Object.values(S.T).find(t => t.r.some(x => x.n === c.riv.n)), x = rv && rv.r.find(q => q.n === c.riv.n);
  if (!had(S, 'join') && c.year >= 5 && p.ovr >= 76 && c.offers.length > 1) { // your rival, or if he never got that good, somebody who did
    let n = x && rv !== E.myTeam(S.T) && x.ovr >= 76 ? x.n : ''; if (!n) { const L = []; for (const t in S.T) if (S.T[t] !== E.myTeam(S.T)) for (const q of S.T[t].r) if (q.made && q.yr >= 4 && q.ovr >= 80 && q.ovr <= p.ovr + 4) L.push(q); if (L.length) n = L.sort((a, b) => b.ovr - a.ovr)[Math.floor(rnd() * Math.min(4, L.length))].n; } if (n) { c.jn = n; return open(S, 'join'); } }
  if (c.talk === c.year) return false; c.talk = c.year; const o = c.offers.find(q => q.k === 'stay'); if (!o || o.sal < 3) return false; const cap = CC().ceiling(S) / 1.055; if (cap - o.sal < .5 && o.yrs < 3) return false; return open(S, 'contract');
}
const auto = S => { let i = 0; while (S.bc && !S.bc.n.fx && i++ < 12) answer(S, Math.floor(rnd() * S.bc.n.o.length)); return end(S); };
const api = { CALLS, open, answer, end, step, summer, after, leave, auto, had };
if (typeof module !== 'undefined') module.exports = api; root.BIG = api;
})(typeof window !== 'undefined' ? window : globalThis);
