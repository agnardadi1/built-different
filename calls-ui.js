/* The phone: ringing, talking, choosing, and the texts in between. Shares the helpers in game.js through UI. */
window.phone = function (UI) {
'use strict';
const { $, app, esc, acts, wait, show, col, on, store, nick } = UI;
const HAIRS = [1, 3, 5, 6, 8, 9, 4, 10], pickBy = (a, h) => a[h % a.length];
/* the same name always gets the same face */
function lookFor(p) {
  const base = ARCS.PEOPLE[p.key].look, L = { ...Body.START, band: 0, ear: 0, tat: 0, ...base }, h = E.hash(p.name);
  if (p.key === 'mom') L.skin = UI.look().skin;
  if (p.key === 'mate') Object.assign(L, { skin: pickBy(Body.SKINS, h), hair: pickBy(HAIRS, h >>> 3), hc: pickBy(['#17120f', '#3a2416', '#17120f', '#6b3f22'], h >>> 6), beard: (h >>> 8) % 7, ear: (h >>> 5) % 3, eyes: '#5a3216' });
  if (p.key === 'coach') Object.assign(L, { skin: pickBy(Body.SKINS.slice(0, 5), h), hair: pickBy([0, 11, 1], h >>> 2), beard: pickBy([4, 0, 2, 3], h >>> 4) });
  if (p.key === 'gm') Object.assign(L, { skin: pickBy(Body.SKINS, h >>> 1), hair: pickBy([1, 11, 0], h >>> 3) });
  if (p.key === 'rival') Object.assign(L, { skin: pickBy(Body.SKINS, h), hair: pickBy([7, 4, 2, 8], h >>> 2) });
  return L;
}
const kitFor = p => { const c = ARCS.PEOPLE[p.key]; return ['coach', 'mate', 'rival'].includes(p.key) ? col(p.t) : { a: c.bg, b: '#141414' }; };
const bgFor = p => ['coach', 'mate', 'rival'].includes(p.key) ? col(p.t).a : ARCS.PEOPLE[p.key].bg;
const face = (cv, p, o = {}) => Body.head(cv, { ...lookFor(p), ...(o.face != null ? { face: o.face } : {}), talk: o.talk ? 1 : 0 }, kitFor(p), '', o.size);
const bond = p => { if (p.key !== 'coach') return ''; const t = UI.S().se.trust; return t >= 2 ? 'trusts you' : t <= -2 ? 'losing patience' : 'still deciding on you'; };
let talkNow = null, path = '', base = 0;

function ringing() {
  const S = UI.S(), c = S.call, p = c.who, bg = bgFor(p), forced = c.id === 'dealt' || c.forced;
  const me = show(`${UI.sound()}${UI.gear()}<div class="cst"><div class="cface"><i></i><i></i><canvas id="fa"></canvas><canvas id="fb"></canvas></div><div class="cn"><h2 class="wide">${esc(p.name)}</h2><p>${esc(p.role)}${bond(p) ? `, ${bond(p)}` : ''}</p></div></div>
  <div class="ctalk" id="tk"></div>
  <div class="foot cring">${forced ? '' : `<button class="rnd no" data-a="ignore" aria-label="Let it ring"><svg viewBox="0 0 24 24"><g transform="rotate(135 12 12)"><path d="M7 3l3 4-2 3c1 3 3 5 6 6l3-2 4 3c0 2-2 4-4 4C10 20 4 13 3 7c0-2 2-4 4-4z"/></g></svg><span>Ignore</span></button>`}<button class="rnd yes" data-a="pickup" aria-label="Answer"><svg viewBox="0 0 24 24"><path d="M7 3l3 4-2 3c1 3 3 5 6 6l3-2 4 3c0 2-2 4-4 4C10 20 4 13 3 7c0-2 2-4 4-4z"/></svg><span>Answer</span></button></div>`, 'pc ringing', `--fa:${bg};--fc:${on(bg)}`);
  base = lookFor(p).face; face($('#fa'), p, { size: 460 }); face($('#fb'), p, { size: 460, talk: 1 });
  Snd.soon(p.key, c.lines); Snd.ring(); Prefs.buzz([120, 80, 120]);
  (async () => { while (UI.run() === me) await wait(400); Snd.stopRing(); })();
}
const mouth = o => { const b = $('#fb'); if (b) b.style.opacity = o ? 1 : 0; };
async function speak(all, big) {
  const [text, note] = String(all).split('|'); // what they say, and the small print under it
  if (!text.trim()) return UI.run();
  const me = UI.run(), p = UI.S().call ? UI.S().call.who : cur, el = document.createElement('p'); el.className = 'say2' + (big ? ' big' : ''); $('#tk').append(el); $('#tk').scrollTop = 1e5;
  const live = () => UI.run() === me && el.isConnected; talkNow = Snd.talk(el, text, p.key, ARCS.PEOPLE[p.key].pitch, mouth, live); if (UI.calm) talkNow.show(); await talkNow.done; talkNow = null; if (note && live()) { const s = document.createElement('p'); s.className = 'note2'; s.textContent = note; el.after(s); $('#tk').scrollTop = 1e5; } return live();
}
let cur = null;
const options = L => { const op = $('#op'); op.innerHTML = L.map((o, i) => `<button class="opt2" data-a="say" data-v="${o[0]}" style="animation-delay:${i * .08}s"><b>${esc(o[1])}</b><span>${esc(o[2])}</span></button>`).join(''); };
acts.pickup = async () => {
  const S = UI.S(), c = S.call; if (!c || $('.pc.live')) return; cur = c.who; path = ''; Snd.stopRing(); Snd.play('pick');
  const sc = $('.pc'); sc.classList.remove('ringing', 'in'); sc.classList.add('live'); $('.cring').outerHTML = '<div class="foot copt" id="op"></div>';
  await wait(380); for (const l of c.lines) { if (!await speak(l)) return; await wait(260); } if ($('#op')) options(c.opts);
};
/* tap anywhere to finish the sentence */
app.addEventListener('pointerdown', e => { if (talkNow && !e.target.closest('button,#sh')) talkNow.skip(); });
function mood(good) { const p = cur, b = ARCS.PEOPLE[p.key].look.face; const f = good ? (b === 1 || b === 4 ? 0 : 2) : p.key === 'mom' ? 0 : 1; face($('#fa'), p, { size: 460, face: f }); face($('#fb'), p, { size: 460, face: f, talk: 1 }); if (!UI.calm) $('.cface').animate(good ? [{ transform: 'translateY(0)' }, { transform: 'translateY(-14px)' }, { transform: 'translateY(0)' }] : [{ transform: 'translateX(0)' }, { transform: 'translateX(-9px)' }, { transform: 'translateX(8px)' }, { transform: 'translateX(0)' }], { duration: 380, easing: 'ease-out' }); }
acts.say = async v => {
  const S = UI.S(), c = S.call; if (!c || talkNow) return; Snd.hush(); Snd.play('tap'); const btn = app.querySelector(`[data-a=say][data-v="${v}"] b`).textContent; $('#op').innerHTML = '';
  if (v === 'back') { $('#tk').innerHTML = ''; path = ''; if (await speak(c.lines[c.lines.length - 1])) options(c.opts); return; }
  $('#tk').innerHTML = `<p class="you">${esc(btn)}</p>`; await wait(420);
  const r = E.reply(S.T, S.se, c, v); if (r) { if (!path) path = btn; if (await speak(r.say)) options(r.opts); return; }
  const a = E.answer(S.T, S.se, c, v); if (a.x && S.car) a.t += '|' + C.act(S, a.x); finish(c, /sure$/.test(v) ? path : btn, a); mood(a.good); Snd.play(a.good ? 'good' : 'bad'); if (await speak(a.t, true)) ending(a);
};
function finish(c, answer, a) { const S = UI.S(); (S.calls = S.calls || []).push({ id: c.id, who: c.who, t: c.title, a: answer, r: a.t.replace('|', ' ').trim(), good: a.good, missed: a.missed }); S.call = null; if (c.slot !== 9) S.slot++; else if (!S.car.ended) S.car.step = S.car.mv ? 'move' : 'hub'; UI.save(); }
function ending(a) {
  $('#tk').insertAdjacentHTML('beforeend', `<div class="fx2">${(a.p ? [[2, 'They will hold you to that']] : []).concat(a.fx || []).map(([up, t], i) => `<span class="${up === 2 ? 'pr2' : up ? 'up' : 'dn'}" style="animation-delay:${i * .12}s">${up === 2 ? '' : up ? '▲ ' : '▼ '}${esc(t)}</span>`).join('')}</div>`); $('#tk').scrollTop = 1e5;
  $('#op').innerHTML = `<button class="btn light" data-a="hangup">Hang up</button>`;
}
acts.hangup = () => { Snd.hush(); Snd.play('hang'); if (UI.S().phase === 'summer') UI.hung(); else acts.season(); };
acts.ignore = async () => {
  const S = UI.S(), c = S.call; if (!c) return; cur = c.who; Snd.stopRing(); Snd.play('hang'); const a = E.miss(S.T, S.se, c); finish(c, 'Let it ring', a);
  const sc = $('.pc'); sc.classList.remove('ringing', 'in'); sc.classList.add('live', 'vm'); $('.cring').outerHTML = '<div class="foot copt" id="op"></div>'; $('#tk').innerHTML = '<p class="you">Voicemail</p>'; await wait(700); if (await speak(a.t, true)) ending(a);
};

/* ---- a text drops in while the season runs ---- */
let gone = 0;
function text(x) {
  const old = $('.txt'); if (old) old.remove(); const d = document.createElement('button'); d.className = 'txt'; d.dataset.a = 'dismiss'; const bg = bgFor(x.who);
  d.innerHTML = `<span class="ta" style="background:${bg}"><canvas></canvas></span><span class="tb"><b>${esc(x.who.name)}</b>${esc(x.s)}</span>`; app.firstElementChild.append(d); face(d.querySelector('canvas'), x.who); Snd.play('ping'); clearTimeout(gone); gone = setTimeout(() => leave(d), 2600 + x.s.length * 38);
}
const leave = d => { if (!d.isConnected) return; d.classList.add('bye'); setTimeout(() => d.remove(), 300); };
acts.dismiss = (_, b) => leave(b);
return { quiet() { Snd.hush(); Snd.stopRing(); talkNow = null; }, ringing, text, face, bgFor, lookFor };
};
