import type { Metadata } from "next";
import { Suspense } from "react";
import Form from "next/form";
import Link from "next/link";
import { ArrowUpRight, FilePlus2, Layers3, LogOut, Plug, Plus, Search } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StudioBar, StudioLoading } from "@/components/studio/chrome";
import { listProjects } from "@/lib/projects";
import { requireWorkspaceUser } from "@/lib/workspace";
import { signOut } from "./actions";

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
        <ProjectLibrary searchParams={searchParams} />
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

async function ProjectLibrary({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const [projects, params] = await Promise.all([listProjects(), searchParams]);
  const query = typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";
  const search = query.toLowerCase();
  const matches = projects.filter(({ name, title }) => name.toLowerCase().includes(search) || title.toLowerCase().includes(search));

  return (
    <main className="studio-width pt-9 pb-16 sm:pt-12">
      <div className="flex flex-wrap items-end justify-between gap-5 border-b pb-6">
        <div>
          <h1 className="text-4xl font-semibold tracking-[-0.06em] sm:text-5xl">All projects</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {projects.length} {projects.length === 1 ? "project" : "projects"} in the shared workspace
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/projects/mcp" className={buttonVariants({ variant: "outline", size: "lg" })}>
            <Plug /> MCP setup
          </Link>
          <Link href="/projects/new" className={buttonVariants({ size: "lg" })}>
            <Plus /> New project
          </Link>
        </div>
      </div>

      {projects.length > 0 && (
        <Form action="/projects" className="my-5 flex flex-wrap items-center gap-2" role="search">
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-muted-foreground" aria-hidden="true" />
            <Input key={query} aria-label="Search projects" name="q" type="search" defaultValue={query}
              placeholder="Search projects" maxLength={100} className="h-9 bg-background pl-9 border-border" />
          </div>
          <Button type="submit" size="lg" variant="outline">Search</Button>
          {query && <Link href="/projects" className={buttonVariants({ variant: "ghost", size: "lg" })}>Clear search</Link>}
        </Form>
      )}

      {matches.length ? (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {matches.map((item) => (
            <li key={item.id}>
              <Link href={`/projects/${item.id}`} className="group block border bg-card outline-offset-3 hover:border-primary focus-visible:outline-2 focus-visible:outline-primary">
                <div className="proof-surface flex h-36 items-center justify-center overflow-hidden border-b p-5" aria-hidden="true">
                  <div className="w-full max-w-54 border border-black/10 p-2.5 shadow-sm" style={{ backgroundColor: item.backgroundColor, color: item.inkColor }}>
                    <div className="truncate border-b-2 border-current pb-1 text-[1rem] leading-tight font-black tracking-[-0.05em] uppercase">{item.title}</div>
                    <div className="mt-1 flex justify-between text-[0.5rem] font-bold uppercase"><span>Servings</span><span>{item.servings}</span></div>
                    <div className="mt-2.5 h-2" style={{ backgroundColor: item.categoryColor }} />
                    <div className="mt-1.5 h-2 border-y border-current opacity-65" />
                    <div className="h-2 border-b border-current opacity-65" />
                  </div>
                </div>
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
        <div className="mt-5 grid min-h-70 place-items-center border border-dashed bg-muted/40 p-8 text-center">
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
    </main>
  );
}
