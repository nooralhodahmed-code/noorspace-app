/**
 * Resolves the canonical site URL for redirects and email links.
 *
 * Priority:
 *  1. NEXT_PUBLIC_SITE_URL — but only if it is a real host. A value left over
 *     from local development (`http://localhost:3000`) must never leak into
 *     auth redirects or emails once deployed.
 *  2. Vercel's own production/preview URL.
 *  3. The incoming request origin.
 */
export function siteUrl(fallbackOrigin = ""): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit && !/localhost|127\.0\.0\.1/.test(explicit)) return explicit.replace(/\/$/, "");

  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL ?? process.env.VERCEL_URL;
  if (vercel) return `https://${vercel.replace(/\/$/, "")}`;

  return fallbackOrigin.replace(/\/$/, "");
}
