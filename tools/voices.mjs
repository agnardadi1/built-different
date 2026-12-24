/* Which lines the callers can say, and which of them have no recording yet.
   node tools/voices.mjs            counts, and lists every line that is missing from voice/
   node tools/voices.mjs --json     every line as JSON, with its key (what tools/voice/ needs to cut new recordings)
   Whatever comes after a | in a line is small print on screen. Nobody says it, so numbers and names go there. */
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const req = createRequire(import.meta.url), dir = path.dirname(fileURLToPath(import.meta.url)), out = path.join(dir, '../voice'), CALLS = req('../calls.js'), ARCS = req('../arcs.js'); req('../arcs-career.js');
const who = Object.keys(ARCS.PEOPLE), lines = new Map();
/* must match key() in sound.js */
const key = (w, s) => { let h = 5381, g = 52711; for (const ch of w + '|' + s) { h = (h * 33 ^ ch.charCodeAt(0)) >>> 0; g = (g * 31 + ch.charCodeAt(0)) >>> 0; } return h.toString(36) + g.toString(36).slice(0, 4); };
const add = (w, s) => { s = (s || '').split('|')[0].trim(); /* after the bar comes the small print, which nobody says */ if (s && !/\{/.test(s) && s !== '...' && who.includes(w)) lines.set(key(w, s), [w, s]); };
const walk = (w, opts) => opts.forEach(o => { add(w, o.r); add(w, o.r2); add(w, o.say); if (o.opts) walk(w, o.opts); });
for (const a of ARCS.list) { a[5].forEach(s => add(a[1], s)); walk(a[1], a[6]); }
for (const a of ARCS.summer) { a[5].forEach(s => add(a[1], s)); walk(a[1], a[6]); }
for (const k in ARCS.last) { const l = ARCS.last[k]; l[2].forEach(s => add(l[0], s)); walk(l[0], l[3]); }
const GM = req('../career.js') && req('../front.js'), MON = req('../money.js');
for (const k in GM.LINES) if (k !== 'bye') GM.LINES[k].forEach(s => add('gm', s));
for (const w in MON.LINES) MON.LINES[w].forEach(s => add(w, s));
for (const k in ARCS.mail) add(k, ARCS.mail[k]);
for (const k in ARCS.BACK) for (const side of ['y', 'n']) { const b = ARCS.BACK[k]; b[side][0].forEach(s => add(b.from, s)); walk(b.from, b[side][1]); }
for (const k in ARCS.MISSED) add(k, ARCS.MISSED[k][0]); ARCS.PUSH.forEach(s => add('agent', s));
for (const r of CALLS.list) { add('agent', r[4]); add('agent', r[5]); for (const o of r[6]) { add('agent', o.length === 4 ? o[2] : o[3]); if (o.length === 7) add('agent', o[5]); } }
/* the story calls live in engine.js */
for (const s of JSON.parse(fs.readFileSync(path.join(dir, 'story-lines.json'), 'utf8'))) add('agent', s);
if (process.argv.includes('--json')) { console.log(JSON.stringify([...lines].map(([k, [w, s]]) => ({ k, w, s })))); process.exit(); }
const idx = JSON.parse(fs.readFileSync(path.join(out, 'index.json'), 'utf8')), miss = [...lines].filter(([k]) => !idx.lines[k]); let chars = 0; for (const [, s] of lines.values()) chars += s.length;
console.log(`${lines.size} lines, ${chars} characters, ${miss.length} without a recording`); for (const [, [w, s]] of miss) console.log(w + ':', s);
