export function siteOrigin(request) {
  return new URL(process.env.SITE_URL?.trim() || request.url).origin;
}
