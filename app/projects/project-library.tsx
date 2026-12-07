"use client";

import { useLayoutEffect, useRef, type MouseEvent, type ReactNode } from "react";
import Form from "next/form";
import Link from "next/link";
import { Plug, Plus, Search } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const searchDelay = 300;

export function ProjectLibrary({ query, projectCount, children }: { query: string; projectCount: number; children: ReactNode }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const composing = useRef(false);
  const searchLabel = `Search ${projectCount} ${projectCount === 1 ? "project" : "projects"}`;

  useLayoutEffect(() => {
    function restoreQuery() {
      window.clearTimeout(timer.current);
      composing.current = false;
      const values = new URLSearchParams(window.location.search).getAll("q");
      if (inputRef.current) {
        inputRef.current.value = values.length === 1 ? values[0].trim().slice(0, 100) : "";
      }
    }

    restoreQuery();
    window.addEventListener("popstate", restoreQuery);
    return () => {
      window.clearTimeout(timer.current);
      window.removeEventListener("popstate", restoreQuery);
    };
  }, []);

  function scheduleSearch(form: HTMLFormElement | null) {
    window.clearTimeout(timer.current);
    if (form && !composing.current) {
      timer.current = window.setTimeout(() => form.requestSubmit(), searchDelay);
    }
  }

  function cancelSearchOnLinkClick(event: MouseEvent<HTMLElement>) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (event.target instanceof Element && event.target.closest("a[href]")) {
      window.clearTimeout(timer.current);
    }
  }

  return (
    <main className="studio-width pt-9 pb-16 sm:pt-12" onClickCapture={cancelSearchOnLinkClick}>
      <h1 className="sr-only">All projects</h1>

      <div className="mb-5 flex flex-wrap items-center gap-3">
        {projectCount > 0 && (
          <Form action="/projects" replace scroll={false} role="search"
            className="flex w-full flex-wrap items-center gap-2 sm:flex-1 sm:flex-nowrap"
            onSubmit={() => window.clearTimeout(timer.current)}>
            <div className="relative w-full min-w-0 sm:max-w-xs">
              <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-muted-foreground" aria-hidden="true" />
              <Input ref={inputRef} aria-label={searchLabel} name="q" type="search" defaultValue={query}
                placeholder={searchLabel} maxLength={100} className="h-9 bg-background pl-9 border-border"
                onChange={(event) => scheduleSearch(event.currentTarget.form)}
                onCompositionStart={() => {
                  composing.current = true;
                  window.clearTimeout(timer.current);
                }}
                onCompositionEnd={(event) => {
                  composing.current = false;
                  scheduleSearch(event.currentTarget.form);
                }} />
            </div>
            {query && (
              <Link href="/projects" replace scroll={false} className={buttonVariants({ variant: "ghost", size: "lg" })}
                onNavigate={() => {
                  if (inputRef.current) inputRef.current.value = "";
                }}>
                Clear search
              </Link>
            )}
          </Form>
        )}
        <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
          <Link href="/projects/mcp" className={buttonVariants({ variant: "outline", size: "lg" })}>
            <Plug /> MCP setup
          </Link>
          <Link href="/projects/new" className={buttonVariants({ size: "lg" })}>
            <Plus /> New project
          </Link>
        </div>
      </div>

      {children}
    </main>
  );
}
