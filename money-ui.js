/* The bank and the fans. Rules live in money.js. */
window.moneyUI = function (UI) {
'use strict';
const { $, app, esc, acts, show, store, col, yr } = UI, S0 = () => UI.S(), GREEN = '--fa:#0b5d3b;--fc:#ffffff', $M = M.usd;
let from = 'hub';
const NOTE = '<svg class="gui" viewBox="0 0 400 220" preserveAspectRatio="xMidYMid slice" aria-hidden="true" fill="none" stroke="#fff" stroke-width="1.2">' + Array.from({ length: 15 }, (_, i) => `<ellipse cx="330" cy="104" rx="${116 - i * 1.5}" ry="42" transform="rotate(${i * 12} 330 104)"/>`).join('') + '</svg>'; // the pattern on a banknote
const redraw = f => { const b = $('.mny'), y = b ? b.scrollTop : 0; UI.save(); f(); app.firstElementChild.classList.remove('in'); $('.mny').scrollTop = y; UI.shown(); }; // two fast presses must not hire somebody and let him go

function money(f) {
  if (f) from = f; const S = S0(), c = M.wallet(S), led = c.led, over = S.phase === 'cwrap', can = p => c.bank >= p && !over, st = M.stake(S);
  const staff = Object.entries(M.STAFF).map(([k, x]) => { const on = M.has(S, k), p = M.price(S, k), late = k === 'train' && !on && (S.phase !== 'summer' || c.trained === c.year); return `<div class="mc ${on ? 'on' : ''}"><div><b>${x.n}</b><span>${x.s}</span>${on ? `<em>${c.keep[k] ? 'On your team. Paid again next summer.' : 'Leaves after this season.'}</em>` : late ? '<em>Summer training is done for this year.</em>' : ''}</div>${on ? `<button class="mb ln" data-a="mkeep" data-v="${k}">${c.keep[k] ? 'Let go' : 'Keep'}</button>` : `<button class="mb" data-a="mhire" data-v="${k}" ${can(p) && !late ? '' : 'disabled'}><strong>${$M(p)}</strong>a year</button>`}</div>`; }).join('');
  const buys = Object.entries(M.BUY).map(([k, x]) => { const own = x.again ? c.own[k] === c.year : c.own[k], p = M.price(S, k); return `<div class="mc ${own ? 'on' : ''}"><div><b>${x.n}</b><span>${x.s}</span>${x.again && c.courts ? `<em>${c.courts === 1 ? 'One court' : c.courts + ' courts'} so far.</em>` : ''}</div>${own ? `<i class="ok">${x.again ? 'Done this year' : 'Yours'}</i>` : `<button class="mb" data-a="mbuy" data-v="${k}" ${can(p) ? '' : 'disabled'}><strong>${$M(p)}</strong>${x.again ? 'build' : 'buy'}</button>`}</div>`; }).join('');
  const inv = Object.entries(M.INV).map(([k, x]) => { const i = c.inv[k]; return `<div class="mc ${i ? 'on' : ''}"><div><b>${x.n}</b><span>${x.s}</span>${i ? `<em>${k === 'app' ? `${$M(i.a)} in. You find out ${c.year - i.y < 1 ? 'in two summers' : 'next summer'}.` : `Worth ${$M(i.v)}. You put in ${$M(i.a)}.`}</em>` : ''}</div>${i ? (k === 'app' ? '<i class="ok">Locked</i>' : `<button class="mb ln" data-a="mout" data-v="${k}">Take out</button>`) : `<button class="mb" data-a="mput" data-v="${k}" ${st >= .05 && !over ? '' : 'disabled'}><strong>${st >= .05 ? $M(st) : '$0'}</strong>put in</button>`}</div>`; }).join('');
  show(`<div class="field bank">${NOTE}<div class="bl">In the bank</div><b class="cond num" id="bk">${$M(c.bank)}</b><p>${led ? `${led.lines.filter(x => !x[2]).reduce((s, x) => s + x[1], 0) >= 0 ? 'You kept' : 'You lost'} ${$M(Math.abs(led.lines.filter(x => !x[2]).reduce((s, x) => s + x[1], 0)))} last season.` : 'Your first paycheck lands when the season ends.'}</p></div>
  <div class="scroll mny">${led && led.news.length ? `<div class="mnw">${led.news.map(n => `<p class="${n[0] ? 'u' : 'd'}">${esc(n[1])}</p>`).join('')}</div>` : ''}
  ${led ? `<h3>Last season, ${yr(led.y)}</h3><div class="led">${led.lines.map(x => `<div class="${x[2] ? 'pd' : ''}"><span>${esc(x[0])}</span><b class="cond num ${x[1] > 0 ? 'u' : ''}">${x[1] > 0 ? '+' : ''}${$M(x[1])}</b></div>`).join('')}</div>` : ''}
  <h3>People who work for you</h3>${staff}<h3>Buy something</h3>${buys}<h3>Make it grow</h3><p class="mute mk">You put in a quarter of what you have. You can lose it.</p>${inv}</div>
  <div class="foot"><button class="btn" data-a="mback">Back</button></div>`, 'mns', GREEN); UI.tips.at('bank', '', 1);
  if (led && led.say) { const s = led.say; led.say = null; UI.save(); talk(s); }
}
/* somebody has something to say about it */
function talk(s) {
  const S = S0(), p = C.caller(S, s[0]), w = document.createElement('div'), old = $('#sh'); if (old) old.remove(); w.id = 'sh'; const bg = UI.phone.bgFor(p);
  w.innerHTML = `<div class="scrim" data-a="mhush"></div><div class="sheet msay" role="dialog" aria-label="${esc(p.name)}" style="--fa:${bg};--fc:${UI.on(bg)}"><div class="cface"><canvas id="ma"></canvas><canvas id="fb"></canvas></div><div><b>${esc(p.name)}</b><p class="say2" id="mt"></p></div><button class="btn light" data-a="mhush">Okay</button></div>`; app.firstElementChild.append(w); UI.shown();
  UI.phone.face($('#ma'), p, { size: 300 }); UI.phone.face($('#fb'), p, { size: 300, talk: 1 }); const t = Snd.talk($('#mt'), s[1], s[0], ARCS.PEOPLE[s[0]].pitch, x => { const q = $('#fb'); if (q) q.style.opacity = x ? 1 : 0; }, () => w.isConnected); if (UI.calm) t.show();
}
acts.mhush = () => { Snd.hush(); acts.close(); };
acts.mhire = k => { if (!M.hire(S0(), k)) return; Snd.play('good'); UI.buzz(12); redraw(money); };
acts.mkeep = k => { const S = S0(); M.renew(S, k, !S.car.keep[k]); Snd.play('tap'); redraw(money); };
acts.mbuy = k => { const S = S0(), r = M.buy(S, k); if (!r.ok) return; Snd.play('good'); UI.buzz(18); redraw(money); if (r.fans) { const p = $('.bank p'); p.textContent = `+${M.fmt(r.fans)} fans.`; } if (r.say) talk(r.say); else UI.confetti(['#ffffff', '#ffc72c', '#0b5d3b']); };
acts.mput = k => { if (!M.put(S0(), k)) return; Snd.play('pick'); redraw(money); };
acts.mout = k => { if (!M.out(S0(), k)) return; Snd.play('good'); redraw(money); };
acts.mback = () => { Snd.hush(); if (UI.back) return UI.back(from); from === 'season' ? acts.season() : from === 'team' ? UI.go('team') : UI.K.summer(); };

function fans(f) {
  if (f) from = f; const S = S0(), c = S.car, n = M.fol(S), H = c ? c.hist.filter(h => h.fol) : [], last = H[H.length - 1], live = S.phase === 'season' || S.phase === 'playoffs' || S.phase === 'team', base = live ? (S.se && S.se.fol0) : H.length > 1 ? H[H.length - 2].fol : M.draftFans(S.pick), d = n - (base === undefined ? n : base);
  const P = H.map(h => ({ y: h.y, v: h.fol, t: h.t })); if (live && S.se && c) P.push({ y: C.year(S), v: n, t: E.myTeam(S.T).t }); const mx = Math.max(...P.map(p => p.v), 1), V = M.votes(S.se || {}), D = M.draw(S);
  const rows = [['All-Star and award votes', V >= 1.2 ? 'A real push. Voters know your name.' : V >= .3 ? 'A little help when it is close.' : V > -.2 ? 'Nothing yet. You have to earn it on the court.' : 'They are voting for anybody else.']]; if (c) rows.push(['Sponsors', last && last.sp ? `Paid you ${$M(last.sp)} last season. More fans, bigger offers.` : 'More fans, bigger offers, and room for more deals at once.'], ['Free agency', D > .75 ? 'Half the league calls when your deal is up.' : D > .4 ? 'A few extra teams call when your deal is up.' : 'Only teams that need you will call.']);
  show(`<div class="field fnf"><div class="bl">Fans</div><b class="cond num">${M.fmt(n)}</b><p>${d ? `<span class="${d > 0 ? '' : 'dn'}">${d > 0 ? '▲' : '▼'} ${M.fmt(Math.abs(d))}</span> ${live ? 'this season' : H.length > 1 ? 'in the last year' : 'since draft night'}` : 'Every game moves this number.'}</p></div>
  <div class="scroll mny">${P.length > 1 ? `<h3>Year by year</h3><div class="cbars" style="--n:${Math.max(8, P.length)}" role="img" aria-label="Fans each season">${P.map((p, i) => `<div><em>${i === P.length - 1 || P.length < 8 || p.v === mx ? M.fmt(p.v) : ''}</em><u style="height:calc((100% - 38px) * ${Math.max(.03, p.v / mx).toFixed(3)});background:${col(p.t).a}"></u><span>’${String(p.y).slice(2)}</span></div>`).join('')}</div>` : ''}
  <h3>What they do for you</h3>${rows.map(r => `<div class="mc fr"><div><b>${r[0]}</b><span>${r[1]}</span></div></div>`).join('')}
  <h3>What moves the number</h3><p class="mute mk">Big nights and wins bring people in. So do trophies and some of the things you say on the phone. Sit out or go quiet, and they drift away.</p></div>
  <div class="foot"><button class="btn" data-a="mback">Back</button></div>`, 'mns', '--fa:#ffc72c;--fc:#141414'); UI.tips.at('fans', '', 1);
}
/* ---------- sponsors ---------- */
function spons(f) {
  if (f) from = f; const S = S0(), c = S.car, L = SP.table(S), on = SP.live(S), nx = SP.next(S), sum = on.reduce((s, d) => s + d.pay, 0), over = S.phase === 'cwrap', idx = o => L.indexOf(o), room = SP.room(S), free = room - SP.others(S).length; if (c.sp.fresh) { c.sp.fresh = 0; UI.save(); }
  const T = SP.TERMS, bon = o => T[o.t].b ? `+${$M(o.bon)} ${T[o.t].up}` : T[o.t].up, card = o => `<div class="spo"><div class="spn"><b class="wide">${esc(o.b)}</b>${o.k === "shoe" ? "" : `<span>${SP.NAME(o.k)}</span>`}</div><p><strong>${$M(o.pay)}</strong> a year, ${o.y === 1 ? 'one year' : o.y + ' years'}</p><span class="wl"><i class="u">▲</i>${bon(o)}</span><span class="wl"><i class="d">▼</i>${T[o.t].dn}</span><button class="mb" data-a="spsign" data-v="${idx(o)}" ${over ? 'disabled' : ''}>Sign</button></div>`;
  const O = SP.list(S), sh = O.filter(o => o.k === 'shoe'), ot = O.filter(o => o.k !== 'shoe'), own = SP.own(S), ln = S.n.split(' ').pop();
  show(`<div class="field bank"><div class="bl">Sponsors</div><b class="cond num">${$M(sum)}</b><p>${on.length ? `a year, from ${on.length === 1 ? 'one company' : on.length + ' companies'}, before bonuses.` : 'Nobody pays you yet.'}</p></div>
  <div class="scroll mny">${on.length ? `<h3>Your deals</h3>${on.map(d => { const n = d.to - c.year + 1; return `<div class="mc on"><div><b>${esc(d.b)}</b><span>${$M(d.pay)} a year, ${n === 1 ? 'last year' : n + ' years left'}.${T[d.t].b ? ` ${bon(d)}.` : d.t === 'busy' ? ' Filming costs you 6% energy every fall.' : ''}</span>${d.k === 'shoe' && own ? `<em>Your own shoe: the ${esc(ln)} ${Math.max(1, SP.number(S))}.</em>` : ''}</div></div>`; }).join('')}` : ''}
  ${sh.length ? `<h3>Shoes. Pick one</h3><div class="spl">${sh.map(card).join('')}</div>` : ''}${ot.length ? `<h3>${free > 1 ? `Other brands. You have room for ${free}` : 'Another brand. Pick one'}</h3><div class="spl">${ot.map(card).join('')}</div>` : ''}
  ${!O.length && !over ? '<p class="mute mk" style="padding-top:14px">No new offers right now. They come back when a deal runs out, or next summer.</p>' : ''}${nx ? `<p class="mute mk" style="padding-top:14px">At ${M.fmt(nx)} fans you can have ${room + 1 === 1 ? 'a deal' : 'one more deal'} besides the shoes. You have ${M.fmt(M.fol(S))}.</p>` : ''}</div>
  <div class="foot"><button class="btn" data-a="mback">Back</button></div>`, 'mns', '--fa:#141414;--fc:#ffffff'); UI.tips.at('spons', '', 1);
}
acts.spsign = v => { const d = SP.sign(S0(), +v); if (!d) return; Snd.play('good'); UI.buzz(16); redraw(spons); UI.confetti(['#ffffff', '#ffc72c', '#8d8d8d']); };
acts.spons = v => spons(v);
acts.money = v => money(v); acts.fans = v => fans(v);
return { money, fans };
};
