import type { APIRoute } from 'astro';
import { getMarketSnapshot } from '../../lib/market';

export const prerender = false;

export const GET: APIRoute = async () => {
  const snapshot = await getMarketSnapshot();
  return new Response(JSON.stringify({ ...snapshot, servedAt: new Date().toISOString() }), {
    headers: {
      'content-type': 'application/json; charset=utf-8',
      // Browser: 5 s. Shared CDN cache (Vercel edge): 10 s, then serve stale for up to 60 s while
      // revalidating — keeps upstream calls low however many visitors are on the page.
      'cache-control': 'public, max-age=5',
      'cdn-cache-control': 'public, s-maxage=10, stale-while-revalidate=60',
    },
  });
};
