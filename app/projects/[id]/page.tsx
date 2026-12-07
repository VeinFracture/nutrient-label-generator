import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { StudioBar, StudioLoading } from "@/components/studio/chrome";
import { Editor } from "@/components/studio/editor";
import { projectIdPattern } from "@/lib/label";
import { getProject } from "@/lib/projects";

export const metadata: Metadata = { title: "Edit label" };

export default function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <div className="xl:[--studio-max-width:100%]">
      <StudioBar />
      <Suspense fallback={<StudioLoading editor />}>
        <ProjectEditor params={params} />
      </Suspense>
    </div>
  );
}

async function ProjectEditor({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!projectIdPattern.test(id)) notFound();

  const project = await getProject(id);
  if (!project) notFound();
  const { name, label, revision, backgroundImage } = project;
  return <Editor key={id} initialContent={{ name, label }} stored={{ id, revision, backgroundImage }} />;
}
