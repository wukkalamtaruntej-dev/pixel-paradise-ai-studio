import { AnimationStudioClient } from "@/components/AnimationStudioClient";

export default async function StudioProjectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <AnimationStudioClient projectId={id} />;
}
