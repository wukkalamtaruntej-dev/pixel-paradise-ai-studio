import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const configured = Boolean(url && anonKey);

  if (!configured) {
    return NextResponse.json(
      {
        configured: false,
        user: null,
        providers: {
          emailPassword: true,
          magicLink: true,
          google: true,
          github: true,
        },
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { configured: false, user: null },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  return NextResponse.json(
    {
      configured: true,
      publicConfig: { url, anonKey },
      user: user
        ? {
            id: user.id,
            email: user.email,
            name:
              user.user_metadata?.full_name ||
              user.user_metadata?.name ||
              user.email?.split("@")[0] ||
              "Creator",
            avatarUrl: user.user_metadata?.avatar_url || null,
            provider: user.app_metadata?.provider || "email",
          }
        : null,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
