import { getSessionActor } from "@/lib/auth";
import { CreateHomeStudio } from "@/components/CreateHomeStudio";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const actor = await getSessionActor();
  const initialUser = actor.id
    ? {
        id: actor.id,
        email: actor.email || "",
        name: actor.name,
        avatarUrl: actor.avatarUrl,
        isOwner: actor.isOwner,
      }
    : null;

  return <CreateHomeStudio initialUser={initialUser} />;
}
