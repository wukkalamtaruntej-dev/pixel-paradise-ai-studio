import Link from "next/link";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { readDb } from "@/lib/store";

export const dynamic = "force-dynamic";

export default function StudioIndexPage() {
  const db = readDb();
  const latest = db.projects[0];
  if (latest) {
    redirect(`/studio/${latest.id}`);
  }
  return (
    <AppShell>
      <div className="studio-card rounded-2xl p-8 max-w-lg mx-auto text-center space-y-4">
        <h1 className="text-xl font-bold text-white">No video projects yet</h1>
        <p className="text-sm text-slate-400">Paste a script or describe your idea first — we&apos;ll open the 4-panel Animation Studio automatically.</p>
        <Link href="/" className="studio-btn-primary inline-flex">Create Video</Link>
      </div>
    </AppShell>
  );
}
