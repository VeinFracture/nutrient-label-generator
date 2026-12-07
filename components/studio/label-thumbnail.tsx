"use client";

import { useEffect, useRef, useState } from "react";
import type { Label } from "@/lib/label";
import { drawLabel, loadLabelBackground, loadLabelFonts } from "@/lib/render-label";

const thumbnailMaxHeight = 373; // 112px of space at the 216px thumbnail width.

export function LabelThumbnail({ label, background }: { label: Label; background: string | null }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "unavailable">("loading");

  useEffect(() => {
    const target = canvas.current;
    if (!target) return;
    let active = true;

    async function paint(target: HTMLCanvasElement) {
      try {
        const [image] = await Promise.all([
          loadLabelBackground(background).catch(() => null),
          loadLabelFonts(),
        ]);
        if (!active) return;
        drawLabel(target, label, image, { maxHeight: thumbnailMaxHeight });
        setStatus("ready");
      } catch {
        if (active) setStatus("unavailable");
      }
    }

    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      void paint(target);
    }, { rootMargin: "144px" });
    observer.observe(target);

    return () => {
      active = false;
      observer.disconnect();
    };
  }, [label, background]);

  return (
    <div className="proof-surface relative flex h-36 items-center justify-center overflow-hidden border-b p-4" aria-hidden="true">
      <canvas
        ref={canvas}
        className="block h-auto w-full max-w-54 shadow-sm"
        style={{ visibility: status === "ready" ? "visible" : "hidden" }}
        width={720}
        height={240}
      />
      {status === "unavailable" && <p className="absolute text-xs text-muted-foreground">Preview unavailable</p>}
    </div>
  );
}
