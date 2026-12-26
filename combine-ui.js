/* The combine screens: height, the jump, the floor drills, then the whole sheet. Numbers come from combine.js. */
window.combineUI = function (UI) {
'use strict';
const { $, app, esc, acts, wait, show, fig, ord, last, countUp, confetti } = UI, S = () => UI.S();
const ORANGE = '--fa:#f47b2a;--fc:#141414', PURPLE = '--fa:#1d1160;--fc:#ffffff', GREEN = '--fa:#0f6b43;--fc:#ffffff', INK = '--fa:#141414;--fc:#ffffff';
const NAME = Object.fromEntries(CB.LIST.map(x => [x[0], x[1]])), rk = k => { const o = S().cb, n = o.rank[k]; return `${ord(n)} of ${o.of}`; };
const roomy = matchMedia('(min-width:900px) and (min-height:520px)');
const top = (t, step) => `<div class="top cbt"><h2 class="wide">${t}</h2>${step < 3 ? '<button class="chip dk" data-a="cbskip">Skip</button>' : ''}</div>`;
const stat = (k, id) => { const [a, b] = CB.show(k, S().cb.r[k]); return `<div class="cbs" id="${id || 'c-' + k}"><span>${NAME[k]}</span><b class="cond num">${a}</b><em>${b}, ${rk(k)}</em></div>`; };
const foot = (t, a, v) => `<div class="foot"><button class="btn light" id="nx" data-a="${a}" ${v !== undefined ? `data-v="${v}"` : ''}>${t}</button></div>`;
const hide = () => app.querySelectorAll('.cbs').forEach(x => x.classList.add('off')), pop = id => { const e = $('#' + id); if (e) { e.classList.remove('off'); Snd.play('pick'); } };

/* 1: the height nobody knew */
async function tape() {
  const s = S(), r = s.cb.r, H = roomy.matches ? Math.min(620, innerHeight * .56) : innerHeight < 620 ? 236 : innerHeight < 760 ? 280 : 320, px = H / 98, small = .7;
  const me = show(`${top('The combine', 0)}<p class="cbp" id="sy">Shoes off. Stand against the wall.</p>
  <div class="cbh off" id="hh"><b class="cond num">${E.htStr(r.ht)}</b><em>${E.cm(r.ht)} cm, ${rk('ht')}</em></div>
  <div class="cbw"><div class="ruler" style="height:${H}px">${[60, 66, 72, 78, 84, 90].map(i => `<span style="bottom:${i * px}px"><em>${E.htStr(i)}</em></span>`).join('')}<div class="mark" id="mk"></div>${fig(s.parts, { no: s.no, style: `height:${78 * 1.056 * px}px;transform:scale(${small})` })}</div>
  <div class="cbc">${stat('wing')}${stat('reach')}</div></div>${foot('On to the jump', 'cbstep', 1)}`, 'wrap cb', ORANGE); UI.tips.at('combine', '.cbt');
  hide(); $('#nx').style.visibility = 'hidden'; await wait(1100); if (UI.run() !== me) return;
  const f = $('.cb .fig'), m = $('#mk'); f.style.transform = `scale(${(r.ht / 78).toFixed(3)})`; Snd.play('whoosh'); m.style.cssText = `bottom:${r.ht * px}px;opacity:1`;
  await wait(1500); if (UI.run() !== me) return; $('#hh').classList.remove('off'); Snd.play('slam'); UI.buzz(20);
  const p = E.POSN[UI.build().pos].toLowerCase(); $('#sy').textContent = `${UI.poss(last(s.parts.ht.n))} height makes you a ${p}.`; if (r.ht >= 84) confetti(['#141414', '#ffffff', '#ffc72c']);
  await wait(800); if (UI.run() !== me) return; pop('c-wing'); await wait(500); if (UI.run() !== me) return; pop('c-reach'); await wait(350); if (UI.run() !== me) return; $('#nx').style.visibility = '';
}
/* 2: how close he gets to the top of the backboard. The rim is at ten feet and everything is drawn to the same scale */
async function jump() {
  const s = S(), r = s.cb.r, H = roomy.matches ? Math.min(680, innerHeight * .62) : innerHeight < 620 ? 268 : innerHeight < 760 ? 370 : 520, px = H / 162, th = r.reach + r.mv, over = th - CB.RIM, n = v => v % 1 ? v.toFixed(1) : v;
  const me = show(`${top('Now jump', 1)}<p class="cbp" id="sy">The rim is ten feet up. How far past it can you reach?</p>
  <div class="cbw"><div class="hoop" style="height:${H}px"><div class="brd" style="bottom:${(CB.RIM + 6) * px}px;height:${24 * px}px"></div><div class="rim" style="bottom:${CB.RIM * px}px"></div><div class="mark" id="mk"></div><div class="jp" id="jp">${fig(s.parts, { no: s.no, style: `height:${r.ht * 1.056 * px}px` })}</div></div>
  <div class="cbc">${stat('sv')}${stat('mv')}<div class="cbs" id="c-top"><span>Highest touch</span><b class="cond num">${E.htStr(Math.round(th))}</b><em>${over >= 0 ? `${n(over)}" over the rim` : `${n(-over)}" under the rim`}</em></div></div></div>${foot('On to the floor drills', 'cbstep', 2)}`, 'wrap cb', PURPLE); UI.tips.at('combine', '.cbt');
  hide(); $('#nx').style.visibility = 'hidden'; const j = $('#jp'), hop = (inch, ms) => { if (UI.calm) return; j.animate([{ transform: 'scale(1,1)' }, { transform: 'scale(1.06,.88)', offset: .22, easing: 'cubic-bezier(.1,.7,.3,1)' }, { transform: `translateY(${-inch * px}px) scale(.97,1.05)`, offset: .56, easing: 'cubic-bezier(.7,0,.9,.4)' }, { transform: 'scale(1.05,.92)', offset: .88 }, { transform: 'none' }], { duration: ms }); };
  await wait(1200); if (UI.run() !== me) return; hop(r.sv, 1050); await wait(560); if (UI.run() !== me) return; pop('c-sv');
  await wait(1100); if (UI.run() !== me) return; hop(r.mv, 1300); await wait(700); if (UI.run() !== me) return; $('#mk').style.cssText = `bottom:${th * px}px;opacity:1;transition:none`; pop('c-mv'); UI.buzz(20); Snd.play(over >= 12 ? 'swish' : 'bounce', 1);
  $('#sy').textContent = over >= 24 ? 'That is the top of the square. Somebody drops a clipboard.' : over >= 12 ? 'Easy dunk. Two hands if he wants.' : over >= 4 ? 'He gets there. One hand, no problem.' : over >= 0 ? 'Fingertips. It counts.' : 'He will be doing layups.';
  await wait(700); if (UI.run() !== me) return; pop('c-top'); await wait(350); if (UI.run() !== me) return; $('#nx').style.visibility = '';
}
/* 3: two stopwatches and twenty-five balls */
async function floor() {
  const s = S(), r = s.cb.r, id = s.n + s.seed, order = Array.from({ length: 25 }, (_, i) => i).map(i => [i, (Math.imul(E.hash(id + 'b' + i) ^ 0x5bd1e995, 0x9E3779B1) >>> 0) ^ i * 7919]).map(([i, h]) => [i, Math.imul(h ^ h >>> 15, 0x85ebca6b) >>> 0]).sort((a, b) => a[1] - b[1]).map(x => x[0]), hit = new Set(order.slice(0, r.shot));
  const clock = k => `<div class="clk"><span>${NAME[k]}</span><b class="cond num" id="k-${k}">0.00</b><em class="off" id="e-${k}">${rk(k)}</em></div>`;
  const me = show(`${top('Feet and a jumper', 2)}<p class="cbp" id="sy">Fastest around the cones, then end to end.</p><div class="clks">${clock('lane')}${clock('run')}</div>
  <div class="spots"><div class="sph"><span>${NAME.shot}</span><b class="cond num"><i id="mk2">0</i></b><em class="off" id="e-shot">of 25, ${rk('shot')}</em></div><div class="balls">${Array.from({ length: 25 }, (_, i) => `<i data-i="${i}"></i>`).join('')}</div></div>${foot('See your sheet', 'cbstep', 3)}`, 'wrap cb', GREEN); UI.tips.at('combine', '.cbt');
  $('#nx').style.visibility = 'hidden'; const run1 = async (k, ms) => { countUp($('#k-' + k), r[k], ms, x => x.toFixed(2)); await wait(ms + 60); if (UI.run() !== me) return false; const e = $('#e-' + k); e.classList.remove('off'); Snd.play('pick'); return true; };
  await wait(800); if (UI.run() !== me) return; if (!await run1('lane', 1100)) return; if (!await run1('run', 700)) return;
  $('#sy').textContent = 'Five spots, five balls each.'; let n = 0; const B = app.querySelectorAll('.balls i');
  for (let i = 0; i < 25; i++) { await wait(i % 5 ? 85 : 260); if (UI.run() !== me) return; const ok = hit.has(i); B[i].className = ok ? 'in' : 'no'; if (ok) { $('#mk2').textContent = ++n; Snd.play('tick'); } }
  $('#e-shot').classList.remove('off'); Snd.play(r.shot >= 16 ? 'swish' : 'pick'); $('#sy').textContent = r.shot >= 20 ? 'Nobody rebounded. There was nothing to rebound.' : r.shot >= 15 ? 'A real jumper.' : r.shot >= 10 ? 'Some went in. Some went places.' : 'The rim is asking for a break.'; $('#nx').style.visibility = '';
}
/* 4: everything on one sheet, and what it did to your night */
async function sheet() {
  const s = S(), o = s.cb, up = o.was - o.now, pk = n => n > 60 ? 'Undrafted' : ord(n);
  const me = show(`${top(esc(s.n), 3)}<p class="cbp">${esc(o.say)}</p>
  <div class="proj"><div><span>Projected pick</span><b class="cond num">${pk(o.was)}</b></div><svg viewBox="0 0 40 24" width="34"><path d="M2 12h32M26 4l9 8-9 8" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg><div><span>Now</span><b class="cond num ${up > 0 ? 'g' : up < 0 ? 'r' : ''}" id="pj">${pk(o.was)}</b></div></div>
  <div class="scroll cbl">${CB.LIST.map(([k, n], i) => { const [a, b] = CB.show(k, o.r[k]); return `<div style="animation-delay:${i * 60}ms"><b>${n}</b><strong class="cond num">${a}</strong><em>${k === 'shot' ? 'of 25' : k === 'lane' || k === 'run' ? 'sec' : b}</em><u><i style="left:${((o.of - o.rank[k]) / (o.of - 1) * 100).toFixed(1)}%"></i></u><span class="num">${ord(o.rank[k])}</span></div>`; }).join('')}<p>Further right is better in your class of 61.</p></div>
  <div class="cbo"><b class="cond">??</b><span>Your overall stays sealed until draft night.</span></div>${foot('Enter the draft', 'todraft')}`, 'wrap cb', INK); UI.tips.at('combine', '.cbt', 1);
  await wait(1100); if (UI.run() !== me) return; const p = $('#pj'); p.textContent = pk(o.now); if (up) { Snd.play(up > 0 ? 'good' : 'bad'); if (!UI.calm) p.animate([{ transform: `translateY(${up > 0 ? 26 : -26}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 380, easing: 'cubic-bezier(.2,1.5,.4,1)' }); }
}
const STEPS = [tape, jump, floor, sheet], go = n => { S().cb.step = n; UI.save(); STEPS[n](); };
acts.cbstep = v => go(+v); acts.cbskip = () => go(3);
return { show: () => STEPS[S().cb.step || 0]() };
};
