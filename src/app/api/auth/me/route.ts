import { NextResponse } from "next/server";
import { getSessionActor } from "@/lib/auth";

export async function GET() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const actor = await getSessionActor();

  if (!actor.authConfigured || !url || !anonKey) {
    return NextResponse.json(
      {
        configured: false,
        user: null,
        role: actor.role,
        isOwner: actor.isOwner,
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

  return NextResponse.json(
    {
      configured: true,
      publicConfig: { url, anonKey },
      role: actor.role,
      isOwner: actor.isOwner,
      user: actor.id
        ? {
            id: actor.id,
            email: actor.email,
            name: actor.name,
            avatarUrl: actor.avatarUrl,
            provider: actor.provider,
            role: actor.role,
            isOwner: actor.isOwner,
          }
        : null,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
