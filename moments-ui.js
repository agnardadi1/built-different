/* The plan before the season, the moments that stop it, and what is said about them. The rules are in moments.js */
window.momentsUI = function (UI) {
'use strict';
const { $, app, esc, acts, wait, show, fig, suited, fld, col, on, nick, ord, pl } = UI, S0 = UI.S;
const quoted = s => esc(s), tags = L => L.map(([u, t], i) => `<span class="${u === 2 ? 'pr2' : u ? 'up' : 'dn'}" style="animation-delay:${.1 + i * .09}s">${u === 2 ? '' : u ? '▲ ' : '▼ '}${esc(t)}</span>`).join('');
const UPDN = o => `<span class="wl"><i class="u">▲</i>${esc(o.w)}</span><span class="wl"><i class="d">▼</i>${esc(o.l)}</span>`;
let at = '', lock = 0;

/* ---------- October: what is this season for? ---------- */
function plan() {
  const S = S0(), t = E.myTeam(S.T), L = MO.plans(S), rk = E.ranked(S.T).indexOf(t) + 1; if (!L.includes(at)) at = S.car && L.includes(S.car.plan) ? S.car.plan : '';
  show(`<div class="field" style="padding-bottom:20px"><div style="font-weight:700">${S.car ? `Season ${S.car.year}. You are ${C.age(S)}` : 'Your season'}</div><h2 class="wide" style="font-size:clamp(28px,8.6vw,38px);margin:8px 0 6px">What is this year for?</h2><p style="font-weight:650;font-size:16px">The ${esc(nick(t.n))} are picked to finish ${ord(rk)} of 30. You find out in April if it worked.</p></div>
  <div class="scroll plns">${L.map(k => { const p = MO.PLANS[k]; return `<button class="pln" data-a="plan" data-v="${k}" aria-pressed="${at === k}"><b>${p.n}</b>${UPDN(!S.car && k === 'body' ? { ...p, w: 'Fresh legs for the playoffs' } : p)}</button>`; }).join('')}</div>
  <div class="foot"><button class="btn" data-a="startplan" id="gop" ${at ? '' : 'disabled'}>${at ? 'Start the season' : 'Choose one'}</button></div>`, '', fld(t.t)); UI.tips.at('plan', '', 1);
}
acts.plan = k => { at = k; Snd.play('tap'); app.querySelectorAll('.pln').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === k)); const b = $('#gop'); b.disabled = false; b.textContent = 'Start the season'; };
acts.startplan = () => { const S = S0(); if (!at || S.phase !== 'plan') return; MO.begin(S, at); at = ''; UI.go('season'); };

/* ---------- something is happening ---------- */
const bgOf = p => UI.phone.bgFor(p);
const face = (p, o) => { UI.phone.face($('#fa'), p, { size: 420, ...o }); UI.phone.face($('#fb'), p, { size: 420, talk: 1, ...o }); };
function moment() {
  const S = S0(), m = S.se.mo, p = m.who, bg = bgOf(p); lock = 0;
  show(`<div class="cst"><div class="cface"><canvas id="fa"></canvas><canvas id="fb"></canvas></div><div class="cn"><h2 class="wide">${esc(p.name)}</h2><p>${esc(p.role)}</p></div></div>
  <div class="ctalk" id="tk"><p class="mwhen">${m.d ? `${MO.month(m.d)}, after game ${m.d}` : 'October, before game 1'}</p><h2 class="wide mttl">${esc(m.title)}</h2>${m.lines.map(l => `<p class="say3">${quoted(l)}</p>`).join('')}${m.facts ? `<dl class="mfc">${m.facts.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>` : ''}</div>
  <div class="foot copt" id="op">${m.opts.map(o => `<button class="opt2 mop" data-a="mo" data-v="${o.k}"><b>${esc(o.b)}</b>${UPDN(o)}</button>`).join('')}</div>`, `pc live mom ${m.cls || ''}`, `--fa:${bg};--fc:${on(bg)}`);
  UI.tips.at({ hurt: 'health', sign: 'offers', line: 'awards' }[m.id] || 'moments', '', 1); face(p); Snd.play('pick');
}
acts.mo = async k => {
  const S = S0(), se = S.se, m = se.mo; if (!m || lock) return; lock = 1; Snd.play('tap'); const o = m.opts.find(x => x.k === k), p = m.who, r = MO.act(S, k); UI.save(); const me = UI.run();
  $('#op').innerHTML = ''; const h = app.querySelector('.hp'); if (h) h.remove(); $('#tk').innerHTML = `<p class="you">${esc(o.b)}</p>`; await wait(m.id === 'shot' ? 1300 : 420); if (UI.run() !== me) return;
  Snd.play(m.id === 'shot' ? r.good ? 'crowd' : 'bad' : r.good ? 'good' : 'bad'); face(p, { face: r.good ? 0 : 1 }); $('#tk').insertAdjacentHTML('beforeend', `<p class="say3 big">${quoted(r.t)}</p><div class="fx2">${tags(r.fx)}</div>`); if (m.id === 'shot' && r.good) UI.confetti([col(E.myTeam(S.T).t).b, '#ffffff', '#ffc72c']);
  $('#op').innerHTML = `<button class="btn light" data-a="season">${r.again ? 'So, what now?' : S.se.shut !== undefined ? 'Go on' : 'Back to the season'}</button>`; $('#tk').scrollTop = 1e5; UI.shown();
};
/* they found a deal */
function swap() {
  const S = S0(), s = S.se.swap; S.se.swap = null; UI.save();
  show(`<div class="mid" style="justify-content:flex-start;padding-top:max(20px,env(safe-area-inset-top))"><h1 class="wide big" style="font-size:clamp(34px,11vw,50px)">${esc(s.h)}</h1><p style="font-weight:600;font-size:17px">${esc(s.p)}</p><div class="kit" style="flex:1;min-height:0;display:flex;justify-content:center">${fig(suited(), { cls: 'idle', no: S.no, style: 'height:100%' })}</div></div><div class="foot"><button class="btn light" data-a="season">Get to work</button></div>`, 'wrap', fld(s.t)); UI.tips.at('trade', ''); Snd.play('slam'); UI.buzz(18);
}

/* ---------- the pause page ---------- */
const bar = (v, n) => `<u class="enb ${v < 35 ? 'lo' : v < 60 ? 'mi' : ''}"><i style="width:${Math.round(v)}%"></i></u>`;
const state = se => `<div class="now"><div><span>This year</span><b>${esc(MO.PLANS[se.plan].n)}${se.mod ? UI.rd.fit(RD.word(se.mod.fit)) : ''}</b></div><div><span>Energy</span><b>${Math.round(se.en)}%</b>${bar(se.en)}</div>${se.play ? `<div class="wd"><span>Playing on it</span><b>${esc(MO.KNOCK[se.play.k].inj)}, about ${pl(se.play.left, 'more game')}</b></div>` : se.out > 0 ? `<div class="wd"><span>Out</span><b>${esc(se.inj)}, ${pl(se.out, 'more game')}</b></div>` : ''}</div>`;
const choices = se => (se.felt || []).length ? `<h3>Your choices</h3><div class="fel">${se.felt.slice().reverse().map(x => `<div><b>${esc(x.b)}</b><small>${esc(x.t)}. ${x.d ? `${MO.month(x.d)}, game ${x.d}` : 'Before the season'}</small>${x.after ? `<p class="aft">${esc(x.after)}</p>` : `<div class="fx2">${UI.K.chips(x)}</div>`}</div>`).join('')}</div>` : '';
const texts = se => (se.texts || []).length ? `<h3>Messages</h3><div class="msgs">${se.texts.slice(-3).reverse().map(x => `<div><b>${esc(x.who.name)}, ${MO.month(x.d)}</b><p>${esc(x.s)}</p></div>`).join('')}</div>` : '';
const market = S => S.se.deals && S.se.deals.length ? `<h3>Around the league</h3><div class="msgs">${S.se.deals.map(d => `<div><p><b>${esc(d.n)}</b> to the ${esc(nick(S.T[d.t].n))}, <b>${esc(d.b)}</b> to the ${esc(nick(S.T[d.f].n))}</p></div>`).join('')}</div>` : '';
/* the line under the season: the last thing that came of something you chose */
const said = f => `<p class="fd ${f.good ? 'u' : 'd'}">${esc(f.t)}</p>`;
const outcome = v => v ? `<div class="pvd ${v.ok ? 'y' : 'n'}"><span>${esc(v.n)}</span><b>${esc(v.t)}</b></div>` : '';
return { plan, moment, swap, state, choices, texts, market, said, outcome, bar, bgOf };
};
