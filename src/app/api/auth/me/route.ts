import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET() {
  const configured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );

  if (!configured) {
    return NextResponse.json({
      configured: false,
      user: null,
      providers: {
        emailPassword: true,
        magicLink: true,
        google: true,
        github: true,
      },
    });
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ configured: false, user: null });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  return NextResponse.json({
    configured: true,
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
  });
}
