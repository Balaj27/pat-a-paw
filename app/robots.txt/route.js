import { siteOrigin } from '../../lib/site-origin.mjs';

export function GET(request) {
  return new Response(`User-agent: *\nAllow: /\n\nSitemap: ${siteOrigin(request)}/sitemap.xml\n`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
