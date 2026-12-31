# Data and content

## Data model

- The schema is `src/content.config.ts`. Events live in `src/content/events/YEAR.yaml` (`2022.yaml` is a good model), branches in `src/data/branches.yaml`, talents in `src/data/talents.yaml`.
- **Complete timeline.** Include every event from the source, plus major ones it misses when an official source confirms them. `highlight` goes on every major event, with no cap per year: it sets the frame size, and every event appears either way.
- **One fact, one event.** A generation debuting over several days is a single event with several `moments`. `date` is the first day.
- `type`: `departure` covers graduation, end of contract and termination; `live` covers concerts and 3D showcases; `media` covers series, games, music and outfits; `company` covers branch launches, closures and mergers, transfers, and COVER news.
- `branches`: `start`, `end` and `mergesInto` draw the tracks that begin, end or merge.
- **Quote dates**, or YAML converts them and the build fails. When the day is unknown, write `"2019-12"` or `"2019"`.
- `id` is also the shareable address: keep it unchanged once published.
- `reference()` reports a missing id unclearly, so `src/lib/load.ts` checks references (including those in `moments` and `mergesInto`), duplicate ids and the year of each date, and stops the build naming the file and event.

## Content rules

1. **Verified facts only.** Dates, names, URLs and video ids come from `raw/history.html`, `DATA-NOTES.md` or a page you opened. Anything you cannot verify goes in `DA-VERIFICARE.md` and stays out of the data.
2. Write in English, in your own words. The wiki is CC BY-SA 4.0: rephrase it. An event with no source of its own cites the wiki page.
3. `youtube`: only videos from official hololive, holostars or talent channels. Open the video and check the channel; if you cannot, leave the field empty.
4. `talents.url`: only official profiles on `hololivepro.com` and subdomains, such as `https://hololive.hololivepro.com/en/talents/tokino-sora/`. Open each page before adding it. A talent with no live page has no `url`.
5. **Official images are linked, never stored.** No official image file anywhere in the repository, `public/`, the Astro cache or build output: use `<img>`, as `<Image>` downloads and optimizes. The schema accepts official domains only. For wiki images (the `_files` folder of the saved page), find the same content on the official site.
   - `talents.image` is the full artwork from the profile page (`pr-img`), used by the frames; `talents.icon` is the small avatar (`megane`), used by the event card.
6. No personal data or real identities of talents. Keep a respectful tone on graduations and terminations.
7. `raw/` stays in `.gitignore`. If the wiki shows an anti-bot check, ask the owner for the file.
