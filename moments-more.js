/* More things that can happen in a season, and many ways to say the ones that happen often. The machinery is in moments.js.
   A version you have heard goes to the back of the line, so it takes years before it comes around again. No page code. */
(function (root) {
'use strict';
const E = root.E || require('./engine.js'), MO = root.MO || require('./moments.js'), { M, X, nextGame } = MO, { look, say, opt, feed, credit, fact, last, short, town, few, cap1, bad } = X, { rnd, gauss, clamp, pick } = E, CC = () => root.C;
const nth = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th'), F1 = x => (Math.round(x * 10) / 10).toFixed(1), num = n => Math.round(n).toLocaleString('en-US');

/* ---------- new moments ---------- */
const NEW = {
  mateout: { // your best teammate is really gone from the roster until he is back
    cool: 3, if: (S, c) => c.d >= 10 && c.d <= 60 && !c.se.away && c.mate.ovr >= 80 && c.mate.m >= 28 && c.t.r.length >= 13, how: .22,
    make(S) { const c = look(S), x = c.mate, n = 8 + Math.floor(rnd() * 14), inj = pick(['a hamstring', 'a broken finger', 'a sprained ankle', 'a sore knee', 'a calf strain', 'a broken nose and a concussion']); c.se.away = { x, t: c.t.t, d: Math.min(78, c.d + n) }; c.t.r.splice(c.t.r.indexOf(x), 1); E.rotate(c.t); return say(S, 'coach', `${x.n} is out`, [`It's ${inj}. ${cap1(few(Math.max(2, Math.round(n / 3.4))))} weeks, maybe more.`, 'Somebody has to take his shots. Tell me how you want to do this.'], [opt('me', 'I\'ll take them', 'More shots and more minutes for you', 'Everybody guards you now, and it costs energy'), opt('all', 'We share them', 'The team stays together', 'Nobody steps up when it\'s close'), opt('def', 'We win with defense', 'Fewer points against us', 'You don\'t score more')], { star: x.n }); },
    do(S, k, mo) { const { T, se } = look(S); if (k === 'me') { se.en = Math.max(5, se.en - 8); if (se.away) se.away.undo = 's-7.4 m-2'; return { good: 1, t: `"Then I'm drawing everything up for you," he said. "Until ${last(mo.star)} is back."`, fx: [...E.effect(T, se, 's8 m2'), [0, '−8% energy']] }; } if (k === 'all') return { good: 1, t: 'Four different players led you in scoring over the next week.', fx: E.effect(T, se, 'c1.8 a4') }; return { good: 1, t: 'The whole next practice was defense.', fx: E.effect(T, se, 'd.9 c.5 s-2') }; },
    team: () => 'all'
  },
  tired: {
    cool: 2, if: (S, c) => c.d >= 22 && c.d <= 74 && c.se.en < 47 && !c.se.pace && !c.se.play && c.p.m >= 24, how: .7,
    make(S) { const c = look(S), e = Math.round(c.se.en); return say(S, 'doc', pick(['Your legs are gone', 'You\'re running on empty', 'We need to talk about rest']), [`You're at ${e}% energy. You played ${c.se.gp} games, ${Math.round(c.se.min / Math.max(1, c.se.gp))} minutes a night.`, pick(['You jump lower than you did in November. I measured it.', 'Tired legs miss short. Look at your last ten shots.', 'You\'re not hurt. You\'re just used up.'])], [opt('off', 'Give me two games off', 'You get a lot of energy back', 'You miss two games'), opt('less', 'Play me less for two weeks', 'You get some of it back, and you still play', 'Fewer minutes'), opt('no', 'I\'m fine', 'Nothing changes', 'You play worse when you\'re tired, and big injuries get more likely')], { facts: fact(S, nextGame(S)) }); },
    do(S, k) { const { T, se } = look(S), i = se.felt.length; if (k === 'off') { bad(se, 'Rest', 2, 'rest', 'You asked for two nights off'); se.en = Math.min(100, se.en + 22); return { good: 1, t: 'Two nights on the couch. You heard the games through the wall, and you didn\'t get up.', fx: [[1, '+22% energy'], [0, 'You miss two games']] }; } if (k === 'less') { const L = E.effect(T, se, 'm-4.5'); se.en = Math.min(100, se.en + 8); se.due.push({ d: se.day + 8, k: 'less', i }); return { good: 1, t: 'The doctor wrote down a number. When you reach it, you sit.', fx: [[1, '+8% energy'], ...L, [2, 'You get the minutes back in about eight games']], v: .2 }; } return { good: 0, t: 'The doctor closed the laptop. "Okay. I wrote down that I told you."', fx: E.effect(T, se, 't.4') }; },
    after(S, x) { const { T, se } = look(S); E.effect(T, se, 'm4.5'); feed(se, `You have your minutes back, and ${Math.round(se.en)}% energy.`, 1, x.i); credit(se, x.i, .5); }, team: () => 'less'
  },
  hot: {
    cool: 2, if: (S, c) => c.d >= 16 && c.d <= 70 && c.l8 > 7 && c.exp >= 12 && c.now > c.exp * 1.2 && !c.se.play, how: .5,
    make(S) { const c = look(S); return say(S, 'coach', pick(['They\'re sending two at you', 'Everybody has a plan for you now', 'You can\'t miss']), [`${F1(c.now)} points a night over the last eight. So now they send a second man the moment you touch it.`, 'What do we do about it?'], [opt('over', 'Shoot over both of them', 'If you\'re really this hot, nothing stops it', 'It can end very fast'), opt('pass', 'Find the open man', 'Somebody is always free, and the team wins more', 'Fewer points for you'), opt('move', 'Get me the ball on the move', 'They can\'t double what they can\'t catch', 'It takes a lot out of your legs')], { facts: fact(S, nextGame(S)) }); },
    do(S, k) { const { T, se } = look(S), i = se.felt.length; if (k === 'over') { se.due.push({ d: se.day + 8, k: 'hot', i, from: se.day, e: E.snap(T, se).l[0] }); return { good: 1, t: 'He threw the paper in the bin. "Fine. Shoot until they beg."', fx: [...E.effect(T, se, 's6'), [2, 'You see in eight games if it lasts']] }; } if (k === 'pass') return { good: 1, t: 'They sent two. You found the third. It was a layup, again and again.', fx: E.effect(T, se, 'a10 s-4 c.8') }; se.en = Math.max(5, se.en - 8); return { good: 1, t: 'You ran around five screens on the first play. They looked dizzy. So were you.', fx: [...E.effect(T, se, 's4 a2'), [0, '−8% energy']] }; },
    after(S, x) { const { T, se } = look(S), n = X.since(se, x.from); if (n >= x.e * 1.06) { E.effect(T, se, 'f2 t.8'); feed(se, `${F1(n)} points a night with two men on you. They still have no answer.`, 1, x.i); credit(se, x.i, 1.3); } else { E.effect(T, se, 's-7'); feed(se, `${F1(n)} a night since they started sending two. The hot streak is over.`, 0, x.i); credit(se, x.i, -2); } }, team: () => 'pass'
  },
  mentor: {
    cool: 4, if: (S, c) => c.yr >= 5 && c.d >= 6 && c.d <= 40 && !!kid(c), how: .45,
    make(S) { const c = look(S), x = kid(c); return say(S, 'gm', `About ${x.n}`, [`He's ${E.ageOf(x, S.car ? CC().year(S) : 2027)}, and he can really play. He also came late twice this week.`, pick(['He looks at what you do. I\'d like you to talk to him.', 'He won\'t listen to us. He might listen to you.'])], [opt('teach', 'I\'ll take him with me', 'He gets better this season, and the team with him', 'It takes time and energy'), opt('hard', 'He can try to beat me', 'You both get sharper', 'He might not learn anything'), opt('no', 'I have my own work to do', 'You save your energy', 'He finds somebody worse to copy')], { rival: x.n }); },
    do(S, k, mo) { const c = look(S), { T, se } = c, x = c.t.r.find(q => q.n === mo.rival); if (k === 'teach' && x) { x.taught = 1; CC().shift ? CC().shift(x, 2.5) : 0; E.rotate(c.t); se.en = Math.max(5, se.en - 6); return { good: 1, t: `${last(x.n)} was in the gym at seven the next morning. He'd been told you'd be there.`, fx: [[1, `${x.n} is now ${E.oz(x.ovr)} overall`], ...E.effect(T, se, 'c1'), [0, '−6% energy']], v: .8 }; } if (k === 'hard' && x) { const ok = rnd() < .5; if (ok) { CC().shift ? CC().shift(x, 1.5) : 0; E.rotate(c.t); } return { good: ok, t: ok ? `He lost to you for nine days. On the tenth he won, and he told everybody.` : `He lost to you for two weeks, and then he stopped asking.`, fx: [...E.effect(T, se, ok ? 'd.4 s2' : 'd.4 c-.5'), ...(ok ? [[1, `${x.n} is now ${E.oz(x.ovr)} overall`]] : [])] }; } se.en = Math.min(100, se.en + 5); return { good: 0, t: 'He nodded, but he had hoped for something else.', fx: [[1, '+5% energy'], ...E.effect(T, se, 'c-.4')] }; },
    team: () => 'teach'
  },
  swapask: {
    cool: 4, if: (S, c) => c.d >= 28 && c.d <= MO.DEADLINE - 2 && c.p.ovr >= 80 && c.yr >= 3 && !!offer(S), how: .4,
    make(S) { const c = look(S), o = offer(S); c.se.offer = { x: o.x.n, y: o.y.n, t: o.t.t }; return say(S, 'gm', `What do you think of ${o.x.n}?`, [`The ${short(o.t.n)} would give us ${o.x.n}. They want ${o.y.n} and a pick.`, `He's ${E.oz(o.x.ovr)} overall, ${last(o.y.n)} is ${E.oz(o.y.ovr)}. You play with ${last(o.y.n)} every night, so I'm asking you first.`], [opt('yes', 'Do it', 'You get the better player', `${last(o.y.n)} is gone, and some people liked him`), opt('no', `Keep ${last(o.y.n)}`, 'He finds out you stood up for him', 'You might need that better player in April'), opt('you', 'That\'s your job', 'You stay out of it', 'He decides without you')]); },
    do(S, k) { const c = look(S), { T, se } = c, o = se.offer, b = T[o.t], x = b.r.find(q => q.n === o.x), y = c.t.r.find(q => q.n === o.y), go = k === 'yes' || k === 'you' && rnd() < .5; se.offer = null; if (go && x && y) { const n0 = c.t.net; b.r[b.r.indexOf(x)] = y; c.t.r[c.t.r.indexOf(y)] = x; E.rotate(c.t); E.rotate(b); const fx = E.effect(T, se, k === 'yes' ? 'c-.2' : 't.2').filter(x => !/wins over/.test(x[1])), w = (c.t.net - n0) * 2.66; return { good: 1, t: k === 'yes' ? `It was done before dinner. ${x.n} is here, and ${y.n} is on a plane.` : `He did it. ${x.n} is here, and ${y.n} is on a plane. You read it on your phone.`, fx: [[1, `${x.n} joins your team`], [0, `${y.n} leaves`], ...(Math.abs(w) > .25 ? [[w > 0 ? 1 : 0, `${w > 0 ? '+' : '−'}${F1(Math.abs(w))} wins over a season`]] : []), ...fx], v: .8 }; } if (k === 'no' && y) y.safe = S.car ? S.car.year : 1; return { good: 1, t: k === 'no' ? `${y ? last(y.n) : 'He'} heard about it. He didn't say anything, but he looks for you all night now.` : 'Nothing happened. He never told you why.', fx: E.effect(T, se, k === 'no' ? 'c.9 s3' : 't.3') }; },
    team: () => 'you'
  },
  contest: {
    cool: 3, if: (S, c) => c.d >= MO.BREAK - 6 && c.d <= MO.BREAK && (c.p.st === 1 && (c.p.at || 0) >= 76 || c.se.sh3 >= 84) && c.p.ovr >= 70, how: .4,
    make(S) { const c = look(S), dunk = c.p.st === 1 && (c.p.at || 0) >= 76; c.se.ctype = dunk ? 'dunk' : 'three'; return say(S, 'agent', dunk ? 'They want you in the dunk contest' : 'They want you in the three-point contest', ['The league called. Saturday night, All-Star weekend, eight cameras on you.', dunk ? 'Nobody remembers who came third. Everybody remembers who fell on his back.' : 'Twenty-seven shots, seventy seconds. You\'ve done it a thousand times with nobody watching.'], [opt('go', 'I\'m in', 'Win it, and people know your name', 'You lose the rest that weekend'), opt('no', 'I\'d rather rest', 'Fresher legs after the break', 'No trophy, and no new fans')]); },
    do(S, k) { const { T, se, p } = look(S), dunk = se.ctype === 'dunk', nm = dunk ? 'Dunk Contest' : 'Three-Point Contest'; if (k === 'no') { se.en = Math.min(100, se.en + 9); return { good: 1, t: 'You watched it at home and fell asleep before the final.', fx: [[1, '+9% energy']] }; } se.en = Math.max(5, se.en - 5); const w = rnd() < (dunk ? clamp(.22 + ((p.at || 70) - 80) * .013, .15, .45) : clamp(.17 + (se.sh3 - 86) * .018, .12, .42)); if (w) se.contest = `${nm} winner`; return { good: w, t: w ? dunk ? 'The last one brought the whole first row onto the floor. Fifties all the way down.' : 'You hit nine in a row on the last two racks. They gave you the trophy on the floor.' : dunk ? pick(['You missed the big one twice. The third one was nice, but it was too late.', 'Second place. The other guy jumped over a car.']) : pick(['You went out in the first round. The ball felt wrong all night.', 'Second place, by one shot. It was the first one of the last rack.']), fx: [[w ? 1 : 2, w ? `${nm} winner` : 'No trophy'], ...E.effect(T, se, w ? 'f7' : 'f1.5'), [0, '−5% energy']], v: w ? 1.4 : .1 }; },
    team: () => 'no'
  },
  born: {
    cool: 99, if: (S, c) => !!S.car && c.d >= 12 && c.d <= 68 && c.se.age >= 24 && c.se.age <= 34 && !S.car.kid, how: .09,
    make(S) { const o = nextGame(S); S.car.kid = S.car.year; return say(S, 'mom', 'The baby is coming', ['The hospital called. It\'s today, not in two weeks.', 'I\'m already in the car. Where are you?'], [opt('go', 'I\'m on my way', 'You\'re there when it happens', 'You miss two games'), opt('play', 'After the game tonight', 'You play, with something to play for', 'You might be too late')], { opp: o && o.t, facts: fact(S, o) }); },
    do(S, k) { const { T, se } = look(S); if (k === 'go') { bad(se, 'At home', 2, 'rest', 'Your first child was born'); se.en = Math.min(100, se.en + 6); return { good: 1, t: 'You held her for four hours. Nobody asked about the score, and you didn\'t either.', fx: [[1, 'You\'re a parent now'], ...E.effect(T, se, 'f2 c.8 t.4'), [0, 'You miss two games']], v: .8 }; } const ok = rnd() < .5; return { good: ok, t: ok ? 'You got there at two in the morning, and she was born at four. You made it by two hours.' : 'You got there at two in the morning. She was an hour old. Your mother didn\'t say a word.', fx: [[1, 'You\'re a parent now'], ...E.effect(T, se, ok ? 's3 f1' : 'f-1 c-.3')] }; },
    team: () => 'go'
  },
  vetrole: {
    cool: 3, if: (S, c) => c.se.age >= 34 && c.d >= 8 && c.d <= 60 && c.p.m >= 27, how: .4,
    make(S) { const c = look(S); return say(S, 'coach', pick(['How do we get you to April?', 'About your minutes', 'I want you fresh when it matters']), [`You're ${c.se.age}, and I play you ${Math.round(c.p.m)} minutes a night. I can't keep doing that.`, 'Tell me what you want to give up. If you don\'t pick, your body will.'], [opt('less', 'Take some of my minutes', 'You stay fresher, and he likes that you said it', 'Your numbers drop'), opt('skip', 'Rest me every fourth game', 'You keep your minutes when you play', 'You miss games, and maybe the awards'), opt('no', 'I don\'t want to give up anything', 'You stay who you are', 'You wear down, and he worries')]); },
    do(S, k) { const { T, se } = look(S); if (k === 'less') { se.care = (se.care || 0) + .5; return { good: 1, t: '"I\'ve asked ten players that," he said. "You\'re the first one who answered."', fx: [[1, 'You get hurt less this year'], ...E.effect(T, se, 'm-4.5 t1.6 c.6')], v: .2 }; } if (k === 'skip') { se.pace = 4; return { good: 1, t: 'He opened the schedule and crossed out nights with a red pen.', fx: [[1, 'More energy all year'], [0, 'One game off in four']] }; } return { good: 0, t: '"Okay. Then I\'ll be the one who worries."', fx: E.effect(T, se, 's2 t-.6') }; },
    team: () => 'less'
  },
  rumor: {
    cool: 4, if: (S, c) => c.d >= 20 && c.d <= 48 && !c.se.ask && c.p.ovr >= 79 && c.pct < .5 && c.yr >= 2, how: .35,
    make(S) { const c = look(S); return say(S, 'press', 'I\'m told you want to leave', [`Two people tell me you've asked for a trade. The team is ${c.rec}, so everybody believes it.`, 'I\'m writing something tonight. What should it say?'], [opt('deny', 'It\'s not true', 'The fans and the team relax', 'The front office does nothing'), opt('quiet', 'No comment', 'The front office gets nervous, and may go and find help', 'Your teammates read it too'), opt('who', 'Who told you that?', 'You find out who is talking', 'He writes that you asked')]); },
    do(S, k) { const { T, se } = look(S), i = se.felt.length; if (k === 'deny') return { good: 1, t: '"I\'ll put it in the first line," he said. He did.', fx: E.effect(T, se, 'f2.5 c1') }; if (k === 'quiet') { se.due.push({ d: se.day + 6 + Math.floor(rnd() * 5), k: 'rumor', i }); return { good: 1, t: 'It was the only story in the city for three days.', fx: [...E.effect(T, se, 'c-.7 f-1'), [2, 'Now the front office has to do something']] }; } const ok = rnd() < .5; return { good: ok, t: ok ? 'He wouldn\'t say. But he looked at the assistant coach when you asked.' : 'He wrote: "Asked about the trade, he wanted to know who talked." That was the headline.', fx: E.effect(T, se, ok ? 't1 c.4' : 'f-1.5') }; },
    after(S, x) { const c = look(S), { T, se } = c, o = offer(S); if (o && c.d <= MO.DEADLINE && rnd() < .6) { o.t.r[o.t.r.indexOf(o.x)] = o.y; c.t.r[c.t.r.indexOf(o.y)] = o.x; E.rotate(c.t); E.rotate(o.t); feed(se, `The front office got nervous. ${o.x.n} joins your team from the ${short(o.t.n)}, and ${o.y.n} goes the other way.`, 1, x.i); credit(se, x.i, 1.4); } else { E.effect(T, se, 't-.8'); feed(se, 'The GM read the story too. He did nothing, and he told the coach he was disappointed in you.', 0, x.i); credit(se, x.i, -.9); } }, team: () => 'deny'
  },
  push: {
    cool: 3, if: (S, c) => c.d >= 66 && c.d <= 74 && c.seed >= 5 && c.seed <= 11 && c.pct > .4 && c.p.m >= 26 && !c.se.pace, how: .5,
    make(S) { const c = look(S), L = E.standings(S.T, c.t.conf), up = L[c.seed - 2], dn = L[c.seed]; return say(S, 'coach', `${82 - c.d} games left`, [`We're ${nth(c.seed)}. ${near(up, c.t, 'ahead')} ${near(dn, c.t, 'behind')}`, c.seed > 6 ? 'Sixth place means no play-in. I\'m going to need more from somebody.' : 'If we slip, we\'re in the play-in. I\'m going to need more from somebody.'], [opt('forty', 'Play me forty minutes', 'More of you, every night', 'You start the playoffs tired'), opt('bench', 'Use everybody', 'The whole team stays fresh', 'Fewer minutes for you'), opt('def', 'I\'ll take their best man', 'You get stops when it counts', 'Less left for your own shot')], { facts: fact(S, nextGame(S)) }); },
    do(S, k) { const { T, se } = look(S); if (k === 'forty') { se.en = Math.max(5, se.en - 14); return { good: 1, t: 'He put you back in after ninety seconds of rest. You didn\'t ask why.', fx: [...E.effect(T, se, 'm5 t.6 f1'), [0, '−14% energy']] }; } if (k === 'bench') { se.en = Math.min(100, se.en + 8); return { good: 1, t: 'Eleven men played in the first half of the next game. All of them were loud.', fx: [...E.effect(T, se, 'm-2.5 c1.6'), [1, '+8% energy']] }; } return { good: 1, t: 'You followed him everywhere, also into the timeouts. He asked the referee for help.', fx: E.effect(T, se, 'd1.2 s-4 t.8') }; },
    team: () => 'forty'
  },
  lock: {
    cool: 3, if: (S, c) => c.d >= 74 && c.d <= 77 && c.seed <= 3 && c.pct > .63 && !c.se.out && S.se.gp20 >= 60, how: .6,
    make(S) { const c = look(S); return say(S, 'coach', 'It\'s almost over', [`${c.rec}. We're ${nth(c.seed)}, and the playoffs are safe.`, `${cap1(few(82 - c.d))} games left. What do you want to do with them?`], [opt('sit', 'Sit me down', 'Very fresh legs for the playoffs', S.se.gp20 < 65 ? 'You end under 65 games, so no awards' : 'No more games to help your numbers'), opt('half', 'Twenty minutes a night', 'You keep the rhythm, and save some energy', 'Far fewer minutes in the last games'), opt('play', 'I want to play', 'You go in on a high', 'You also go in tired')]); },
    do(S, k) { const { T, se } = look(S); if (k === 'sit') { bad(se, 'Rest', 81 - se.day, 'rest', 'You sat out the last week'); se.en = Math.min(100, se.en + 20); se.fresh = Math.max(se.fresh || 0, .7); return { good: 1, t: 'You wore a suit for a week, and you slept nine hours every night.', fx: [[1, '+20% energy'], [0, 'You miss the last games']] }; } if (k === 'half') { se.en = Math.min(100, se.en + 9); const m0 = E.meOf(T).m; se.cut = Math.max(0, m0 - 21); E.effect(T, se, `m-${(se.cut / 1.1).toFixed(1)}`); return { good: 1, t: 'In at the start, out by halftime. You signed things until the end.', fx: [[1, '+9% energy'], [0, 'About 20 minutes a night until the playoffs']], v: .1 }; } return { good: 1, t: 'You played all of them as if somebody was chasing you.', fx: E.effect(T, se, 's3 f1.5 t.5') }; },
    team: () => 'sit'
  },
  grudge: {
    cool: 1, if: (S, c) => { const o = nextGame(S), g = beat(S); return !!o && !!g && o.t === g.o && !c.se.out && c.p.m >= 20 && !c.se.log.some(x => x.o === g.o); }, how: .8,
    make(S) { const o = nextGame(S), g = beat(S), q = short(S.T[o.t].n); return say(S, 'coach', `The ${q}, again`, [`They put you out last season, ${g.l}–${g.w}. ${o.home ? 'They\'re coming here' : 'We\'re going there'} tomorrow.`, pick(['I heard you still think about that series.', 'I watched the last game again this morning. We were closer than I remembered.', 'Nobody in here has said their name since last season.'])], [opt('big', 'This one is mine', 'A big night makes up for a lot', 'You can also try too hard'), opt('team', 'We do it together', 'The best way to beat them', 'No headline for you'), opt('calm', 'It\'s one game in the regular season', 'You save your energy', 'Some of them wanted more fire')], { opp: o.t, facts: fact(S, o) }); },
    do(S, k, mo) { const { T, se } = look(S), i = se.felt.length; if (k === 'big') { se.big = { d: se.day, i, o: mo.opp }; return { good: 1, t: 'You didn\'t say much after that. Everybody saw your face.', fx: [[2, 'Tomorrow can go very well or very badly']] }; } if (k === 'team') { se.duel = { d: se.day, i, k: 'team', o: mo.opp, m: S.T[mo.opp].r.slice().sort((a, b) => b.ovr - a.ovr)[0].n }; return { good: 1, t: 'You watched the old games together. Some of you had not seen them.', fx: [...E.effect(T, se, 'c.5'), [2, 'You find out tomorrow night']] }; } se.en = Math.min(100, se.en + 4); return { good: 1, t: 'You said it calmly. One of them shook his head and left.', fx: [[1, '+4% energy'], ...E.effect(T, se, 'c-.3')] }; },
    team: () => 'team'
  },
  mile: {
    cool: 0, if: (S, c) => { const m = nextMile(S); return !!m && !c.se.out && m.left <= c.exp * 1.4 && m.left > c.exp * .5; }, how: 1,
    make(S) { const m = nextMile(S), o = nextGame(S); S.car.miled = m.n; return say(S, 'press', `${num(m.left)} points from ${num(m.n)}`, [`You're ${num(m.left)} points away from ${num(m.n)} in your career. ${o ? o.home ? 'You play at home tomorrow, so everybody will be there for it.' : `Tomorrow is in ${town(S.T[o.t].n)}, not at home.` : ''}`, 'Do you go for it?'], [opt('go', 'I want it tomorrow', 'It can be a night people remember', 'If you force it, everybody sees that too'), opt('wait', 'It comes when it comes', 'You play your normal game', 'Maybe nobody notices when it happens')], { opp: o && o.t }); },
    do(S, k, mo) { const { T, se } = look(S), i = se.felt.length; if (k === 'go' && mo.opp) { se.big = { d: se.day, i, o: mo.opp }; return { good: 1, t: 'Your mother bought a ticket. So did her whole street.', fx: [[2, 'Tomorrow can go very well or very badly']] }; } return { good: 1, t: 'He wrote that you\'re boring. He meant it as a compliment.', fx: E.effect(T, se, 't.6 c.3') }; },
    team: () => 'wait'
  },
  pos: {
    cool: 5, if: (S, c) => c.d >= 8 && c.d <= 44 && c.p.m >= 16 && c.p.m < 31 && !!hole(c), how: .35,
    make(S) { const c = look(S), h = hole(c), n = E.POSN[h].toLowerCase(); return say(S, 'coach', 'Can you play somewhere else?', [`We're weak at ${n}. I've tried three people there, and you've seen how it looks.`, `You're a ${E.POSN[c.p.pos].toLowerCase()}, I know. But you'd play more.`], [opt('yes', 'Put me there', 'More minutes, and he remembers it', 'You guard men you\'re not built to guard'), opt('some', 'A few minutes a night', 'You help a little, and stay who you are', 'It doesn\'t fix the hole'), opt('no', `I'm a ${E.POSN[c.p.pos].toLowerCase()}`, 'You play your best where you belong', 'He needed a yes')], { rival: n }); },
    do(S, k, mo) { const { T, se } = look(S); if (k === 'yes') return { good: 1, t: `You started at ${mo.rival} two days later. The first week you were late on everything. Then you weren't.`, fx: E.effect(T, se, 'm4.5 t1.8 c.8 d-.7') }; if (k === 'some') return { good: 1, t: 'Six minutes a night. You learned the plays from both sides of the floor.', fx: E.effect(T, se, 'm1.5 t.6 a3') }; return { good: 0, t: '"Okay," he said, and he crossed something out.', fx: E.effect(T, se, 't-1 s2') }; },
    team: () => 'some'
  },
  streak: {
    cool: 3, if: (S, c) => { const L = c.se.log.slice(-7); return c.d >= 14 && c.d <= 66 && L.length === 7 && L.every(g => g.w && g.t === c.t.t) && c.p.m >= 20; }, how: .6,
    make(S) { const c = look(S); let n = 0; for (let i = c.se.log.length - 1; i >= 0 && c.se.log[i].w; i--) n++; return say(S, 'press', `${cap1(few(n))} wins in a row`, [`Nobody in the league is hotter than you right now. ${c.rec}.`, 'So is this the best team in the league?'], [opt('yes', 'Yes', 'The fans love it', 'Start losing, and they laugh at you'), opt('bench', 'Ask our bench. They won these games', 'The whole team hears it', 'It\'s not about you'), opt('early', `Ask me in ${MO.month(c.d) === 'March' ? 'June' : 'April'}`, 'The coach likes that answer', 'Nobody prints it')]); },
    do(S, k) { const c = look(S), { T, se } = c, i = se.felt.length; if (k === 'yes') { se.due.push({ d: se.day + 10, k: 'streak', i, from2: se.day, w: c.t.w }); return { good: 1, t: 'One word. It was on every phone in the country before you were dressed.', fx: [...E.effect(T, se, 'f3'), [2, 'Now you have ten games to prove it']] }; } if (k === 'bench') return { good: 1, t: 'He did talk to them. The eleventh man gave the best interview of the year.', fx: E.effect(T, se, 'c1.4') }; return { good: 1, t: 'Coach had it printed and put it on the wall.', fx: E.effect(T, se, 't1.2') }; },
    after(S, x) { const c = look(S), { T, se } = c, w = c.t.w - x.w, l = Math.max(0, se.day - x.from2 - w); if (se.teams.length > 1 && se.log.slice(x.from2).some(g => g.t !== c.t.t)) return; if (w >= 7) { E.effect(T, se, 'f4 c.6'); feed(se, `${w} wins and ${l} losses since you said you were the best team in the league. Nobody is laughing.`, 1, x.i); credit(se, x.i, 1.4); } else if (w >= 5) feed(se, `${w} wins and ${l} losses since you said it. People have stopped asking.`, 1, x.i); else { E.effect(T, se, 'f-3 c-.4'); feed(se, `${w} wins and ${l} losses since you said you were the best team in the league. They play the clip every time you lose.`, 0, x.i); credit(se, x.i, -1.2); } }, team: () => 'early'
  },
  fight: {
    cool: 3, if: (S, c) => c.d >= 14 && c.d <= 70 && (c.t.chem || 0) <= -.4 && c.pct < .56, how: .55,
    make(S) { const c = look(S), sp = E.person(S.T, S.se, 'mate').name, v = c.t.r.filter(x => !x.me && x.m > 12 && x.n !== sp).sort((a, b) => b.m - a.m), a = v[1] || v[0], b = v[2] || v[0]; return say(S, 'mate', pick(['Nobody talks in here anymore', 'It got loud after the game', 'Two of them stopped passing to each other']), [`${last(a.n)} and ${last(b.n)} had to be pulled apart today. It was about a screen, but it's not about a screen.`, 'They both listen to you. Do something, or let it go?'], [opt('talk', 'Put them both in a room', 'If it works, it\'s over', 'If it doesn\'t, they\'re both angry at you'), opt('food', 'Dinner, everybody, my card', 'A good night fixes a lot', 'It costs you $20K'), opt('no', 'They\'re grown men', 'You keep your head clear', 'It gets worse before it gets better')], { rival: a.n, star: b.n }); },
    do(S, k, mo) { const c = look(S), { T, se } = c, a = last(mo.rival), b = last(mo.star); if (k === 'talk') { const ok = rnd() < clamp(.45 + (c.yr - 3) * .03 + (c.p.ovr - 78) * .015, .25, .8); return ok ? { good: 1, t: `It took an hour. ${a} said sorry first, and ${b} laughed. They drove home in the same car.`, fx: E.effect(T, se, 'c2.4 t.6') } : { good: 0, t: `${b} left after five minutes. Now neither of them passes to you.`, fx: E.effect(T, se, 'c-1 a-3') }; } if (k === 'food') { se.fine = (se.fine || 0) + 20000; return { good: 1, t: `Fourteen men, one long table, no phones. ${a} and ${b} ended up on the same side.`, fx: [...E.effect(T, se, 'c1.4'), [0, '−$20K']] }; } return { good: 0, t: 'You put your headphones on. It was still quiet the next day.', fx: E.effect(T, se, 's2 c-.8') }; },
    team: () => 'no'
  }
};
const kid = c => c.t.r.filter(x => !x.me && x.yr <= 2 && x.ovr >= 68 && x.ovr <= 80 && !x.taught).sort((a, b) => b.ovr - a.ovr)[0], near = (o, t, w) => { if (!o) return ''; const g = Math.abs((o.w - t.w) + (t.l - o.l)) / 2; return `The ${short(o.n)} ${g ? `are ${gap(g)} ${w}` : 'have the same record as us'}.`; }, gap = g => { return g === .5 ? 'half a game' : g === 1 ? 'one game' : `${Number.isInteger(g) ? few(g) : Math.floor(g) + '½'} games`; };
const beat = S => { const h = S.car && S.car.hist[S.car.hist.length - 1], s = h && h.po && h.po.s; if (!s || h.t !== E.myTeam(S.T).t) return null; const l = s[s.length - 1]; return l && !l.won ? l : null; };
const MILES = [1000, 5000, 10000, 15000, 20000, 25000, 30000, 35000, 40000], sofar = S => (S.car ? CC().totals(S.car).tot[0] : 0) + S.se.tot[0], nextMile = S => { if (!S.car) return null; const t = sofar(S), n = MILES.find(x => x > t); return n && n >= 5000 && (S.car.miled || 0) < n ? { n, left: n - t } : null; };
const hole = c => { const P = E.POS, i = P.indexOf(c.p.pos); return [P[i - 1], P[i + 1]].filter(Boolean).find(q => { const b = c.t.r.filter(x => !x.me && x.pos === q).sort((x, y) => y.ovr - x.ovr)[0]; return !b || b.ovr <= 72; }); };
/* a trade your GM could really make: somebody a bit better at a spot where you are weaker. The same one until it is decided */
function offer(S) {
  const c = look(S), T = S.T, se = S.se, find = (t, n) => T[t].r.find(x => x.n === n); if (se.idea) { const x = find(se.idea.t, se.idea.x), y = c.t.r.find(q => q.n === se.idea.y); if (x && y) return { x, y, t: T[se.idea.t] }; }
  if (se.ideaD === c.d) return null; se.ideaD = c.d; const mine = c.t.r.filter(x => !x.me && !x.rk && !x.safe && x.ovr >= 70 && x.ovr <= 82 && x.m >= 14 && !(se.away && se.away.x === x)); for (let i = 0; i < 6; i++) { const t = pick(Object.values(T).filter(q => q !== c.t)), y = pick(mine); if (!y) return null; const best = q => Math.max(0, ...c.t.r.filter(z => z !== y && z.pos === q).map(z => z.ovr)), x = t.r.filter(q => !q.rk && !q.safe && q.pos !== y.pos && q.ovr >= y.ovr + 2 && q.ovr <= y.ovr + 6 && best(q.pos) < q.ovr).sort((a, b) => b.ovr - a.ovr)[0]; if (x) { se.idea = { x: x.n, y: y.n, t: t.t }; return { x, y, t }; } } return null;
}
Object.assign(M, NEW);

/* ---------- the same thing in other words ----------
   Each gives a title, lines and sometimes other words on the buttons. null: this version does not fit right now */
const L = (title, lines, b) => ({ title, lines, b }), ALT = {
  shot(S, m, c) {
    const g = S.se.tight, o = short(S.T[g.o].n), mt = last(g.mate), sc = g.tie ? `${g.my} all` : `${g.op}–${g.my}, them`, s = g.tie ? 'Tie game' : 'Down one';
    return [
      L(`${s}, one play left`, [`${sc}. The ${o} have a foul to give, and they'll use it if you wait.`, `${mt} sets the screen. After that it's yours.`]),
      L(g.tie ? 'Last possession' : 'Last chance', [`Six seconds. ${sc}. I'm not calling a timeout, they'd only set their defense.`, 'Go. Before they\'re ready.'], { shoot: 'Pull up', drive: 'Go all the way' }),
      L(`${s}, eleven seconds`, [`${sc}. They switched the last three times, so you'll get a slower man on you.`, `Make him work. ${mt} is on the weak side if they help.`], { shoot: 'Shoot over him', drive: 'Beat him off the dribble' }),
      L(g.tie ? 'Nobody wants overtime' : 'We need two', [`${sc}. The ${o} took their big man out to guard the line.`, 'So there\'s nobody at the rim. I\'m just saying.']),
      L(`${s}, and they\'re tired`, [`${sc}. Look at them. Their best defender has his hands on his knees.`, `We run it for you. If two come, ${mt} is alone.`]),
      L('They know what\'s coming', [`${sc}. The ${o} have seen this play all night, and it still works.`, 'Eight seconds. Don\'t rush, and don\'t wait too long.']),
      c.p.m >= 30 ? L('Your ball', [`${sc}. I had a play drawn up. I threw it away.`, 'Just get the ball and make something happen. I trust you.']) : null
    ];
  },
  duel(S, m, c) {
    const o = nextGame(S), q = S.T[m.opp], n = short(q.n), x = S.T[m.opp].r.find(y => y.n === m.star), nm = last(m.star), pp = Math.round(x.s36[0] * x.m / 36), b = nth(E.seedOf(S.T, m.opp)), sc = c.se.log.filter(g => g.o === m.opp && g.t === c.t.t && g.box).slice(-1)[0], race = E.race(S.T, c.se).mvp.top.findIndex(y => y.n === m.star), where = o && o.home ? 'here' : `in ${town(q.n)}`;
    return [
      sc && !sc.w ? L(`The ${n}, round two`, [`They beat us ${sc.op}–${sc.my} last time. ${nm} smiled the whole fourth quarter.`, 'What do we change?']) : null,
      sc && sc.w ? L(`The ${n} want it back`, [`We won the last one, ${sc.my}–${sc.op}. They haven't forgotten.`, `${m.star} will come out shooting. What's your plan?`]) : null,
      race >= 0 && race < 4 ? L(`${m.star} is ${nth(race + 1)} in the MVP race`, [`${pp} points a night. Tomorrow he's ${where}, and the whole country is watching.`, 'You\'ve waited for a game like this. How do you play it?']) : null,
      c.p.ovr >= 82 ? L('National television tomorrow', [`The ${n}, ${where}. ${b} in the ${q.conf}. They moved the game to eight o'clock because of you and ${nm}.`, 'So what do they get to see?']) : null,
      pp >= 23 ? L(`How do we stop ${nm}?`, [`${pp} a night, and nobody has held him under twenty in two weeks.`, 'I can send help, or somebody can take him alone. Or we just outscore them.']) : null,
      L(`A test ${where}`, [`The ${n} are ${b} in the ${q.conf}. If we win these, we're a serious team. If we don't, we're a nice team.`, `${m.star} is their whole plan. What's ours?`]),
      E.seedOf(S.T, m.opp) <= 2 ? L('One of the best teams in the league', [`${q.w}–${q.l}. The ${n} have lost ${few(q.l)} games all year.`, `They run everything through ${nm}. I want to know what you\'re thinking.`]) : null,
      q.conf === c.t.conf && Math.abs((q.w - c.t.w) + (c.t.l - q.l)) / 2 <= 3 ? L('This one counts twice', [`We're right next to the ${n} in the table. Win it, and we may own the tiebreaker in April.`, `${nm} gives them ${pp} a night. How do we do it?`]) : null
    ];
  },
  spot(S, m, c) { const r = m.rival, l = last(r); return [
    L(`${r} starts tomorrow`, ['I\'ve gone back and forth on this for a week.', c.cold ? `Your shot is off. Come in against second units and find it again.` : 'We\'re flat at the start of games. I need to change something, and it\'s this.']),
    L('A change in the lineup', [`I'm going with ${l} from the start. You come in after six minutes.`, 'This is not a punishment. I know it feels like one.']),
    L('Sit down for a second', [`You've probably guessed it. ${r} is starting.`, c.cold ? `${F1(c.now)} points over eight games. I kept you in as long as I could.` : 'He does the small things right now. I need you to see that, and get angry about it.'])
  ]; },
  mins(S, m, c) { const r = m.rival; return [
    L(`${Math.round(c.p.m)} minutes`, [`That's what you get a night, and ${r} gets ${Math.round((c.riv || {}).m || 28)}. I count these things so you don't have to.`, 'Do you want me to say something, or will you?']),
    L('This isn\'t why you came here', [`You sit behind ${r}, and I get asked about it every day.`, 'There are three ways to fix it. Two of them involve talking.'])
  ]; },
  gone(S, m, c) { const n = F1(c.now), e = Math.round(c.exp); return [
    L('Where did your shot go?', [`${n} a night over eight games. It was ${e} before that.`, 'I looked at the film. Your feet are fine. Your elbow is fine. So it\'s up here.']),
    L('Eight bad games', [`${n} points a night. I'm not worried yet. I'm telling you because the reporters are.`, 'How do you want to get out of it?']),
    L('You look at the floor after every miss', [`You're at ${n}, and you normally give us ${e}. The others see you looking down.`, 'Pick a way out. I don\'t care which one, but pick.']),
    L('Everybody goes through it', [`You\'re at ${n} a night. I had a bad month once too. It ended.`, 'What do you want to do?'])
  ]; },
  coach(S, m, c) { const n = m.coach; return [
    L(`Is ${last(n)} losing the team?`, [`${c.rec}. ${m.from === 'press' ? 'That\'s what my readers ask me' : 'That\'s what they\'ll ask me tomorrow'}, and I'd like to have an answer.`, 'You\'re in that room every day. I\'m not.']),
    L('One question about the coach', [`I've known ${n} for a long time. That makes this harder.`, `But ${m.from === 'press' ? 'they\'re' : 'we\'re'} ${c.rec}. If it were up to you, what would you do?`])
  ]; },
  out(S, m, c) { return [
    c.se.trust > -3 && !c.se.mad ? L('I can get you out', [`${c.rec}. You've done everything they asked, and look around you.`, 'Two teams have already called me. I didn\'t call them back. Should I?']) : null,
    L('How long do you want to do this?', [`${c.rec}, and it's only ${MO.month(c.d)}. You don't get these years back.`, 'If you say the word, I start tonight. If you don\'t, I never bring it up again.'])
  ]; },
  star(S, m, c) { const t = m.lines[0]; return [
    L(`We got ${m.star}`, [t, 'I know what you\'re going to ask. You\'re both used to the last shot. Work it out before I have to.']),
    L('You\'re getting help', [t, 'This is a better team now. But two men want the last shot. How do we make it work?'])
  ]; },
  tank(S, m, c) { const k = c.yr <= 3; return [
    L('Nobody is coming to these games', [`${c.rec}, with ${82 - c.d} to go. I have to think about next year now.`, k ? 'The older guys will rest. I\'d like you to run the team and see what happens.' : 'Your season can end here, if you want. A sore back, a sore anything.'])
  ]; },
  home(S, m, c) { const o = nextGame(S), q = S.T[m.opp], n = short(q.n); return [
    L(o.home ? `Your old team is in the building` : `They\'re showing a video for you`, [o.home ? `The ${n} fly in tonight. You know all their plays, and they know all your moves.` : `The ${n} made two minutes of your best plays. They'll show it before the game.`, 'How do you want to handle it?']),
    L(`First time against the ${n}`, [`Some people there still talk about you.`, `So what is it? A normal ${o.home ? 'home game' : 'road game'}, or the one you waited for?`]),
    L(`Do you still have the ${n} app on your phone?`, ['Everybody checks the old team. Nobody admits it.', 'It\'s tomorrow. Tell me something I can print.'])
  ]; },
  meet(S, m, c) { const n = m.lines[0]; return [
    L('Close the door', [n, 'Everybody is waiting for somebody else to start. You want it?']),
    L('We can\'t keep doing this', [n, 'Coach went home. He said this one is ours. Who talks?'])
  ]; },
  line(S, m, c) { return [L('Count your games', [m.lines[0], S.se.en < 55 ? `And you're at ${Math.round(S.se.en)}% energy. I can hear it in your voice.` : 'I hate this rule. But an award can make your next deal bigger, so count.'])]; },
  sign(S, m, c) { return [
    L('There\'s an offer', [m.lines[0], 'You can sign tonight and never think about it again. Or you can make them wait.']),
    L('Before the season starts', [m.lines[0], 'I\'ve seen players say no to this and get rich. I\'ve seen players say no and get hurt in November.'])
  ]; },
  contest(S, m, c) { const d = c.se.ctype === 'dunk', won = S.car && S.car.hist.some(h => h.add.some(a => /Contest winner/.test(a))); return won ? [
    L('You\'ve won it before', ['They want you back on Saturday night, All-Star weekend.', 'One more trophy, or a weekend on the couch?']), L('They want the champion back', ['The league called. A winner sells tickets.', 'Do you want to do it again?'])
  ] : [
    L('Saturday night is yours, if you want it', [d ? 'Four men, two dunks each, and one trophy.' : 'Eight shooters, five racks, and one trophy.', 'It\'s the All-Star break. The other choice is sleep.']),
    L('One spot left', [`Somebody got hurt, so there\'s a place in the ${d ? 'dunk' : 'three-point'} contest.`, 'I need a yes or a no in ten minutes.'])
  ]; },
  streak(S, m, c) { const n = m.title.split(' ')[0]; return [
    L('You don\'t lose anymore', [`${n} straight, and ${c.rec} on the year. I have to ask.`, 'Is anybody in the league better than you?']),
    L(`${n} straight`, ['Somebody on television called you the best team in the league last night.', 'Is he right?'])
  ]; },
  hot(S, m, c) { const n = F1(c.now); return [
    L('They changed their whole defense for you', [`You\'re at ${n} over the last eight. The last team had two men waiting before you got the ball.`, 'It will be like that every night now. What\'s your answer?']),
    L(`${n} a night`, ['That\'s what you give us since two weeks ago. Every team has seen it.', 'They\'ll send help from everywhere. How do we use that?'])
  ]; },
  mile(S, m, c) { const p = nextMile(S) || { n: S.car.miled, left: S.car.miled - sofar(S) }, N = num(p.n), k = num(p.left), o = nextGame(S); return [
    L(`${N} career points`, [`You need ${k} more. ${o ? o.home ? 'It could happen here, tomorrow.' : `It could happen in ${town(S.T[o.t].n)}, tomorrow.` : ''}`, 'Do you think about it when you play?']),
    L(`${k} to go`, [`After that you\'ve scored ${N} points in this league.`, 'Tomorrow, or whenever it comes?'])
  ]; },
  swapask(S, m, c) { const o = c.se.offer, T = S.T, x = T[o.t].r.find(q => q.n === o.x), y = c.t.r.find(q => q.n === o.y); return x && y ? [
    L(`I can get ${x.n}`, [`It costs me ${y.n} and a pick. ${E.oz(x.ovr)} overall against ${E.oz(y.ovr)}.`, 'I have until tonight. What would you do?']),
    L('There\'s a trade on the table', [`${x.n} from the ${short(T[o.t].n)}, for ${y.n} and a pick.`, `On paper it\'s easy, ${E.oz(x.ovr)} against ${E.oz(y.ovr)}. But you know the room better than I do.`])
  ] : []; },
  grudge(S, m, c) { const o = nextGame(S), g = beat(S), q = short(S.T[m.opp].n); return g ? [
    L(`You know who\'s next`, [`The ${q}. ${g.l}–${g.w}, last season. I don\'t have to tell you how it ended.`, 'What do you want this one to be?']),
    L(`The ${q} are waiting`, [`Your season ended against them, ${g.l}–${g.w}.`, `Now you get them ${o && o.home ? 'at home' : 'in their building'}. How do we play it?`])
  ] : []; },
  dealt(S, m, c) { const t = m.title, f = m.lines[0]; return [L(t, [f, 'Pack for a week. I\'ll send the rest of your things.']), L(t, [f, 'Their coach already has your number. He sounded happy. That\'s a good sign.']), L(t, [f, 'You\'ll be angry tonight. Be angry tonight. Tomorrow you have practice.'])]; }
};
/* pick one that has not been used for the longest time. Remembered for the whole career */
function choose(S, key, n, ok) { const B = S.car || S.se, V = B.vr = B.vr || {}, used = V[key] = V[key] || [], L = Array.from({ length: n }, (_, i) => i).filter(i => !ok || ok(i)), fresh = L.filter(i => !used.includes(i)), i = fresh.length ? pick(fresh) : L.slice().sort((a, b) => used.lastIndexOf(a) - used.lastIndexOf(b))[0]; if (used.includes(i)) used.splice(used.indexOf(i), 1); used.push(i); return i; }
function alt(S, id, m) { const f = ALT[id]; if (!f) return m; const A = [null, ...f(S, m, look(S))], i = choose(S, id, A.length, j => !j || !!A[j]), a = A[i]; if (!a) return m; return { ...m, title: a.title, lines: a.lines, opts: a.b ? m.opts.map(o => a.b[o.k] ? { ...o, b: a.b[o.k] } : o) : m.opts }; }
/* the bank of lines: also for things that are said after an answer */
const line = (S, key, arr) => arr[choose(S, key, arr.length)];
root.MOV = { alt, line, choose, nextMile, sofar, MILES, NEW: Object.keys(NEW) };
if (typeof module !== 'undefined') module.exports = root.MOV;
})(typeof window !== 'undefined' ? window : globalThis);
