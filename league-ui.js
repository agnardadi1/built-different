/* Pages to look things up: all thirty teams, your stats year by year, your playoffs. The rules are in league.js. */
window.leagueUI = function (UI) {
'use strict';
const { $, app, esc, acts, show, fld, col, on, nick, city, ord, f1, pl, yr } = UI, S0 = () => UI.S();
let root = 'summer', tab = 'reg', from = '', conf = '';
const big = n => Math.round(n).toLocaleString('en-US'), DARK = '--fa:#141414;--fc:#ffffff', y2 = y => `’${String(y).slice(2)}`;
const badge = t => { const c = col(t); return `<i class="lbg cond" style="background:${c.a};color:${on(c.a)};border-color:${c.b}">${t}</i>`; };
const playing = S => S.se && S.phase !== 'summer' && Object.values(S.T).some(t => t.w + t.l);
const sheet = html => { const o = $('#sh'); if (o) o.remove(); const w = document.createElement('div'); w.id = 'sh'; w.innerHTML = `<div class="scrim" data-a="close"></div><div class="sheet" role="dialog">${html}</div>`; app.firstElementChild.append(w); UI.shown(); };
const foot = (a, v = '') => `<div class="foot"><button class="btn" data-a="${a}" data-v="${v}">Back</button></div>`;
/* where to go back to. A page can be opened from the summer, a paused season, the days before it, or the playoffs */
const leave = () => { Snd.hush(); if (root === 'playoffs') return UI.go('playoffs'); if (root === 'plan') return UI.go('plan'); if (root.startsWith('mt:')) return UI.front.team(root.slice(3)); UI.front.leave(root); };
acts.lgback = leave;

/* ---------- all thirty ---------- */
acts.league = v => { if (v) root = v; league(); };
acts.lgconf = v => { conf = v; Snd.play('tap'); league(true); };
function league(quiet) {
  const S = S0(), my = LG.mine(S), live = playing(S), R = E.ranked(S.T), c = conf || 'All', L = (c === 'All' ? live ? Object.values(S.T).slice().sort((a, b) => b.w - a.w || a.l - b.l) : R : live ? E.standings(S.T, c) : R.filter(t => t.conf === c));
  show(`<div class="field" style="padding-bottom:16px"><h2 class="wide" style="font-size:clamp(28px,8.6vw,38px)">All 30 teams</h2><p style="font-weight:650;font-size:16px;margin-top:6px">${live ? 'By record so far.' : 'By how good the roster looks.'} Tap a team to see everybody on it.</p><div class="seg three">${['All', 'East', 'West'].map(k => `<button data-a="lgconf" data-v="${k}" aria-pressed="${c === k}">${k === 'All' ? 'Everybody' : k}</button>`).join('')}</div></div>
  <div class="scroll lgl">${L.map((t, i) => { const b = t.r.filter(x => !x.me).sort((x, y) => y.ovr - x.ovr)[0], me = t === my, p = me ? E.meOf(S.T) : b, top = me && p.ovr >= b.ovr ? 'You' : esc(b.n); return `<button class="lgr ${me ? 'me' : ''}" data-a="lgteam" data-v="${t.t}"><b class="num">${i + 1}</b>${badge(t.t)}<span><strong>${esc(t.n)}</strong><em>${top}, ${E.oz(top === 'You' ? p.ovr : b.ovr)}</em></span><u class="num">${live ? `${t.w}–${t.l}` : ''}</u></button>`; }).join('')}</div>${foot('lgback')}`, '', fld(my.t)); UI.tips.at('teams', '', 1); if (quiet) app.firstElementChild.classList.remove('in'); else { const e = $('.lgr.me'), s = $('.lgl'); if (e && s && e.offsetTop > s.clientHeight) s.scrollTop = e.offsetTop - s.clientHeight / 2; }
}
const lineOf = x => { const s = x.s36.map(v => v * x.m / 36); return x.m < 4 ? 'Hardly plays' : `${f1(s[0])} pts, ${f1(s[1])} reb, ${f1(s[2])} ast`; };
const rows = (S, t) => { const c = S.car, y = c ? C.year(S) : 2027, se = S.se, a = se && se.gp && S.phase !== 'summer' ? E.avg(se) : null; return `<div class="ros">${t.r.slice().sort((a, b) => b.m - a.m || b.ovr - a.ovr).map(x => `<div class="${x.me ? 'me' : ''}"><b class="cond num">${E.oz(x.ovr)}</b><span><strong>${esc(x.n)}</strong><em>${x.pos}, ${x.me ? C.age(S) : E.ageOf(x, y)}. ${x.me && a ? `${f1(a[0])} pts, ${f1(a[1])} reb, ${f1(a[2])} ast` : x.me ? `${Math.round(x.m)} minutes` : lineOf(x)}</em></span><i class="num">${Math.round(x.m)} min</i></div>`).join('')}</div>`; };
acts.lgteam = v => {
  const S = S0(), t = S.T[v], my = LG.mine(S); if (!t) return; if (t === my) { if (root.startsWith('mt:')) return leave(); return UI.front.team('lg'); } const live = playing(S), rk = E.ranked(S.T).indexOf(t) + 1;
  show(`<div class="field" style="padding-bottom:18px"><div style="font-weight:700">${esc(city(t.n))}</div><div class="cond" style="font-size:min(60px,16vw);margin:8px 0 10px">${esc(nick(t.n))}</div><p style="font-weight:650;font-size:16px">${live ? `${t.w}–${t.l}, ${ord(E.seedOf(S.T, t.t))} in the ${t.conf}. ` : ''}The ${ord(rk)} best roster of 30.</p></div><div class="scroll tmp"><h3>The roster</h3>${rows(S, t)}</div>${foot('league')}`, '', fld(t.t)); UI.tips.at('teams', '');
};

/* ---------- who came and who went ---------- */
const mv = (S, x) => { const T = S.T, nk = t => esc(nick(T[t].n)); return x.me ? `<div class="mvr"><i class="u">▲</i><span><b>You</b> joined the ${nk(x.t)}</span></div>` : `<div class="mvr"><i class="${x.in ? 'u' : 'd'}">${x.in ? '▲' : '▼'}</i><span><b>${esc(x.n)}</b>, ${E.oz(x.v)}. ${x.in ? x.o ? `From the ${nk(x.o)}` : x.k === 'draft' ? 'A rookie, from the draft' : 'Signed for the end of the bench' : x.o ? `To the ${nk(x.o)}` : x.k === 'quit' ? 'Retired' : 'Let go'}</span></div>`; };
const moves = (S, y, d) => (S.moves || []).filter(x => (y === undefined || x.y === y) && (d === undefined || (d ? x.d > 0 : !x.d)));
function movesBox(S) { const L = S.moves || []; if (!L.length) return ''; let at = ''; return `<h3>Who came and who went</h3><div class="mvs">${L.slice(0, 24).map(x => { const k = `${x.d ? `Season ${x.y}, game ${x.d}` : `Before season ${x.y}`}`, h = k !== at ? `<p>${k}</p>` : ''; at = k; return h + mv(S, x); }).join('')}</div>`; }
/* in the summer: the short version */
function summerBox(S) { const L = moves(S, S.car.year, 0).filter(x => !x.me); if (!L.length) return ''; const i = L.filter(x => x.in), o = L.filter(x => !x.in); return `<h3>Your team this summer</h3><div class="mvs">${i.slice(0, 3).concat(o.slice(0, 3)).map(x => mv(S, x)).join('')}</div>${L.length > Math.min(3, i.length) + Math.min(3, o.length) ? `<p class="mute hl">${L.length} changes in all. The rest is on your team page.</p>` : ''}`; }

/* ---------- your stats, year by year ---------- */
acts.stats = v => { if (v) root = v; stats(); };
acts.stab = v => { tab = v; Snd.play('tap'); stats(true); };
const RD = ['the first round', 'the second round', 'the conference finals', 'the Finals'], poOut = h => h.champ ? 'Won it all' : h.live ? 'Still going' : h.inPo || h.po ? `Out in ${RD[h.rounds || 0]}` : 'No playoffs';
function stats(quiet) {
  const S = S0(), L = LG.seasons(S), my = LG.mine(S), po = tab === 'po', P = L.filter(h => h.po && h.po.gp), T = po ? P : L, tot = [0, 0, 0, 0, 0], v = h => po ? h.po.t.map(x => x / h.po.gp) : h.a; let gp = 0, mn = 0; T.forEach(h => { const g = po ? h.po.gp : h.gp; gp += g; mn += po ? 0 : h.m * h.gp; (po ? h.po.t : h.tot).forEach((x, i) => tot[i] += x); });
  const best = i => T.length > 1 ? Math.max(...T.filter(h => (po ? h.po.gp >= 4 : h.gp >= 20)).map(h => v(h)[i])) : 99;
  const B = [0, 1, 2, 3, 4].map(best), row = h => `<button class="str ${h.live ? 'live' : ''}" data-a="strow" data-v="${h.y}"><span><b>${y2(h.y)}</b>${badge(h.t)}</span><em>${po ? h.po.gp : h.gp}</em><em class="mn">${po ? h.po.m || '' : h.m}</em>${v(h).map((x, i) => `<em class="${x >= B[i] - .001 ? 'bst' : ''}">${f1(x)}</em>`).join('')}</button>`;
  show(`<div class="field" style="padding-bottom:16px"><h2 class="wide" style="font-size:clamp(28px,8.6vw,38px)">Your stats</h2><p style="font-weight:650;font-size:16px;margin-top:6px">${S.car ? `${pl(L.length, 'season')}, ${big(L.reduce((s, h) => s + h.tot[0], 0))} points.` : 'Your season so far.'}${T.length > 1 ? ' Bold is your best.' : ''}</p><div class="seg">${[['reg', 'Regular season'], ['po', 'Playoffs']].map(([k, n]) => `<button data-a="stab" data-v="${k}" aria-pressed="${tab === k}">${n}</button>`).join('')}</div></div>
  <div class="scroll stt">${T.length ? `<div class="str hd"><span>Season</span><em>G</em><em class="mn">Min</em><em>Pts</em><em>Reb</em><em>Ast</em><em>Stl</em><em>Blk</em></div>${T.slice().reverse().map(row).join('')}<div class="str sum"><span>${T.length > 1 ? 'Career' : 'Total'}</span><em>${big(gp)}</em><em class="mn">${po ? '' : Math.round(mn / Math.max(1, gp))}</em>${tot.map(x => `<em>${f1(gp ? x / gp : 0)}</em>`).join('')}</div><p class="mute hl">Tap a season for more.</p>` : `<p class="mute hl" style="padding-top:24px">${po ? 'You have not played a playoff game yet.' : 'Nothing yet. Play a game first.'}</p>`}</div>${foot('lgback')}`, '', fld(my.t)); UI.tips.at('stats', '', 1); if (quiet) app.firstElementChild.classList.remove('in');
}
const five = a => `<div class="st3 v5" style="padding:0">${['points', 'rebounds', 'assists', 'steals', 'blocks'].map((l, i) => `<div><b class="cond">${f1(a[i])}</b><span>${l}</span></div>`).join('')}</div>`;
const series = (S, L) => L.map((s, i) => `<div class="srw"><b class="cond ${s.won ? 'u' : 'd'}">${s.w}–${s.l}</b>${badge(s.o)}<span><strong>${E.RN[i]}</strong><em>${s.gp ? `${f1(s.a[0])} pts, ${f1(s.a[1])} reb, ${f1(s.a[2])} ast` : 'You did not play'}</em></span></div>`).join('');
function detail(S, h) { const X = [[`${h.w}–${h.l}`, h.live ? 'Record so far' : `Record${h.seed ? `, ${ord(h.seed)} seed` : ''}`], [E.oz(h.ovr), 'Overall'], [h.hi, 'Best night, points'], [h.m, 'Minutes a night']]; if (h.sal) X.push([UI.K.money(h.sal), 'Salary']); return `<p class="sub">${esc(h.tn)}${S && S.car ? `, age ${C.age(S, h.n)}` : ''}. ${h.live ? '' : poOut(h) + '.'}</p>${five(h.a)}<div class="kv">${X.map(([a, b]) => `<div><b class="cond">${a}</b><span>${b}</span></div>`).join('')}</div>${h.add && h.add.length ? `<h3>Awards</h3><div class="aw">${h.add.map(x => `<b>${x}</b>`).join('')}</div>` : ''}${h.po && h.po.gp ? `<h3>Playoffs, ${pl(h.po.gp, 'game')}</h3>${five(h.po.t.map(x => x / h.po.gp))}${h.po.s ? `<div class="srs">${series(S, h.po.s)}</div>` : ''}` : ''}${h.ty ? `<p class="mute" style="margin-top:12px;font-weight:600">You were ${esc(h.ty)}.</p>` : ''}`; }
acts.strow = v => { const S = S0(), h = LG.seasons(S).find(x => x.y === +v); if (!h) return; Snd.play('tap'); sheet(`<h2 class="wide">${yr(h.y)}</h2>${detail(S, h)}<button class="btn" data-a="close">Close</button>`); };

/* ---------- the playoffs are over: what did you do in them ---------- */
function after() {
  const S = S0(), P = S.P, r = LG.run(S), t = LG.mine(S), champ = P.champ === t.t, lost = r && r.s[r.s.length - 1], a = r && r.gp ? r.t.map(x => x / r.gp) : null, b = E.avg(S.se);
  const dl = i => { const d = a[i] - b[i]; return Math.abs(d) < .05 ? '<i>same</i>' : `<i class="${d > 0 ? 'u' : 'd'}">${d > 0 ? '▲' : '▼'} ${f1(Math.abs(d))}</i>`; };
  show(`<div class="field" style="padding-bottom:20px"><div style="font-weight:700">Your playoffs</div><div class="cond" style="font-size:min(${champ ? 21 : 17}vw,${champ ? 92 : 78}px);margin:10px 0 8px">${champ ? 'Champions' : ['Out in round 1', 'Out in round 2', 'Conference finals', 'Lost the Finals'][r.s.length - 1]}</div><p style="font-weight:650;font-size:16px">${champ ? `Sixteen wins. ${r.gp} games.` : `${lost.w}–${lost.l} against the ${esc(nick(S.T[lost.o].n))}.`}</p></div>
  <div class="scroll poa">${a ? `<div class="avgs dl">${['points', 'rebounds', 'assists'].map((l, i) => `<div><b class="cond">${f1(a[i])}</b><span>${l}</span>${dl(i)}</div>`).join('')}<div class="sb2">${['steals', 'blocks'].map((l, i) => `<div><b class="cond">${f1(a[i + 3])}</b><span>${l}</span>${dl(i + 3)}</div>`).join('')}</div></div><p class="mute">${pl(r.gp, 'game')}, ${r.m} minutes a night. Best night: ${r.hi} points. The arrows compare with your regular season.</p>` : '<p class="mute" style="font-weight:650;font-size:17px">You could not play. You watched all of it in a suit.</p>'}<div class="srs">${series(S, r.s)}</div></div>
  <div class="foot"><button class="btn" data-a="towrap">See your season</button></div>`, '', fld(t.t)); UI.tips.at('playoffs', '');
}
acts.poafter = after;
/* the row of buttons to all of it */
const links = f => `<div class="lks">${[['stats', 'Your stats'], ['league', 'All 30 teams']].map(([a, n]) => `<button class="tx" data-a="${a}" data-v="${f}">${n}</button>`).join('')}</div>`;
return { links, movesBox, summerBox, rows, league, detail, badge, sheet, leave, five };
};
