/* Screens for the new decisions: the style you play this year, the moves you make yourself, and where every road led. The rules are in roads.js */
window.roadsUI = function (UI) {
'use strict';
const { $, app, esc, acts, show, fld, nick, ord, pl, f1 } = UI, S0 = UI.S; let at = '', mv = '', who = '';
const up = (n, s) => `<span class="wl"><i class="${n ? 'u' : 'd'}">${n ? '▲' : '▼'}</i>${esc(s)}</span>`, tone = w => ({ Great: 'g', Good: 'g', Okay: 'o', Bad: 'b' })[w.split(' ')[0]], fit = w => `<i class="fit ${tone(w)}">${w}</i>`;
const tags = L => L.map(([u, t], i) => `<span class="${u === 2 ? 'pr2' : u ? 'up' : 'dn'}" style="animation-delay:${.1 + i * .09}s">${u === 2 ? '' : u ? '▲ ' : '▼ '}${esc(t)}</span>`).join('');
const N5 = ['points', 'rebounds', 'assists', 'steals', 'blocks'];
/* ---------- October ---------- */
function plan() {
  const S = S0(), t = E.myTeam(S.T), L = RD.cards(S).sort((a, b) => b.fit - a.fit); at = '';
  show(`<div class="field" style="padding-bottom:18px"><div style="font-weight:700">${S.car ? `Season ${S.car.year}. You are ${C.age(S)}` : 'Your rookie season'}</div><h2 class="wide" style="font-size:clamp(27px,8.2vw,38px);margin:8px 0 6px">How do you play this year?</h2><p style="font-weight:650;font-size:16px">What works depends on your skills and on who the ${esc(nick(t.n))} have.</p></div>
  <div class="scroll plns stys">${L.map(x => `<button class="pln sty" data-a="style" data-v="${x.k}" aria-pressed="false"><b>${x.n}${fit(x.word)}</b><p>${esc(x.why)}${x.own ? ` <em>It's ${x.own}.</em>` : ''}</p><span class="stn">${[0, 1, 2].map(i => `<span class="${i === x.stat ? 'on' : ''}"><strong class="cond num">${f1(x.a[i])}</strong>${['pts', 'reb', 'ast'][i]}</span>`).join('')}<span class="${x.stat === 3 ? 'on' : ''}"><strong class="cond num">${f1(x.a[3] + x.a[4])}</strong>stl+blk</span><span><strong class="cond num">${Math.round(x.tw)}</strong>wins</span></span></button>`).join('')}</div>
  <div class="foot"><button class="btn" data-a="startstyle" id="gop" disabled>Choose one</button></div>`, '', fld(t.t)); UI.tips.at('styles', '', 1);
}
acts.style = k => { at = k; Snd.play('tap'); app.querySelectorAll('.pln').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === k)); const b = $('#gop'); b.disabled = false; b.textContent = `Play as a ${RD.STYLE[k.slice(2)].n.toLowerCase()}`; };
acts.startstyle = () => { const S = S0(); if (!at || S.phase !== 'plan') return; MO.begin(S, at); at = ''; UI.go('season'); };

/* ---------- your own moves ---------- */
const button = S => { const L = RD.moves(S), ok = L.some(x => !x.no); return S.se.moved ? '' : `<button class="mvb" data-a="moves" ${ok ? '' : 'disabled'}><b>Make a move</b><span>${ok ? 'A trade, a bigger role, or a teammate out. One a season' : esc(L[0].no)}</span></button>`; };
function moves() {
  const S = S0(), L = RD.moves(S), t = E.myTeam(S.T), T = mv === 'him' ? RD.targets(S) : null;
  show(`<div class="field" style="padding-bottom:18px"><button class="chip dk tsk" data-a="mvback">Back</button><div style="font-weight:700">After game ${S.se.day}</div><h2 class="wide" style="font-size:clamp(28px,8.6vw,38px);margin:20px 0 6px">${T ? 'Who has to go?' : 'Make a move'}</h2><p style="font-weight:650;font-size:16px">${T ? 'Pick him, and the GM looks for somebody else.' : 'You get one a season, and it can go wrong.'}</p></div>
  <div class="scroll plns">${T ? T.map(x => `<button class="pln hm" data-a="mvwho" data-v="${esc(x.n)}" aria-pressed="false"><b>${esc(x.n)}</b><span class="wl">${E.oz(x.ovr)} overall, ${E.POSN[x.pos].toLowerCase()}</span><i class="fit o">${x.odds}</i></button>`).join('') : L.map(x => `<button class="pln" data-a="mvpick" data-v="${x.k}" aria-pressed="false" ${x.no ? 'disabled' : ''}><b>${x.n}${x.no ? '' : `<i class="fit o">${x.k === 'him' ? 'Depends who' : x.odds}</i>`}</b>${x.no ? `<span class="wl">${esc(x.no)}.</span>` : up(1, x.w) + up(0, x.l)}</button>`).join('')}</div>
  <div class="foot"><button class="btn" data-a="mvgo" id="mgo" disabled>Choose one</button></div>`, '', fld(t.t)); UI.tips.at('moves', '', 1);
}
const press = v => { Snd.play('tap'); app.querySelectorAll('.pln').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v)); const b = $('#mgo'); b.disabled = false; return b; };
acts.moves = () => { mv = who = ''; Snd.play('tap'); moves(); };
acts.mvback = () => { if (mv === 'him' && $('.hm')) { mv = who = ''; return moves(); } UI.back('season'); };
acts.mvpick = k => { mv = k; press(k).textContent = { out: 'Ask for a trade', role: 'Knock on the coach\'s door', him: 'Choose who' }[k]; };
acts.mvwho = n => { who = n; press(n).textContent = `Get ${UI.last(n.replace(/ (Jr\.|Sr\.|I+|IV)$/, ''))} traded`; };
acts.mvgo = () => {
  const S = S0(); if (!mv) return; if (mv === 'him' && !who) return moves(); const r = RD.move(S, mv, who); if (!r) return UI.back('season'); UI.save(); const t = E.myTeam(S.T); mv = who = '';
  show(`<div class="mid" style="justify-content:flex-start;padding-top:max(20px,env(safe-area-inset-top))"><h1 class="wide big" style="font-size:clamp(34px,11vw,50px)">${esc(r.h)}</h1><p style="font-weight:600;font-size:17px">${esc(r.t)}</p><div class="fx2">${tags(r.fx)}</div><div class="kit" style="flex:1;min-height:0;display:flex;justify-content:center">${UI.fig(UI.suited(), { cls: r.ok ? 'idle' : '', no: S.no, style: 'height:100%' })}</div></div><div class="foot"><button class="btn light" data-a="season">Back to the season</button></div>`, 'wrap', fld(t.t)); Snd.play(r.ok ? 'good' : 'bad'); UI.buzz(18);
};

/* ---------- afterwards ---------- */
const row = (l, a) => `<div class="trow"><span>${l}</span><span class="cond num">${a.slice(0, 3).map(f1).join(' / ')}</span></div>`;
function seasonSlide(S) { // the style of the year, what October promised, and what else you did
  const se = S.se, v = MO.verdict(S), w = RD.word(se.fit0), L = se.felt.slice(-2); if (!v) return null;
  return ['--fa:#1d1160;--fc:#ffffff', `<h2 class="wide">You played as a ${v.n.toLowerCase()}</h2><p>${esc(v.t)}</p><div>${row('October said', se.exp)}${row('You did', E.avg(se))}</div><p class="brk">Points, rebounds and assists.${se.teams.length > 1 ? ' You also changed teams along the way.' : ''}</p>${L.length ? `<div class="clls">${L.map((x, i) => `<div style="animation-delay:${.4 + i * .4}s"><span>${x.id === 'move' ? 'Your own move' : 'A crossroad'}, after game ${x.d}</span><b class="wide">${esc(x.b)}</b>${x.after ? `<p class="aft">${esc(x.after)}</p>` : `<div class="fx2">${tags(x.L.slice(0, 3))}</div>`}</div>`).join('')}</div>` : ''}`, null, { d: 7.5 }];
}
function careerSlides(S) { // three on a page
  const R = RD.story(S), Y = RD.styles(S), P = []; if (!R.length) return []; const n = Y.reduce((s, x) => s + x[1], 0), size = R.length === 4 ? 2 : 3; for (let i = 0; i < R.length; i += size) P.push(R.slice(i, i + size));
  return P.map((L, p) => ['--fa:#141414;--fc:#ffffff', `<h2 class="wide">${p ? 'And then' : R.length === 1 ? 'The crossroad' : `${['', '', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven'][R.length]} crossroads`}</h2><div class="rds">${L.map((x, i) => `<div style="animation-delay:${.3 + i * .6}s"><span>${x.q}, ${x.y}</span><b class="wide">${esc(x.a)}</b><p>${esc(x.t)}</p></div>`).join('')}</div>${Y.length && p === P.length - 1 ? `<p style="margin-top:auto">Mostly a ${Y[0][0].toLowerCase()}: ${Y[0][1]} of ${pl(n, 'season')}.</p>` : ''}`, live => L.forEach((_, i) => UI.wait(300 + i * 600).then(() => live() && Snd.play('pick'))), { d: 4.5 + L.length * 1.7 }]);
}
return { plan, button, seasonSlide, careerSlides, fit };
};
