# Simply AI GitHub Pages Deployment Report

## Status

**Prepared and locally validated. Git initialized; not published.** The user confirmed `harsh-hub123` as the owner and approved a public repository and Pages URL. A local repository is initialized on `main`; no remote has been created, no GitHub repository has been created, and no code has been pushed because authentication is unavailable in this environment.

## Proposed destination for approval

| Setting | Proposed value |
| --- | --- |
| Repository | `SimplyAI-Website` |
| Repository URL | `https://github.com/harsh-hub123/SimplyAI-Website` |
| Source directory | This standalone `website` directory, used as the repository root |
| Branch | `main` |
| Repository visibility | Public |
| Pages URL format | `https://harsh-hub123.github.io/SimplyAI-Website/` |
| Published routes | `/SimplyAI-Website/`, `/SimplyAI-Website/resources/`, `/SimplyAI-Website/about/` |
| Search indexing | `noindex,nofollow` meta tag on all three pages |

Astro and the workflow derive the site origin and project base from GitHub's `GITHUB_REPOSITORY` value. The exact owner is supplied at build time as `harsh-hub123/SimplyAI-Website`.

The local `.git` repository exists on branch `main`. GitHub CLI (`gh`) and cached GitHub credentials are absent, so the repository and remote still need authenticated GitHub access before they can be created.

## Configuration prepared

- [astro.config.mjs](astro.config.mjs) sets `site` and `base` for GitHub Pages builds. For the proposed project repository the base is `/SimplyAI-Website`; local development retains `/`.
- Internal navigation, CTA links, logo and favicon URLs use Astro's base URL, including its trailing slash. Astro prefixes bundled JS, CSS and font assets with the configured base.
- [.github/workflows/deploy.yml](.github/workflows/deploy.yml) builds from the repository root, runs `npm ci`, Astro checks and the static build, then deploys the `dist` artifact on pushes to `main` or manual workflow dispatch.
- The workflow uses GitHub Pages artifact deployment with scoped `contents: read`, `pages: write` and `id-token: write` permissions. GitHub Pages source must be set to **GitHub Actions** in repository settings if it is not enabled automatically.
- Resources and About Us remain clearly identified as pages being prepared. The homepage and both placeholders include `noindex,nofollow` metadata.
- The repository root will contain only this website project. The existing Simply AI learning application and its repository are outside this directory and have not been modified.
- The earlier local Vercel-only configuration has been removed. No Vercel deployment was created or attempted.

## Local verification results

- `npm run check`: passed with 0 errors, 0 warnings and 0 hints.
- GitHub Pages production build: passed with `GITHUB_PAGES=true` and a representative `GITHUB_REPOSITORY=preview-owner/SimplyAI-Website`; Astro generated `/`, `/resources/` and `/about/` with the repository base path.
- `npm run test:browser`: passed hero lifecycle, reduced-motion, pause controls, fallback, no-JavaScript fallback and viewport checks. Chrome reported about 143.6 FPS desktop and 143.8 FPS at an emulated compact viewport on Intel desktop hardware; these are not physical mobile measurements.
- `npm run test:github-pages`: passed against a local static server mounted at `/SimplyAI-Website/`. The homepage, Resources and About Us loaded through their prefixed routes; logo, favicon, Manrope, Inter and Instrument Serif loaded; Three.js WebGL initialized; all pages carried noindex; navigation and Escape focus restoration passed; reduced motion suspended animation; no console/network errors or horizontal overflow at 1440, 1024, 768, 390 or 320 pixels.
- Axe found no definite violations in the Pages-base browser run. Artwork label color contrast remains an automated incomplete check because labels overlay changing WebGL geometry.
- Build retains the existing Three.js chunk size warning (renderer bundle above Vite's 500 kB warning threshold). The renderer remains dynamically imported and was not changed for this deployment setup.

These are local build and browser-emulation results. They do not verify the GitHub-hosted URL, GitHub account settings, or physical mobile devices. The URL cannot be live-checked until the repository is approved, created and published.

## Remaining steps after approval

1. Authenticate the GitHub CLI as `harsh-hub123` so it can create the separate public repository and push to it. No password or token should be pasted into chat.
2. Create the separate public `SimplyAI-Website` repository and push the reviewed `main` branch from this website directory only.
3. Allow the GitHub Actions workflow to build and publish it. Set Pages source to **GitHub Actions** if prompted.
4. Verify the deployed URL, routes, logo, favicon, fonts, WebGL animation, responsive behavior and browser errors, then update this report with live results.

The public repository and preview remain development assets, not a production launch. The existing `PREVIEW_DEPLOYMENT_REPORT.md` records that the previous Vercel proposal was superseded; this task will not deploy to Vercel.
