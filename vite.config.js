import { defineConfig } from 'vite';
import { readdirSync } from 'node:fs';

// Expands <pic name="up" m="up-m" sizes="100vw" alt="..."></pic> into a <picture>.
// Widths come from the files in public/img; `m` is the crop for portrait screens.
const files = readdirSync(new URL('./public/img', import.meta.url));
const size = {
  sky: [4032, 1190], up: [4032, 1890], low: [4032, 1568], teal: [4032, 1500], navy: [4032, 1500], pink: [4032, 1200], sun: [4032, 1500],
  madeira: [4032, 2740], ursa: [2610, 2160], zakynthos: [1920, 2820], sassolungo: [3650, 2080], alanya: [4480, 3000], dusk: [5100, 2869],
  'sky-m': [1800, 990], 'up-m': [1800, 1790], 'low-m': [1800, 1418], 'teal-m': [1800, 1100], 'navy-m': [1800, 1100], 'pink-m': [1800, 900], 'sun-m': [1800, 1100],
  'madeira-m': [1800, 2480], 'dusk-m': [1650, 2869], 'alanya-m': [3400, 5400],
};
const set = (n) => files.map((f) => f.match(new RegExp(`^${n}-(\\d+)\\.avif$`))).filter(Boolean)
  .map((m) => +m[1]).sort((a, b) => a - b).map((w) => `/img/${n}-${w}.avif ${w}w`).join(', ');

const pictures = {
  name: 'pictures',
  transformIndexHtml: {
    order: 'pre',
    handler: (html) => html.replace(/<pic ([^>]*)><\/pic>/g, (_, raw) => {
      const a = Object.fromEntries([...raw.matchAll(/([\w-]+)="([^"]*)"/g)].map((m) => [m[1], m[2]]));
      const [w, h] = size[a.name], sizes = a.sizes ?? '100vw', portrait = '(max-aspect-ratio: 1/1)';
      const box = a.m ? `width="${size[a.m][0]}" height="${size[a.m][1]}"` : ''; // each crop reserves its own height
      if (!set(a.name)) throw new Error(`no images for ${a.name}`);
      return `<picture>${a.m ? `<source media="${portrait}" type="image/avif" srcset="${set(a.m)}" sizes="100vw" ${box}><source media="${portrait}" srcset="/img/${a.m}.webp" ${box}>` : ''}`
        + `<source type="image/avif" srcset="${set(a.name)}" sizes="${sizes}">`
        + `<img src="/img/${a.name}.webp" width="${w}" height="${h}" alt="${a.alt ?? ''}" decoding="async" ${a.eager ? `fetchpriority="${a.eager}"` : 'loading="lazy"'}></picture>`;
    }),
  },
};
export default defineConfig({ plugins: [pictures], build: { assetsInlineLimit: 0 } });
