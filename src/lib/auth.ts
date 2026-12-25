import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "./supabase/server";
import type { Project } from "@/types/studio";

export type UserRole = "owner" | "user" | "guest";

export interface SessionActor {
  id: string | null;
  email: string | null;
  name: string;
  avatarUrl: string | null;
  provider: string | null;
  role: UserRole;
  isOwner: boolean;
  authConfigured: boolean;
}

const DEFAULT_OWNER_EMAILS = ["wukkalamtaruntej@gmail.com"];
const DEFAULT_OWNER_GITHUB = ["wukkalamtaruntej-dev"];
export const STARTER_SAMPLE_PROJECT_IDS = new Set([
  "proj-realistic-lagoon",
  "proj-leo-adventure",
]);

function parseCsvEnv(name: string): string[] {
  return (process.env[name] || "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

export function isOwnerIdentity(params: {
  email?: string | null;
  githubUsername?: string | null;
}): boolean {
  const email = (params.email || "").trim().toLowerCase();
  const gh = (params.githubUsername || "").trim().toLowerCase();
  const ownerEmails = new Set([...DEFAULT_OWNER_EMAILS, ...parseCsvEnv("OWNER_EMAILS")]);
  const ownerGithub = new Set([...DEFAULT_OWNER_GITHUB, ...parseCsvEnv("OWNER_GITHUB_USERNAMES")]);
  return Boolean((email && ownerEmails.has(email)) || (gh && ownerGithub.has(gh)));
}

export async function getSessionActor(): Promise<SessionActor> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const authConfigured = Boolean(url && key);

  if (!authConfigured) {
    return {
      id: null,
      email: null,
      name: "Guest",
      avatarUrl: null,
      provider: null,
      role: "guest",
      isOwner: false,
      authConfigured: false,
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      id: null,
      email: null,
      name: "Guest",
      avatarUrl: null,
      provider: null,
      role: "guest",
      isOwner: false,
      authConfigured: false,
    };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      id: null,
      email: null,
      name: "Guest",
      avatarUrl: null,
      provider: null,
      role: "guest",
      isOwner: false,
      authConfigured: true,
    };
  }

  const githubUsername =
    (user.user_metadata?.user_name as string | undefined) ||
    (user.user_metadata?.preferred_username as string | undefined) ||
    null;

  const owner = isOwnerIdentity({ email: user.email, githubUsername });

  return {
    id: user.id,
    email: user.email || null,
    name:
      (user.user_metadata?.full_name as string | undefined) ||
      (user.user_metadata?.name as string | undefined) ||
      githubUsername ||
      user.email?.split("@")[0] ||
      "Creator",
    avatarUrl: (user.user_metadata?.avatar_url as string | undefined) || null,
    provider: (user.app_metadata?.provider as string | undefined) || "email",
    role: owner ? "owner" : "user",
    isOwner: owner,
    authConfigured: true,
  };
}

export function isStarterSampleProject(project: Pick<Project, "id" | "isSample" | "ownerUserId">): boolean {
  return Boolean(project.isSample || (!project.ownerUserId && STARTER_SAMPLE_PROJECT_IDS.has(project.id)));
}

export function canAccessProject(actor: SessionActor, project: Project): boolean {
  if (actor.isOwner) return true;
  if (isStarterSampleProject(project)) return true;
  if (actor.id && project.ownerUserId === actor.id) return true;
  // Local dev without Supabase Auth configured: allow editing unowned local projects
  if (!actor.authConfigured && !project.ownerUserId) return true;
  return false;
}

export function canModifyProject(actor: SessionActor, project: Project): boolean {
  if (actor.isOwner) return true;
  if (actor.id && project.ownerUserId === actor.id) return true;
  // Non-owners may never modify or delete starter samples or another user's projects when Auth is configured
  if (!actor.authConfigured && !project.ownerUserId) return true;
  return false;
}

export function ownerForbiddenResponse() {
  return NextResponse.json(
    {
      error: "Owner access only. This section is restricted to the Pixel Paradise owner account.",
      status: "forbidden_owner_only",
    },
    { status: 403 }
  );
}

export function projectForbiddenResponse() {
  return NextResponse.json(
    {
      error: "Access denied. You can only manage your own projects.",
      status: "forbidden_project",
    },
    { status: 403 }
  );
}
