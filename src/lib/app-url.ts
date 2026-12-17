const PRODUCTION_FALLBACK = "https://tutorlink-tan.vercel.app";

/**
 * Public site URL for links in emails.
 * Prefers NEXT_PUBLIC_APP_URL, but ignores a localhost value in production.
 */
export function getAppUrl(req?: Request) {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/+$/, "");
  if (configured && /^https?:\/\//i.test(configured)) {
    const isLocal = /^https?:\/\/(localhost|127\.0\.0\.1)/i.test(configured);
    if (!(process.env.NODE_ENV === "production" && isLocal)) return configured;
  }
  const host =
    req?.headers.get("x-forwarded-host")?.split(",")[0]?.trim() || req?.headers.get("host");
  if (host) {
    const proto = req?.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() || "https";
    return `${proto}://${host}`;
  }
  return PRODUCTION_FALLBACK;
}
