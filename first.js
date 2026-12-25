/* Info panels: one short explanation the first time you reach each part of the game. Shown once, never while games are being played.
   Raise NEWS when an update changes enough that everybody should see them again */
(function () {
'use strict';
const KEY = 'bd-tips', NEWS = 7;
let D = {}; try { D = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {} if (!D.off && D.v !== NEWS) D = { v: NEWS, seen: D.v >= 4 ? (D.seen || []).filter(x => x !== 'news') : [] }; D.seen = D.seen || [];
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (e) {} };
const pc = matchMedia('(min-width:900px) and (min-height:520px)'), mouse = matchMedia('(hover:hover) and (pointer:fine)');
const grade = n => `<u class="tg6">${'<s class="f"></s>'.repeat(n)}${'<s></s>'.repeat(6 - n)}</u>`;
/* title, then rows of [what, why] */
const T = {
  news: ['What\'s new', [['Help everywhere', 'Press the question mark on any screen. The one on the home screen has all of it.'], ['An eighth pick: athleticism', 'Freak or below the rim. It changes how your other skills work, and how your career ends.'], ['Three ways to finish', 'Dunker, crafty or power. It shows on the card before you pick.'], ['Better ratings', 'Whole careers count, not just one season. Old-school shooters and great defenders got their due.']]],
  start: ['How it works', [['Spin eight times', 'Each spin gives you a real team from one decade.'], ['Take one thing each time', 'First a body, then five skills, athleticism and endurance. Each from a different spin.'], ['Then live with it', 'Combine, draft, season. You take the calls and make the choices.']]],
  budget: ['You have $100', [['Everything has a price', 'The better he was, the more he costs.'], ['Save some', 'You always keep enough for the cheapest parts, but only just.'], ['Re-spins cost money', 'Except the first one, when you pick your body.']]],
  body: ['Your body comes first', [['Tall', 'Better on the boards, at the rim and on defense. Worse with the ball and from far out.'], ['Small', 'Better handle and jumper. Easier to push around inside.'], ['No perfect height', 'Every size can become great. Pick one you want to build around.']]],
  skill: ['Reading a player', [[`${grade(5)}The bar`, 'How good he was, from weak to all-time great, already counted on your body.'], ['+4 or −6 size', 'What the difference between his height and yours does to that skill.'], ['Endurance', 'How long your career lasts. It stays secret until your career ends, so go by what you remember.']]],
  style: ['How he finishes', [['Dunker', 'More fans and a real shot at the dunk contest. Fades first when the legs go.'], ['Crafty', 'Works at almost any size and ages the best. Nobody asks him to dunk.'], ['Power', 'Loves a big body and gets extra points from the line. Loses more on a small one, and gets hurt a bit more.']]],
  legs: ['Athleticism', [['Freak', 'Plays bigger than he is, tests great and handles heavy minutes. Loses the most when his legs go.'], ['Below the rim', 'Gives up a little on defense and tires sooner. Barely notices getting old.'], ['Words, not numbers', 'Nobody ever measured this properly, so you get a grade and not a rating.']]],
  rookie: ['Two numbers', [['The big one is today', 'You get him as he was in his first season.'], ['The small one is your limit', 'That is how good he became. Minutes and training get you there.']]],
  done: ['What happens next', [['The combine', 'Teams measure you. A good day moves you up.'], ['Draft night', 'Sixty picks, and teams look at what they need. Your overall stays secret until then.']]],
  team: ['Before you start', [['Overall', 'Works like 2K. All-Stars are around 90, good starters are in the 80s, the bench is in the 70s.'], ['Minutes', 'You share them with whoever plays your position. Be better than him and you get more.'], ['Pause any time', 'See your skills, the award races and what your calls changed.'], ['The phone', 'Answers are real. They can cost you minutes, games or friends.']]],
  summer: ['Summers', [['Train', 'You get three blocks. Spend them on skills or on recovery.'], ['Your team, bank and fans', 'Open them from the tiles. The GM listens, and money buys real help.'], ['National team', 'If you are good enough, they call. It costs you training and rest.'], ['Retire when you want', 'Your averages stay forever, so think about the last years.']]],
  offers: ['Choosing a team', [['Money is not everything', 'Look at the role and how good the team is.'], ['Best team', 'Where they rank out of 30. 1st is the best.'], ['They can match', 'After your rookie deal, your old team may pay the same and keep you.'], ['A new team', 'You start over with the coach, but your skills and fans come along.']]],
  modes: ['Ways to play', [['Career', 'From rookie to retirement. You play as many seasons as the man whose endurance you took.'], ['One season', 'A finished player, one rookie year, one score. You can turn it into a career afterwards.'], ['$100 budget', 'Every part has a price tag, for you and for everybody in your class.'], ['Daily build', 'The same eight teams for everybody that day. Your first finished season counts.'], ['Collection', 'Every type, goal, season and career you have finished.']]],
  maker: ['Your look', [['Tabs', 'Swipe through name, hair, face and gear. None of it changes how good you are.'], ['Shuffle', 'A completely new face in one tap.'], ['Country', 'Who you play for in the World Cup and the Olympics. You can not change it later.']]],
  combine: ['The combine', [['Where it comes from', 'The parts you picked, plus one good or bad day.'], ['The rank', 'Your place in a class of 61 rookies. 1st is the best.'], ['Projected pick', 'Test better than teams expected and you climb. Test worse and you slide.'], ['Your overall', 'Nobody sees it before draft night. Not even you.']]],
  draft: ['Draft night', [['Who picks you', 'Teams want talent, but they also look at what they are missing.'], ['They guess', 'Scouts get it wrong sometimes, so good players slide.'], ['Undrafted', 'Not the end. A team with a hole at your position calls.']]],
  reveal: ['Your overall', [['The number', 'Works like 2K. All-Stars are around 90, good starters are in the 80s.'], ['Your body is in it', 'Height and athleticism are already counted in every skill.'], ['The striped part', 'Talent you have not grown into yet.']]],
  live: ['The season', [['It plays by itself', '82 games. It stops when somebody calls.'], ['The bars', 'Your points every night. A colored bar is a win, a grey one is a loss.'], ['Pause', 'See your skills, the award races and your team.'], ['Skip ahead', 'Runs fast to the next call.']]],
  calls: ['The phone', [['Answers are real', 'They can move your minutes, health, fans, money and how the team plays.'], ['The small tags', 'What your answer did, right away.'], ['They will hold you to that', 'You made a promise. They call back to see if you kept it.'], ['Ignore', 'You get the safe answer, and they know you did not pick up.']]],
  player: ['Your skills', [['The dark line', 'Where you were on draft night.'], ['The striped part', 'Talent still inside. It comes out with minutes, training and time.'], ['Practice focus', 'One skill to work on after every game.'], ['What your calls changed', 'During a season you see here what every answer really did.']]],
  awards: ['Winning awards', [['65 games', 'You need that many with at least 20 minutes to win MVP or make All-NBA.'], ['MVP', 'Your numbers, your minutes and how much the team wins.'], ['DPOY', 'Defense and minutes first, then blocks and steals.'], ['Fans', 'They help when a vote is close.']]],
  health: ['Injuries', [['Minutes', 'The more you play, the bigger the risk.'], ['Playing hurt', 'Say yes to that on the phone and a small knock can become a big one.'], ['Rest days', 'You sit about one game in nine, and the risk drops by more than half.'], ['Endurance', 'The longer his career was, the tougher your body is.']]],
  train: ['Summer work', [['Blocks', 'You have three. The national team takes one.'], ['Where to put them', 'The more talent still inside, or the weaker the skill, the faster it grows.'], ['Recovery', 'Each block means 15% fewer injuries and a slower fade when you get old.'], ['Coach\'s plan', 'Not sure? He places them for you.']]],
  bank: ['Your money', [['When it comes', 'Your salary and sponsors land when the season ends. Taxes, your agent and living costs come off first.'], ['People who work for you', 'You pay them every year until you let them go. They really make you better.'], ['Buy something', 'Your own gym helps your game. The rest is mostly for your fans.'], ['Make it grow', 'You put in a quarter of what you have. The fund is safest, the startup is a lottery ticket.']]],
  fans: ['Your fans', [['Votes', 'They help you into the All-Star game and in close award races.'], ['Sponsors', 'The bigger your crowd, the bigger the checks.'], ['Free agency', 'Popular players hear from more teams.'], ['Getting more', 'Big nights, wins, trophies and what you say on the phone. Dunkers get extra.']]],
  myteam: ['Your team', [['What is missing', 'Where the team ranks out of 30 in the league. 30th is the worst.'], ['The roster', 'Overall on the left, minutes on the right.'], ['Your say with the GM', 'It grows when you are good, win and stay a while.'], ['Talk to the GM', 'Once every summer and once before the trade deadline. So pick your moment.']]],
  gm: ['Talking to the GM', [['A kind of player', 'You name the hole, he looks for somebody. No promises.'], ['A trade', 'Ideas both teams could say yes to. You see how likely each one is.'], ['Keep one of my guys', 'He will not be traded this year.'], ['Recruit somebody', 'Summer only. You call a star who might move.'], ['It can go wrong', 'If your idea turns out badly, he listens less next time.']]],
  trade: ['Asking for a trade', [['You ask, they decide', 'You do not get to choose the team.'], ['It can fail', 'If nobody makes a real offer you stay, and everybody knows you asked.'], ['Once a summer', 'You get one try before the season.']]],
  nat: ['The national team', [['Getting picked', 'Strong countries only call their best. Small ones call sooner, but have to qualify.'], ['What you get', 'New fans, and a medal that counts with your trophies.'], ['What it costs', 'One training block, and a higher injury risk next season.']]],
  playoffs: ['The playoffs', [['First to four', 'Four rounds. Win all of them and you are champion.'], ['The small number', 'Their seed. The best team in the conference is number 1.'], ['Your pace', 'Play one game at a time, or finish the series in one go.']]],
  age: ['Getting old', [['It comes near the end', 'Your last seasons get harder. Finishing and defense go first, the jumper goes last.'], ['Holding it off', 'Recovery work and a recovery team slow it down. They do not stop it.'], ['Athleticism', 'The more you had, the more there is to lose.'], ['Retiring', 'You can stop any summer. Leave early and your averages stay high.']]],
  recap: ['Your story', [['Tap', 'Right side goes on, left side goes back.'], ['Hold', 'Keep your finger down to stop and read.'], ['The score', 'Out of 100. It counts your numbers, wins, awards and rings.']]],
  legacy: ['Your career score', [['Out of 100', 'Built from everything you did, year after year. Rings and awards count a lot.'], ['54', 'That gets you into the Hall of Fame.'], ['88', 'The greatest of all time.'], ['Your careers', 'Every finished one stays in your collection.']]],
  past: ['Your collection', [['Types', 'Every season makes you a type, like The Star or The Glass Cannon. Some are very rare.'], ['Goals', 'Things to try. They stay done forever.'], ['Seasons and careers', 'Your best ones, highest score first.']]],
  keys: ['Playing with a keyboard', [['Enter', 'Does the main thing.'], ['1 to 9', 'Picks an answer, a skill or an offer.'], ['Arrows', 'Move around.'], ['P, M and ?', 'Pause, sound and help.'], ['Esc', 'Goes back.']]]
};
/* the list of everything, and what belongs together */
const LIST = [['Building a player', ['modes', 'start', 'budget', 'maker', 'body', 'skill', 'style', 'legs', 'rookie']], ['Draft', ['combine', 'draft', 'reveal']], ['The season', ['team', 'live', 'calls', 'player', 'awards', 'health', 'playoffs']], ['Between seasons', ['summer', 'train', 'bank', 'fans', 'myteam', 'gm', 'trade', 'offers', 'nat', 'age']], ['Afterwards', ['recap', 'legacy', 'past', 'keys']]];
const REL = { skill: ['style', 'legs', 'rookie'], start: ['body', 'budget'], player: ['awards', 'health'], live: ['calls', 'health'], team: ['live', 'calls'], calls: ['health', 'fans'], summer: ['age', 'trade'], train: ['age', 'health'], myteam: ['gm'], bank: ['fans'], reveal: ['rookie', 'legs'], combine: ['legs', 'draft'], recap: ['legacy', 'awards'], legacy: ['past'], done: ['combine', 'draft'] };
const KEYS = [['Enter', 'does the main thing'], ['1 to 9', 'pick an answer or a skill'], ['Arrows', 'move around'], ['P', 'pause'], ['?', 'help'], ['Esc', 'go back']];
window.firstTips = UI => {
  const { app, acts } = UI; 
  const close = () => { const w = document.getElementById('tip'); if (!w) return; w.id = ''; w.classList.add('bye'); const h = app.querySelector('.scr.tiph'); if (h) h.classList.remove('hold', 'tiph'); setTimeout(() => w.remove(), 260); };
  acts.tipok = () => { close(); Snd.play('tap'); };
  acts.tipoff = () => { D.off = 1; save(); close(); };
  /* asked: he pressed the question mark himself, so there is a way to everything else and nothing to switch off */
  const card = (id, asked) => {
    let w = document.getElementById('tip'); const [t, L] = id === 'all' ? ['Help', []] : T[id], again = !!w, name = x => T[x][0];
    const body = id === 'all' ? `<div class="hall">${LIST.map(([h, q]) => `<h3>${h}</h3><div>${q.filter(x => x !== 'keys' || mouse.matches).map(x => `<button data-a="help" data-v="${x}">${name(x)}</button>`).join('')}</div>`).join('')}</div>`
      : `<dl>${L.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>${id === 'news' && pc.matches && mouse.matches || id === 'start' && pc.matches && mouse.matches ? `<p class="kys">${KEYS.map(([k, d]) => `<span><kbd>${k}</kbd>${d}</span>`).join('')}</p>` : ''}${asked && REL[id] ? `<div class="hrel">${REL[id].map(x => `<button data-a="help" data-v="${x}">${name(x)}</button>`).join('')}</div>` : ''}`;
    if (!w) { w = document.createElement('div'); w.id = 'tip'; }
    w.innerHTML = `<div class="scrim" ${asked ? 'data-a="tipok"' : ''}></div><div class="tipc ${again ? 'still' : ''}" role="dialog" aria-modal="true" aria-label="${t}"><h2 class="wide">${t}</h2>${body}<button class="btn" data-a="tipok">Got it</button>${id === 'all' ? '' : asked ? '<button class="tipx" data-a="help" data-v="all">All help</button>' : '<button class="tipx" data-a="tipoff">Don\'t show me these</button>'}</div>`;
    if (!again) { app.append(w); const h = app.querySelector('.scr'); if (h) h.classList.add('hold', 'tiph'); } UI.shown(again ? 0 : undefined);
  };
  const seen = id => { if (!D.seen.includes(id)) { D.seen.push(id); save(); } };
  acts.help = id => { if (id !== 'all' && !T[id]) return; if (id !== 'all') seen(id); Snd.play('tap'); card(id, true); };
  const Q = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10" stroke-width="2.200"/><path d="M9.200 9.300a2.900 2.900 0 1 1 4.300 2.700c-1 .5-1.500 1.100-1.500 2"/><path d="M12 17.200v.05" stroke-width="3"/></svg>';
  const btn = (id, c) => `<button class="snd hp ${c}" data-a="help" data-v="${id}" aria-label="Help">${Q}</button>`;
  const api = {
    get on() { return !D.off; }, flip() { D = D.off ? { v: NEWS, seen: [] } : { ...D, off: 1 }; save(); },
    get open() { return !!document.getElementById('tip'); },
    /* the question mark in the corner. at: where there is room. auto: also comes up by itself the first time */
    at(id, at = '', auto) {
      const s = app.firstElementChild, row = at[0] === '.' && s.querySelector(at), chip = s.querySelector('.field>.tsk');
      (row || s.querySelector('.field') || s).insertAdjacentHTML('beforeend', btn(id, row ? 'row1' : at)); if (chip) s.querySelector('.hp').style.right = chip.offsetWidth + parseFloat(getComputedStyle(chip).right) + 2 + 'px'; return auto ? api.show(id) : false;
    },
    sheet(id) { const s = document.querySelector('#sh .sheet'); if (s) s.insertAdjacentHTML('beforeend', btn(id, '')); },
    show(id) { // comes up a moment after the screen, so you see what it is about
      if (D.off || D.seen.includes(id) || !T[id]) return false; const me = UI.run();
      setTimeout(() => {
        if (UI.run() !== me || api.open || D.seen.includes(id) || document.getElementById('sh')) return; D.seen.push(id); if (id === 'start' || id === 'budget') D.seen.push('news'); save(); card(id); // somebody new has no old version to compare with
      }, Prefs.calm ? 150 : 750); return true;
    }
  };
  return api;
};
})();
