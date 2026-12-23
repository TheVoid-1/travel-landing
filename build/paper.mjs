// Turns one photograph of torn paper (Pexels 18655049, 5304 x 8000) into reusable
// torn edges. No edge is generated: alpha, fibres, white core and creases are all
// read from the photo's own pixels, at its own scale.
import sharp from 'sharp';

const SRC = new URL('../src/originals/18655049.jpg', import.meta.url).pathname;
export const TEARS = { a: [700, 1700], b: [1700, 2700], c: [4700, 5400], d: [6650, 7230] };
const CLEAN = [5500, 6740]; // rows of black paper without a tear, used for creases
const MEAN = 36;
const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

const { data: P, info } = await sharp(SRC).removeAlpha().raw().toBuffer({ resolveWithObject: true });
export const PW = info.width;
const lum = (x, y) => { const i = (y * PW + x) * 3; return 0.3 * P[i] + 0.59 * P[i + 1] + 0.11 * P[i + 2]; };
const white = (x, y) => clamp((lum(x, y) - 62) / 100);

// Crease and grain map for a sheet surface, 1 = neutral. Mirrored past the clean area.
export function grain(x, y, k = 0.3) {
  const h = CLEAN[1] - CLEAN[0];
  let yy = y % (2 * h); if (yy >= h) yy = 2 * h - 1 - yy;
  let xx = x % (2 * PW); if (xx >= PW) xx = 2 * PW - 1 - xx;
  return clamp(1 + k * (lum(xx, CLEAN[0] + yy) - MEAN) / MEAN, 0.66, 1.5);
}

// One torn edge in edge-local space: u runs along the edge, d runs into the sheet.
export function edge({ tear, x0 = 0, len, flipX = false, under = false, pad = 60 }) {
  const [y0, y1] = TEARS[tear], n = y1 - y0;
  const sx = (u) => { const x = Math.min(PW - 1, x0 + u); return flipX ? PW - 1 - x : x; };
  const sy = (d) => (under ? y1 - 1 - d : y0 + d);
  const top = new Float32Array(len), bot = new Float32Array(len);
  for (let u = 0; u < len; u++) {
    let run = 0, s = -1, e = -1;
    for (let d = 0; d < n; d++) {
      if (white(sx(u), sy(d)) > 0.5) { if (++run === 12 && s < 0) s = d - 11; if (s >= 0) e = d; }
      else { if (s >= 0 && d - e > 26) break; run = 0; }
    }
    top[u] = s; bot[u] = e;
  }
  const med = (arr, r) => { const o = new Float32Array(len); for (let u = 0; u < len; u++) { const w = []; for (let k = -r; k <= r; k += 3) { const v = arr[clamp(u + k, 0, len - 1)]; if (v >= 0) w.push(v); } w.sort((a, b) => a - b); o[u] = w.length ? w[w.length >> 1] : 0; } return o; };
  const mt = med(top, 45), mb = med(bot, 45);
  for (let u = 0; u < len; u++) { if (top[u] < 0 || Math.abs(top[u] - mt[u]) > 70) top[u] = mt[u]; if (bot[u] < 0 || Math.abs(bot[u] - mb[u]) > 70) bot[u] = mb[u]; }
  let min = 1e9; for (const v of top) if (v < min) min = v;
  const shift = min - pad;
  return {
    top: (u) => top[u] - shift,
    // a: sheet coverage, w: bare white core, r/g/b: core colour, t: local crease, m: how far t applies
    at(u, d, o) {
      const y = d + shift, tp = top[u], bt = bot[u];
      if (y > bt + 220) { o.a = 1; o.w = 0; o.m = 0; return; }
      if (y < tp - 46 || y < 0) { o.a = 0; o.w = 1; o.m = 0; o.r = 240; o.g = 233; o.b = 234; return; }
      const X = sx(u), Y = clamp(sy(y | 0), 0, 7999), w = white(X, Y), i = (Y * PW + X) * 3;
      o.a = y >= tp ? Math.max(w, smooth(tp - 1, tp + 12, y)) : w;
      const inRim = 1 - smooth(bt + 2, bt + 34, y);
      o.w = y < tp + 12 ? Math.max(w, 1 - smooth(tp + 4, tp + 12, y)) : w * inRim;
      // below full coverage the pixel is half background: use clean core colour, never the dark mix
      const k = y < tp + 12 ? smooth(0.75, 1, w) : 1;
      const l = lum(X, Y), f = w > 0.9 ? 1 : 0;
      o.r = k * f * P[i] + (1 - k * f) * 236; o.g = k * f * P[i + 1] + (1 - k * f) * 229; o.b = k * f * P[i + 2] + (1 - k * f) * 230;
      o.t = clamp(1 + 0.3 * (l - MEAN) / MEAN, 0.7, 1.35);
      o.m = (1 - smooth(bt + 50, bt + 220, y)) * smooth(bt + 2, bt + 10, y);
    },
  };
}

// Builds an RGBA sheet. fill is a colour [r,g,b] or a raw photo {data,width,height}.
export async function sheet({ W, H, fill, edges, k = 0.3, seed = 0, fadeTo = null }) {
  const out = Buffer.alloc(W * H * 4), E = Object.entries(edges).map(([side, e]) => [side, edge({ ...e, len: side === 'top' || side === 'bottom' ? W : H })]);
  const o = { a: 1, w: 0, r: 0, g: 0, b: 0, t: 1, m: 0 }, colour = Array.isArray(fill);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let a = 1, w = 0, r = 0, g = 0, b = 0, t = 1, m = 0;
    for (const [side, e] of E) {
      const u = side === 'top' || side === 'bottom' ? x : y;
      const d = side === 'top' ? y : side === 'bottom' ? H - 1 - y : side === 'left' ? x : W - 1 - x;
      e.at(u, d, o); a *= o.a;
      if (o.w > w) { w = o.w; r = o.r; g = o.g; b = o.b; }
      if (o.m > m) { m = o.m; t = o.t; }
    }
    if (a <= 0.004) continue;
    const i = (y * W + x) * 4;
    let G = grain(x + seed, y + seed, k); if (m) G = G * (1 - m) + (1 + (t - 1) * k / 0.3) * m;
    if (fadeTo) { const f = fadeTo === 'bottom' ? smooth(H, H - 420, y) : smooth(0, 420, y); G = 1 + (G - 1) * f; }
    let R, Gg, B;
    if (colour) [R, Gg, B] = fill; else { const j = (y * W + x) * 3; R = fill.data[j]; Gg = fill.data[j + 1]; B = fill.data[j + 2]; }
    out[i] = clamp((R * G) * (1 - w) + r * w, 0, 255); out[i + 1] = clamp((Gg * G) * (1 - w) + g * w, 0, 255);
    out[i + 2] = clamp((B * G) * (1 - w) + b * w, 0, 255); out[i + 3] = a * 255;
  }
  // Lint on the photographed backdrop is not part of the sheet: drop specks with no paper around them, keep attached fibres
  const A = Buffer.alloc(W * H); for (let i = 0; i < A.length; i++) A[i] = out[i * 4 + 3];
  const near = await sharp(A, { raw: { width: W, height: H, channels: 1 } }).blur(7).toColourspace('b-w').raw().toBuffer();
  for (let i = 0; i < A.length; i++) if (A[i]) out[i * 4 + 3] = A[i] * smooth(0.07, 0.2, near[i] / 255);
  return { data: out, width: W, height: H };
}

// Contact shadow plus a wider soft one, baked under the sheet. grow adds room around it.
export async function withShadow(input, { grow = {}, dy = 10, soft = 34, strength = 0.42 } = {}) {
  const s = await input;
  const { top = 0, right = 0, bottom = 0, left = 0 } = grow, W = s.width + left + right, H = s.height + top + bottom;
  const A = Buffer.alloc(s.width * s.height); for (let i = 0; i < A.length; i++) A[i] = s.data[i * 4 + 3];
  const ext = { top, right, bottom, left, extendWith: 'copy' }, blank = { top, right, bottom, left, background: { r: 0, g: 0, b: 0 } };
  const plate = await sharp(A, { raw: { width: s.width, height: s.height, channels: 1 } }).extend(grow.keep ? ext : blank).toColourspace('b-w').raw().toBuffer();
  const mk = (sig) => sharp(plate, { raw: { width: W, height: H, channels: 1 } }).blur(sig).toColourspace('b-w').raw().toBuffer();
  const [s1, s2] = await Promise.all([mk(5), mk(soft)]);
  const out = Buffer.alloc(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4, sxp = x - left, syp = y - top;
    const yy = clamp(y - dy, 0, H - 1), y2 = clamp(y - 3, 0, H - 1);
    const sh = 1 - (1 - 0.3 * s1[y2 * W + x] / 255) * (1 - strength * s2[yy * W + x] / 255);
    let a = 0, j = -1; if (sxp >= 0 && syp >= 0 && sxp < s.width && syp < s.height) { j = (syp * s.width + sxp) * 4; a = s.data[j + 3] / 255; }
    const oa = a + sh * (1 - a); if (oa < 0.004) continue;
    const q = (sh * (1 - a)) / oa, p = a / oa; // shadow ink is deep navy, not grey
    out[i] = (j < 0 ? 0 : s.data[j] * p) + 8 * q; out[i + 1] = (j < 0 ? 0 : s.data[j + 1] * p) + 14 * q; out[i + 2] = (j < 0 ? 0 : s.data[j + 2] * p) + 34 * q; out[i + 3] = oa * 255;
  }
  return { data: out, width: W, height: H };
}
