import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import {
  isHttpsRequest,
  resolvePublicOrigin,
  withPersistentCookieOptions,
} from "./origin";

export async function updateSession(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  // When Supabase isn't configured yet, let ₹0 Local Demo Mode work seamlessly.
  if (!url || !key) {
    return NextResponse.next({ request });
  }

  const isHttps = isHttpsRequest(request);
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(
        cookiesToSet: {
          name: string;
          value: string;
          options?: Record<string, unknown>;
        }[]
      ) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(
            name,
            value,
            withPersistentCookieOptions(value, options, isHttps) as Parameters<
              typeof supabaseResponse.cookies.set
            >[2]
          )
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const pathname = request.nextUrl.pathname;
  const publicOrigin = resolvePublicOrigin(request);

  // If already signed in, skip /login and send straight to their destination (preserving refreshed cookies).
  if (user && pathname === "/login") {
    const nextRaw = request.nextUrl.searchParams.get("next") || "/dashboard";
    const safeNext =
      nextRaw.startsWith("/") && !nextRaw.startsWith("//") && !nextRaw.startsWith("/login")
        ? nextRaw
        : "/dashboard";
    const redirectRes = NextResponse.redirect(new URL(safeNext, publicOrigin));
    supabaseResponse.cookies.getAll().forEach((c) => {
      redirectRes.cookies.set(c);
    });
    return redirectRes;
  }

  const isPublic =
    pathname === "/" ||
    pathname === "/pricing" ||
    pathname === "/faq" ||
    pathname === "/about" ||
    pathname === "/contact" ||
    pathname === "/privacy" ||
    pathname === "/terms" ||
    pathname === "/voices" ||
    pathname === "/sitemap.xml" ||
    pathname === "/robots.txt" ||
    pathname.startsWith("/opengraph-image") ||
    pathname.startsWith("/login") ||
    pathname.startsWith("/reset-password") ||
    pathname.startsWith("/auth/") ||
    pathname.startsWith("/api/auth/") ||
    pathname.startsWith("/api/health") ||
    pathname === "/api/settings/worker/sync" ||
    pathname.startsWith("/demo/") ||
    pathname.startsWith("/samples/") ||
    pathname.startsWith("/shows/") ||
    pathname.startsWith("/orbs/") ||
    pathname === "/icon.svg";

  // Allow explicit demo-mode browsing even if Supabase is configured, via cookie flag
  const demoMode = request.cookies.get("pp_demo_mode")?.value === "1";

  if (!user && !demoMode && !isPublic) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json(
        { error: "Authentication required. Please sign in at /login." },
        { status: 401 }
      );
    }
    const loginUrl = new URL("/login", publicOrigin);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return supabaseResponse;
}
