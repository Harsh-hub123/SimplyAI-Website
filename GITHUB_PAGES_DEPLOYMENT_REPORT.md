# Simply AI GitHub Pages Deployment Report

## Deployment status

**Deployed and live.** The website is published from the separate public `Harsh-hub123/SimplyAI-Website` repository through GitHub Actions. The Simply AI learning application and its repositories were not modified.

- Website: [https://harsh-hub123.github.io/SimplyAI-Website/](https://harsh-hub123.github.io/SimplyAI-Website/)
- Repository: [https://github.com/Harsh-hub123/SimplyAI-Website](https://github.com/Harsh-hub123/SimplyAI-Website)
- Branch: `main`
- Visibility: Public
- Publishing source: GitHub Actions, repository root
- Build commit: `c069c600021337456e009d157e008e844637af9f`
- Deployment workflow: [run 48190092375](https://github.com/Harsh-hub123/SimplyAI-Website/actions/runs/48190092375), completed successfully

GitHub's Pages API confirms `build_type: workflow`, source branch `main`, source path `/`, public site access, and HTTPS enforcement.

## Configuration

- Astro derives `site` and `base` from `GITHUB_REPOSITORY` during the Pages build. The deployed project base is `/SimplyAI-Website/`.
- Internal navigation, calls to action, logo, favicon and bundled JS, CSS and fonts resolve under that base.
- [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) builds this repository root on pushes to `main` and manual dispatch. It runs `npm ci`, `npm run check`, `npm run build`, then publishes `dist` using GitHub Pages artifact deployment.
- The workflow grants only the contents read permission to build, plus Pages write and OIDC token permissions to deploy.
- The homepage, Resources and About Us pages include `noindex,nofollow`. Resources and About Us remain plainly identified as unfinished.
- `.gitignore` excludes `.env` files, installed dependencies, generated builds, local screenshots and recordings, supplied reference and planning directories, V1 snapshots, and one-off local scripts. The pushed commit contains the website source, required public logo and favicon, Astro lockfile, GitHub Pages workflow, necessary build/browser test scripts, README and this report.
- No Vercel project was used.

## Build and workflow results

- `npm run check`: passed with 0 errors, 0 warnings and 0 hints.
- GitHub Actions production build: passed and generated the homepage, Resources and About Us static routes.
- Artifact upload and GitHub Pages deployment: passed.
- Actions emitted a non-blocking notice that `actions/checkout@v4`, `actions/setup-node@v4` and the transitive `upload-artifact` action target Node.js 20 while the runner is forcing Node.js 24. The workflow completed successfully; action-version maintenance should be reviewed before this preview is used as a long-lived deployment.
- The build reports the existing Three.js `webgl` chunk above Vite's 500 kB minified warning threshold (about 533,622 bytes raw, about 131,942 bytes gzip in the local production build). It is dynamically imported and the static SVG remains visible while it initializes or if WebGL fails.

## Live browser verification

Tested the deployed URL directly using installed headless Chrome 158 with Playwright. This is browser viewport emulation on desktop hardware, not physical-device testing.

- `/SimplyAI-Website/`, `/resources/` and `/about/` each returned HTTP 200.
- All three pages included `noindex,nofollow`; the latter two rendered the approved placeholder content.
- The header logo, favicon and Manrope, Inter and Instrument Serif fonts loaded successfully.
- The hero initialized the Three.js WebGL renderer without fallback. The renderer reported 31,672 triangles at DPR 1 on the desktop viewport.
- Mobile navigation opened, closed with Escape and returned keyboard focus to its trigger.
- Emulated reduced motion suspended hero animation.
- No horizontal overflow at 1440, 1280, 1024, 768, 390 or 320 pixels.
- No browser console errors, failed asset responses or HTTP errors were recorded.
- Axe found no definite violations. Color contrast for artwork annotations remains an automated incomplete result because the labels sit over changing WebGL content.

Live screenshots and the machine-readable browser record are available locally under the ignored `artifacts/` directory:

- `artifacts/github-pages-live-1440.png`
- `artifacts/github-pages-live-390.png`
- `artifacts/github-pages-live-review.json`

The local Pages-base static browser review also passed before deployment, including route navigation, asset loading, font loading, animation, reduced motion, mobile menu behavior and base-path checks.

## Remaining issues

- Resources and About Us are placeholders, not functional content pages.
- The WebGL chunk warning and GitHub Actions Node runtime notice are non-blocking but should be revisited for a longer-lived preview.
- Artwork annotation contrast needs a manual review across representative animation frames.
- Performance measurements were made on desktop hardware. No physical phone test was performed.
- `noindex,nofollow` discourages indexing but is not access control. The site and repository are intentionally public.

## Recommended next steps

1. Use the public URL for the planned independent visual, UX, accessibility and performance review.
2. Review annotation contrast and test the hero on physical mobile hardware.
3. Update the preview when approved Resources/About Us content is available. Keep noindex until public indexing is explicitly desired.
4. Refresh the GitHub Actions runtime versions when the supported Pages actions are confirmed compatible with Node.js 24.

This is a public development preview, not a production-readiness declaration.
