# AGENTS.md

Interactive timeline of hololive production's history. Static Astro fan site on GitHub Pages.

## Owner's responsibilities

- **Git and publishing.** Only create and edit project files. The owner runs every git and `gh` command, including commits and pull requests.
- **Browser testing.** The owner checks visuals and interaction by hand, so leave the dev and preview servers off and skip browsing and screenshots. This overrides any other instruction to try the page in a browser.

Reply to the owner in Italian.

## Commands

```
yarn test        # vitest run
yarn build       # astro check && astro build
```

On Windows, run them from a path with an uppercase drive letter (`D:\...`): with `d:\...` vitest fails every suite.

## Definition of done

`yarn test` and `yarn build` pass, and your report lists what to check by hand, on which page, at 1440px and 390px, stating that you have not verified it in a browser.

## Read before working

- Events, branches, talents, sources, images: [docs/content.md](docs/content.md)
- Components, styles, scripts, timeline calculations: [docs/frontend.md](docs/frontend.md)
- Interface text, translations, date formatting: [docs/i18n.md](docs/i18n.md)
- Concept and visual direction: [PROGETTO.md](PROGETTO.md)
- Verified videos and known errors in the source: [DATA-NOTES.md](DATA-NOTES.md)

## Always

- **Verified facts only**: unverified items go in `DA-VERIFICARE.md`, outside the data.
- **Official images are linked, never stored** in the repository or the build.
- No personal data or real identities of talents.

## Stack

Yarn only, with `nodeLinker: node-modules`; versions are in `package.json`. Node 26 has no Corepack: `npm install -g corepack` then `corepack enable`.

- Install the latest stable or LTS release. TypeScript stays on 6, because `@astrojs/check` 0.9.12 rejects 7.
- Audit with `yarn npm audit`, and keep Astro on its current major even when the suggested fix is a downgrade to 5.
- Plain CSS with variables. Ask before adding any dependency, React and Tailwind included.

## Deploy

`.github/workflows/deploy.yml` publishes on push to `main`. `astro.config.mjs` sets `site` and `base`; drop `base` for a `USER.github.io` repository or a custom domain.
