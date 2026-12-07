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
    <div role="status" className="studio-width py-9">
      <span className="sr-only">{editor ? "Loading label editor" : "Loading projects"}</span>
      <Skeleton className="mb-4 h-6 w-29" />
      <Skeleton className="mb-7 h-10 w-65 max-w-full" />
      {editor ? (
        <div className="grid gap-5 lg:grid-cols-2" aria-hidden="true">
          <Skeleton className="h-72" />
          <Skeleton className="h-93" />
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-hidden="true">
          {[0, 1, 2].map((item) => <Skeleton key={item} className="h-53" />)}
        </div>
      )}
    </div>
  );
}
