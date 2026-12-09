<p align="center">
  <a href="https://github.com/melon-dog/amami/releases/latest">
    <img
      src="social-preview.png"
      alt="Amami — self-custodial Tezos wallet for the desktop"
      width="100%"
    >
  </a>
</p>

# Amami

Amami is a desktop Tezos wallet forked from [Umami](https://umamiwallet.com) and
maintained by [melon-dog](https://github.com/melon-dog). It is a single-package
Electron application with a Vite renderer.

## Features

- HD wallet with multiple accounts
- Multi-signature accounts
- Ledger support
- Social login (Google + social passphrase; X prepared but disabled)
- NFT gallery
- FA2 and FA1.2 token support
- DApp interaction (Beacon and WalletConnect)
- Batch operations (Tez, FA2 and FA1.2 transfers)
- Delegation to bakers
- Address book

## Social login

Google social wallets are created from a deterministic mnemonic derived from
your Google account ID and a **social passphrase** that you choose. The
passphrase is stored encrypted with your master password, is never sent to
Google, and is mandatory to recover the social wallet. The derived seed must be
written down: it is the only backup that does not depend on the identity
provider.

OAuth uses a Google **Desktop app** client with a loopback redirect and PKCE. Set
the permanent client ID (and its non-confidential desktop client secret) in
`public/social-providers.json` before building. The same file already contains
the X (OAuth 2.0 PKCE) provider, kept disabled until its client and callback are
configured.

## Requirements

- Node.js >= 24
- npm >= 10 (npm 12 recommended)
- [Git LFS](https://git-lfs.com) (`git lfs install` once per machine). The app's
  PNG/ICO assets are stored with LFS; clone the repository instead of
  downloading a ZIP, or run `git lfs pull` if the images are missing.

## Setup

```bash
npm install
```

## Development

Run the Vite dev server and Electron in separate terminals:

```bash
npm run dev
npm start
```

On a fresh clone, run `npm run build` once before `npm start`; `npm start`
runs the generated `build/electron.js`. Rebuild after editing
`public/electron.js` or `public/preload.js`.

The Electron main process loads `http://localhost:3000` while developing.

The renderer uses React Compiler, Tailwind CSS 4 and a small local UI kit in
`libs/components/src/ui`.

## Landing page

The landing is a view of the renderer (`src/views/landing`) served by the
standalone Vite entry in `web/`. It reuses the wallet's tokens, components and
brand assets, so UI changes apply to both surfaces. The same router serves the
app-only legal pages at `/tos` and `/privacypolicy`; the desktop Eula and Help
view link to those URLs.

```bash
npm run web:dev
npm run web:build
npm run web:preview
```

`npm run web:build` emits `web-build/` (gitignored). Pushes to `main` deploy
that folder to the `amami` Cloudflare Pages project from
`.github/workflows/web-deploy.yaml` using Wrangler's direct upload. Cloudflare
Pages cannot clone this repository because it uses the SHA-256 object format,
so automatic production deployments are disabled in the Pages project. The
workflow requires the `CLOUDFLARE_API_TOKEN` (Account → Cloudflare Pages →
Edit) and `CLOUDFLARE_ACCOUNT_ID` repository secrets.

The download button points to
`https://github.com/melon-dog/amami/releases/latest`. The build stays a single
`index.html`: Cloudflare Pages serves it for unmatched routes as long as there
is no top-level `404.html`, so do not add one.

Fonts are self-hosted with `@fontsource-variable/inter` (SIL Open Font License
1.1), so the renderer and the landing do not request Google Fonts.

## Checks

```bash
npm run check-types
npm run lint:ci
npm test
npm run build
npm run web:build
```

TypeScript 7 is used by `npm run check-types` through the `typescript-7`
alias. ESLint uses TypeScript 6 through the `typescript` compatibility alias.

## Packaging

```bash
npm run electron:package:linux
npm run electron:package:mac
npm run electron:package:win
```

Builds are not signed. Pushing a `v*` tag runs
`.github/workflows/release.yaml`, which runs the checks, packages the artifacts
and publishes them to GitHub Releases.

## License

MIT. See [LICENSE](./LICENSE).
