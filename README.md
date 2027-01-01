<h1 align="center">
  <img src="src/assets/logo-340.webp#gh-light-mode-only" srcset="src/assets/logo-340.webp 1x, src/assets/logo-680.webp 2x" alt="holoTimeline" width="340">
  <img src="src/assets/logo-dark-340.webp#gh-dark-mode-only" srcset="src/assets/logo-dark-340.webp 1x, src/assets/logo-dark-680.webp 2x" alt="holoTimeline" width="340">
</h1>

An interactive timeline of hololive production's history, from the founding of COVER to today.

> [!NOTE]
> This is a fan project, so some information may be inaccurate. If you would like to help, see [CONTRIBUTING.md](CONTRIBUTING.md).

**[Open the timeline](https://matriz88.github.io/holo-timeline/)**

## Features

- Scroll through the whole history, or drag the scrubber to jump to any date.
- Filter by branch and by type of event.
- Search events by title, summary or talent.
- Read it in English, Italian, French, German, Japanese or Korean.
- Open an event to see its summary, official video, talent profiles and sources.
- Share any event with its own link.

## Contribute

Is an event missing, or did you spot a mistake? [CONTRIBUTING.md](CONTRIBUTING.md) explains how to add it, step by step.

## Run it locally

You need [Node.js](https://nodejs.org) 22.23.4 or later.

```sh
git clone https://github.com/Matriz88/holo-timeline.git
cd holo-timeline
corepack enable
yarn install
yarn dev
```

On Node.js 26, run `npm install -g corepack` before `corepack enable`.

| Command           | What it does                                    |
| ----------------- | ----------------------------------------------- |
| `yarn dev`        | Starts the development server                   |
| `yarn test`       | Runs the tests                                  |
| `yarn lint:check` | Checks the code with ESLint and Prettier        |
| `yarn lint:fix`   | Fixes lint errors where possible and formats    |
| `yarn build`      | Checks the data and types, then builds the site |
| `yarn preview`    | Serves the built site                           |

On Windows, use a path with an uppercase drive letter (`C:\...`), or the tests fail.

Linting needs Node.js 22.22.3+, 24.16+ or 26.3+. In VS Code, install the recommended extensions to lint and format on save.

## Project layout

```
src/content/events/   events, one file per year
src/data/             talents and branches
src/components/       interface
src/lib/              timeline calculations and data checks
```

Built with [Astro](https://astro.build) and published on GitHub Pages.

## Credits and disclaimer

This is an unofficial, non-commercial fan project and isn't affiliated with COVER Corporation. hololive, HOLOSTARS, the talents and all official images and videos belong to COVER Corporation.

Images are linked from official sites and videos are played from official channels, without filters and with credit. The one exception is the link preview, [public/og.png](public/og.png), a stored picture with official portraits in it. COVER's [derivative works guidelines](https://hololivepro.com/en/terms/) don't cover using official images as they are, and this project has no permission from COVER. If you represent COVER and want something removed, [open an issue](https://github.com/Matriz88/holo-timeline/issues) and it will come down right away. The guidelines are checked again every three months.

Much of the history was researched with the help of the [hololive wiki](https://hololive.wiki), the official hololive site and other community sources.

## License

The code is released under the [MIT License](LICENSE). The timeline texts and their translations are released under [CC BY-SA 4.0](LICENSE-CONTENT.md). These licenses only cover this project's own work. COVER Corporation's names, logos, images and videos still belong to them.
