/* The player. A 3D man, rendered once as light only (tools/player/); this paints him in any skin, hair and team colour.
   man/NAME.webp holds soft light, man/NAME-m.webp is a stack of masks and shine. The head comes in finer pictures than the
   body, so it can be shown close up. Anything not loaded yet is fetched, and the picture is painted again when it lands. */
(function () {
'use strict';
const W = 716, H = 1400, HS = 720, HX = 245, HW = 300, PART = { pl: 1, sh: 2, re: 3, de: 4, fi: 5, ht: 6, en: 7 };
const DM = 2.2, KM = 2, OM = 3, GR = .40, HG = .22, SG = .36, IG = .48;
const SKINS = ['#f0c3a0', '#dca57c', '#c4855a', '#9a5f3c', '#6b4029', '#472a1c'];
const HAIR = ['Bald', 'Buzz cut', 'Spikes', 'Afro', 'High top', 'Twists', 'Long locs', 'Mohawk', 'Cornrows', 'Curls', 'Top knot', 'Swept back'];
const BEARD = ['Clean', 'Goatee', 'Full beard', 'Stubble', 'Moustache', 'Chin strap', 'Long goatee'];
const FACE = ['Cool', 'Fierce', 'Happy', 'Chill', 'Game face'], TATS = ['None', 'Flow', 'Tribal', 'Bands'], EXPR = ['cool', 'fierce', 'happy', 'chill', 'game'];
const HAIRC = ['team', '#17120f', '#3a2416', '#6b3f22', '#a5522b', '#d9b26a', '#eee6d3', '#9a9a9e', '#e23c6d', '#2f6bff', '#25b36a'];
const EYES = ['#5a3216', '#8a5a22', '#4d7a43', '#3f78b5', '#77848f', '#1d1410'];
const START = { skin: SKINS[3], hair: 9, hc: '#17120f', beard: 1, face: 0, eyes: EYES[0], tat: 0, band: 0, ear: 0, glass: 0, chain: 0, black: 0 };
const pick = a => a[Math.floor(Math.random() * a.length)], some = p => Math.random() < p;
const random = () => { const s = Math.floor(Math.random() * 6), hc = some(.12) ? 'team' : some(.08) ? pick(HAIRC.slice(8)) : pick(HAIRC.slice(1, s < 2 ? 7 : 3)); return { skin: SKINS[s], hair: Math.floor(Math.random() * 12), hc, beard: Math.floor(Math.random() * 7), face: Math.floor(Math.random() * 5), eyes: s < 3 ? pick(EYES) : pick([EYES[0], EYES[1], EYES[5]]), tat: Math.floor(Math.random() * 4), band: some(.3) ? 1 : 0, ear: some(.3) ? pick([1, 2]) : 0, glass: some(.12) ? pick([1, 2, 3]) : 0, chain: some(.2) ? 1 : 0, black: some(.08) ? 1 : 0 }; };

/* ---- colour ---- */
const lin = h => [1, 3, 5].map(i => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v > .04045 ? Math.pow((v + .055) / 1.055, 2.4) : v / 12.92; });
const lu = q => q[0] * .3 + q[1] * .6 + q[2] * .1, mul = (q, k) => q.map(v => v * k);
const cloth = h => { const q = lin(h); return mul(q, .62 + .24 * lu(q)); }, soft = h => { const q = lin(h); return mul(q, 1 / (1 + .35 * lu(q))); };
const natural = h => HAIRC.indexOf(h) > 0 && HAIRC.indexOf(h) < 8 ? mul(lin(h), .7) : lin('#2a1a14'); // brows and beard stay a real hair colour when the hair is dyed
const TONE = new Uint8ClampedArray(4096); for (let i = 0; i < 4096; i++) { const c = i / 1024 * 1.12; TONE[i] = 255 * Math.pow(Math.min(1, c * (1 + c * .10) / (1 + c * .80) * 1.32), 1 / 2.2) + .5; }
const tone = c => TONE[c < 0 ? 0 : c >= 3.99 ? 4095 : c * 1024 | 0];
const table = m => { const t = new Float32Array(256); for (let i = 0; i < 256; i++) t[i] = i / 255 * i / 255 * m; return t; }, TD = table(DM), TK = table(KM), TO = table(OM), U = new Float32Array(256); for (let i = 0; i < 256; i++) U[i] = i / 255;
const DS = new Float32Array(256); for (let i = 0; i < 256; i++) DS[i] = TD[i] / (1 + 1.5 * Math.max(0, TD[i] - .34)) / SG;

/* ---- loading ---- */
const Q = (() => { const s = document.currentScript && document.currentScript.src || '', i = s.indexOf('?'); return i < 0 ? '' : s.slice(i); })();
const A = {}, busy = {}; let meta = {}, idx = {}, box = {}, partB, partH, shirtU;
async function pixels(url) {
  const r = await fetch(url + Q); if (!r.ok) throw new Error('load ' + url); const b = await r.blob(); let im;
  try { im = await createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); } catch (e) { im = new Image(); im.src = URL.createObjectURL(b); await im.decode(); }
  const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); if (im.close) im.close(); return x.getImageData(0, 0, c.width, c.height).data;
}
const one = d => { const o = new Uint8Array(d.length / 4); for (let i = 0; i < o.length; i++) o[i] = d[i * 4]; return o; }, three = d => { const n = d.length / 4, o = new Uint8Array(n * 3); for (let i = 0; i < n; i++) { o[i * 3] = d[i * 4]; o[i * 3 + 1] = d[i * 4 + 1]; o[i * 3 + 2] = d[i * 4 + 2]; } return o; };
const lit = n => /^(body|(w_)?(face|ear|glass|chain|top)_)/.test(n); // these also have a picture of their light in colour
function get(n) {
  if (A[n] || !meta[n]) return Promise.resolve(); if (busy[n]) return busy[n];
  return busy[n] = Promise.all([pixels(`man/${n}-m.webp`), lit(n) ? pixels(`man/${n}.webp`) : null]).then(([m, c]) => { const [x, y, w, h, k] = meta[n], a = one(m); A[n] = { x, y, w, h, p: Array.from({ length: k }, (_, i) => a.subarray(i * w * h, (i + 1) * w * h)), c: c && three(c) }; delete busy[n]; }, e => { delete busy[n]; throw e; });
}
const faceOf = l => l.w ? 'w_face_' + (l.face === 2 ? 'happy' : l.face === 1 || l.face === 4 ? 'fierce' : 'cool') : 'face_' + EXPR[l.face || 0];
function layers(l) {
  const w = l.w ? 'w_' : '', o = []; if (l.top) o.push(w + 'top_' + l.top); if (l.chain && !l.w) o.push('chain_1'); if (l.beard && !l.w) o.push(`beard_${l.talk ? 'talk' : EXPR[l.face || 0]}_${l.beard}`);
  if (l.ear) o.push(l.w ? 'w_ear_2' : 'ear_' + l.ear); if (l.hair || l.band) o.push(`${w}hair_${l.hair}_${l.band && !l.w ? 1 : 0}`); if (l.glass) o.push(l.w ? 'w_glass_3' : 'glass_' + l.glass); return o;
}
const names = l => [faceOf(l), ...(l.talk ? [(l.w ? 'w_' : '') + 'face_talk'] : []), ...layers(l)], need = l => Promise.all(names(l).map(get));
async function load(step, looks = []) {
  let done = 0, all = 6; const tick = p => p.then(x => { done++; if (step) step(Math.min(1, done / all)); return x; });
  const r = await fetch('man/meta.json' + Q); if (!r.ok) throw new Error('load'); meta = await r.json(); const first = [...new Set(['body', 'face_cool', ...looks.flatMap(names)])]; all = first.length + 3;
  const [pb, ph, su] = await Promise.all([tick(pixels('man/body-p.png')), tick(pixels('man/head-p.png')), tick(pixels('man/shirt.png')), ...first.map(n => tick(get(n)))]);
  partB = one(pb).map(v => Math.round(v / 30)); const q = one(ph), L = {}; partH = new Float32Array(HS * HS); for (let i = 0; i < q.length; i++) partH[i] = q[i] === 30 ? 1 : 0;
  for (let k = 1; k < 8; k++) { L[k] = []; box[k] = [W, H, 0, 0]; }
  for (let i = 0; i < partB.length; i++) { const p = partB[i]; if (!p || p > 7) continue; L[p].push(i); const x = i % W, y = i / W | 0, b = box[p]; if (x < b[0]) b[0] = x; if (y < b[1]) b[1] = y; if (x > b[2]) b[2] = x; if (y > b[3]) b[3] = y; }
  for (let k = 1; k < 8; k++) idx[k] = Uint32Array.from(L[k]);
  const s = one(su), [, , gw, gh] = meta.shirt, m = gw * gh; shirtU = { w: gw, h: gh, u: new Float32Array(m), v: new Float32Array(m) }; for (let i = 0; i < m; i++) { shirtU.u[i] = (s[i] * 256 + s[i + m]) / 65535 * 3 - 1; shirtU.v[i] = (s[i + 2 * m] * 256 + s[i + 3 * m]) / 65535 * 3 - 1; }
  buf = document.createElement('canvas'); buf.width = W; buf.height = H; bx = buf.getContext('2d', { willReadFrequently: true }); img = bx.createImageData(W, H); px = img.data;
  try { await Promise.race([document.fonts.load('850 60px Archivo', '0123456789'), new Promise(r => setTimeout(r, 1500))]); } catch (e) {}
  setTimeout(rest, 1500);
}
/* the other options come in quietly behind the game */
async function rest() { const l = Object.keys(meta).filter(n => n !== 'shirt').sort((a, b) => rank(a) - rank(b)); const go = async () => { while (l.length) { const n = l.shift(); try { await get(n); } catch (e) {} await new Promise(r => setTimeout(r, 30)); } }; go(); go(); }
const rank = n => /^hair_\d+_0|^beard_cool/.test(n) ? 0 : /^face|^w_|^top/.test(n) ? 1 : /_1$|^glass|^ear/.test(n) ? 2 : 3;

/* ---- the body, one part per pick ---- */
let buf, bx, img, px, now = {};
let sten = { k: null };
function shirt(no, team) { // drawn flat; the shirt map bends it over the chest. red = letters, green = outline
  if (sten.k === no + '|' + team) return sten.d; const c = document.createElement('canvas'); c.width = 700; c.height = 800; const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#000'; x.fillRect(0, 0, 700, 800); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
  const put = (s, y, size, max, line, st) => { if ('fontStretch' in x) x.fontStretch = st; do { x.font = `850 ${size}px Archivo, sans-serif`; size -= 4; } while (x.measureText(s).width > max && size > 20); x.lineWidth = line; x.strokeStyle = '#0f0'; x.strokeText(s, 350, y); x.fillStyle = '#f00'; x.fillText(s, 350, y); };
  if (team) { put(team.toUpperCase(), 196, 112, 480, 10, 'expanded'); put(no, 432, 380, 420, 17, 'condensed'); } else if (no) put(no, 380, 430, 440, 17, 'condensed');
  sten = { k: no + '|' + team, d: x.getImageData(0, 0, 700, 800).data }; return sten.d;
}
function skinTone(h) { const s = lin(h), l = lu(s), k = 1 / (1 + 1.35 * l), t = Math.min(1, l * 2); return { c: [s[0] * k, s[1] * k * (1 - .05 * t), s[2] * k * (1 - .02 * t)], lip: Math.min(1, l * 2.6) }; }
function ghost(part, light) { const { p, c } = A.body, list = idx[part], v = light ? 24 : 255; for (let j = 0; j < list.length; j++) { const i = list[j], o = i * 4, s = tone((TD[c[i * 3]] + TD[c[i * 3 + 1]] + TD[c[i * 3 + 2]]) / 3 * .5 + TK[p[7][i]]) / 255; px[o] = px[o + 1] = px[o + 2] = light ? v * s : v * (.35 + .65 * s); px[o + 3] = (light ? 60 + 90 * (1 - s) : 105) * U[p[0][i]]; } }
function paint(part, c, L, no, team) {
  const { p, c: d } = A.body, [al, wa, wb, ws, , , , k] = p, tat = L.tat ? p[7 + L.tat] : null, list = idx[part], sk = skinTone(L.skin).c, a = mul(cloth(c.a), 1 / GR), b = mul(cloth(c.b), 1 / GR), ink = lin('#0c1216');
  const st = part === 4 && (no || team) ? shirt(no || '', team || '') : null, brt = lu(lin(c.a)) > .42, dk = lu(lin(c.b)) < .16, dig = brt ? (dk ? c.b : '#17171a') : '#f4f4f2', edge = Math.abs(lu(lin(c.b)) - lu(lin(dig))) > .25 ? c.b : c.a, I = mul(brt ? lin(dig) : soft(dig), .92 / GR), E_ = mul(cloth(edge), 1 / GR);
  for (let j = 0; j < list.length; j++) {
    const i = list[j], o = i * 4, q = i * 3, A_ = U[wa[i]], B_ = U[wb[i]], S_ = U[ws[i]], F_ = Math.max(0, 1 - A_ - B_ - S_); let r = A_ * a[0] + B_ * b[0], g = A_ * a[1] + B_ * b[1], bl = A_ * a[2] + B_ * b[2];
    if (st && A_ > .05) {
      const x = i % W / 6, y = (i / W | 0) / 6, X = Math.min(shirtU.w - 2, x | 0), Y = Math.min(shirtU.h - 2, y | 0), fx = x - X, fy = y - Y, n = Y * shirtU.w + X, m = t => (t[n] * (1 - fx) + t[n + 1] * fx) * (1 - fy) + (t[n + shirtU.w] * (1 - fx) + t[n + shirtU.w + 1] * fx) * fy;
      const tx = m(shirtU.u) * 700, ty = (1 - m(shirtU.v)) * 800; if (tx > 1 && ty > 1 && tx < 698 && ty < 798) { let f = 0, e = 0; for (const [ox, oy] of OFF) { const z = ((ty + oy | 0) * 700 + (tx + ox | 0)) * 4; f += st[z]; e += st[z + 1]; } f *= A_ / 1020; e *= A_ / 1020; const v = 1 - f - e; r = r * v + I[0] * f + E_[0] * e; g = g * v + I[1] * f + E_[1] * e; bl = bl * v + I[2] * f + E_[2] * e; }
    }
    const D0 = TD[d[q]], D1 = TD[d[q + 1]], D2 = TD[d[q + 2]], K = TK[k[i]] * (1 - .6 * Math.min(1, A_ + B_)); let R = K + D0 * (F_ + r), G = K + D1 * (F_ + g), B = K + D2 * (F_ + bl);
    if (S_ > 0) { let s0 = sk[0], s1 = sk[1], s2 = sk[2]; if (tat && tat[i]) { const t = U[tat[i]] * .84; s0 = s0 * (1 - t) + ink[0] * t; s1 = s1 * (1 - t) + ink[1] * t; s2 = s2 * (1 - t) + ink[2] * t; } R += DS[d[q]] * S_ * s0; G += DS[d[q + 1]] * S_ * s1; B += DS[d[q + 2]] * S_ * s2; }
    px[o] = tone(R); px[o + 1] = tone(G); px[o + 2] = tone(B); px[o + 3] = al[i];
  }
}
const OFF = [[-.7, -.7], [.7, -.7], [-.7, .7], [.7, .7]];

/* ---- the head, in fine pictures ---- */
const lineR = new Float32Array(HS * HS * 4), heads = new Map();
/* only: just the head and what hangs from it, to lay over a body in other colours */
function headPic(look, c, only) {
  const l = look.w ? { ...look, band: 0, beard: 0, chain: 0 } : look, list = names(l), miss = list.filter(n => meta[n] && !A[n]);
  const key = [l.skin, l.hc === 'team' || only ? '' : '', l.hc, l.hc === 'team' || l.band || !only ? c.a + c.b : '', l.eyes, l.black, only ? 1 : 0, list.filter(n => A[n]).join()].join('|'); let cv = heads.get(key); if (cv) { heads.delete(key); heads.set(key, cv); return cv; }
  const f = A[faceOf(l)] || A.face_cool, t = l.talk ? A[(l.w ? 'w_' : '') + 'face_talk'] : null, sk = skinTone(l.skin), under = l.top && !l.w ? mul(sk.c, .3 / GR) : null, a = under || mul(cloth(c.a), 1 / GR), b = under || mul(cloth(c.b), 1 / GR), hairHex = l.hc === 'team' ? c.a : l.hc, hr = mul(natural(l.hc), 1 / HG), ey = mul(lin(l.eyes), 1 / IG), L = lineR, y0 = l.w ? 352 : 370, y1 = l.w ? 376 : 396, s = sk.c, lp = [s[0] * .92, s[1] * .6, s[2] * .6];
  const row = (F, y, w, add) => {
    const [al, wa, wb, ws, wh, wi, lip, k, T] = F.p, d = F.c;
    for (let i = y * HS, e = i + HS; i < e; i++) {
      const o = i * 4; if (!al[i]) { if (!add) L[o] = L[o + 1] = L[o + 2] = L[o + 3] = 0; continue; }
      const q = i * 3, A_ = U[wa[i]], B_ = U[wb[i]], S_ = U[ws[i]], H_ = U[wh[i]], I_ = U[wi[i]], F_ = Math.max(0, 1 - A_ - B_ - S_ - H_ - I_), K = TK[k[i]] * (1 - .6 * Math.min(1, A_ + B_)); let s0 = s[0], s1 = s[1], s2 = s[2];
      if (lip[i] > 3) { const m = U[lip[i]] * sk.lip; s0 += (lp[0] - s0) * m; s1 += (lp[1] - s1) * m; s2 += (lp[2] - s2) * m; } if (l.black && T && T[i]) { const m = 1 - U[T[i]] * .93; s0 *= m; s1 *= m; s2 *= m; }
      let M = U[al[i]] * w; if (only) M *= partH[i]; else if (under && !partH[i] && (y > 660 || Math.abs(i % HS - 360) > 150)) M = 0; const D0 = d[q], D1 = d[q + 1], D2 = d[q + 2];
      const r = (K + TD[D0] * (F_ + A_ * a[0] + B_ * b[0] + H_ * hr[0] + I_ * ey[0]) + DS[D0] * S_ * s0) * M, g = (K + TD[D1] * (F_ + A_ * a[1] + B_ * b[1] + H_ * hr[1] + I_ * ey[1]) + DS[D1] * S_ * s1) * M, z = (K + TD[D2] * (F_ + A_ * a[2] + B_ * b[2] + H_ * hr[2] + I_ * ey[2]) + DS[D2] * S_ * s2) * M;
      if (add) { L[o] += r; L[o + 1] += g; L[o + 2] += z; L[o + 3] += M; } else { L[o] = r; L[o + 1] = g; L[o + 2] = z; L[o + 3] = M; }
    }
  };
  for (let y = 0; y < HS; y++) { const m = t ? Math.min(1, Math.max(0, (y - y0) / (y1 - y0))) : 0; if (m < 1) row(f, y, 1 - m, 0); if (m > 0) row(t, y, m, m < 1); }
  for (const n of layers(l)) {
    const z = A[n]; if (!z) continue; const [M, P1, P2, R, a1, b1] = z.p, col = z.c, h = /hair_/.test(n) ? mul(soft(hairHex), 1 / HG) : hr;
    for (let y = 0; y < z.h; y++) { let j = y * z.w, o = ((z.y + y) * HS + z.x) * 4;
      for (let x = 0; x < z.w; x++, j++, o += 4) { const m = U[M[j]], q = (1 - m) * U[(col ? P1 : R)[j]]; if (m === 0 && q > .995) continue; let r, g, v;
        if (col) { r = TO[col[j * 3]]; g = TO[col[j * 3 + 1]]; v = TO[col[j * 3 + 2]]; } else { const D = TD[P1[j]], K = TK[P2[j]]; let c0 = h[0], c1 = h[1], c2 = h[2]; if (a1) { const A_ = U[a1[j]], B_ = U[b1[j]], w = Math.max(0, 1 - A_ - B_); c0 = c0 * w + a[0] * A_ + b[0] * B_; c1 = c1 * w + a[1] * A_ + b[1] * B_; c2 = c2 * w + a[2] * A_ + b[2] * B_; } r = K + D * c0; g = K + D * c1; v = K + D * c2; }
        L[o] = L[o] * q + r * m; L[o + 1] = L[o + 1] * q + g * m; L[o + 2] = L[o + 2] * q + v * m; L[o + 3] = L[o + 3] * (1 - m) + m; } }
  }
  cv = document.createElement('canvas'); cv.width = cv.height = HS; const x = cv.getContext('2d'), im = x.createImageData(HS, HS), D = im.data;
  for (let i = 0, e = HS * HS * 4; i < e; i += 4) { const m = L[i + 3]; if (m < .004) continue; const v = 1 / m; D[i] = tone(L[i] * v); D[i + 1] = tone(L[i + 1] * v); D[i + 2] = tone(L[i + 2] * v); D[i + 3] = m >= 1 ? 255 : m * 255; }
  x.putImageData(im, 0, 0); heads.set(key, cv); if (heads.size > 14) heads.delete(heads.keys().next().value); return cv;
}

/* draw into a visible canvas. only: just this part, for the piece that flies in */
const again = (cv, look, f) => { const t = cv._t = (cv._t || 0) + 1; if (names(look).some(n => meta[n] && !A[n])) need(look).then(() => { if (cv._t === t) f(); }).catch(() => {}); };
function draw(cv, parts, o) {
  const look = o.look;
  for (const k in PART) {
    const p = o.only ? (o.only === k ? parts[k] : 0) : parts[k] && o.skip !== k ? parts[k] : null, c = p ? p.c || teamCol(p.t, p.ty) : p;
    const sig = p === 0 ? 'x' : c ? c.a + c.b + look.skin + (k === 'sh' || k === 're' ? look.tat : '') + (k === 'de' ? o.no + (p.team || '') : '') : 'g' + (o.light ? 1 : 0); if (now[k] === sig) continue; now[k] = sig;
    if (p === 0) { const l = idx[PART[k]]; for (let j = 0; j < l.length; j++) px[l[j] * 4 + 3] = 0; } else if (c) paint(PART[k], c, look, o.no == null ? '' : String(o.no), p.team); else ghost(PART[k], o.light);
  }
  bx.putImageData(img, 0, 0); const h = Math.min(1800, Math.max(200, Math.round((cv.clientHeight || 400) * (o.zoom || 1) * Math.min(3, devicePixelRatio || 1)))); cv.height = h; cv.width = Math.round(h * W / H);
  const x = cv.getContext('2d'), s = h / H, pl = parts.pl && o.skip !== 'pl' && (!o.only || o.only === 'pl') ? parts.pl : null; x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(buf, 0, 0, cv.width, cv.height);
  if (pl) { x.drawImage(headPic(look, pl.c || teamCol(pl.t, pl.ty), true), HX * s, 0, HW * s, HW * s); again(cv, look, () => draw(cv, parts, o)); }
}
/* a head shot, for the option buttons, the calls and choosing a face. near: closer, for beards and expressions */
function head(cv, look, c, no, size = 216, near) {
  const p = headPic(look, c, false), [X, Y, S] = near ? [166, 146, 390] : [50, 10, 620]; cv.width = cv.height = size; const x = cv.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(p, X, Y, S, S, 0, 0, size, size); again(cv, look, () => head(cv, look, c, no, size, near));
}
const centre = k => { const b = k === 'pl' ? [HX + 90, 50, HX + 210, 200] : box[PART[k]]; return `${(b[0] + b[2]) / 2 / W * 100}% ${(b[1] + b[3]) / 2 / H * 100}%`; };
window.Body = { load, need, draw, head, centre, random, START, SKINS, HAIR, BEARD, FACE, TATS, HAIRC, EYES, W, H, ready: () => Object.keys(meta).length - 1 === Object.keys(A).length };
})();
