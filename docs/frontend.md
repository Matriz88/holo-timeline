# Frontend

Visual direction and interaction design are in `PROGETTO.md`.

## Structure

- **Adding data never requires component changes.** Years, density, chapters and tracks are computed from the data.
- Calculations live in `src/lib/timeline.ts` as pure functions with tests. `src/scripts/player.ts` handles the DOM only.
- The stage uses native horizontal scrolling, never simulated. On mobile, swipe works with the same layout.
- Events are evenly spaced on the track; on the scrubber, position is proportional to time. `timeline.ts` converts between the two.
- Every internal link and asset goes through `import.meta.env.BASE_URL`: on GitHub Pages the site lives at `/REPO-NAME/`.
- The footer is always present: unofficial fan site, not affiliated with COVER Corp., rights belong to their owners, wiki credit and licence.

## Motion and accessibility

- Animate only `transform` and `opacity`. With `prefers-reduced-motion`: no parallax, autoplay or expansions.
- Without JavaScript the page remains a readable list of events.
- Event card: a `<dialog>` element with correct focus handling, closed by Esc. Scrubber: `role="slider"` with a readable value.

## Images and video

- **Frame image**, in order: `image`, `youtube`, first `youtube` in `moments`, first talent's `image`, then a typographic frame in the branch colour. An external image can vanish at any time: on failure, move to the next one without leaving a gap. Use `loading="lazy"` and fixed dimensions.
- **YouTube thumbnails** load straight from `https://i.ytimg.com/vi/ID/`. Small frames: `hqdefault.jpg` (480x360 with black bars, crop to 16:9 with `object-fit: cover`). Large frames and card: `maxresdefault.jpg` (1280x720).
- A missing `maxresdefault.jpg` returns a grey 120x90 placeholder, so `onerror` alone misses it: on `load`, check `naturalWidth <= 120` and switch to `hqdefault.jpg`. Real example: `WTU3TIZRUCM`.
- **Player**: create the iframe on click only, from `www.youtube-nocookie.com/embed/ID` with `referrerpolicy="strict-origin-when-cross-origin"`. Without a referrer the player fails with error 153.
