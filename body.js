/* The player. tools/sculpt.c lights one 3D model; this paints it, one body part at a time, in each team's colours.
   body-id.png: red = body part, green = material, blue = surface detail. body-light.webp: light, shine and warmth, stacked. */
(function () {
'use strict';
const W = 760, H = 1487, PART = { pl: 1, sh: 2, re: 3, de: 4, fi: 5, ht: 6, en: 7 };
const SKINS = ['#f0c3a0', '#dca57c', '#c4855a', '#9a5f3c', '#6b4029', '#472a1c'];
const FIX = { 4: '#ffffff', 5: '#1b1b1e', 7: '#f4f1ec', 8: '#5a3216', 10: '#2a1a14', 11: '#e8b339', 12: '#e8772e', 13: '#241a16', 14: '#f5f5f5', 15: '#dddddd', 16: '#1a100c' };
const box = {}, idx = {}; let mat, det, li, sp, wm, img, px, buf, bx, now = {};
const lin = h => [1, 3, 5].map(i => Math.pow(parseInt(h.slice(i, i + 2), 16) / 255, 2.2));
const TONE = new Uint8ClampedArray(4096); for (let i = 0; i < 4096; i++) { const c = i / 1024; TONE[i] = 255 * Math.pow(Math.min(1, c * (1 + c * .12) / (1 + c * .55) * 1.28), 1 / 2.2); }
const tone = c => TONE[c < 0 ? 0 : c >= 3.99 ? 4095 : c * 1024 | 0];
async function pixels(url) {
  const b = await (await fetch(url)).blob(); let im;
  try { im = await createImageBitmap(b, { colorSpaceConversion: 'none' }); } catch (e) { im = new Image(); im.src = URL.createObjectURL(b); await im.decode(); }
  const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); return x.getImageData(0, 0, c.width, c.height).data;
}
/* ---- the look: layers drawn over a bare player ---- */
const ORDER = ['tat', 'expr', 'black', 'beard', 'ear', 'chain', 'hair', 'band', 'glass'];
const HAIR = ['Bald', 'Buzz cut', 'Spikes', 'Afro', 'High top', 'Twists', 'Long locs', 'Mohawk', 'Cornrows', 'Curls', 'Top knot', 'Swept back'];
const BEARD = ['Clean', 'Goatee', 'Full beard', 'Stubble', 'Moustache', 'Chin strap', 'Long goatee'];
const FACE = ['Cool', 'Fierce', 'Happy', 'Chill', 'Game face'], TATS = ['None', 'Flow', 'Tribal', 'Bands'];
const HAIRC = ['team', '#17120f', '#3a2416', '#6b3f22', '#a5522b', '#d9b26a', '#eee6d3', '#9a9a9e', '#e23c6d', '#2f6bff', '#25b36a'];
const EYES = ['#5a3216', '#8a5a22', '#4d7a43', '#3f78b5', '#77848f', '#1d1410'];
const START = { skin: SKINS[2], hair: 2, hc: 'team', beard: 1, face: 0, eyes: EYES[0], tat: 1, band: 1, ear: 1, glass: 0, chain: 0, black: 0 };
const KEYOF = { expr: 'face' }, pick = a => a[Math.floor(Math.random() * a.length)];
const random = () => ({ skin: pick(SKINS), hair: Math.floor(Math.random() * 12), hc: Math.random() < .5 ? 'team' : pick(HAIRC.slice(1, Math.random() < .7 ? 6 : 11)), beard: Math.floor(Math.random() * 7), face: Math.floor(Math.random() * 5), eyes: pick(EYES), tat: Math.floor(Math.random() * 4), band: Math.random() < .4 ? 1 : 0, ear: Math.floor(Math.random() * 3), glass: Math.random() < .3 ? 1 + Math.floor(Math.random() * 3) : 0, chain: Math.random() < .35 ? 1 : 0, black: Math.random() < .15 ? 1 : 0 });
const layer = {}; let B, headIdx0, lookNow = '';
async function load(step) {
  let done = 0; const tick = p => p.then(x => { done++; if (step) step(done / 21); return x; });
  const base = Promise.all([tick(pixels('art/body-id.png')), tick(pixels('art/body-light.webp'))]);
  const meta = await tick((await fetch('art/looks.json')).json()), cats = Object.keys(meta);
  const imgs = Promise.all(cats.map(c => Promise.all([tick(pixels(`art/look-${c}-id.png`)), tick(pixels(`art/look-${c}-light.webp`))])));
  const [a, b] = await base, n = W * H, L = {};
  mat = new Uint8Array(n); det = new Float32Array(n); li = new Float32Array(n); sp = new Float32Array(n); wm = new Float32Array(n);
  for (let k = 1; k < 8; k++) { L[k] = []; box[k] = [W, H, 0, 0]; }
  for (let i = 0; i < n; i++) {
    const p = Math.round(a[i * 4] / 30); if (!p) continue; L[p].push(i); mat[i] = Math.round(a[i * 4 + 1] / 14); det[i] = a[i * 4 + 2] / 255 * 1.4;
    li[i] = b[i * 4] / 255 * 1.7; sp[i] = b[(i + n) * 4] / 255; wm[i] = b[(i + 2 * n) * 4] / 255; const x = i % W, y = i / W | 0, q = box[p]; if (x < q[0]) q[0] = x; if (y < q[1]) q[1] = y; if (x > q[2]) q[2] = x; if (y > q[3]) q[3] = y;
  }
  box[1][1] = 40; for (let k = 1; k < 8; k++) idx[k] = Uint32Array.from(L[k]); headIdx0 = idx[1];
  B = { mat: mat.slice(), det: det.slice(), li: li.slice(), sp: sp.slice(), wm: wm.slice() };
  const all = await imgs;
  cats.forEach((c, ci) => { const { w, h, o } = meta[c], [I, G] = all[ci], N = w * h; layer[c] = {};
    for (const v in o) { const [x0, y0, ww, hh, y] = o[v], own = [], soft = [];
      for (let r = 0; r < hh; r++) for (let q = 0; q < ww; q++) { const f = I[((y + r) * w + q) * 4]; const gx = x0 + q, gy = y0 + r; if (c === 'hair' && v === '6' && f > 180 && gy > 410 && gx > 215 && gx < 465 && B.mat[gy * W + gx] === 1) continue; if (f > 60) (f > 180 ? own : soft).push(r * ww + q); }
      const mk = (list, full) => { const m = list.length, z = { at: new Uint32Array(m), m: full ? new Uint8Array(m) : null, d: new Uint8Array(m), l: new Uint8Array(m), s: new Uint8Array(m), w: new Uint8Array(m) };
        for (let j = 0; j < m; j++) { const r = list[j] / ww | 0, q = list[j] % ww, s = (y + r) * w + q; z.at[j] = (y0 + r) * W + x0 + q; if (full) z.m[j] = Math.round(I[s * 4 + 1] / 14); z.d[j] = I[s * 4 + 2]; z.l[j] = G[s * 4]; z.s[j] = G[(s + N) * 4]; z.w[j] = G[(s + 2 * N) * 4]; } return z; };
      layer[c][v] = { own: mk(own, true), soft: mk(soft) };
    } });
  buf = document.createElement('canvas'); buf.width = W; buf.height = H; bx = buf.getContext('2d', { willReadFrequently: true }); img = bx.createImageData(W, H); px = img.data;
  try { await Promise.race([document.fonts.load('850 60px Archivo', '0123456789'), new Promise(r => setTimeout(r, 1500))]); } catch (e) {}
}
const LIPS = 486, lookKey = l => ORDER.map(c => l[KEYOF[c] || c]).join('.') + (l.talk ? 't' : '');
function setLook(l) {
  const key = lookKey(l); if (key === lookNow) return; lookNow = key; now = {};
  for (let j = 0; j < px.length; j += 4) px[j + 3] = 0;
  mat.set(B.mat); det.set(B.det); li.set(B.li); sp.set(B.sp); wm.set(B.wm); const extra = [], has = new Uint8Array(W * H); for (const i of headIdx0) has[i] = 1;
  for (const c of ORDER) { const v = l[KEYOF[c] || c], y = v && layer[c][v]; if (!y && !(c === 'expr' && l.talk)) continue; let z = y ? y.own : { at: [] };
    for (let j = 0; j < z.at.length; j++) { const i = z.at[j]; if (c === 'expr' && l.talk && i >= LIPS * W) continue; if (c === 'beard' && (l.face || l.talk) && (mat[i] === 4 || mat[i] === 9)) continue; if (!has[i]) { has[i] = 1; extra.push(i); } mat[i] = z.m[j]; det[i] = z.d[j] / 255 * 1.4; li[i] = z.l[j] / 255 * 1.7; sp[i] = z.s[j] / 255; wm[i] = z.w[j] / 255; }
    if (c === 'expr' && l.talk) { const q = layer.expr[2].own; for (let j = 0; j < q.at.length; j++) { const i = q.at[j]; if (i < LIPS * W) continue; mat[i] = q.m[j]; det[i] = q.d[j] / 255 * 1.4; li[i] = q.l[j] / 255 * 1.7; sp[i] = q.s[j] / 255; wm[i] = q.w[j] / 255; } }
    if (!y) continue; z = y.soft; for (let j = 0; j < z.at.length; j++) { const i = z.at[j], m = mat[i]; if (c !== 'tat' && m !== B.mat[i] && m !== 1) continue; li[i] *= z.l[j] / 255 * 1.7 / Math.max(.05, B.li[i]); det[i] *= z.d[j] / 255 * 1.4 / Math.max(.05, B.det[i]); if (m === 1) { sp[i] = z.s[j] / 255; wm[i] = z.w[j] / 255; } } }
  idx[1] = new Uint32Array(headIdx0.length + extra.length); idx[1].set(headIdx0); idx[1].set(extra, headIdx0.length);
}
/* the number, as a stencil on the chest: red = digits, green = outline */
const NX = 220, NY = 782, NW = 280, NH = 142; let sten = { k: null };
function number(no, team) {
  if (sten.k === no + team) return sten.d; const c = document.createElement('canvas'); c.width = NW; c.height = NH; const x = c.getContext('2d', { willReadFrequently: true });
  x.fillStyle = '#000'; x.fillRect(0, 0, NW, NH); x.translate(136, 124); x.transform(.94, .012, 0, 1, 0, 0); x.font = '850 128px Archivo, sans-serif'; if ('fontStretch' in x) x.fontStretch = 'condensed'; x.textAlign = 'center'; x.lineJoin = 'round';
  const put = (s, y, size, max, line) => { x.font = `850 ${size}px Archivo, sans-serif`; x.lineWidth = line; x.strokeStyle = '#0f0'; x.strokeText(s, 0, y, max); x.fillStyle = '#f00'; x.fillText(s, 0, y, max); };
  if (team) { put(team.toUpperCase(), -83, 33, 184, 0.01); put(no, 4, 100, 180, 11); } else put(no, 0, 128, 210, 13);
  sten = { k: no + team, d: x.getImageData(0, 0, NW, NH).data }; return sten.d;
}
function paint(part, c, L, no, light, team) {
  const skin = L.skin;
  const list = idx[part];
  if (!c) { const v = light ? 24 : 255; for (let j = 0; j < list.length; j++) { const i = list[j], o = i * 4, s = tone(li[i] * .8 + sp[i] * .4) / 255; px[o] = px[o + 1] = px[o + 2] = light ? v * s : v * (.35 + .65 * s); px[o + 3] = light ? 60 + 90 * (1 - s) : 105; } return; }
  const A = [], sk = lin(skin); for (const k in FIX) A[k] = lin(FIX[k]);
  A[1] = sk; A[2] = lin(c.a); A[6] = lin(L.hc === 'team' ? c.a : L.hc); A[3] = lin(c.b); A[8] = lin(L.eyes);
  A[17] = L.hc === 'team' || HAIRC.indexOf(L.hc) > 7 ? A[10] : lin(L.hc).map(v => v * .7); A[10] = A[17].map((v, i) => Math.min(v, sk[i] * .32)); A[9] = [sk[0] * .74 + .06, sk[1] * .5 + .02, sk[2] * .52 + .02];
  const st = part === 4 && no != null ? number(String(no), team || '') : null, white = A[4], dark = A[5];
  const cl = c.a, bright = (A[2][0] * .3 + A[2][1] * .6 + A[2][2] * .1) > .42, digit = bright ? dark : white, lu = q => q[0] * .3 + q[1] * .6 + q[2] * .1, edge = Math.abs(lu(A[3]) - lu(digit)) < .42 ? A[2] : A[3];
  for (let j = 0; j < list.length; j++) {
    const i = list[j], o = i * 4, m = mat[i], a = A[m] || white; let r = a[0], g = a[1], b = a[2];
    if (st && m === 2) { const x = i % W - NX, y = (i / W | 0) - NY; if (x >= 0 && y >= 0 && x < NW && y < NH) { const q = (y * NW + x) * 4, f = st[q] / 255, e = st[q + 1] / 255; r = r * (1 - f - e) + digit[0] * f + edge[0] * e; g = g * (1 - f - e) + digit[1] * f + edge[1] * e; b = b * (1 - f - e) + digit[2] * f + edge[2] * e; } }
    const d = m < 4 || m === 6 || m === 8 || m === 9 || m === 17 ? det[i] : 1, l = li[i] * d, s = sp[i];
    if (m === 1 || m === 9) { const w = wm[i]; r *= l * (1 + .35 * w); g *= l * (1 + .02 * w); b *= l * (1 - .12 * w); } else { r *= l; g *= l; b *= l; }
    px[o] = tone(r + s); px[o + 1] = tone(g + s * .98); px[o + 2] = tone(b + s * .95); px[o + 3] = 255;
  }
}
/* draw into a visible canvas. only: paint just this part, for the piece that flies in */
function draw(cv, parts, o) {
  const look = o.look; setLook(look); const paintHead = [];
  for (const k of ['sh', 're', 'de', 'fi', 'ht', 'en', 'pl']) {
    const p = o.only ? (o.only === k ? parts[k] : 0) : parts[k] && o.skip !== k ? parts[k] : null, c = p ? p.c || teamCol(p.t, p.ty) : p;
    const sig = p === 0 ? 'x' : c ? c.a + c.b + look.skin + (k === 'de' ? o.no + (p.team || '') : '') + (k === 'pl' ? look.hc + look.eyes : '') : 'g' + (o.light ? 1 : 0);
    if (now[k] === sig && !(k === 'pl' && paintHead.length)) continue; now[k] = sig; paintHead.push(k); // hair can hang over the shoulders, so the head goes last
    if (p === 0) { const l = idx[PART[k]]; for (let j = 0; j < l.length; j++) px[l[j] * 4 + 3] = 0; } else paint(PART[k], c, look, o.no, o.light, p && p.team);
  }
  if (o.only === 'pl' || !o.only) {} else { for (const i of idx[1]) if (now.pl === 'x') px[i * 4 + 3] = px[i * 4 + 3] && B.mat[i] && !isHead(i) ? 255 : 0; }
  bx.putImageData(img, 0, 0);
  const h = Math.min(H, Math.max(200, Math.round((cv.clientHeight || 400) * (o.zoom || 1) * Math.min(3, devicePixelRatio || 1)))); cv.height = h; cv.width = Math.round(h * W / H);
  const x = cv.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(buf, 0, 0, cv.width, cv.height);
}
let headSet = null; const isHead = i => { if (!headSet) { headSet = new Uint8Array(W * H); for (const q of headIdx0) headSet[q] = 1; } return headSet[i]; };
/* a small head shot for the option buttons */
function head(cv, look, c, no, size = 216) {
  setLook(look); now.pl = null; paint(1, c, look, no); const X = 0, Y = 6, S = 684; bx.putImageData(img, 0, 0); cv.width = cv.height = size; const x = cv.getContext('2d'); x.imageSmoothingQuality = 'high';
  now = {}; x.drawImage(buf, X, Y, S, S, 0, 0, size, size);
}
const centre = k => { const b = box[PART[k]]; return `${(b[0] + b[2]) / 2 / W * 100}% ${(b[1] + b[3]) / 2 / H * 100}%`; };
window.Body = { load, draw, head, centre, random, START, SKINS, HAIR, BEARD, FACE, TATS, HAIRC, EYES, W, H };
})();
