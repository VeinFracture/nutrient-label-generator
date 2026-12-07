import type { ReactNode } from "react";
import { ScanLine } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { ThemeToggle } from "./theme-toggle";

export function StudioBar({ children }: { children?: ReactNode }) {
  return (
    <header className="border-b bg-background">
      <div className="studio-width flex min-h-15 items-center justify-between gap-2 py-2 sm:gap-4">
        <div className="flex shrink-0 items-center gap-2.5 text-[0.925rem] font-semibold tracking-tight">
          <span className="grid size-8 place-items-center bg-primary text-primary-foreground">
            <ScanLine className="size-4.5" aria-hidden="true" />
          </span>
          Label Studio
        </div>
        <div className="flex min-w-0 items-center gap-1 sm:gap-2">
          {children}
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}

export function StudioLoading({ editor = false }: { editor?: boolean }) {
  return (
    <div role="status" className={editor ? "studio-width py-9" : "studio-width pt-9 pb-16 sm:pt-12"}>
      <span className="sr-only">{editor ? "Loading label editor" : "Loading projects"}</span>
      {editor ? (
        <div aria-hidden="true">
          <Skeleton className="mb-4 h-6 w-29" />
          <Skeleton className="mb-7 h-10 w-65 max-w-full" />
          <div className="grid gap-5 lg:grid-cols-2">
            <Skeleton className="h-72" />
            <Skeleton className="h-93" />
          </div>
        </div>
      ) : (
        <div aria-hidden="true">
          <div className="mb-5 flex flex-wrap items-center gap-3">
            <div className="flex w-full flex-wrap items-center gap-2 sm:flex-1 sm:flex-nowrap">
              <Skeleton className="h-9 w-full min-w-0 sm:max-w-xs" />
            </div>
            <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
              <Skeleton className="h-9 w-33 shrink-0" />
              <Skeleton className="h-9 w-34 shrink-0" />
            </div>
          </div>
          <div className="project-grid">
            {[0, 1, 2, 3].map((item) => <Skeleton key={item} className="h-90 last:hidden xl:last:block" />)}
          </div>
        </div>
      )}
    </div>
  );
}
