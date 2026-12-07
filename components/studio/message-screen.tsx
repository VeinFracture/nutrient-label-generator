import { cn } from "cn";
import type { ReactNode } from "react";
import { StudioBar } from "./chrome";

export function MessageScreen({
  title,
  children,
  centered = false,
}: {
  title: string;
  children: ReactNode;
  centered?: boolean;
}) {
  return (
    <div className="flex min-h-dvh flex-col">
      <StudioBar />
      <main className={cn("studio-width", centered ? "grid flex-1 place-items-center py-8 sm:py-12" : "py-16 sm:py-24")}>
        <section className="w-full max-w-xl border-t-4 border-primary pt-6">
          <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
          <div className="mt-4 text-sm leading-6 text-muted-foreground">{children}</div>
        </section>
      </main>
    </div>
  );
}
