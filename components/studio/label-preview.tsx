"use client";

import { useDeferredValue, useEffect, useRef, useState } from "react";
import { formatMass, getLabelTotals, type Label } from "@/lib/label";
import { drawLabel, labelCanvasWidth, loadLabelBackground, loadLabelFonts } from "@/lib/render-label";
import { PreviewViewport } from "./preview-viewport";

export function LabelPreview({ id, label, background }: { id: string; label: Label; background: File | string | null }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const proof = useDeferredValue(label);
  const [loaded, setLoaded] = useState<{ source: typeof background; image: HTMLImageElement | null; failed: boolean }>();
  const [canvasPixelWidth, setCanvasPixelWidth] = useState(0);
  const [drawFailed, setDrawFailed] = useState(false);

  useEffect(() => {
    const target = canvas.current;
    if (!target) return;
    const observer = new ResizeObserver(([entry]) => {
      setCanvasPixelWidth(Math.ceil(entry.contentRect.width * window.devicePixelRatio));
    });
    observer.observe(target);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([loadLabelBackground(background), loadLabelFonts()]).then(
      ([image]) => { if (active) setLoaded({ source: background, image, failed: false }); },
      () => { if (active) setLoaded({ source: background, image: null, failed: true }); },
    );
    return () => { active = false; };
  }, [background]);

  useEffect(() => {
    if (!loaded || !canvasPixelWidth) return;
    const frame = requestAnimationFrame(() => {
      if (!canvas.current) return;
      try {
        drawLabel(canvas.current, proof, loaded.source === background ? loaded.image : null, {
          scale: Math.max(1, canvasPixelWidth / labelCanvasWidth),
        });
        setDrawFailed(false);
      } catch {
        setDrawFailed(true);
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [proof, loaded, background, canvasPixelWidth]);

  const { servings, perServing, perContainer } = getLabelTotals(proof);
  const showError = drawFailed || (loaded?.source === background && loaded.failed);

  return (
    <aside id={id} aria-labelledby={`${id}-title`} className="flex min-w-0 scroll-mt-4 flex-col border bg-background xl:sticky xl:top-4 xl:max-h-[calc(100dvh-2rem)]">
      <PreviewViewport label="Label preview" ready={!!loaded && !drawFailed}
        heading={<h2 id={`${id}-title`} className="text-sm font-semibold">Label preview</h2>}
        notice={showError && <p role="status" className="shrink-0 px-5 py-3 text-sm text-destructive">The proof couldn’t render. Check the background image and try again.</p>}
        className="min-h-0 max-h-[70dvh] p-4 sm:p-8 xl:max-h-none">
        <canvas
          ref={canvas}
          aria-hidden="true"
          className="block h-auto w-full shadow-[0_8px_24px_#18182720]"
          style={{ visibility: loaded ? "visible" : "hidden" }}
          width={labelCanvasWidth}
          height={240}
        />
      </PreviewViewport>
      <div className="sr-only">
        <p>{proof.title}, {servings} servings per container.</p>
        <dl>
          <dt>Active ingredients per serving</dt>
          <dd>{formatMass(perServing)}</dd>
          <dt>Active ingredients per container</dt>
          <dd>{formatMass(perContainer)}</dd>
        </dl>
        <p>Totals include ingredients entered in mg.</p>
        {proof.categories.map(({ id, name, ingredients }) => (
          <div key={id}>
            {name && <h3>{name}</h3>}
            <ul>
              {ingredients.filter((item) => item.name.trim()).map((item) => (
                <li key={item.id}>{item.name} {item.detail} {item.amount} {item.unit} per serving</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </aside>
  );
}
