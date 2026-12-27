/* Settings: what the player picked, and the sheet where he picks it. Loaded before the sound, because the sound asks here first. */
(function () {
'use strict';
const KEY = 'bd-set', START = { voice: true, music: true, fx: true, text: 'normal', season: 'normal', auto: true, buzz: true, motion: true };
let P = { ...START }; try { P = { ...START, ...(JSON.parse(localStorage.getItem(KEY)) || {}) }; } catch (e) {}
const less = matchMedia('(prefers-reduced-motion: reduce)');
window.Prefs = {
  get: k => P[k], set(k, v) { P[k] = v; try { localStorage.setItem(KEY, JSON.stringify(P)); } catch (e) {} this.look(); },
  get calm() { return less.matches || !P.motion; }, look() { document.documentElement.classList.toggle('calm', !P.motion); },
  buzz(p) { if (P.buzz && navigator.vibrate) try { navigator.vibrate(p); } catch (e) {} }
};
Prefs.look();
window.settings = function (UI) {
  const { $, app, acts, store } = UI; let sure = 0;
  const flip = (k, n, d, on = P[k], off) => `<button class="set ${off ? 'dim' : ''}" role="switch" aria-checked="${!!on}" data-a="flip" data-v="${k}"><span><b>${n}</b>${d ? `<em>${d}</em>` : ''}</span><i></i></button>`;
  const pickOne = (k, n, L) => `<div class="set seq"><b>${n}</b><div>${L.map(([v, t]) => `<button class="tx" data-a="choose" data-v="${k}:${v}" aria-pressed="${P[k] === v}">${t}</button>`).join('')}</div></div>`;
  const rows = () => { const m = !Snd.on; return `<h3>Sound</h3>${flip('all', 'All sound', '', Snd.on)}${flip('voice', 'Caller voices', 'Off means you read the calls instead', P.voice, m)}${flip('music', 'Recap music', '', P.music, m)}${flip('fx', 'Sound effects', 'Ringtone, crowd, spins and taps', P.fx, m)}
  <h3>Pace</h3>${pickOne('text', 'Call text', [['normal', 'Normal'], ['fast', 'Fast'], ['now', 'Instant']])}${pickOne('season', 'Season', [['normal', 'Normal'], ['fast', 'Fast']])}${flip('auto', 'Recap plays by itself', 'Off means you go at your own pace')}
  <h3>Other</h3>${flip('tips', 'Info panels', 'Short explanations the first time you reach something', !!UI.tips && UI.tips.on)}${flip('motion', 'Animations', less.matches ? 'Your device is set to reduce motion, so they stay off' : 'Confetti, spins and bouncing')}${navigator.vibrate ? flip('buzz', 'Vibration', '') : ''}
  <button class="btn wipe ${sure ? 'yes' : ''}" data-a="wipe">${sure ? 'Press again to erase everything' : 'Erase my progress'}</button><p class="wn">${sure ? 'Seasons, player types, goals and your current run. There is no way back.' : 'Your settings are saved on this device.'}</p>`; };
  const paint = () => { const l = $('#st'); if (l) l.innerHTML = rows(); };
  acts.settings = () => {
    if ($('#sh')) return; sure = 0; const d = document.createElement('div'); d.id = 'sh';
    d.innerHTML = `<div class="scrim" data-a="close"></div><div class="sheet sets" role="dialog" aria-label="Settings"><div class="sth"><h2 class="wide">Settings</h2><button class="x" data-a="close" aria-label="Close"><svg width="16" height="16" stroke="#141414" stroke-width="2.6" stroke-linecap="round"><path d="M2 2L14 14M14 2L2 14"/></svg></button></div><div id="st"></div></div>`; app.firstElementChild.append(d); paint();
  };
  acts.flip = k => {
    sure = 0; if (k === 'tips') UI.tips.flip(); else if (k === 'all') Snd.toggle(); else if (!Snd.on && ['voice', 'music', 'fx'].includes(k)) { Prefs.set(k, true); Snd.toggle(); } else Prefs.set(k, !P[k]);
    if (k === 'voice' && !P.voice) Snd.hush(); if (k === 'music') Snd.music(P.music && !!$('.scr.wrap .slide')); if (k === 'buzz') Prefs.buzz(20);
    app.querySelectorAll('.snd[data-a=sound]').forEach(b => b.setAttribute('aria-pressed', Snd.on)); Snd.play('tap'); paint();
  };
  acts.choose = v => { sure = 0; const [k, x] = v.split(':'); Prefs.set(k, x); Snd.play('tap'); paint(); };
  acts.wipe = () => { if (!sure) { sure = 1; paint(); const w = $('.wipe'); if (w) w.scrollIntoView({ block: 'nearest' }); return; } sure = 0; try { Object.keys(localStorage).filter(k => /[?&]new\b/.test(location.search) ? k.startsWith('new-') : k.startsWith('spareparts-') || k === 'bd-careers').forEach(k => localStorage.removeItem(k)); } catch (e) {} UI.forget(); };
  return { button: `<button class="snd gear" data-a="settings" aria-label="Settings"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M4 7h7M17 7h3M4 17h3M13 17h7"/><circle cx="14" cy="7" r="2.700"/><circle cx="10" cy="17" r="2.700"/></svg></button>` };
};
})();
