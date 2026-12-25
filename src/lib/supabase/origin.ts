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

export function isHttpsRequest(request: Request): boolean {
  const forwardedProto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  if (forwardedProto) return forwardedProto === "https";
  return resolvePublicOrigin(request).startsWith("https://");
}

// Keep Supabase auth cookies alive across browser restarts (default 1 year;
// Supabase still rotates & validates refresh tokens server-side).
export const PERSISTENT_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

export function withPersistentCookieOptions(
  value: string,
  options: Record<string, unknown> | undefined,
  isHttps: boolean
): Record<string, unknown> {
  const isDeleting = value === "" || options?.maxAge === 0;
  return {
    ...options,
    path: "/",
    sameSite: options?.sameSite ?? "lax",
    ...(isHttps ? { secure: true } : {}),
    ...(isDeleting
      ? { maxAge: 0 }
      : { maxAge: Math.max(Number(options?.maxAge || 0), PERSISTENT_COOKIE_MAX_AGE) }),
  };
}
