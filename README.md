# kahraman website

Astro landing page for `kahraman.apphane.dev`. This orphan `website` branch is
independent of the npm package on `main`.

## Run and check

```sh
mise run dev -- --host 0.0.0.0
mise run build
mise run check
```

`build` and `dev` prepare the silent film first. `check` builds the site and tests
the rendered video element, playback attributes, accessible description, local
assets, palette, still pictures, reported line number, and film checksum. It does not run Astro type diagnostics.

## The week

The opening scene plays by itself. One sign-in test lives through a working week:

1. Monday: you write the test and it passes.
2. Tuesday: the page is redesigned and the same test passes.
3. Wednesday: the button loses its accessible name and the test fails there.
4. Thursday: `aria-label` gives the name back.
5. Friday: the page ships.

The actor is the `I` from the mark. Its dot points at the control that each step
finds. The scene is a scripted illustration. It does not load Storybook.

`src/data/week.ts` holds the steps, captions and line numbers. The scene, the
stills and the first example read from it. The frame list is in
`src/components/Week.astro`. Each frame holds the full state of the picture.

The story stops on Friday. It holds while it is off screen. Visitors can pause it
or choose a day, but they do not need to. With reduced motion or without
JavaScript, the page shows the same story as five still pictures.

## Identity and film

`public/brand/tokens.json` is the palette. Each weekday has a colour. Ink and
vermilion make the `I.` mark. Keep `tokens.css` in step, the site test compares
them. The mark keeps the shape from `main`, but the colours are new here.

Titles use Anybody, text uses Familjen Grotesk and code uses IBM Plex Mono. Their
licenses are in `public/brand/licenses/`. `node scripts/social-card.mjs <chrome>`
draws the social card from the running site.

The film and its poster still use the earlier paper-and-cobalt palette from `main`.

`src/data/film.json` identifies the reviewed film and its SHA-256. The media task
fetches the public release, validates its exact bytes, and writes it to
`public/media/kahraman-silent.mp4`. The built website serves that first-party
file. It does not send visitors to a GitHub release download or use an expiring
GitHub attachment URL. Cached media must match the same checksum.

The native player has controls, inline playback, a poster, and metadata-only
preloading. It does not autoplay. The 32-second film has zero audio tracks. A
text summary describes each scene for people who cannot watch it.

To publish a later film, update the manifest, poster, and tests together. Keep
large rendered MP4s out of Git.

## Deploy

A fast-forward push to `website` runs `.github/workflows/deploy.yml`. It builds
with mise and deploys `dist/` to Cloudflare Pages project `kahraman-website`,
production branch `main`. The public site is `kahraman.apphane.dev`.
