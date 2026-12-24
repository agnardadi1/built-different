/* Records the callers with ElevenLabs. The key stays on your computer and never ends up in the game.
   node tools/voices.mjs --count                 how many lines and characters
   node tools/voices.mjs --who mom,coach         only these people (leave out for everybody)
   Set the key first:  Mac/Linux  export ELEVENLABS_API_KEY=...    PowerShell  $env:ELEVENLABS_API_KEY="..."
   To pick a voice yourself, write tools/voices.json: {"coach":"<voice id>","mom":"<voice id>"} */
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const req = createRequire(import.meta.url), dir = path.dirname(fileURLToPath(import.meta.url)), out = path.join(dir, '../voice'), CALLS = req('../calls.js'), ARCS = req('../arcs.js');
const args = process.argv.slice(2), who = args.includes('--who') ? args[args.indexOf('--who') + 1].split(',') : Object.keys(ARCS.PEOPLE), lines = new Map();
/* must match key() in sound.js */
const key = (w, s) => { let h = 5381, g = 52711; for (const ch of w + '|' + s) { h = (h * 33 ^ ch.charCodeAt(0)) >>> 0; g = (g * 31 + ch.charCodeAt(0)) >>> 0; } return h.toString(36) + g.toString(36).slice(0, 4); };
const add = (w, s) => { if (s && !/\{/.test(s) && s !== '...' && who.includes(w)) lines.set(key(w, s), [w, s]); };
const walk = (w, opts) => opts.forEach(o => { add(w, o.r); add(w, o.r2); add(w, o.say); if (o.opts) walk(w, o.opts); });
for (const a of ARCS.list) { a[5].forEach(s => add(a[1], s)); walk(a[1], a[6]); }
for (const k in ARCS.BACK) for (const side of ['y', 'n']) { const b = ARCS.BACK[k]; b[side][0].forEach(s => add(b.from, s)); walk(b.from, b[side][1]); }
for (const k in ARCS.MISSED) add(k, ARCS.MISSED[k][0]); ARCS.PUSH.forEach(s => add('agent', s));
for (const r of CALLS.list) { add('agent', r[4]); add('agent', r[5]); for (const o of r[6]) { add('agent', o.length === 4 ? o[2] : o[3]); if (o.length === 7) add('agent', o[5]); } }
const per = {}; let chars = 0; for (const [w, s] of lines.values()) { per[w] = (per[w] || 0) + s.length; chars += s.length; }
console.log(`${lines.size} lines, ${chars} characters`, per); if (args.includes('--count')) process.exit();
const KEY = process.env.ELEVENLABS_API_KEY; if (!KEY) { console.error('Set ELEVENLABS_API_KEY first.'); process.exit(1); } const H = { 'xi-api-key': KEY, 'Content-Type': 'application/json' }, API = 'https://api.elevenlabs.io/v1';
const own = fs.existsSync(path.join(dir, 'voices.json')) ? JSON.parse(fs.readFileSync(path.join(dir, 'voices.json'), 'utf8')) : {};
const res = await fetch(API + '/voices', { headers: H }); if (!res.ok) { console.error('ElevenLabs said', res.status, await res.text()); process.exit(1); } const all = (await res.json()).voices;
const WANT = { agent: ['female', 'young'], coach: ['male', 'old'], gm: ['male', 'middle'], mate: ['male', 'young'], mom: ['female', 'middle'], press: ['male', 'young'], brand: ['male', 'young'], pat: ['male', 'old'], rival: ['male', 'young'] }, used = new Set(), voice = {};
for (const w of who) { if (own[w]) { voice[w] = own[w]; continue; } const [g, age] = WANT[w], sc = v => { const l = v.labels || {}; return (l.gender === g ? 4 : 0) + (String(l.age).startsWith(age) ? 2 : 0) - (used.has(v.voice_id) ? 3 : 0); }; const v = all.slice().sort((a, b) => sc(b) - sc(a))[0]; used.add(v.voice_id); voice[w] = v.voice_id; console.log(w, '->', v.name); }
fs.mkdirSync(out, { recursive: true }); const idx = path.join(out, 'index.json'), done = () => fs.writeFileSync(idx, JSON.stringify({ lines: fs.readdirSync(out).filter(f => f.endsWith('.mp3')).map(f => f.slice(0, -4)) })); let n = 0;
for (const [k, [w, s]] of lines) {
  const f = path.join(out, k + '.mp3'); if (fs.existsSync(f)) continue; // safe to stop and run again
  const r = await fetch(`${API}/text-to-speech/${voice[w]}?output_format=mp3_44100_64`, { method: 'POST', headers: H, body: JSON.stringify({ text: s, model_id: process.env.ELEVENLABS_MODEL || 'eleven_multilingual_v2', voice_settings: { stability: .4, similarity_boost: .75, style: .35 } }) });
  if (!r.ok) { console.error('Stopped at', JSON.stringify(s), r.status, await r.text()); break; } fs.writeFileSync(f, Buffer.from(await r.arrayBuffer())); if (++n % 10 === 0) { done(); console.log(n, 'recorded'); }
}
done(); console.log('Finished.', n, 'new recordings in voice/. Commit that folder and the game uses them.');
