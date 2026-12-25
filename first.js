/* Info panels: one short explanation the first time you reach each part of the game. Shown once, never while games are being played.
   Raise NEWS when an update changes enough that everybody should see them again */
(function () {
'use strict';
const KEY = 'bd-tips', NEWS = 6;
let D = {}; try { D = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {} if (!D.off && D.v !== NEWS) D = { v: NEWS, seen: D.v >= 4 ? (D.seen || []).filter(x => x !== 'news') : [] }; D.seen = D.seen || [];
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (e) {} };
const pc = matchMedia('(min-width:900px) and (min-height:520px)'), mouse = matchMedia('(hover:hover) and (pointer:fine)');
const grade = n => `<u class="tg6">${'<s class="f"></s>'.repeat(n)}${'<s></s>'.repeat(6 - n)}</u>`;
/* title, then rows of [what, why] */
const T = {
  news: ['What\'s new', [['An eighth pick: athleticism', 'Freak or below the rim. It changes how your other skills work, and how your career ends.'], ['Three ways to finish', 'Dunker, crafty or power. It shows on the card before you pick.'], ['Better ratings', 'Whole careers count, not just one season. Old-school shooters and great defenders got their due.'], ['It fits a computer too', 'Same game on a big screen, with mouse and keyboard.']]],
  start: ['How it works', [['Spin eight times', 'Each spin gives you a real team from one decade.'], ['Take one thing each time', 'First a body, then five skills, athleticism and endurance. Each from a different spin.'], ['Then live with it', 'Combine, draft, season. You take the calls and make the choices.']]],
  budget: ['You have $100', [['Everything has a price', 'The better he was, the more he costs.'], ['Save some', 'You always keep enough for the cheapest parts, but only just.'], ['Re-spins cost money', 'Except the first one, when you pick your body.']]],
  body: ['Your body comes first', [['Tall', 'Better on the boards, at the rim and on defense. Worse with the ball and from far out.'], ['Small', 'Better handle and jumper. Easier to push around inside.'], ['No perfect height', 'Every size can become great. Pick one you want to build around.']]],
  skill: ['Reading a player', [[`${grade(5)}The bar`, 'How good he was, from weak to all-time great, already counted on your body.'], ['+4 or −6 size', 'What the difference between his height and yours does to that skill.'], ['Endurance', 'How long your career lasts. It stays secret until your career ends, so go by what you remember.']]],
  style: ['How he finishes', [['Dunker', 'More fans and a real shot at the dunk contest. Fades first when the legs go.'], ['Crafty', 'Works at almost any size and ages the best. Nobody asks him to dunk.'], ['Power', 'Loves a big body and gets extra points from the line. Loses more on a small one, and gets hurt a bit more.']]],
  legs: ['Athleticism', [['Freak', 'Plays bigger than he is, tests great and handles heavy minutes. Loses the most when his legs go.'], ['Below the rim', 'Gives up a little on defense and tires sooner. Barely notices getting old.'], ['Words, not numbers', 'Nobody ever measured this properly, so you get a grade and not a rating.']]],
  rookie: ['Two numbers', [['The big one is today', 'You get him as he was in his first season.'], ['The small one is your limit', 'That is how good he became. Minutes and training get you there.']]],
  done: ['What happens next', [['The combine', 'Teams measure you. A good day moves you up.'], ['Draft night', 'Sixty picks, and teams look at what they need. Your overall stays secret until then.']]],
  team: ['Before you start', [['Overall', 'Works like 2K. All-Stars are around 90, good starters are in the 80s, the bench is in the 70s.'], ['Minutes', 'You share them with whoever plays your position. Be better than him and you get more.'], ['Pause any time', 'See your skills, the award races and what your calls changed.'], ['The phone', 'Answers are real. They can cost you minutes, games or friends.']]],
  summer: ['Your first summer', [['Train', 'You get three blocks. Spend them on skills or on recovery.'], ['Your team, bank and fans', 'Open them from the tiles. The GM listens, and money buys real help.'], ['National team', 'If you are good enough, they call. It costs you training and rest.'], ['Retire when you want', 'Your averages stay forever, so think about the last years.']]],
  offers: ['Choosing a team', [['Money is not everything', 'Look at the role and how good the team is.'], ['A new team', 'You start over with the coach, but your skills and fans come along.']]]
};
const KEYS = [['Enter', 'does the main thing'], ['1 to 5', 'pick an answer or a skill'], ['Arrows', 'move around'], ['P', 'pause'], ['Esc', 'go back']];
window.firstTips = UI => {
  const { app, acts } = UI; let up = null;
  const close = () => { const w = document.getElementById('tip'); if (!w) return; w.id = ''; w.classList.add('bye'); up = null; setTimeout(() => w.remove(), 260); };
  acts.tipok = () => { close(); Snd.play('tap'); };
  acts.tipoff = () => { D.off = 1; save(); close(); };
  const api = {
    get on() { return !D.off; }, flip() { D = D.off ? { v: NEWS, seen: [] } : { ...D, off: 1 }; save(); },
    show(id) { // comes up a moment after the screen, so you see what it is about
      if (D.off || D.seen.includes(id) || !T[id]) return false; const me = UI.run();
      setTimeout(() => {
        if (UI.run() !== me || up || D.seen.includes(id) || document.getElementById('sh')) return; D.seen.push(id); if (id === 'start' || id === 'budget') D.seen.push('news'); save(); up = id; // somebody new has no old version to compare with
        const [t, L] = T[id], w = document.createElement('div'); w.id = 'tip';
        w.innerHTML = `<div class="scrim"></div><div class="tipc" role="dialog" aria-modal="true" aria-label="${t}"><h2 class="wide">${t}</h2><dl>${L.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>${(id === 'start' || id === 'news') && pc.matches && mouse.matches ? `<p class="kys">${KEYS.map(([k, d]) => `<span><kbd>${k}</kbd>${d}</span>`).join('')}</p>` : ''}<button class="btn" data-a="tipok">Got it</button><button class="tipx" data-a="tipoff">Don't show me these</button></div>`;
        app.append(w); UI.shown();
      }, Prefs.calm ? 150 : 750); return true;
    }
  };
  return api;
};
})();
