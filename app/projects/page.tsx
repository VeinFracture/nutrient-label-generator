import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { ArrowUpRight, FilePlus2, Layers3, LogOut, Search } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { StudioBar, StudioLoading } from "@/components/studio/chrome";
import { LabelThumbnail } from "@/components/studio/label-thumbnail";
import { listProjects } from "@/lib/projects";
import { requireWorkspaceUser } from "@/lib/workspace";
import { signOut } from "./actions";
import { ProjectLibrary } from "./project-library";

export const metadata: Metadata = { title: "Projects" };

const dateFormat = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" });

export default function ProjectsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[] }>;
}) {
  return (
    <>
      <StudioBar>
        <Suspense fallback={null}><Account /></Suspense>
      </StudioBar>
      <Suspense fallback={<StudioLoading />}>
        <WorkspaceProjects searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Account() {
  const user = await requireWorkspaceUser();
  return (
    <form action={signOut} className="flex min-w-0 items-center gap-3">
      <span className="hidden max-w-48 truncate text-sm text-muted-foreground sm:block" title={user.email}>
        {user.name || user.email}
      </span>
      <Button type="submit" variant="ghost"><LogOut /> Sign out</Button>
    </form>
  );
}

async function WorkspaceProjects({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const [projects, params] = await Promise.all([listProjects(), searchParams]);
  const query = typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";
  const search = query.toLowerCase();
  const matches = projects.filter(({ name, label }) => name.toLowerCase().includes(search) || label.title.toLowerCase().includes(search));

  return (
    <ProjectLibrary query={query} projectCount={projects.length}>
      {matches.length ? (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {matches.map((item) => (
            <li key={item.id}>
              <Link href={`/projects/${item.id}`} className="group block border bg-card outline-offset-3 hover:border-primary focus-visible:outline-2 focus-visible:outline-primary">
                <LabelThumbnail
                  label={item.label}
                  background={item.hasBackgroundImage ? `/projects/${item.id}/background?v=${item.revision}` : null}
                />
                <div className="flex items-start justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <h2 className="truncate leading-5 font-semibold group-hover:text-primary">{item.name}</h2>
                    <p className="mt-1 truncate text-xs text-muted-foreground">
                      Edited {dateFormat.format(item.updatedAt)}{item.updatedBy ? ` by ${item.updatedBy}` : ""}
                    </p>
                  </div>
                  <ArrowUpRight className="mt-0.5 size-4 shrink-0 text-muted-foreground group-hover:text-primary" aria-hidden="true" />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="grid min-h-70 place-items-center border border-dashed bg-muted/40 p-8 text-center">
          <div>
            {query ? <Search className="mx-auto mb-4 size-6 text-primary" /> : <Layers3 className="mx-auto mb-4 size-6 text-primary" />}
            <h2 className="text-lg font-semibold">{query ? "No matching projects" : "No labels yet"}</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {query ? "Try a different project name or label heading." : "Create the first label in your shared workspace."}
            </p>
            {!query && (
              <Link href="/projects/new" className={buttonVariants({ variant: "outline", size: "lg", className: "mt-5" })}>
                <FilePlus2 /> Create a label
              </Link>
            )}
          </div>
        </div>
      )}
    </ProjectLibrary>
  );
}
