import { useEffect, useId, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { cn } from "@/lib/utils";

const defaultZoom = 100;
const zoomLevels = [50, 75, defaultZoom, 125, 150, 200, 300];

export function PreviewViewport({ label, heading, notice, ready, className, children }: {
  label: string;
  heading?: ReactNode;
  notice?: ReactNode;
  ready: boolean;
  className: string;
  children: ReactNode;
}) {
  const id = useId();
  const viewport = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const drag = useRef<{ pointerId: number; x: number; y: number; left: number; top: number } | null>(null);
  const [zoom, setZoom] = useState(defaultZoom);
  const [overflowing, setOverflowing] = useState(false);
  const [dragging, setDragging] = useState(false);
  const pannable = ready && overflowing;

  useEffect(() => {
    const target = viewport.current;
    const preview = content.current;
    if (!ready || !target || !preview) return;

    const observer = new ResizeObserver(() => {
      setOverflowing(target.scrollWidth > target.clientWidth || target.scrollHeight > target.clientHeight);
    });
    observer.observe(target);
    observer.observe(preview);
    return () => observer.disconnect();
  }, [ready]);

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    // Touch users can pan with native scrolling.
    if (!pannable || event.pointerType === "touch" || !event.isPrimary || event.button !== 0) return;
    const target = event.currentTarget;
    target.setPointerCapture(event.pointerId);
    drag.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, left: target.scrollLeft, top: target.scrollTop };
    setDragging(true);
  }

  function moveDrag(event: PointerEvent<HTMLDivElement>) {
    const start = drag.current;
    if (start?.pointerId !== event.pointerId) return;
    event.currentTarget.scrollTo(start.left + start.x - event.clientX, start.top + start.y - event.clientY);
  }

  function endDrag(event: PointerEvent<HTMLDivElement>) {
    if (drag.current?.pointerId !== event.pointerId) return;
    drag.current = null;
    setDragging(false);
  }

  return (
    <>
      <div className={cn("flex shrink-0 items-center justify-between gap-2 border-b", heading ? "px-5 py-3.5" : "px-2 py-1")}>
        {heading}
        <div className="ml-auto flex items-center gap-1" role="group" aria-label={`${label} controls`}>
          <NativeSelect aria-label="Zoom level" aria-controls={id} disabled={!ready} value={zoom}
            onChange={(event) => setZoom(Number(event.target.value))}>
            {zoomLevels.map((level) => <NativeSelectOption key={level} value={level}>{level}%</NativeSelectOption>)}
          </NativeSelect>
          <Button type="button" size="icon" variant="ghost" aria-label="Reset preview" title="Reset preview"
            aria-controls={id} disabled={!ready} onClick={() => {
              setZoom(defaultZoom);
              viewport.current?.scrollTo(0, 0);
            }}>
            <RotateCcw />
          </Button>
        </div>
      </div>
      {notice}
      <div id={id} ref={viewport} role="group" aria-label={label} tabIndex={pannable ? 0 : -1}
        className={cn("proof-surface overflow-auto select-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary",
          pannable && (dragging ? "cursor-grabbing" : "cursor-grab"), className)}
        onPointerDown={startDrag} onPointerMove={moveDrag} onLostPointerCapture={endDrag}>
        <div ref={content} className="mx-auto" style={{ width: `${zoom}%` }}>{children}</div>
      </div>
    </>
  );
}
