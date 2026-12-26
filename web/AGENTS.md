# Amami web

Standalone Vite entry for the public site (`amami.jtez.xyz`): landing, downloads,
guides, CSV specs and the app-only legal pages. It is not part of the Electron
renderer or its router. The root `../AGENTS.md` still applies for style, Tailwind,
motion, tests, commits and secrets; this file covers only the web-specific rules.

## Commands

- Dev: `npm run web:dev` (Vite on `:3001`).
- Build: `npm run web:build` (emits `web-build/`, gitignored); preview with
  `npm run web:preview`.
- Before opening a PR: `npm run lint:ci`, `npm run check-types`, affected tests
  (`npm test -- <path>`) and `npm run web:build`. CI runs the same checks plus
  the renderer build and the full test suite in shards.

## Layout

- `web/vite.config.mts`: separate Vite config and `@amami/*` aliases. `web/` gets
  Tailwind and the React Compiler from this config, not from the app config.
- `web/index.html`: static head metadata and entry script. `web/public/` holds
  favicon, social image, `robots.txt`, `sitemap.xml` and font OFL notices.
- `web/main.tsx`: `BrowserRouter` and the route table. The web uses
  `BrowserRouter` (clean URLs); the desktop app's `HashRouter` rule does not
  apply here.
- `web/route-metadata.ts`: per-route title, description, canonical URL and
  Open Graph/Twitter tags applied on client navigation.
- Pages live in `src/views/`: `web-landing/`, `guides/`, `specs/`, `legal/`.
  The views are web-only. They consume the app's shared primitives, tokens and
  styles as-is; never modify those shared pieces for the web. Some route
  constants are imported by the desktop app for links, so keep them valid when
  changing routes.
- `src/views/web-ui.ts`: lightweight re-exports of the app primitives the web
  uses. Extend it when the web needs another shared primitive.

## Adding or changing a page

1. Keep the path constant next to the view (see `src/views/guides/constants.ts`,
   `src/views/specs/constants.ts` and
   `src/views/web-landing/downloads-page/constants.ts`) and register the route
   in `web/main.tsx`.
2. Add the route's title, description and canonical path to
   `web/route-metadata.ts`, and add its URL to `web/public/sitemap.xml`.
3. Link it from `src/views/web-landing/navigation.ts` or the relevant page
   when it should be discoverable.
4. Add or update co-located `*.test.tsx` tests under `src/views/`. They run in
   the desktop Vitest project.

## Web constraints

- Build the web by consuming the app's existing components, tokens, icons, logo
  and styles (`src/index.css`, `src/fonts.ts`, `libs/components`) instead of
  duplicating or recreating them.
- Treat app components as read-only from the web: the web consumes them as-is.
  Never modify them to fit landing needs (no web-specific props, variants,
  conditionals or styles). If a component cannot be used as-is, compose it or
  add a web-only wrapper in the corresponding view directory.
- Never proliferate the app with web components. Keep web-only UI in the web
  view directories and never add it to `libs/components`, `src/components` or
  the desktop app shell.
- Import shared UI through `src/views/web-ui.ts` or direct component modules.
  Do not import the `@amami/components` barrel or app-only modules: the web
  bundle must stay free of Redux, Taquito and Electron.
- Keep `web/index.html` as a single HTML entry. Do not add a top-level
  `404.html`: Cloudflare Pages serves `index.html` for unmatched routes only
  while it is absent.
- Put static assets in `web/public/`. Binary assets are tracked with Git LFS;
  keep font license notices in `web/public/fonts/OFL.txt`.
- Update `PrivacyView` (`src/views/legal/PrivacyView.tsx`) whenever a new
  external service, telemetry or data flow is added.

## Pull requests and deploy

- Follow the root commit rules: Conventional Commits in English and the same
  format for the PR title, since squash merge turns it into the commit on
  `main`. Fill the PR template and include before/after screenshots for UI
  changes.
- Deployments run only from `main` (on push or manual dispatch), through
  `.github/workflows/web-deploy.yaml` (Wrangler direct upload of `web-build/`
  to the `amami` Cloudflare Pages project). PRs do not deploy and do not need
  Cloudflare secrets.
