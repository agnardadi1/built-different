/* The screen for the big calls. The rules and the words are in big.js */
window.bigUI = function (UI) {
'use strict';
const { $, app, esc, acts, wait, show, pl } = UI, S0 = UI.S; let tick = 0, lock = 0;
const tags = L => L.map(([u, t], i) => `<span class="${u === 2 ? 'pr2' : u ? 'up' : 'dn'}" style="animation-delay:${.15 + i * .09}s">${u === 2 ? '' : u ? '▲ ' : '▼ '}${esc(t)}</span>`).join('');
/* the last thing you said and everything after it. What came before that is still there, but quieter */
function lines(b) {
  const L = b.log, cut = L.length - b.new, ex = L.slice(0, cut), k = ex.map(x => x[0]).lastIndexOf('me', ex.length - 2), old = ex.slice(ex.length && ex[ex.length - 1][0] === 'me' ? Math.max(0, k + 1) : 0); let at = '';
  const row = (x, q) => { if (x[0] === 'me') { at = ''; return `<p class="you ${q ? 'bgo' : ''}">${esc(x[1])}</p>`; } const n = x[0] && x[0] !== at ? `<p class="bgn ${q ? 'bgo' : ''}">${esc(x[0])}</p>` : ''; at = x[0]; return `${n}<p class="say3 ${q ? 'bgo' : ''}">${esc(x[1])}</p>`; };
  return old.map((x, i) => row(x, i < old.length - 1)).join('') + L.slice(cut).map(x => row(x)).join('');
}
function big() {
  const S = S0(), b = S.bc, n = b.n, p = b.who, bg = UI.phone.bgFor(p), first = b.at === 'a'; lock = 0; clearInterval(tick);
  const me = show(`<div class="cst"><div class="cface"><canvas id="fa"></canvas><canvas id="fb"></canvas></div><div class="cn"><h2 class="wide">${esc(p.name)}</h2><p>${esc(p.role)}</p></div></div>
  <div class="ctalk" id="tk">${first ? `<p class="mwhen">${esc(b.v.when)}</p><h2 class="wide mttl">${esc(b.title)}</h2>` : ''}${lines(b)}${n.f ? `<dl class="mfc">${n.f.map(([a, t]) => `<div><dd>${esc(a)}</dd><dt>${esc(t)}</dt></div>`).join('')}</dl>` : ''}${n.paper ? `<div class="bgp"><b>${esc(n.paper[0])}</b><small>${esc(n.paper[1])}</small></div>` : ''}${n.end ? `<div class="bge"><small>${esc(n.end[0])}</small><p>${esc(n.end[1])}</p></div>` : ''}${n.fx ? `<div class="fx2">${tags(n.fx)}</div>` : ''}</div>
  <div class="foot copt" id="op">${n.t && !n.fx ? '<div class="bgt" role="timer" aria-label="Time to answer"><i id="tm"></i></div>' : ''}${n.fx ? `<button class="btn light" data-a="bigend">${{ move: 'Into the summer', sum: 'Into the summer', offers: 'See your offers' }[n.go] || 'Back to the season'}</button>` : n.o.map(([t, s], i) => `<button class="opt2 mop" data-a="big" data-v="${i}"><b>${esc(t)}</b>${s ? `<span>${esc(s)}</span>` : ''}</button>`).join('')}</div>`, `pc live mom bgc ${n.fx ? 'bgz' : ''}`, `--fa:${bg};--fc:${UI.on(bg)}`);
  if (!first) app.firstElementChild.classList.remove('in'); for (const [c, o] of [['#fa', {}], ['#fb', { talk: 1 }]]) UI.phone.face($(c), p, { size: 420, ...o, ...(n.fx && !n.good ? { face: 1 } : {}) });
  $('#tk').scrollTop = first ? 0 : 1e5; UI.tips.at(BIG.CALLS[b.id].road ? 'roads' : 'moments', '', 1); if (first) Snd.play('pick'); UI.shown();
  if (n.t && !n.fx) { let left = n.t * 1000, was = performance.now(); tick = setInterval(() => { const t = performance.now(), d = t - was; was = t; if (UI.run() !== me) return clearInterval(tick); if (document.hidden || $('#tip') || $('#sh')) return; left -= Math.min(d, 400); const e = $('#tm'); if (e) e.style.width = Math.max(0, left / n.t / 10) + '%'; if (left <= 0) { clearInterval(tick); say(-1); } }, 90); }
}
async function say(i) {
  const S = S0(), b = S.bc; if (!b || !b.n || b.n.fx || lock) return; lock = 1; clearInterval(tick); Snd.play('tap'); BIG.answer(S, i); UI.save(); const me = UI.run();
  $('#op').innerHTML = ''; const f = $('#tk'); f.querySelectorAll('.mfc').forEach(e => e.remove()); f.querySelectorAll('.say3,.bgn,.mttl,.mwhen').forEach(e => e.classList.add('bgo')); f.insertAdjacentHTML('beforeend', `<p class="you">${esc(b.said)}</p>`); f.scrollTop = 1e5; await wait(520); if (UI.run() !== me) return;
  big(); if (b.n.fx) { Snd.play(b.n.good ? 'good' : 'bad'); UI.buzz(12); }
}
acts.big = v => say(+v);
acts.bigend = () => { const S = S0(), was = E.myTeam(S.T).t, g = BIG.end(S); Snd.play('tap'); if (g === 'move') { S.car.step = 'move'; UI.confetti([UI.col(was).b, '#ffffff']); } else if (g === 'offers') S.car.step = 'offers'; UI.save(); UI.go(g ? 'summer' : 'season'); };
return big;
};
