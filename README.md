# travel-landing

A one-page concept site for **Overcliff**, an invented small-group walking company. Torn paper opens onto a real coast; on scroll the sheets part at different speeds, the sun goes down and the next landscape shows underneath.

Overcliff does not exist. The enquiry form is checked in the browser and sends nothing.

## Run it

Needs Node 20.19 or newer.

```sh
npm install
npm run dev      # local server
npm run build    # static site in dist/
npm run preview  # serve dist/
```

The build uses the optimised images committed in `public/img`. It downloads nothing.

## How it is made

- Static HTML, CSS and JavaScript built with Vite. GSAP ScrollTrigger drives the scroll scenes, Lenis smooths the scroll.
- `index.html` uses a small `<pic>` tag that `vite.config.js` expands into a responsive `<picture>`: AVIF sizes up to 3840px or more, one WebP fallback, and separate crops for portrait screens.
- Every torn edge comes from one photograph of torn paper. `build/paper.mjs` reads the edge, the fibres and the white core from its pixels and applies them to photos and coloured sheets. No edge is drawn or generated.
- With reduced motion, or without JavaScript, the hero does not pin and nothing moves. The second landscape simply follows it.

## Rebuild the images (optional)

```sh
npm run bake            # all images
npm run bake -- up low  # only some
```

This fetches the full-size originals from Pexels into `src/originals` (not committed) and writes `public/img`. It refuses to upscale.

Photo sources and licences are in [CREDITS.md](CREDITS.md).
