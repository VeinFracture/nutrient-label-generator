import type { Metadata } from "next";
import { Suspense } from "react";
import { StudioBar, StudioLoading } from "@/components/studio/chrome";
import { Editor } from "@/components/studio/editor";
import { emptyProject } from "@/lib/label";
import { requireWorkspaceUser } from "@/lib/workspace";

export const metadata: Metadata = { title: "New project" };

export default function NewProjectPage() {
  return (
    <div className="xl:[--studio-max-width:100%]">
      <StudioBar />
      <Suspense fallback={<StudioLoading editor />}>
        <NewProject />
      </Suspense>
    </div>
  );
}

async function NewProject() {
  await requireWorkspaceUser("/projects/new");
  return <Editor initialContent={emptyProject} />;
}
