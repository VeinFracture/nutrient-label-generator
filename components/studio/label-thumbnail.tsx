"use client";

import { useEffect, useRef, useState } from "react";
import type { Label } from "@/lib/label";
import { drawLabel, labelCanvasWidth, loadLabelBackground, loadLabelFonts } from "@/lib/render-label";
import { PreviewViewport } from "./preview-viewport";

export function LabelThumbnail({ name, label, background }: { name: string; label: Label; background: string | null }) {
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
        drawLabel(target, label, image);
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
    <PreviewViewport label={`${name} label preview`} ready={status === "ready"} className="relative h-72 border-b">
      <canvas
        ref={canvas}
        aria-hidden="true"
        className="block h-auto w-full"
        style={{ visibility: status === "ready" ? "visible" : "hidden" }}
        width={labelCanvasWidth}
        height={240}
      />
      {status === "unavailable" && <p className="absolute inset-0 grid place-items-center text-xs text-muted-foreground">Preview unavailable</p>}
    </PreviewViewport>
  );
}
