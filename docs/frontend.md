# Frontend

## Concept

The whole history works like a video, and the visitor holds the playback bar. **Only the visitor moves the timeline.**

```
DESKTOP                                        UP TO 700px
+------------------------------------------+   +----------------------+
| header: logo, selectors, search, filters |   | header               |
+------------------------------------------+   +----------------------+
| stage              scrolls left to right |   | stage   scrolls down |
|                                          |   |                      |
|   2019            2020     <- years      |   |  | |   [  frame  ]   |
|      [ frame ]           [ frame ]       |   |  | o---[         ]   |
|          |                   |           |   |  | |                 |
|   =======o===================o====       |   |  | |   [  frame  ]   |
|   ============o=========== <- rails      |   |  | | o-[         ]   |
|               |                          |   |  | |                 |
|           [ frame ]                      |   |  rails               |
+------------------------------------------+   +----------------------+
| scrubber: previous, next, current event  |   | scrubber             |
|           density curve, year chapters   |   |                      |
+------------------------------------------+   +----------------------+
| footer                                   |   | footer               |
+------------------------------------------+   +----------------------+
```

On screens wider than 900px, an intro panel with the year span sits at the start of the stage, left of the first frame.

The footer is always present: unofficial fan site, not affiliated with COVER Corp., official images and videos belong to COVER Corporation and are removed on request (with a link to the repository's issues), wiki credit and licence. The [rights rules](content.md#rights-and-guidelines) apply to every change.

## Visual direction

A timeline in hololive style, with both a light and a dark theme.

| Element | Rule |
| --- | --- |
| Colours, fonts | `@theme` in `src/styles/global.css` |
| `live` red | only for the playhead, the played part of the chapters, the current event's dot (rail and readout) and the play button on the video cover |
| Accents | they come from the branch. The one exception is the gold of the highlight star |
| Fonts | Dela Gothic One for years, highlight titles and the card title, Zen Kaku Gothic New for everything else |
| Motion | one strong motion, the frame expanding into the event card; the rest is discreet |
| Scrubber | a video player bar: density with one layer per branch, one chapter per year, the playhead knob, the "now playing" line with previous and next, and a preview of the event under the mouse |
| Current event | larger frame with a branch-coloured ring, red dot, other frames dimmed; on the scrubber just the knob. Don't draw red lines across the stage or bar |
| Dimming | other frames at 72% opacity, plus a fade on one side of the stage. Both are deliberate, so keep them when checking the [rights rules](content.md#rights-and-guidelines) |
| Farewells (`graduation`, `contract-end`) | sober: grey frame and ring, muted background, outlined label, without festive effects. Images keep their own colours |
| Logo | `src/assets/logo.svg` (lettering as paths) and `logo-dark.svg`, used up to 700px. Wider screens get their WebP copies |
| Link preview | `public/og.png`, 1280x640, a map of the branches with official portraits. Render it again when the logo or the branches change, and raise `?v=` in `Page.astro` so that caches fetch the new picture |

### Frames

```
     highlight                      every other event
   *+--------------+              +----------+      +-------+
    |              |              |   0.88   |      | 0.66  |
    |              |              +----------+      +-------+
    +--------------+              Zen Kaku bold, size picked by frameSize(id)
    Dela Gothic One title         for rhythm, unrelated to importance
```

Two stickers straddle the top corners of a frame:

```
event                    left corner       right corner
highlight                gold star         
sensitive                crossed-out eye   
highlight + sensitive    gold star         crossed-out eye
```

The star has a navy outline and no disc behind it. The eye (`eye-off`) sits on a grey disc, as sober as a farewell, so you can tell [sensitive events](content.md#sensitive-events) apart once they're shown. The same icon appears next to their checkbox in the filters and next to the "Sensitive event" label in the event card.

On desktop the rails sit `--drop` below the middle to leave room for the stickers, even below a two-line title.

## Structure

**Adding data never requires component changes**: years, density, chapters and tracks are computed from the data.

```mermaid
flowchart LR
    D[("YAML data")] --> L["lib/load.ts<br/>checks, sorts"]
    L --> P["pages/index.astro<br/>pages/search.astro"]
    L --> J["pages/i18n/[lang].json.ts"]
    T["lib/timeline.ts, lib/search.ts<br/>pure functions, tested"] --> P
    T --> S["scripts/player.ts, search.ts, sheet.ts<br/>DOM only"]
    P --> H[Static HTML] --> S
```

```
layouts/Page.astro          head, header (logo, language, theme, GitHub) and footer of both pages

index.astro
├── SearchButton ── SearchForm, Filters                      header
├── Stage
│   └── EventCard ── EventImage ── PortraitGroup
│                └── EventDetails
├── Scrubber
├── EventDialog
└── MobileNotice

search.astro
├── SearchForm
├── SearchResult ── EventImage, EventDetails
└── EventDialog
```

Every internal link and asset goes through `BASE_URL`, because on GitHub Pages the site lives at `/REPO-NAME/`:

```ts
const base = import.meta.env.BASE_URL.replace(/\/?$/, '/');
fetch(`${base}i18n/${lang}.json`);
```

## Timeline behaviour

The stage uses the browser's own horizontal scrolling, so don't simulate it. On mobile, swipe works with the same layout.

```mermaid
flowchart LR
    W["wheel, swipe, arrow keys,<br/>previous / next"] --> V[viewport scroll]
    B[drag the bar] -- "barToTrack" --> V
    V -- "requestAnimationFrame" --> R["render()"]
    R -- "yearPosition" --> Y[large years]
    R -- "trackToBar" --> K[playhead]
    R --> C[current event and readout]
```

| Key | Timeline | Event card open |
| --- | --- | --- |
| ← → | previous, next event | previous, next event |
| ↓ ↑ | previous, next event, with the scrubber focused | |
| Home, End | first, last event | |

On desktop a vertical mouse wheel scrolls the stage sideways.

With JavaScript on, only the events within 20 of the current one are drawn (`isNear`). This keeps opening the event card fast, since a modal dialog restyles everything drawn. Browser find and screen readers reach only those events.

Events are evenly spaced, whatever their dates, so dragging the bar scrolls the stage at a constant rate:

```
dates    2016 ···················· 2017 ·· 2018  2018 2018
stage      ●──────────●──────────●──────────●──────────●
```

A year with very few events is widened on the scrubber to keep its label readable. `timeline.ts` places dates (years, density) on that scale.

The large years are evenly spaced; `yearPosition` moves their layer so the current event's year stays in view, with any filter. Up to 700px they are hidden, since the cards cover them.

### Filters

```mermaid
flowchart LR
    E[all events] --> X{"sensitive?<br/>only if asked for"}
    X --> H{"major only?<br/>keeps highlight"}
    H --> B{"branch<br/>any checked"}
    B --> Y{"type<br/>any checked"}
    Y --> T{"talent<br/>event or its moments[]"}
    T --> S[shown]
    S --> L[draw only the branches shown, close up their lanes]
```

The density curve and the large years follow the filters too. The timeline stays around the current date, unless you pick a talent, in which case it starts from their first event.

[Sensitive events](content.md#sensitive-events) don't just narrow the list like the other filters: they change what the timeline is made of. All the filtering is in `lib/filters.ts`.

| | Box off (default) | Box on |
| --- | --- | --- |
| Positions, rails, density, years, totals, previous and next | as if they didn't exist | they count |
| Page as built | `hidden` on their `li`, so nothing flashes on load | |
| Link to one of them (`#id`) | ticks the box for that visit | opens it |
| "Show all" | leaves the box off | leaves the box on |
| Nothing to show, but hidden events match | a message with a button that ticks the box | |

The scrubber has its year chapters built twice, one set for each state.

The talent filter is kept in the address:

```
/holo-timeline/?talent=tokino-sora#tokino-sora-debut
               └── talent filter ─┘└── open event ┘
```

On a narrow screen a first visit opens a notice that suggests a desktop; closing it is remembered in `localStorage`.

## Search

The magnifier in the header opens a field. Sending it loads `search/`, a plain list of the matching events in date order.

```
/holo-timeline/search/?q=suisei+3d#suisei-3d-debut
                       └─ query ─┘└── open event ┘
```

```mermaid
flowchart LR
    Q["?q="] --> C["cleanQuery"] --> M{"every word in title, summary,<br/>talents or day titles?"}
    M -- yes --> X{"sensitive and<br/>box off?"}
    X -- no --> S[shown]
```

| Rule | Detail |
| --- | --- |
| Language | it searches the text on screen, so it follows the language selector |
| Matching | ignores case, Latin accents and character width |
| The query | anyone can write the address, so only put it on the page with `textContent` or `value` |
| Sensitive events | opt-in as on the timeline: a checkbox on the page, ticked by a link to one of them |
| Without JavaScript | the magnifier is hidden and the page lists nothing |

## Event card

Both pages open it through `scripts/sheet.ts`. Each one hands over its list of events, and previous and next move through the events shown there.

```mermaid
sequenceDiagram
    actor U as Visitor
    participant P as sheet.ts
    participant H as History
    participant D as dialog
    U->>P: click a frame
    P->>H: pushState #35;id
    P->>D: fill, showModal (frame expands)
    U->>D: previous / next, ← →
    P->>H: replaceState #35;id
    U->>D: Esc, close button, backdrop
    P->>H: history.back()
    P->>D: close, focus back on the card
```

Opening a shared `#id` address skips `pushState`, so closing it uses `replaceState`.

```
┌──────────────────────────────┬──────────────┐
│ previous   next        close │              │
├──────────────────────────────┤  moments[]   │
│  video cover or frame image  │  (if any)    │
├──────────────────────────────┤              │
│  date, title, branch, type   │              │
│  summary, talents, sources   │              │
└──────────────────────────────┴──────────────┘
```

Below 900px the moments move between the video and the text. Picking a moment's video replaces the cover.

An event with an official image, video or talent picture shows "© COVER" next to its branch and type.

## Styling

Tailwind CSS 4 through `@tailwindcss/vite`; the theme and all CSS live in `src/styles/global.css`.

```
markup (.astro)     utilities, the default place to style
global.css          tokens, variants, @utility blocks too long for a class name,
                    element defaults, what classes cannot reach (scrollbars, view transitions)
```

| Variant | Applies |
| --- | --- |
| `js:` | with JavaScript on |
| `narrow:` | up to 700px |
| `compact:` | up to 900px |
| `wide:` | from 900px |
| `dark:` | dark scheme on screen |

A later declaration in `global.css` wins over an earlier one.

`narrow:` is one breakpoint written in four places, so change them together:

```
global.css    @custom-variant narrow (@media (max-width: 700px));
player.ts     matchMedia('(max-width: 700px)')
notice.ts     matchMedia('(max-width: 700px)')
Logo.astro    <source media="(max-width: 700px)">
```

Write class names in full, since Tailwind reads the source as text:

```ts
`text-${colour}`                          // produces no CSS
big ? 'text-[1.0625rem]' : 'text-sm'      // works
```

Names such as `frame`, `bar` or `card-title` are hooks for the scripts; their styles are the utilities next to them.

The player also rewrites parts of the DOM, which the classes must survive:

```html
<!-- year spans are recreated under a filter: style them from the parent -->
<div class="years js:*:absolute js:*:font-display">

<!-- the player sets transform inline: translate-* would add to it -->
<div class="played transform-[translateX(-100%)]">
```

## Light and dark

```mermaid
flowchart TD
    A["inline script in head,<br/>before first paint"] --> B{saved in localStorage?}
    B -- no --> S["meta color-scheme = light dark<br/>follows the system"]
    B -- yes --> C["meta color-scheme = light or dark"]
    T[header button] --> O{chosen = system's scheme?}
    O -- yes --> X[clear the saved value] --> S
    O -- no --> V[save it] --> C
```

`global.css` maps the meta tag to the `color-scheme` property. A change of theme or language also reaches the other open tabs, through the `storage` event.

```css
--color-page: light-dark(#eaf6fb, #0e1729);   /* a colour that changes is a light-dark() token */
```

| Need | Use |
| --- | --- |
| text and borders | `ink` |
| surfaces that stay dark under white text or video | `shade` |
| anything that is not a colour | render both: `dark:hidden` and `hidden dark:block` (or `dark:inline`) |

`src/lib/theme.test.ts` checks the contrast of text and branch colours. The `theme-color` tags in the page repeat the two `page` values.

## Motion and accessibility

- Animate only `transform` and `opacity`. When `prefers-reduced-motion` is on, turn off parallax and expansions.
- Without JavaScript the page remains a readable list of events.

```html
<dialog class="sheet" autofocus>             <!-- don't add tabindex, so no focus ring shows on opening;
                                                  Tab reaches the first button; Esc closes -->
<div class="bar" role="slider" tabindex="0"
     aria-valuenow="4" aria-valuetext="September 7, 2017, ...">
<button class="skip" aria-disabled="true">   <!-- at the first or last event shown -->
```

## Images

A frame takes the first image that loads:

```mermaid
flowchart TD
    A["event.image"] -- "missing or fails" --> B["event.youtube thumbnail"]
    B -- "missing or fails" --> C["first youtube in moments[]"]
    C -- "missing or fails" --> S{"how many talents,<br/>moments[] included?"}
    S -- one --> D["that talent's image"]
    S -- several --> G["their images side by side"]
    S -- none --> E["branch colour with the logo's mark"]
    D -- "missing or fails" --> E
    G -- "all missing or failing" --> E
```

```
talents: [azki]                          AZKi's portrait
talents: [], moments[].talents: [azki]   AZKi's portrait
talents: [omaru-polka, takane-lui]       both, side by side
```

For an event with several talents, still look for an official group picture of that very event, since it comes first. Don't go looking for one when the event is a farewell, a suspension or a change of management.

The last step is the `before:frame-mark` layer in `EventImage.astro`, large and faint in a corner, always there under the image. When that's all there is, the media area in the dialog becomes a low band.

A sensitive event has no candidates and no portraits in its cast, so it always shows that last step.

An external image can vanish at any time, so move on to the next one and don't leave a gap. Use `loading="lazy"` and fixed dimensions.

An image taller than it is wide, such as a poster, is cut from the top. Don't put CSS filters on any of them.

### Several talents

`groupPortraits` in `lib/timeline.ts` picks the portraits and `PortraitGroup.astro` draws them. The card, the preview on the bar and the dialog share that markup, and the width of each frame decides how many columns it shows:

```
frame at least 160px      120 to 160px           under 120px
+----+----+----+----+     +-----+-----+-----+    +-------+-------+
| 1  | 2  | 3  | 4  |     |  1  |  2  |  4  |    |   1   |   4   |
|    |    |    | +4 |     |     |     | +5  |    |       |   +6  |
+----+----+----+----+     +-----+-----+-----+    +-------+-------+
nepox-ariake-arena: 8 talents
```

| Rule | Detail |
| --- | --- |
| Which four | spread along the cast, first and last included, among the talents with an `image` |
| `+N` | every talent not on screen, including those without an `image`. Bottom right, below the faces |
| A portrait fails to load | its column goes, the others share the room and `+N` goes up |
| `graduation`, `contract-end`, or `wholeCast: true` | only if the cast is four at most and all of it fits with a portrait. Otherwise the mark, without `+N` |
| `sensitive` | nobody |

The group is the last resort: when the event has a picture or a video, it waits in a `<template>` that `scripts/images.ts` unpacks once all of those have failed.

Each artwork is framed differently, so `portraitStyle` scales and moves it using [faces.yaml](content.md#talent): the eyes sit at 36% of the frame's height and the chin 12% below them. Scaling is the same on both axes and the column does the cropping.

### YouTube thumbnails

```
https://i.ytimg.com/vi/ID/hqdefault.jpg       480x360, black bars: object-fit: cover at 16:9    all frames
https://i.ytimg.com/vi/ID/maxresdefault.jpg   1280x720                                          highlight frames and video cover, tried first
```

A missing `maxresdefault.jpg` returns a grey 120x90 placeholder, which `onerror` alone won't catch. Check on `load` (example id: `WTU3TIZRUCM`):

```ts
const isPlaceholder = (img: HTMLImageElement) => img.dataset.kind === 'thumbnail' && img.naturalWidth <= 120;
```

## Video player

Only create the iframe when the visitor clicks:

```ts
iframe.referrerPolicy = 'strict-origin-when-cross-origin'; // without a referrer: error 153
iframe.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1`;
```

YouTube's rules shape the markup around it:

| Rule | How `EventDialog.astro` keeps it |
| --- | --- |
| player at least 200x200px, from 320px up and in landscape | `min-h-[200px]` on `.sheet-media` |
| nothing on top of the player | the header stops being sticky while there is an iframe |
| thumbnails lose only their black bars | the cover stays 16:9 inside the media box, whatever its shape |
| the card opens the event, the cover plays the video | frames in the timeline have no play button |
