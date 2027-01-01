# AGENTS.md

Interactive timeline of hololive production's history. Static Astro fan site on GitHub Pages.

## Owner's responsibilities

- **Git and publishing.** Only create and edit project files. The owner runs every git and `gh` command, including commits and pull requests.
- **Browser testing.** The owner checks visuals and interaction by hand, so leave the dev and preview servers off and skip browsing and screenshots. This overrides any other instruction to try the page in a browser.

Reply to the owner in Italian.

## Commands

```
yarn lint:check  # eslint + prettier --check
yarn lint:fix    # eslint --fix + prettier --write
yarn test        # vitest run
yarn build       # astro check && astro build
```

On Windows, run them from a path with an uppercase drive letter (`D:\...`): with `d:\...` vitest fails every suite.

## Definition of done

`yarn lint:check`, `yarn test` and `yarn build` pass, and your report lists what to check by hand, on which page, at 1440px and 390px, stating that you have not verified it in a browser.

## Read before working

- Events, branches, talents, sources, images: [docs/content.md](docs/content.md)
- Components, styles, scripts, timeline calculations: [docs/frontend.md](docs/frontend.md)
- Interface text, translations, date formatting: [docs/i18n.md](docs/i18n.md)
- A talent's `image` (and its line in `faces.yaml`): [.agents/skills/talent-face/SKILL.md](.agents/skills/talent-face/SKILL.md)

## Always

- **Verified facts only**: unverified items stay out of the data and are listed in your report.
- **Official images are linked, never stored** in the repository or the build. Take them from official sites only, never from the wiki, and put no filters on them. Videos come from official channels only. The one stored picture is `public/og.png`, which holds official portraits ([rules](docs/content.md#images)).
- **COVER's rights come first**: keep the credit visible, keep the project non-commercial, and remove material as soon as COVER asks. The project has no permission from COVER, and the derivative works guidelines don't cover official images. Read [them](https://hololivepro.com/en/terms/) again every three months ([rules](docs/content.md#rights-and-guidelines)).
- No personal data or real identities of talents.
- **Code carries itself.** Write it without comments. Add one only when a reader would otherwise break the code or undo a decision: one line saying why. Explanations for the owner go in the chat reply.

## Stack

Yarn only, with `nodeLinker: node-modules`; versions are in `package.json`. Node 26 has no Corepack: `npm install -g corepack` then `corepack enable`.

- Install the latest stable or LTS release. TypeScript stays on 6, because `@astrojs/check` 0.9.12 rejects 7.
- Audit with `yarn npm audit`, and keep Astro on its current major even when the suggested fix is a downgrade to 5.
- Styling is Tailwind CSS ([docs/frontend.md](docs/frontend.md)). Ask before adding any dependency, React included.

## Deploy

`.github/workflows/deploy.yml` publishes on push to `main`. `astro.config.mjs` sets `site` and `base`; drop `base` for a `USER.github.io` repository or a custom domain.
