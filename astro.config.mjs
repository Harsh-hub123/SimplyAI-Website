import { defineConfig } from 'astro/config';

const prototypeBuild = process.env.HERO_PROTOTYPE === '1';
const githubRepository = process.env.GITHUB_REPOSITORY;
const [githubOwner, repositoryName] = githubRepository?.split('/') ?? [];
const isGitHubPagesBuild = process.env.GITHUB_PAGES === 'true' && Boolean(githubOwner && repositoryName);
const isUserOrOrganizationSite = repositoryName?.toLowerCase() === `${githubOwner?.toLowerCase()}.github.io`;

export default defineConfig({
  output: 'static',
  ...(isGitHubPagesBuild ? {
    site: `https://${githubOwner}.github.io`,
    base: isUserOrOrganizationSite ? '/' : `/${repositoryName}`,
  } : {}),
  outDir: prototypeBuild ? './.prototype-dist' : './dist',
  devToolbar: { enabled: false },
  integrations: [{
    name: 'local-hero-laboratory',
    hooks: {
      'astro:config:setup': ({ command, injectRoute }) => {
        if (command === 'dev' || prototypeBuild) {
          injectRoute({ pattern: '/__hero', entrypoint: './prototypes/hero/index.astro' });
          injectRoute({ pattern: '/__experiments', entrypoint: './prototypes/hero/experiments.astro' });
          injectRoute({ pattern: '/__composition', entrypoint: './prototypes/hero/composition.astro' });
        }
      }
    }
  }]
});
