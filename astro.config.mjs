// @ts-check
import { defineConfig } from 'astro/config';
import vercel from '@astrojs/vercel';

/**
 * PUBLIC_SITE_URL must be set to the production domain before launch.
 * It drives canonical URLs, Open Graph URLs, the sitemap and robots.txt.
 * The fallback below is a deliberate, non-resolving placeholder domain.
 */
const SITE_URL = process.env.PUBLIC_SITE_URL || 'https://tradewithankit.example';

export default defineConfig({
  site: SITE_URL,
  // Pages are pre-rendered to static HTML (fast + SEO friendly).
  // API routes (forms, market data) opt out with `export const prerender = false`
  // and are served as Vercel serverless functions.
  output: 'static',
  // API functions stop after 30 s, so a hanging request cannot run (and cost) for minutes.
  adapter: vercel({ maxDuration: 30 }),
  trailingSlash: 'never',
  build: { format: 'file' },
  compressHTML: true,
  prefetch: { prefetchAll: false, defaultStrategy: 'hover' },
  devToolbar: { enabled: false },
  server: { port: 4321, host: true },
});
