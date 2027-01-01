# Contributing

Thanks for helping fill the timeline. There are two ways to contribute:

- **Open an issue** to report a mistake or suggest an event, with the date and a source link.
- **Open a pull request** to add or fix it yourself, as described below.

## Before you start

- **Every fact needs a source.** Official pages come first: hololivepro.com, cover-corp.com, official YouTube channels and X accounts, press releases. If there isn't one, a link to the [hololive wiki](https://hololive.wiki) or another trusted community source is fine, except for [farewells and sensitive events](#farewells-and-sensitive-events).
- **Write in English, in your own words.** Don't copy any sentence from the wiki, news sites or other sources.
- **Keep to public, official activity.**

## What doesn't belong here

This applies to events, issues, pull requests and comments alike:

- rumours and speculation
- talents' real identities
- personal data, about talents or anyone else
- accusations against a talent, COVER or anyone else
- news that hasn't been officially announced yet

## Farewells and sensitive events

Every new `graduation` or `contract-end` event, and every `sensitive` event, needs:

- **an official source**: COVER, hololive or HOLOSTARS sites, their official YouTube channels and X accounts, or a COVER press release;
- **a neutral text**: what happened and when, with no rumours, guesses or comments.

Without an official source the event isn't added. A wiki or news article isn't enough here.

## Images and videos

Official images and videos belong to COVER Corporation. Its [derivative works guidelines](https://hololivepro.com/en/terms/) don't cover using them as they are, and this project has no permission from COVER, so please follow these rules:

- Link images from official sites. Don't take them from the wiki or other fan sites, and don't add image files to the repository.
- Use videos from official channels only.
- Don't add filters, and don't put text over thumbnails.
- Keep the "© COVER" credit and the footer notice visible.
- Keep the project non-commercial.

If COVER asks for something to be removed, it comes down right away. The maintainer reads the guidelines again every three months; if you notice that they have changed, please open an issue.

## Add an event

### 1. Check that it is missing

Search [src/content/events](src/content/events) for the talent or the event name. Some things are listed in the `moments[]` of a larger event, such as one member's debut inside a generation debut.

### 2. Open the file for that year

Events are grouped by year: `src/content/events/2026.yaml` holds everything from 2026.

If the year has no file yet, create it with these two lines, then add your events below:

```yaml
year: 2027
events:
```

### 3. Add your event

Copy this block, paste it under `events:` in date order, and change the values. Keep the indentation: two spaces, no tabs.

```yaml
  - id: takane-lui-first-live
    date: "2026-12-16"
    title: "Takane Lui 1st Live \"REBELLION\""
    summary: "Lui holds a first solo concert."
    type: live
    branch: hololive
    talents: [takane-lui]
    sources:
      - "https://hololive.hololivepro.com/events/rebellion/"
```

| Field | What to write |
|---|---|
| `id` | Unique name: lowercase letters, numbers and hyphens. It becomes the link to the event, so it stays the same once published. |
| `date` | In quotes: `"2026-12-16"`, or `"2026-12"` / `"2026"` if the day is unknown. Use the date given by the official source (JST for Japanese sources). |
| `title` | Up to 80 characters. |
| `summary` | One or two sentences, up to 280 characters. |
| `type` | One of the types below. |
| `branch` | One of the branches below. |
| `talents[]` | Talent ids from [src/data/talents.yaml](src/data/talents.yaml). Use `[]` for company or group news. |
| `sources[]` | At least one link that confirms the date and the facts. |

**Types**

| Type | Used for |
|---|---|
| `debut` | Debuts |
| `graduation` | Graduations, including a talent who concludes channel activities and stays as an affiliate |
| `contract-end` | A contract that ends without a graduation, termination included |
| `live` | Concerts and 3D showcases |
| `milestone` | Subscriber and view records |
| `media` | Songs, series, games, outfits |
| `company` | COVER news, branch launches and closures, transfers, partial conclusions of activities |

**Branches**: `hololive-production`, `hololive`, `hololive-english`, `hololive-indonesia`, `hololive-dev-is`, `hololive-china`, `holostars`, `holostars-english`, `inonaka-music`.

### 4. Add optional fields

```yaml
    highlight: true
    youtube: "dQw4w9WgXcQ"
    image: "https://hololive.hololivepro.com/wp-content/uploads/..."
```

- `highlight`: shows a larger card. Use it for major events.
- `sensitive: true`: only for a contract closed by COVER, a suspension, or a measure from an authority against the company. Graduations are never sensitive. The site hides these events until the visitor asks for them and shows no pictures, so only write what happened and when.
- `youtube`: the 11 characters after `v=` in the video link. Use videos from official channels only, and check that it is the original stream of that date.
- `image`: a link to an image on `hololivepro.com`, `hololive.tv`, `cover-corp.com`, `hololive-official-cardgame.com`, `ytimg.com` or COVER's folder on `images.microcms-assets.io`. If none of them has it, leave `image` out.

For an event that spans several days, list each day under `moments[]`. The event `date` is the first day.

```yaml
    moments:
      - date: "2026-09-24"
        title: "Achichi Mela debut"
        talents: [achichi-mela]
      - date: "2026-09-25"
        title: "Suzuna Tsuzuri debut"
        talents: [suzuna-tsuzuri]
```

### 5. Add a new talent, if needed

If a talent is missing from [src/data/talents.yaml](src/data/talents.yaml), add them there in the same pull request:

```yaml
talent-name:
  name: "Talent Name"
  branch: hololive
  url: https://hololive.hololivepro.com/en/talents/talent-name/
```

`url` is optional: add it only if the official profile page exists.

If you also add an `image`, add the talent's line to [src/data/faces.yaml](src/data/faces.yaml) too, or the build fails. To get it:

1. Open [tools/face.html](tools/face.html) in your browser. If you haven't cloned the repository, downloading that one file is enough.
2. Paste the image address, click halfway between the eyes, then click the chin.
3. Copy the line into `faces.yaml`.

If you work with a coding assistant, you can ask it to follow [these steps](.agents/skills/talent-face/SKILL.md).

### 6. Open the pull request

- Title it after the change, for example `Add Takane Lui 1st Live`.
- In the description, say what you added and paste any extra link that helps verify it.
- Keep it to one topic, such as one talent or one year.

Code contributions are released under the [MIT License](LICENSE). Contributions to events and their translations are released under [CC BY-SA 4.0](LICENSE-CONTENT.md).

## Translations

A new event shows in English in every language until it is translated, so English alone is enough. To translate it, add its `id` to the files in [src/i18n/events](src/i18n/events), with `title`, `summary` and the `moments[]` titles in order.

## Check your changes locally (optional)

With the project [set up on your computer](README.md#run-it-locally), run:

```sh
yarn lint:check
yarn test
yarn build
```

The build stops on invalid data and names the file and event to fix. If `yarn lint:check` fails, run `yarn lint:fix`.
