/* All sound is made here in code: ringtone, texts, the little voices, and the beat under the recap.
   If voice/index.json lists a recording for a line, that plays instead of the little voice (see tools/voices.mjs). */
(function () {
'use strict';
let ac = null, out = null, on = true, pack = {}, beat = null, ringer = null;
try { on = localStorage.getItem('bd-sound') !== '0'; } catch (e) {}
function wake() {
  if (!ac) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ac = new C(); const lim = ac.createDynamicsCompressor(); out = ac.createGain(); out.gain.value = on ? .9 : 0; out.connect(lim); lim.connect(ac.destination); }
  if (ac.state !== 'running') ac.resume().catch(() => {}); return ac;
}
addEventListener('pointerdown', wake, { passive: true }); addEventListener('keydown', wake);
const ready = () => ac && ac.state === 'running' && on;
function tone(f, at, len, vol = .2, type = 'sine', slide, dest) {
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + len);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0008, t + len); o.connect(g); g.connect(dest || out); o.start(t); o.stop(t + len + .03);
}
let nb = null;
function noise(at, len, vol, freq, q = 1, type = 'bandpass', dest, to) {
  if (!nb) { nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime + at; s.buffer = nb; s.loop = true; f.type = type; f.frequency.setValueAtTime(freq, t); if (to) f.frequency.exponentialRampToValueAtTime(to, t + len); f.Q.value = q;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + len); s.connect(f); f.connect(g); g.connect(dest || out); s.start(t); s.stop(t + len);
}
const fx = {
  ping() { tone(880, 0, .16, .14); tone(1318, .09, .3, .14); },
  pick() { tone(523, 0, .1, .12, 'triangle'); tone(784, .08, .2, .12, 'triangle'); },
  hang() { tone(440, 0, .12, .12, 'triangle'); tone(294, .1, .22, .12, 'triangle'); },
  tap() { tone(340, 0, .05, .08, 'triangle', 260); },
  good() { [523, 659, 784].forEach((f, i) => tone(f, i * .08, .3, .1, 'triangle')); },
  bad() { tone(233, 0, .3, .12, 'triangle', 196); tone(185, .16, .4, .12, 'triangle', 147); },
  whoosh() { noise(0, .35, .12, 400, .8, 'bandpass', null, 2600); },
  slam() { tone(120, 0, .5, .5, 'sine', 38); noise(0, .3, .22, 900, .5, 'lowpass'); },
  bounce(v = 1) { tone(150 + Math.random() * 60, 0, .07, .09 * v, 'sine', 70); },
  paper() { for (let i = 0; i < 5; i++) noise(i * .11, .12, .1, 1800 + i * 260, .7); tone(100, .62, .3, .3, 'sine', 45); },
  crowd() { noise(0, 2.6, .12, 700, .4, 'bandpass', null, 1300); },
  shutter() { noise(0, .05, .2, 3200, 1); noise(.09, .06, .16, 2200, 1); }
};
const play = (k, a) => { if (ready()) fx[k](a); };
function ring() { stopRing(); const go = () => { if (ready()) for (const r of [0, .42]) [[659, 0], [784, .1], [988, .2], [784, .3]].forEach(([f, t]) => tone(f, r * 1.6 + t, .22, .11, 'triangle')); }; go(); ringer = setInterval(go, 2300); }
function stopRing() { clearInterval(ringer); ringer = null; }
const key = (who, s) => { let h = 5381, g = 52711; for (const ch of who + '|' + s) { h = (h * 33 ^ ch.charCodeAt(0)) >>> 0; g = (g * 31 + ch.charCodeAt(0)) >>> 0; } return h.toString(36) + g.toString(36).slice(0, 4); };
const speech = {};
function clip(who, s) { const k = key(who, s); if (!pack[k] || !on || !wake()) return null; return speech[k] = speech[k] || fetch(`voice/${k}.mp3`).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => new Promise((y, n) => ac.decodeAudioData(b, y, n))).catch(() => null); }
/* say a line: shows it word by word while the person talks. mouth(true/false) moves the face */
function talk(el, text, who, pitch, mouth, live) {
  const words = text.split(' '); el.innerHTML = ''; const sp = words.map((w, i) => { const x = document.createElement('span'); x.className = 'w'; x.textContent = w; el.append(x, i < words.length - 1 ? ' ' : ''); return x; });
  let skip = false, src = null, over; const done = new Promise(r => over = r);
  (async () => {
    const pre = clip(who, text), buf = pre ? await Promise.race([pre, new Promise(r => setTimeout(() => r(null), 2500))]) : null; const total = words.reduce((a, w) => a + w.length + 2.4 + (/[.,!?]$/.test(w) ? 5 : 0), 0);
    const step = buf ? buf.duration * 960 / total : 30; if (buf && live() && !skip) { src = ac.createBufferSource(); src.buffer = buf; src.connect(out); src.start(); }
    for (let i = 0; i < words.length; i++) {
      if (!live()) { if (src) try { src.stop(); } catch (e) {} return over(); } sp[i].classList.add('on');
      if (skip) continue; const beats = Math.max(1, Math.round(words[i].length / 3)), len = (words[i].length + 2.4) * step;
      for (let b = 0; b < beats && !skip && live(); b++) { mouth(true); if (!src && ready()) tone(205 * pitch * (.92 + Math.random() * .2) * (/[?]$/.test(words[i]) ? 1.25 : 1), 0, .06, .075, 'triangle', 190 * pitch); await new Promise(r => setTimeout(r, len / beats * .55)); mouth(false); await new Promise(r => setTimeout(r, len / beats * .45)); }
      if (!skip && /[.,!?]$/.test(words[i])) await new Promise(r => setTimeout(r, 5 * step));
    }
    mouth(false); over();
  })();
  return { done, skip() { skip = true; if (src) try { src.stop(); } catch (e) {} sp.forEach(x => x.classList.add('on')); } };
}
/* the recap beat: 92 bpm, four chords, drums that arrive after two bars */
function music(go) {
  if (!go) { if (beat) { clearInterval(beat.id); const b = beat.bus; b.gain.setTargetAtTime(0, ac.currentTime, .25); setTimeout(() => b.disconnect(), 1500); beat = null; } return; }
  if (beat || !wake()) return; const bus = ac.createGain(); bus.gain.value = .5; bus.connect(out); beat = { bus, n: 0, t: ac.currentTime + .1 }; const S = 60 / 92 / 4, CH = [[220, 261.6, 329.6], [174.6, 220, 261.6], [261.6, 329.6, 392], [196, 246.9, 293.7]], me = beat;
  const tick = () => { if (beat !== me) return; if (ac.state !== 'running') { me.t = ac.currentTime + .1; return; } while (me.t < ac.currentTime + .35) { const i = me.n % 16, bar = me.n >> 4, c = CH[bar % 4], at = Math.max(0, me.t - ac.currentTime);
    if (i === 0) c.forEach(f => tone(f, at, 1.7, .045, 'triangle', 0, bus)); if (i === 0 || i === 7 || i === 10) tone(c[0] / 2, at, .28, .2, 'sine', 0, bus); if ([0, 3, 6, 10, 12].includes(i)) tone(c[(i + bar) % 3] * 2, at, .22, .05, 'triangle', 0, bus);
    if (bar > 1) { if (i === 0 || i === 10) tone(130, at, .22, .42, 'sine', 42, bus); if (i === 4 || i === 12) noise(at, .14, .2, 1900, .6, 'bandpass', bus); if (i % 2 === 0) noise(at, .035, .07, 8000, .8, 'highpass', bus); } me.n++; me.t += S; } };
  beat.id = setInterval(tick, 90); tick();
}
const hold = h => { if (beat) beat.bus.gain.setTargetAtTime(h ? .06 : .5, ac.currentTime, .08); };
function toggle() { on = !on; try { localStorage.setItem('bd-sound', on ? '1' : '0'); } catch (e) {} wake(); if (out) out.gain.setTargetAtTime(on ? .9 : 0, ac.currentTime, .03); return on; }
document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); });
fetch('voice/index.json').then(r => r.ok ? r.json() : null).then(j => { if (j) for (const k of j.lines || []) pack[k] = 1; }).catch(() => {});
window.Snd = { play, ring, stopRing, talk, music, hold, toggle, key, get on() { return on; } };
})();
