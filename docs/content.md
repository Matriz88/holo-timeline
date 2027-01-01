# Data and content

## Where data lives

```
src/
├── content.config.ts          schema
├── content/events/YEAR.yaml   events, one file per year (2022.yaml is a good model)
├── data/branches.yaml         branches
├── data/talents.yaml          talents
├── data/faces.yaml            where the face is in each talent's artwork
└── lib/load.ts                cross-file checks
```

```mermaid
flowchart LR
    Y["YEAR.yaml"] -- "events[]" --> E[Event]
    E -- "moments[]" --> M[Moment]
    E -- "branch" --> B[Branch]
    E -- "talents[]" --> T[Talent]
    M -- "talents[]" --> T
    T -- "branch" --> B
```

A branch can also point at another branch, with the optional `mergesInto`: the one it ended up inside.

```mermaid
flowchart LR
    A["inonaka-music<br/>ends 2022-04-01"] -- mergesInto --> H[hololive]
```

## Event

```yaml
year: 2020
events:
  - id: suisei-3d-debut
    date: "2020-03-01"
    title: "Hoshimachi Suisei goes 3D"
    summary: "Suisei reveals a first official 3D model on stream."
    type: live
    branch: hololive
    moments:
      - date: "2020-03-01"
        title: "Hoshimachi Suisei 3D debut"
        talents: [hoshimachi-suisei]
        youtube: FZnG1t34wCs
    sources:
      - "https://hololive.wiki/wiki/Hoshimachi_Suisei"
```

| Field | Required | Rule |
| --- | --- | --- |
| `id` | yes | `a-z 0-9 -`. It is the shareable address, so don't change it once published |
| `date` | yes | first day, quoted |
| `title` | yes | up to 80 characters |
| `summary` | yes | up to 280 characters |
| `type` | yes | see [types](#types) |
| `branch` | yes | id in `branches.yaml` |
| `sources[]` | yes | at least one URL |
| `talents[]` | no | ids in `talents.yaml` |
| `moments[]` | no | each with `date`, `title`, `talents[]`, `youtube`, `youtubeExternal` |
| `highlight` | no | large frame, see [what goes in](#what-goes-in) |
| `sensitive` | no | `false` unless it is one of the [sensitive events](#sensitive-events) |
| `wholeCast` | no | `true` for a change of management: the frame shows [everyone or nobody](frontend.md#several-talents) |
| `youtube` | no | 11-character video id |
| `image` | no | URL on an [allowed host](#images) |

### Dates

```yaml
date: "2019-12-03"   # day
date: "2019-12"      # day unknown
date: "2019"         # month unknown
date: 2019-12-03     # build fails: YAML turns it into a date object
```

### Types

| `type` | Covers |
| --- | --- |
| `debut` | debuts |
| `graduation` | graduations, including a talent who concludes channel activities and stays as an affiliate |
| `contract-end` | a contract that ends without a graduation, termination included |
| `live` | concerts, 3D showcases |
| `media` | series, games, music, outfits |
| `milestone` | subscriber and view records |
| `company` | branch launches, closures, mergers, transfers, partial conclusions of activities, COVER news |

Pick between `graduation` and `contract-end` from the wording of the official announcement.

## Branch

```yaml
inonaka-music:
  name: "INNK Music"
  color: "#d6569b"
  start: "2019-05-19"
  end: "2022-04-01"
  mergesInto: hololive
```

`start`, `end` and `mergesInto` draw the tracks that begin, end or merge. An event dated after a branch's `end` goes under the branch it merged into: its own track has stopped, and the build fails. `colorDark` replaces `color` in the dark scheme, for a colour too dim to see there.

## Talent

```yaml
airani-iofifteen:
  name: "Airani Iofifteen"
  branch: hololive-indonesia
  url: https://hololive.hololivepro.com/en/talents/airani-iofifteen/
  image: https://hololive.hololivepro.com/wp-content/uploads/2020/07/Airani-Iofifteen_pr-img_01-768x768.webp
  icon: https://hololive.hololivepro.com/wp-content/uploads/2020/07/Airani-Iofifteen_megane_01.png
```

| Field | What it is | Used by |
| --- | --- | --- |
| `url` | official profile on `hololivepro.com` or a subdomain. Open it before adding it. If there is no live page, leave `url` out | cast list |
| `image` | `pr-img` full artwork. When the original is wider than 768px, take the `-768xHEIGHT` copy, because a larger one looks grainy when the browser shrinks it | frames |
| `icon` | `megane` small avatar | event card |

Every talent with an `image` also needs a line in `faces.yaml`, so that faces line up when a frame shows several talents:

```yaml
airani-iofifteen: { x: 53, eyes: 16.5, chin: 20.5 }
```

| To get the line | Use |
| --- | --- |
| by hand | [tools/face.html](../tools/face.html), opened in a browser: paste the image address and click the eyes, then the chin |
| with a coding assistant | the [talent-face skill](../.agents/skills/talent-face/SKILL.md), which also explains the three numbers |

## What goes in

- **Keep the timeline complete**: include every event the wiki lists, and add the major ones it's missing when an official or trusted community source confirms them. Farewells and sensitive events follow [stricter rules](#farewells-and-sensitive-events).
- **Use one event per fact**: a generation that debuts over several days is a single event with several `moments[]`.
- **Save `highlight` for turning points** on the scale of COVER's founding (the company itself, the opening of a branch, the first all-group fes). The other frames get their size automatically, and every event is shown either way.

```yaml
- id: hololive-gamers-okayu-korone
  date: "2019-04-06"
  moments:
    - date: "2019-04-06"
      title: "Nekomata Okayu debut"
    - date: "2019-04-13"
      title: "Inugami Korone debut"
```

## Sensitive events

```yaml
- id: yozora-mel-contract-termination
  type: contract-end
  sensitive: true
```

| `sensitive: true` for | Its text says only |
| --- | --- |
| a contract closed by COVER | that COVER announced it |
| a suspension | the suspension, its dates and the return |
| a measure from an authority against the company | the authority and the subject |

Don't add reasons, blame or other details. Graduations are never sensitive.

The site hides these events until the visitor asks for them, and draws them without portraits, thumbnails or images. Once shown, they carry a [crossed-out eye](frontend.md#frames).

## Farewells and sensitive events

Every new `graduation` or `contract-end` event, and every `sensitive` event, needs both of these:

| Needed | Meaning |
| --- | --- |
| An official source | COVER, hololive or HOLOSTARS sites, their official YouTube channels and X accounts, or a COVER press release |
| A neutral text | what happened and when, with no rumours, guesses or comments |

**Without an official source the event isn't added.** A wiki or news article isn't enough here.

## Verification

For every other fact:

```mermaid
flowchart TD
    F[New fact] --> O{Confirmed by an official source?}
    O -- yes --> A[Add it, cite the official source]
    O -- no --> W{Confirmed by the wiki or a trusted community source?}
    W -- yes --> B[Add it, cite that source]
    W -- no --> R["Leave it out, mention it as unverified<br/>in your contribution (PR, issues)"]
```

This applies to dates, names, URLs and video ids. Community sources include the [hololive wiki](https://hololive.wiki).

Write each `title`, `summary` and `moments[].title` in English, in your own words: don't copy any sentence from the wiki or any other source, especially since wiki text is licensed CC BY-SA 4.0. The event texts and their translations are released under CC BY-SA 4.0 too: see [LICENSE-CONTENT.md](../LICENSE-CONTENT.md).

Leave out rumours, accusations, personal data, talents' real identities and news that hasn't been announced yet.

### Videos

```mermaid
flowchart TD
    V[Video] --> C{"Public, on an official hololive,<br/>holostars or talent channel?"}
    C -- "no or cannot check" --> E[Leave the field empty]
    C -- yes --> M{Embedding allowed?}
    M -- yes --> Y["youtube: ID<br/>(site player)"]
    M -- no --> X["youtubeExternal: ID<br/>(plain link, moments only)"]
```

### Images

**Link official images, don't store them.** No official image file should end up in the repository, `public/`, the Astro cache or the build output. Take them from official sites only, never from the wiki or another fan site.

The one exception is the link preview, `public/og.png`: a stored picture with official portraits in it.

```astro
<img src={event.image} />     <!-- yes: the browser loads it from the host -->
<Image src={event.image} />   <!-- no: Astro downloads and optimizes it -->
```

Hosts the schema accepts:

```
ytimg.com  hololivepro.com  hololive.tv  cover-corp.com
hololive-official-cardgame.com                          (and their subdomains)
images.microcms-assets.io/assets/6368857617454c2591b02acff18e76bb/   COVER's archive
```

Use event artwork, and don't use logos. If no official site has the image, leave `image` out, and the frame falls back to the video, the talents or the site's own mark.

COVER's archive resizes on request, so don't link a multi-megabyte original:

```
.../main.png?w=960&fm=webp
```

## Rights and guidelines

Official images and videos belong to COVER Corporation. Its [guidelines](https://hololivepro.com/en/terms/) are about derivative works, and using official content as it is doesn't count as one. **So they don't cover the images on this site, and the project has no permission from COVER.**

| Rule | What it means here |
| --- | --- |
| Official sources | images from official sites, videos from official hololive, holostars or talent channels |
| Links only | no official file in the repository or the build, apart from the portraits inside `public/og.png` |
| Unaltered | no filters on images, thumbnails or the player, and no text over thumbnails. The highlight star on the frame's corner is the one sticker |
| Visible credit | "© COVER" on every event card with official material, and the notice in the footer |
| Removal on request | take the material down as soon as COVER asks |
| Non-commercial | no ads, donations, sponsors or sales |
| Periodic check | read the guidelines again every three months |

```
guidelines last checked    2027-01-01
revision read              2026-08-31
```

## Reading the wiki

| Common problem | What to do |
| --- | --- |
| Wrong years, entries out of order, future tense for past events | check the official source and follow its date across time zones |
| One date for a whole generation | only give a member their own date if a source supports it |
| Former talents and some debuts are missing from its lists | don't treat those lists as complete |
| Ranking claims such as "fifth to reach" | check them again before repeating them |

## Automatic checks

`reference()` reports a missing id unclearly, so `src/lib/load.ts` also checks references (including `moments[]` and `mergesInto`), duplicate ids, the year of each date and events dated after their branch ended:

```
Invalid timeline data:
- src/content/events/2020.yaml: event "suisei-3d-debut", moment 1: unknown talent "suisei"
- src/content/events/2020.yaml: event "suisei-3d-debut": date 2021-03-01 is outside year 2020
- src/content/events/2021.yaml: event "suisei-3d-debut": duplicate id, already used in src/content/events/2020.yaml
```
