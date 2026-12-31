# Deployment — Mermaid Theme Builder

**Project:** Mermaid Theme Builder  
**Owner:** OverKill Hill P³ / Jamie Hill  
**Architecture:** Fully static — no backend, no server-side logic

---

## Architecture overview

Mermaid Theme Builder is a fully static single-page application built with React + Vite. All logic runs in the browser. There is no backend, no API, no database, and no server-side rendering.

The application can be deployed to any static hosting service that supports:
- Single-page app (SPA) routing with a fallback to `index.html`
- HTTPS (required for clipboard API functionality)

---

## Build

Run from the repo root. The build stops if `PORT` or `BASE_PATH` is missing.

```bash
PORT=4173 BASE_PATH=/mermaid-theme-builder/ pnpm run build
```

On Windows PowerShell:

```powershell
$env:PORT="4173"; $env:BASE_PATH="/mermaid-theme-builder/"; pnpm run build
```

Output is emitted to `dist/public/`. Set `BASE_PATH` to the path where the site will live, with a slash at both ends, or to `/` for a domain root. `PORT` is only used by the dev and preview servers, but the config always checks it. The build needs no secrets.

---

## Deployment targets

### GitHub Pages (current)

`.github/workflows/deploy-pages.yml` builds the app and deploys it to GitHub Pages after changes reach `main`. Read that file for the exact steps and action versions. The live site is <https://okhp3.github.io/mermaid-theme-builder/>.

### Manual / self-hosted

1. Build with the `BASE_PATH` your host needs.
2. Upload the contents of `dist/public/`.
3. Serve `index.html` for paths that match no file.

Example nginx config for a domain root:

```nginx
location / {
  try_files $uri $uri/ /index.html;
}
```

### Replit

Replit runs the development preview. It is not the public deployment. See `replit.md`.

---

## Mermaid dependency

Mermaid.js is bundled into the app at build time via npm. It is **not** loaded from a CDN at runtime. This means:

- The renderer makes no CDN request. The hosted app does request Google Fonts and sends one sanitized Plausible pageview
- Features you have already opened online can work offline. See [offline reliability](offline-reliability.md) for the limits
- Mermaid version is locked by the `pnpm-lock.yaml` lockfile

---

## Version governance

Before any deployment:

1. Confirm `mermaid` version in `package.json` is the intended version
2. Confirm `src/data/mermaid-capabilities.ts` `MERMAID_VERSION_VERIFIED` matches the installed Mermaid version
3. Review the [release checklist](release-checklist.md) and ensure all items pass

---

## No secrets required

This app has no secrets, API keys, or runtime configuration. `PORT` and `BASE_PATH` are build settings, not secrets.

---

## Performance notes

- The Mermaid.js bundle is large (~1–2 MB uncompressed). Gzip/Brotli compression is strongly recommended on the hosting layer.
- Vite's default chunking handles code splitting automatically.
- No CDN or caching configuration is required beyond standard static asset cache headers.

---

## Health check

After deployment, verify:

1. The app loads at the root URL
2. The default flowchart example renders in the preview pane
3. Applying a theme and copying "Styled Code" produces valid Mermaid with a `%%{init}%%` block
4. The "Themed" preview shows the applied theme
5. No console errors on load

---

## Rollback

For GitHub Pages, revert the faulty commit on `main` through a pull request. The merge deploys the reverted version.

For another host, build an earlier commit and upload it. Release tags start at `v0.5.0`, and not every version has one, so check `git tag` first.

```bash
git checkout <tag-or-commit>
pnpm install --frozen-lockfile
PORT=4173 BASE_PATH=/mermaid-theme-builder/ pnpm run build
# upload dist/public/
```
