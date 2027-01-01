# Data and content

## Data model

- The schema is `src/content.config.ts`. Events live in `src/content/events/YEAR.yaml` (`2022.yaml` is a good model), branches in `src/data/branches.yaml`, talents in `src/data/talents.yaml`.
- **Complete timeline.** Include every event from the source, plus major ones it misses when an official source confirms them. `highlight` sets the large frame, kept for turning points on the scale of COVER's founding: the company itself, the opening of a branch, the first all-group fes. The other frames vary in size on their own. Every event appears either way.
- **One fact, one event.** A generation debuting over several days is a single event with several `moments`. `date` is the first day.
- `type`: `departure` covers graduation, end of contract and termination; `live` covers concerts and 3D showcases; `media` covers series, games, music and outfits; `company` covers branch launches, closures and mergers, transfers, and COVER news.
- `branches`: `start`, `end` and `mergesInto` draw the tracks that begin, end or merge. `colorDark` replaces `color` in the dark scheme, for a colour too dim to see there.
- **Quote dates**, or YAML converts them and the build fails. When the day is unknown, write `"2019-12"` or `"2019"`.
- `id` is also the shareable address: keep it unchanged once published.
- `reference()` reports a missing id unclearly, so `src/lib/load.ts` checks references (including those in `moments` and `mergesInto`), duplicate ids and the year of each date, and stops the build naming the file and event.

## Content rules

1. **Verified facts only.** Dates, names, URLs and video ids come from a page you opened: an official source first, or the [wiki history page](https://hololive.wiki/wiki/Hololive_Production/History). Anything you cannot verify stays out of the data and is listed in your report.
2. Write in English, in your own words. The wiki is CC BY-SA 4.0: rephrase it. An event with no source of its own cites the wiki page.
3. `youtube`: only videos from official hololive, holostars or talent channels. Open the video and check the channel; if you cannot, leave the field empty. The video must be public. `youtube` also needs embedding allowed, or the site player cannot start it; when embedding is disabled, put the id in the moment's `youtubeExternal`, which shows a plain link.
4. `talents.url`: only official profiles on `hololivepro.com` and subdomains, such as `https://hololive.hololivepro.com/en/talents/tokino-sora/`. Open each page before adding it. A talent with no live page has no `url`.
5. **Official images are linked, never stored.** No official image file anywhere in the repository, `public/`, the Astro cache or build output: use `<img>`, as `<Image>` downloads and optimizes. The schema accepts official domains, COVER's archive on `images.microcms-assets.io` and the wiki's images on `static.wikitide.net`. Prefer the official copy of an image, use event artwork and leave logos out.
   - `talents.image` is the full artwork from the profile page (`pr-img`), used by the frames: take the official 768px-wide copy (`-768xHEIGHT` before the extension) when the original is wider, as the browser shrinks a large one into a grainy frame; `talents.icon` is the small avatar (`megane`), used by the event card.
6. No personal data or real identities of talents. Keep a respectful tone on graduations and terminations.
7. A saved copy of the wiki page goes in `raw/history.html`; `raw/` stays in `.gitignore`. If the wiki shows an anti-bot check, ask the owner for the file.

## Reading the wiki

- Check dates against the official source: the wiki has wrong years, entries out of order and future tense for past events. Follow the date of the official source across time zones.
- When the wiki gives one date for a whole generation, give a member their own date only with a source for it.
- Its member list omits former talents and its history omits some debuts.
- Recheck ranking claims such as "fifth to reach" before repeating them.
