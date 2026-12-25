import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import {
  isHttpsRequest,
  resolvePublicOrigin,
  withPersistentCookieOptions,
} from "@/lib/supabase/origin";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const origin = resolvePublicOrigin(request);
  const isHttps = isHttpsRequest(request);
  const code = searchParams.get("code");
  const nextRaw = searchParams.get("next") || "/dashboard";
  // Prevent open redirects by allowing only relative paths starting with single "/"
  const safeNext =
    nextRaw.startsWith("/") && !nextRaw.startsWith("//") ? nextRaw : "/dashboard";

  if (!code) {
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent("Missing authentication code.")}`
    );
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent("Supabase Auth is not configured.")}`
    );
  }

  // Write persistent auth cookies directly onto the redirect response so sessions survive browser restarts on Render.
  const response = NextResponse.redirect(`${origin}${safeNext}`);
  response.cookies.set("pp_demo_mode", "", { maxAge: 0, path: "/" });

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
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(
            name,
            value,
            withPersistentCookieOptions(value, options, isHttps) as Parameters<
              typeof response.cookies.set
            >[2]
          );
        });
      },
    },
  });

  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    return NextResponse.redirect(
      `${origin}/login?error=${encodeURIComponent(error.message)}`
    );
  }

  return response;
}
