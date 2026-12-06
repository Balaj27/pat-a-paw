import { sitePaths } from '../../lib/reference-pages';
import { siteOrigin } from '../../lib/site-origin.mjs';

export function GET(request) {
  const origin = siteOrigin(request);
  const urls = sitePaths.map((path) => {
    const location = new URL(path, origin).href.replaceAll('&', '&amp;');
    return `  <url><loc>${location}</loc></url>`;
  });

  return new Response([
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls,
    '</urlset>',
  ].join('\n'), { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
}
