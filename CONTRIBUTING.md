# Contributing to erc721.xyz

Thanks for your interest! This is an open-source resource — corrections, new content, and translations are all welcome.

## Quick start

```bash
git clone https://github.com/dongri/erc721.xyz
cd erc721.xyz
npm install
npm run dev
```

Open <http://localhost:4321>.

## What you can contribute

- **Corrections** — spec details, contract addresses, historical facts.
- **New content** — additional pages, deeper coverage of EIPs, more blue-chip projects.
- **Translations** — see below.
- **UX/design improvements** — keep it tech-minimal: dark, monospace, no fluff.
- **Bug fixes** — especially around the on-chain viewer.

## Project layout

```
src/
  components/       # Astro components (Header, Footer, NFTPreview)
  layouts/          # BaseLayout — shared <head> and chrome
  lib/              # ERC-721 JSON-RPC client, chain config, IPFS resolver
  pages/            # one .astro file per route
  styles/global.css # the only global stylesheet
  i18n/locales.ts   # registry of supported locales
public/             # static assets copied verbatim to the build
.github/workflows/  # GitHub Actions (Pages deployment)
```

## Adding a translation

The site ships in **English** as the source of truth. All other locales are translations.

### Workflow

1. **Pick a locale code.** We follow [BCP-47](https://www.rfc-editor.org/info/bcp47): `ja`, `ko`, `zh-Hans`, `es`, etc.
2. **Register the locale** in `src/i18n/locales.ts`. If your code isn't listed yet, add a new `Locale` entry. Leave `enabled: false` until you've shipped at least one page.
3. **Create the directory** `src/pages/<dir>/` (where `<dir>` matches the `dir` field — e.g. `src/pages/ja/`).
4. **Copy the English pages** you're translating (e.g. `src/pages/spec.astro` → `src/pages/ja/spec.astro`) and translate the prose. **Don't** translate code blocks, function selectors, or contract addresses. Keep the layout and component imports unchanged — adjust the import paths if needed (e.g. `../layouts/...` → `../../layouts/...`).
5. **Update the `<html lang>` attribute.** Pass `lang` as a prop to `BaseLayout` (the layout accepts a `lang` prop — set it to your BCP-47 code so screen readers announce content correctly).
6. **Flip `enabled: true`** in `src/i18n/locales.ts` once your first page is live. The footer language switcher updates automatically.
7. **Open a PR.** Even partial translations are fine — fall back to English by linking to the English page where a translation doesn't exist yet.

### Translation tips

- **Prefer terms-of-art over literal translation.** "ERC-721" stays "ERC-721" in every language. "Smart contract" usually stays "smart contract" or its kanji equivalent in Japanese.
- **Don't translate code, addresses, function names, or selectors.** Those are universal.
- **Keep the tone.** This site is engineer-focused: terse, technical, no hype.
- **Numbers and dates** — use the locale's conventions when natural.

### Languages currently looking for translators

See `src/i18n/locales.ts` — any entry with `enabled: false` is open. If your language isn't there, add it!

## Code style

- **TypeScript strict mode.** Run `npm run check` before opening a PR.
- **No new dependencies** without discussion. Part of the value of this site is that the entire ERC-721 read-path is hand-rolled and auditable.
- **No comments that explain WHAT.** The code does that. Only comment when the WHY is non-obvious.

## Adding a new project to `/history`

History page images live as committed static assets under `public/images/history/`. This keeps the page fast, deterministic, and immune to public RPC / IPFS gateway flakiness.

To add a new collection:

1. Verify the contract address and pick a representative `tokenId` (typically `#1`, or whichever single token best represents the collection).
2. Save its image as `public/images/history/<slug>.<ext>` (PNG / JPG / WebP / SVG). Use any tool you like — block explorer, OpenSea export, or fetching from `tokenURI()` manually. Aim for square crops where possible; the page renders with `object-fit: contain` so non-square images are letterboxed cleanly.
3. Add the prose section to `src/pages/history.astro` (and the locale variants in `src/pages/ja/history.astro` / `src/pages/zh/history.astro`), embedding the image with `<HistoryImage src="/images/history/<slug>.<ext>" label="…" year="…" />`.
4. Commit both the prose change *and* the new image file.
5. Keep entries terse — one paragraph of context, key facts, links to canonical sources.

## Reporting issues

Open a GitHub issue. Useful info to include:

- For viewer bugs: chain, contract address, token ID, browser console output.
- For content bugs: link to the page and a citation for the correct info.

## License

By contributing, you agree your changes will be released under the project's [MIT License](./LICENSE).
