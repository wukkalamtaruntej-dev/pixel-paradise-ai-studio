/**
 * Resolves the real public origin behind reverse proxies like Render,
 * where Next.js `request.url` can otherwise become `https://0.0.0.0:3000`.
 */
export function resolvePublicOrigin(request: Request): string {
  const { origin: rawOrigin } = new URL(request.url);

  const isInternalHost = (h?: string | null) =>
    !h || h.startsWith("0.0.0.0") || h.startsWith("127.0.0.1") || h.startsWith("localhost");

  const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const hostHeader = request.headers.get("host")?.split(",")[0]?.trim();
  const forwardedProto =
    request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() || "https";

  if (forwardedHost && !isInternalHost(forwardedHost)) {
    return `${forwardedProto}://${forwardedHost}`;
  }
  if (hostHeader && !isInternalHost(hostHeader)) {
    return `${forwardedProto}://${hostHeader}`;
  }

  // Render automatically injects RENDER_EXTERNAL_URL (e.g. https://your-app.onrender.com)
  const envUrl = (
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.RENDER_EXTERNAL_URL ||
    ""
  ).trim().replace(/\/+$/, "");
  if (envUrl) return envUrl;

  return rawOrigin;
}
