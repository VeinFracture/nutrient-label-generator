import type { ReactNode } from "react";
import { ChevronDown } from "lucide-react";

export function EditorCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details open className="group/editor-card border bg-background" onInvalidCapture={(event) => {
      // Reveal invalid fields before the browser tries to focus them.
      event.currentTarget.open = true;
    }}>
      <summary className="cursor-pointer list-none px-5 py-4 hover:bg-muted/50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary [&::-webkit-details-marker]:hidden">
        <h2 className="flex items-center justify-between gap-3 font-semibold">
          {title}
          <ChevronDown aria-hidden="true" className="size-4 shrink-0 text-muted-foreground group-open/editor-card:rotate-180" />
        </h2>
      </summary>
      {children}
    </details>
  );
}
