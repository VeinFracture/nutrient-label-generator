"use client";

import { useDeferredValue, useEffect, useRef, useState } from "react";
import { formatMass, getLabelTotals, type Label } from "@/lib/label";
import { drawLabel, loadLabelBackground, loadLabelFonts } from "@/lib/render-label";

export function LabelPreview({ id, label, background }: { id: string; label: Label; background: File | string | null }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const proof = useDeferredValue(label);
  const [loaded, setLoaded] = useState<{ source: typeof background; image: HTMLImageElement | null; failed: boolean }>();
  const [drawFailed, setDrawFailed] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([loadLabelBackground(background), loadLabelFonts()]).then(
      ([image]) => { if (active) setLoaded({ source: background, image, failed: false }); },
      () => { if (active) setLoaded({ source: background, image: null, failed: true }); },
    );
    return () => { active = false; };
  }, [background]);

  useEffect(() => {
    if (!loaded) return;
    const frame = requestAnimationFrame(() => {
      if (!canvas.current) return;
      try {
        drawLabel(canvas.current, proof, loaded.source === background ? loaded.image : null);
        setDrawFailed(false);
      } catch {
        setDrawFailed(true);
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [proof, loaded, background]);

  const { servings, perServing, perContainer } = getLabelTotals(proof);
  const showError = drawFailed || (loaded?.source === background && loaded.failed);

  return (
    <aside id={id} aria-labelledby={`${id}-title`} className="min-w-0 scroll-mt-4 border bg-background xl:sticky xl:top-4">
      <div className="flex items-center justify-between gap-5 border-b px-5 py-3.5">
        <h2 id={`${id}-title`} className="text-sm font-semibold">Label preview</h2>
      </div>
      {showError && <p role="status" className="px-5 py-3 text-sm text-destructive">The proof couldn’t render. Check the background image and try again.</p>}
      <div className="proof-surface max-h-[72dvh] overflow-auto p-4 sm:p-8">
        <canvas
          ref={canvas}
          aria-hidden="true"
          className="mx-auto block h-auto w-full max-w-[720px] shadow-[0_8px_24px_#18182720]"
          style={{ visibility: loaded ? "visible" : "hidden" }}
          width={720}
          height={240}
        />
      </div>
      <dl className="grid grid-cols-2 divide-x border-t tabular-nums">
        <div className="px-5 py-4">
          <dt className="text-xs leading-5 text-muted-foreground">Active ingredients per serving</dt>
          <dd className="mt-1 text-lg leading-6 font-semibold">{formatMass(perServing)}</dd>
        </div>
        <div className="px-5 py-4">
          <dt className="text-xs leading-5 text-muted-foreground">Active ingredients per container</dt>
          <dd className="mt-1 text-lg leading-6 font-semibold">{formatMass(perContainer)}</dd>
        </div>
      </dl>
      <p className="border-t px-5 py-2.5 text-xs text-muted-foreground">Totals include ingredients entered in mg.</p>
      <div className="sr-only">
        <p>{proof.title}, {servings} servings per container.</p>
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
