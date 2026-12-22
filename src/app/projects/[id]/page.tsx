import { ProjectWorkspace } from "./ProjectWorkspace";

export default async function ProjectPage(props: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await props.params;
  return <ProjectWorkspace projectId={id} />;
}
