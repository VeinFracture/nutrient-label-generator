import type { ReactNode } from "react";
import { StudioBar } from "./chrome";

export function MessageScreen({ title, children }: { title: string; children: ReactNode }) {
  return (
    <>
      <StudioBar />
      <main className="studio-width py-16 sm:py-24">
        <section className="max-w-xl border-t-4 border-primary pt-6">
          <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
          <div className="mt-4 text-sm leading-6 text-muted-foreground">{children}</div>
        </section>
      </main>
    </>
  );
}
