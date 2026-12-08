# Simply AI website preview

This standalone Astro project contains the Simply AI public website preview. Resources and About Us are unfinished placeholders. All public routes include `noindex,nofollow` while this preview is under review.

## Requirements

- Node.js 22.23.4 or newer
- npm

## Local development

```sh
npm ci
npm run dev
```

Open `http://127.0.0.1:4321/` for the homepage. The isolated artwork harness is at `http://127.0.0.1:4321/__hero`. For focused renderer comparisons open `/__experiments?renderer=canvas&still` or `/__experiments?renderer=webgl&still`. The temporary hero context preview is at `/__composition`. These harness routes are available only during development or the dedicated prototype build and are excluded from the published route set.

Add `?still` to hold a repeatable artwork frame or `?fallback&still` to inspect the static vector fallback.

## Checks

```sh
npm run check
npm run build
npm run test:browser
```

`npm run prototype:build` creates the local-only harness build. `npm run prototype:preview` serves it on port 4322. `npm run test:github-pages` checks the Pages-base production output locally after building with `GITHUB_PAGES=true` and `GITHUB_REPOSITORY=<owner>/SimplyAI-Website`.

## GitHub Pages

The `.github/workflows/deploy.yml` workflow builds this repository root and publishes `dist` on pushes to `main` or a manual workflow dispatch. In the GitHub repository settings, select **Settings > Pages > Build and deployment > GitHub Actions** as the publishing source. The Astro configuration derives `site` and the repository `base` from `GITHUB_REPOSITORY` during the action build.

## Key files

- `src/hero/scene.ts`: deterministic scene geometry, labels and palette.
- `src/hero/webgl.ts`: Three.js/WebGL renderer.
- `src/hero/static-svg.ts`: static artwork and runtime fallback.
- `src/hero/controller.ts`: animation, accessibility and renderer lifecycle.
- `prototypes/hero/`: local-only artwork review harness.
- `scripts/`: build wrapper and browser review scripts.
- `GITHUB_PAGES_DEPLOYMENT_REPORT.md`: deployment configuration, checks and remaining steps.
