/* Screens for the final minute and for changing something in a series. The rules are in playoffs.js */
window.playoffsUI = function (UI) {
'use strict';
const { $, app, esc, acts, wait, show, fld, nick, col } = UI, S0 = UI.S; let lock = 0;
const UPDN = o => `<span class="wl"><i class="u">▲</i>${esc(o[2])}</span><span class="wl"><i class="d">▼</i>${esc(o[3])}</span>`, clock = t => t ? `0:${String(t).padStart(2, '0')}` : 'Final';
const board = f => { const S = S0(), t = E.myTeam(S.T); return `<div class="fnb"><div><b class="cond num" id="fm">${f.my}</b><span>${esc(nick(t.n))}</span></div><div class="fnc"><b class="cond num" id="fc">${clock(f.done ? 0 : f.t)}</b><span id="fw">${f.done ? f.ot ? 'Overtime' : '' : f.ball === 'us' ? 'Your ball' : 'Their ball'}</span></div><div><b class="cond num" id="fo">${f.op}</b><span>${esc(nick(S.T[f.o].n))}</span></div></div>`; };
function minute() {
  const S = S0(), P = S.P, f = P.fin, t = E.myTeam(S.T), sr = E.mySeries(S.T, P), L = PO.opts(S); lock = 0;
  show(`<div class="field fnf2"><div style="font-weight:700">${E.RN[P.round]}, game ${sr.g.length + 1}</div>${board(f)}</div><div class="scroll fns"><p class="fnt ${f.n ? f.good ? 'g' : 'b' : ''}">${esc(f.say)}</p>${f.done && f.say2 ? `<p class="fnt">${esc(f.say2)}</p>` : ''}${f.done ? `<p class="fnt big">${f.win ? 'You win.' : 'You lose.'}</p>` : ''}</div>
  <div class="foot ${f.done ? '' : 'copt rhb'}">${f.done ? `<button class="btn" data-a="fmend">Back to the series</button>` : L.map(o => `<button class="opt2 mop" data-a="fm" data-v="${o[0]}"><b>${esc(o[1])}</b>${UPDN(o)}</button>`).join('')}</div>`, 'fnl', fld(t.t)); UI.tips.at('finish', '', 1);
}
acts.fm = async k => {
  const S = S0(), f = S.P.fin; if (!f || f.done || lock) return; lock = 1; const o = PO.opts(S).find(x => x[0] === k); if (!o) { lock = 0; return; } Snd.play('tap'); const m0 = f.my, o0 = f.op; PO.act(S, k); UI.save(); const me = UI.run();
  app.querySelector('.foot').innerHTML = ''; $('.fns').innerHTML = `<p class="you">${esc(o[1])}</p>`; await wait(UI.calm ? 300 : 1100); if (UI.run() !== me) return; if (f.my !== m0 || f.op !== o0 || f.good) Snd.play(f.good ? 'good' : 'bad'); else Snd.play('bad');
  minute(); app.firstElementChild.classList.remove('in'); if (f.done) { Snd.play(f.win ? 'crowd' : 'bad'); if (f.win) UI.confetti([col(E.myTeam(S.T).t).b, '#ffffff', '#ffc72c']); }
};
acts.fmend = () => { const S = S0(); if (!S.P.fin) return UI.go('playoffs'); PO.close(S); UI.save(); UI.go('playoffs'); };
function ask() {
  const S = S0(), a = S.P.ask, p = E.person(S.T, S.se, 'coach'), bg = UI.phone.bgFor(p), l = a.star.split(' ').slice(1).join(' '); lock = 0;
  show(`<div class="cst"><div class="cface"><canvas id="fa"></canvas><canvas id="fb"></canvas></div><div class="cn"><h2 class="wide">${esc(p.name)}</h2><p>${esc(p.role)}</p></div></div><div class="ctalk" id="tk"><p class="mwhen">${E.RN[S.P.round]}, after game ${a.n}</p><h2 class="wide mttl">We're down ${a.d}</h2><p class="say3">${esc(a.star)} is giving them ${a.pts} a night, and we do the same thing every game.</p><p class="say3">What do we change?</p></div>
  <div class="foot copt" id="op">${PO.asks(S).map(o => `<button class="opt2 mop" data-a="poadj" data-v="${o[0]}"><b>${esc(o[1])}</b>${UPDN(o)}</button>`).join('')}</div>`, 'pc live mom', `--fa:${bg};--fc:${UI.on(bg)}`); UI.tips.at('playoffs', '', 1); for (const [c, o] of [['#fa', {}], ['#fb', { talk: 1 }]]) UI.phone.face($(c), p, { size: 420, ...o }); Snd.play('pick');
}
acts.poadj = async k => { const S = S0(); if (!S.P.ask || lock) return; lock = 1; const o = PO.asks(S).find(x => x[0] === k); if (!o) { lock = 0; return; } const t = PO.change(S, k); UI.save(); const me = UI.run(); Snd.play('tap'); $('#op').innerHTML = ''; $('#tk').innerHTML = `<p class="you">${esc(o[1])}</p>`; await wait(420); if (UI.run() !== me) return; $('#tk').insertAdjacentHTML('beforeend', `<p class="say3 big">${esc(t)}</p>`); $('#op').innerHTML = '<button class="btn light" data-a="po">Back to the series</button>'; UI.shown(); };
return { minute, ask };
};
