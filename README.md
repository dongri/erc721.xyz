# erc721.xyz

> The ERC-721 NFT standard, explained for engineers — with a live on-chain viewer.

[![Deploy](https://github.com/dongri/erc721.xyz/actions/workflows/deploy.yml/badge.svg)](https://github.com/dongri/erc721.xyz/actions/workflows/deploy.yml)

A minimalist, open-source resource for engineers who land here from a Google search and want to actually understand ERC-721 — the spec, the mechanics, the history, and how to inspect any NFT on-chain.

Live at **[erc721.xyz](https://erc721.xyz)**.

## What's inside

Available in **English** ([`/`](https://erc721.xyz/)), **日本語** ([`/ja/`](https://erc721.xyz/ja/)), and **简体中文** ([`/zh/`](https://erc721.xyz/zh/)). PRs adding more languages welcome — see [CONTRIBUTING.md](./CONTRIBUTING.md#adding-a-translation).

- **[`/`](https://erc721.xyz/)** — landing page with the interface in 9 lines.
- **[`/spec`](https://erc721.xyz/spec/)** — full ERC-721 spec, function selectors, interface IDs, metadata schema, related EIPs.
- **[`/history`](https://erc721.xyz/history/)** — Quantum (2014) → today's blue chips, with images pre-downloaded from each contract via [`scripts/fetch-history-images.mjs`](./scripts/fetch-history-images.mjs).
- **[`/viewer`](https://erc721.xyz/viewer/)** — paste a contract address + token ID, get the NFT. Works on Ethereum, Polygon, Base, and Arbitrum. No wallet, no backend.

## Stack

- **[Astro 5](https://astro.build)** — minimal JS, static HTML output.
- Vanilla TypeScript for the interactive viewer (no React/framework runtime).
- Hand-rolled JSON-RPC client — selectors and ABI decoding inlined so engineers can read the actual mechanics.
- Public RPC endpoints by default (Cloudflare ETH, Polygon RPC, Base, Arbitrum). Users can paste their own Alchemy/Infura URL in the viewer.
- Public IPFS gateway (ipfs.io) by default; user-overridable.
- GitHub Pages deployment via GitHub Actions.

No tracking, no analytics, no wallets, no backend.

## Run locally

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # static output to ./dist
npm run preview  # preview the production build

# refresh /history page images from the chain (committed under public/images/history)
npm run fetch:history-images
```

Requires Node 20+. The image-fetch script also uses macOS `sips` to convert base64 BMP payloads to PNG (currently only Moonbirds); on non-macOS hosts the BMP is kept as-is.

## Deploy

Pushing to `main` triggers `.github/workflows/deploy.yml`, which builds the site with Astro and publishes `dist/` to GitHub Pages.

To set up:

1. In the GitHub repo settings → **Pages**, set "Build and deployment" source to **GitHub Actions**.
2. Configure the custom domain `erc721.xyz` (the `public/CNAME` file is already in place).
3. Push to `main` — the action deploys automatically.

## Contributing

Issues and PRs are welcome — corrections, improvements, new content, and translations.

- See **[CONTRIBUTING.md](./CONTRIBUTING.md)** for the full guide.
- For translations specifically, see the **[Adding a translation](./CONTRIBUTING.md#adding-a-translation)** section.

## License

MIT — see [LICENSE](./LICENSE).
