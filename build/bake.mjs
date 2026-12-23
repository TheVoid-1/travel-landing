import sharp from 'sharp';
import { mkdir, writeFile, access } from 'node:fs/promises';
import { cpus } from 'node:os';
import photos from './photos.json' with { type: 'json' };

const root = new URL('..', import.meta.url).pathname, SRC = root + 'src/originals/', OUT = root + 'public/img/';
await mkdir(SRC, { recursive: true }); await mkdir(OUT, { recursive: true });

// Originals are not committed: fetch any that are missing from Pexels at full size.
await Promise.all(Object.keys(photos).map(async (id) => {
  const f = SRC + id + '.jpg';
  try { await access(f); } catch {
    const r = await fetch(`https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg`);
    if (!r.ok) throw new Error(`Pexels ${id}: ${r.status}`);
    await writeFile(f, Buffer.from(await r.arrayBuffer())); console.log('fetched', id);
  }
}));
const { sheet, withShadow, grain } = await import('./paper.mjs');

const PINK = [240, 164, 190], TEAL = [21, 124, 134], NAVY = [16, 33, 66], SUN = [255, 92, 40];
const only = process.argv.slice(2);

async function photo(id, { x = 0, y = 0, w, h, scale = 1 }) { // scale is never above 1
  if (scale > 1) throw new Error('upscale refused');
  const meta = await sharp(SRC + id + '.jpg').metadata();
  let p = sharp(SRC + id + '.jpg').removeAlpha();
  if (scale < 1) p = sharp(await p.resize(Math.round(meta.width * scale)).png({ compressionLevel: 1 }).toBuffer());
  const { data, info } = await p.extract({ left: x, top: y, width: w, height: h }).raw().toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height };
}
async function save(name, img, widths, q = 58, webp = true) {
  const raw = { width: img.width, height: img.height, channels: img.channels ?? 4 };
  const list = widths.filter((w) => w <= img.width);
  await Promise.all(list.map(async (w) => {
    const base = () => sharp(img.data, { raw }).resize(w, null, { kernel: 'lanczos3' });
    await base().avif({ quality: q, effort: 3 }).toFile(`${OUT}${name}-${w}.avif`);
  }));
  if (!webp) return console.log(name);
  const fb = list.find((w) => w <= 1600) ?? list.at(-1); // one WebP for browsers without AVIF
  await sharp(img.data, { raw }).resize(fb).webp({ quality: 80, alphaQuality: 90 }).toFile(`${OUT}${name}.webp`);
  console.log(name, img.width + 'x' + img.height, list.join(' '));
}
const D = [3840, 2560, 1600], M = [1800, 1200, 800], A = '14784814';
const all = { top: 90, right: 90, bottom: 90, left: 90 };
// strip(): a coloured sheet with one torn edge that settles into flat colour, so CSS can carry on from it
const strip = (W, H, fill, side, e, o = {}) => sheet({ W, H, fill, fadeTo: side === 'top' ? 'bottom' : 'top', ...o, edges: { [side]: { pad: side === 'top' ? 110 : 60, under: side === 'bottom', ...e } } });
const over = { dy: -12, soft: 44 }, hang = { grow: { bottom: 90 }, dy: 18 };

const jobs = {
  // Hero: a pink sky sheet, the coast photo torn in two (both halves share the photo's coordinates), two front sheets
  sky: async () => save('sky', await withShadow(strip(4032, 1100, PINK, 'bottom', { tear: 'b', x0: 0 }, { seed: 300 }), hang), D),
  up: async () => save('up', await withShadow(sheet({ W: 4032, H: 1800, k: 0.12, fill: await photo(A, { w: 4032, h: 1800 }), edges: { top: { tear: 'a', x0: 620 }, bottom: { tear: 'd', x0: 900, under: true } } }), hang), D),
  low: async () => save('low', await withShadow(sheet({ W: 4032, H: 1568, k: 0.12, fill: await photo(A, { y: 700, w: 4032, h: 1568 }), edges: { top: { tear: 'c', x0: 700 } } }), { dy: -8 }), D),
  teal: async () => save('teal', await withShadow(strip(4032, 1500, TEAL, 'top', { tear: 'c', x0: 560, flipX: true }), over), D),
  navy: async () => save('navy', await withShadow(strip(4032, 1500, NAVY, 'top', { tear: 'a', flipX: true }, { seed: 700, k: 0.45 }), over), D),
  // The same sheets for phones: a narrower window of the same paper, so fibres stay in scale
  'sky-m': async () => save('sky-m', await withShadow(strip(1800, 900, PINK, 'bottom', { tear: 'b', x0: 300 }, { seed: 300 }), hang), M),
  'up-m': async () => save('up-m', await withShadow(sheet({ W: 1800, H: 1700, k: 0.12, fill: await photo(A, { x: 1150, w: 1800, h: 1700 }), edges: { top: { tear: 'a', x0: 700 }, bottom: { tear: 'd', x0: 900, under: true } } }), hang), M),
  'low-m': async () => save('low-m', await withShadow(sheet({ W: 1800, H: 1418, k: 0.12, fill: await photo(A, { x: 1150, y: 850, w: 1800, h: 1418 }), edges: { top: { tear: 'c', x0: 2700 } } }), { dy: -8 }), M),
  'teal-m': async () => save('teal-m', await withShadow(strip(1800, 1100, TEAL, 'top', { tear: 'b', x0: 700 }), over), M),
  'navy-m': async () => save('navy-m', await withShadow(strip(1800, 1100, NAVY, 'top', { tear: 'a', x0: 0, flipX: true }, { seed: 700, k: 0.45 }), over), M),
  // Section edges further down
  pink: async () => save('pink', await withShadow(strip(4032, 1200, PINK, 'top', { tear: 'd', x0: 600, flipX: true }, { seed: 900 }), over), D),
  'pink-m': async () => save('pink-m', await withShadow(strip(1800, 900, PINK, 'top', { tear: 'd', x0: 2600, flipX: true }, { seed: 900 }), over), M),
  sun: async () => save('sun', await withShadow(strip(4032, 1500, SUN, 'top', { tear: 'b', x0: 700, flipX: true }, { seed: 1500 }), over), D),
  'sun-m': async () => save('sun-m', await withShadow(strip(1800, 1100, SUN, 'top', { tear: 'b', x0: 2300, flipX: true }, { seed: 1500 }), over), M),
  // Places
  madeira: async () => save('madeira', await withShadow(sheet({ W: 4032, H: 2560, k: 0.12, fill: await photo('19952297', { x: 60, y: 260, w: 4032, h: 2560, scale: 0.78 }), edges: { top: { tear: 'd', x0: 1000 }, bottom: { tear: 'a', x0: 900, under: true } } }), { ...hang, grow: { top: 90, bottom: 90 } }), D),
  'madeira-m': async () => save('madeira-m', await withShadow(sheet({ W: 1800, H: 2300, k: 0.12, fill: await photo('19952297', { x: 560, y: 80, w: 1800, h: 2300, scale: 0.62 }), edges: { top: { tear: 'd', x0: 2600 }, bottom: { tear: 'a', x0: 2200, under: true } } }), { ...hang, grow: { top: 90, bottom: 90 } }), M),
  ursa: async () => save('ursa', await withShadow(sheet({ W: 2520, H: 1980, k: 0.12, fill: await photo('5937248', { x: 540, y: 60, w: 2520, h: 1980, scale: 0.75 }), edges: { top: { tear: 'c', x0: 600 }, bottom: { tear: 'd', x0: 2300, under: true }, left: { tear: 'a', x0: 2300 } } }), { grow: { top: 90, bottom: 90, left: 90 }, dy: 18 }), [2610, 1600, 1000]),
  zakynthos: async () => save('zakynthos', await withShadow(sheet({ W: 1740, H: 2640, k: 0.12, fill: await photo('18664364', { x: 100, y: 150, w: 1740, h: 2640, scale: 0.5 }), edges: { top: { tear: 'b', x0: 200 }, right: { tear: 'a', x0: 1700, under: true }, bottom: { tear: 'c', x0: 2500, under: true }, left: { tear: 'd', x0: 700 } } }), { grow: all, dy: 18 }), [1920, 1280, 800]),
  sassolungo: async () => save('sassolungo', await withShadow(sheet({ W: 3560, H: 1900, k: 0.12, fill: await photo('28217964', { x: 0, y: 300, w: 3560, h: 1900, scale: 0.56 }), edges: { top: { tear: 'a', x0: 1600 }, right: { tear: 'd', x0: 2900, under: true }, bottom: { tear: 'b', x0: 0, under: true } } }), { grow: { top: 90, right: 90, bottom: 90 }, dy: 18 }), [3650, 2400, 1600, 1000]),
  // Plain full-frame photos
  dusk: async () => save('dusk', { ...await photo('40449434', { w: 5100, h: 2869 }), channels: 3 }, [4480, ...D], 60),
  'dusk-m': async () => save('dusk-m', { ...await photo('40449434', { x: 250, w: 1650, h: 2869 }), channels: 3 }, M, 62),
  alanya: async () => save('alanya', { ...await photo('36063450', { y: 100, w: 4480, h: 3000 }), channels: 3 }, D),
  'alanya-m': async () => save('alanya-m', { ...await photo('36063450', { x: 700, w: 3400, h: 5400 }), channels: 3 }, M),
  // Paper grain for the flat parts of each sheet: black or white ink with alpha, mirrored so it tiles
  grain: async () => {
    const w = 1024, h = 1240, W = w * 2, H = h * 2, data = Buffer.alloc(W * H * 4);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const t = grain((x < w ? x : W - 1 - x) + 1800, y < h ? y : H - 1 - y, 0.3), i = (y * W + x) * 4;
      if (t > 1) { data.fill(255, i, i + 3); data[i + 3] = (t - 1) * 255; } else data[i + 3] = (1 - t) * 255;
    }
    await save('grain', { data, width: W, height: H }, [2048], 24, false);
  },
};
sharp.concurrency(Math.max(1, cpus().length));
for (const [n, f] of Object.entries(jobs)) if (!only.length || only.includes(n)) await f();
