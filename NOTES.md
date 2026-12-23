# Overcliff (travel landing): paused

Fictional small-group walking company. Headline: "Follow the edge".

## State
- Done: photo selection, credits, palette, type choice, image pipeline (`build/paper.mjs`, `build/bake.mjs`).
- The pipeline cuts real torn edges out of one 5304px paper photo and applies them to photos and coloured sheets. It refuses to upscale.
- The baked images were only checked as reduced contact sheets. Edges have not been checked at 100% yet.
- Not started: the page itself (HTML, CSS, scroll motion, form), browser tests, deployment.
- Images are not committed. `npm install && npm run bake` downloads the originals from Pexels and rebuilds `public/img` (about 45 MB). The download step has not been run yet; local runs used originals already on disk.

## Design
- Pink #F0A4BE, teal #157C86, navy #102142, sun #FF5C28, white paper core.
- Gasoek One for display, Familjen Grotesk for text.
- Photos: see CREDITS.md. The hero photo's page says only "Greece", so do not name a more exact place.

## Next steps
1. Bake Ursa without its right-hand tear so it can bleed off the page. Add a 4480px size of the dusk photo.
2. Hero, pinned. Back to front: dusk photo, pink sky, sun, headline, upper photo half, lower half, teal, navy. On scroll the front sheets drop, the photo halves part, and the sun sinks through the gap.
3. Places on pink, then teal: Madeira full width, Ursa off the right, Zakynthos tall across the colour change, Sassolungo off the left.
4. Alanya photo, orange form sheet (validation only, says nothing is sent), navy footer.
5. Reduced motion: no pinning, dusk photo simply follows the hero.
6. Screenshots at 3840x2160, 1440 and 390x844; at least two rounds of fixes; check edges at 100%.
7. Vercel preview, not production.

## Blocker
Vercel returned 403 forbidden for team scope `me-3c69`. The user must approve access through a fresh link from the Vercel connector's `authorize_team_access`; links last 10 minutes.
