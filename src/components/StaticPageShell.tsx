import { getSessionActor } from "@/lib/auth";
import { SiteFooter, SiteHeader } from "./SiteChrome";

export async function StaticPageShell({
  eyebrow,
  title,
  intro,
  children,
}: {
  eyebrow: string;
  title: string;
  intro: string;
  children: React.ReactNode;
}) {
  const actor = await getSessionActor();
  const user = actor.id
    ? {
        id: actor.id,
        email: actor.email || "",
        name: actor.name,
        avatarUrl: actor.avatarUrl,
        isOwner: actor.isOwner,
      }
    : null;

  return (
    <div className="min-h-screen pp-stage-canvas text-white flex flex-col">
      <SiteHeader user={user} />
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-8 py-12 space-y-8">
        <header className="space-y-3">
          <div className="text-xs font-bold uppercase tracking-[0.16em] text-cyan-300">
            {eyebrow}
          </div>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-white">
            {title}
          </h1>
          <p className="text-base text-slate-300 leading-relaxed max-w-2xl">
            {intro}
          </p>
        </header>
        <div className="space-y-6 text-sm text-slate-200 leading-relaxed">
          {children}
        </div>
      </main>
      <SiteFooter user={user} />
    </div>
  );
}
