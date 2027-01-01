# Frontend

## Concept and visual direction

The whole history is one video and the visitor holds the playback bar: a horizontal stage of event "frames" with large years behind them, and a fixed scrubber with years as chapters, an event density curve and one track per branch. Only the visitor moves the timeline.

- A control room, bright by day and dark by night. Colours and fonts are set in `src/styles/global.css`: `--live` red is for the playhead, the current event and the video play button, every other accent comes from the branch.
- The logo is `src/assets/logo.svg`, lettering drawn as paths, with `logo-dark.svg` for the dark scheme and WebP copies of both. `public/og.png` (1200x630, the dark logo centred on the dark `--bg`) is the image of link previews: render it again when the logo changes. Dela Gothic One for years and event titles, Zen Kaku Gothic New for text; these two cover Japanese.
- One strong motion, the frame expanding into the event card; the rest is discreet.
- The scrubber reads as a video player bar: density, then the track cut into one chapter per year, the playhead knob on it, and the "now playing" line with previous and next. No play button: only the visitor moves the timeline.
- `highlight` events are one type: always the largest frame, with a gold star sticker (navy outline, no disc behind) straddling its top left corner; on desktop the rails sit `--drop` below the middle to leave room above for it, under a two-line title too (no play symbol there: it reads as a video). The other frames take one of two smaller sizes, scattered by `frameSize` for rhythm, with no link to importance. Titles of highlights use Dela Gothic One, the others Zen Kaku Gothic New bold.
- The current event is marked by its larger frame and red dot, the scrubber's position by the knob alone. No red lines across the stage or the bar.
- Departures are sober: muted colour, no festive effects.

## Structure

- **Adding data never requires component changes.** Years, density, chapters and tracks are computed from the data.
- Calculations live in `src/lib/timeline.ts` as pure functions with tests. `src/scripts/player.ts` handles the DOM only.
- The stage uses native horizontal scrolling, never simulated. On mobile, swipe works with the same layout.
- Events are evenly spaced on the track and on the scrubber, so dragging the bar scrolls the stage at a constant rate; a year with very few events is widened to keep its label readable. `timeline.ts` places dates (years, density) on that scale.
- The large years are evenly spaced. `yearPosition` moves their layer so that the year of the current event stays in view, with any filter.
- Every internal link and asset goes through `import.meta.env.BASE_URL`: on GitHub Pages the site lives at `/REPO-NAME/`.
- The talent filter matches the event's `talents` and those of its `moments`, and is kept in the address as `?talent=ID`.
- Under any filter, the stage draws only the branches of the events shown and closes up their lanes.
- The footer is always present: unofficial fan site, not affiliated with COVER Corp., rights belong to their owners, wiki credit and licence.

## Light and dark

- The site follows the system. The header button saves the opposite scheme in `localStorage`; going back to the system's scheme clears the saved value.
- `<meta name="color-scheme">` holds the current choice (`light dark`, `light` or `dark`) and `global.css` maps it to the `color-scheme` property. An inline script in the `<head>` restores it before the first paint.
- A colour that changes is a token written with `light-dark()`. Use `--ink` for text and borders, and `--shade` for surfaces that stay dark under white text or video.
- For anything that is not a colour, render both versions with the classes `on-light` and `on-dark`.
- `src/lib/theme.test.ts` checks the contrast of text and branch colours. The `theme-color` tags in the page repeat the two `--bg` values.

## Motion and accessibility

- Animate only `transform` and `opacity`. With `prefers-reduced-motion`: no parallax or expansions.
- Without JavaScript the page remains a readable list of events.
- Event card: a `<dialog>` element with correct focus handling, closed by Esc. It carries `autofocus` itself, so no button shows a focus ring on opening and Tab reaches the first one; it takes no `tabindex`. Scrubber: `role="slider"` with a readable value; previous and next take `aria-disabled` at the first and last event shown.

## Images and video

- **Frame image**, in order: `image`, `youtube`, first `youtube` in `moments`, first talent's `image`, then the branch colour with the logo's mark, large and faint in a corner (`.frame::before`, always there under the image). The title is written under the frame, as on every card; in the dialog the media area becomes a low band. An external image can vanish at any time: on failure, move to the next one without leaving a gap. Use `loading="lazy"` and fixed dimensions.
- **YouTube thumbnails** load straight from `https://i.ytimg.com/vi/ID/`. Small frames: `hqdefault.jpg` (480x360 with black bars, crop to 16:9 with `object-fit: cover`). Large frames and card: `maxresdefault.jpg` (1280x720).
- A missing `maxresdefault.jpg` returns a grey 120x90 placeholder, so `onerror` alone misses it: on `load`, check `naturalWidth <= 120` and switch to `hqdefault.jpg`. Real example: `WTU3TIZRUCM`.
- **Player**: create the iframe on click only, from `www.youtube-nocookie.com/embed/ID` with `referrerpolicy="strict-origin-when-cross-origin"`. Without a referrer the player fails with error 153.
