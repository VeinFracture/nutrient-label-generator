"use client";

import { AlertDialog } from "@base-ui/react/alert-dialog";
import { useRef } from "react";
import { Button } from "@/components/ui/button";

export function ConfirmationPopup({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel,
  cancelLabel = "Cancel",
  finalFocus,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  finalFocus: AlertDialog.Popup.Props["finalFocus"];
}) {
  const cancelButton = useRef<HTMLButtonElement>(null);

  return (
    <AlertDialog.Root open={open} onOpenChange={(nextOpen) => { if (!nextOpen) onClose(); }}>
      <AlertDialog.Portal>
        <AlertDialog.Backdrop className="fixed inset-0 z-50 bg-foreground/35 dark:bg-black/60" />
        <AlertDialog.Viewport className="fixed inset-0 z-50 grid place-items-center overflow-y-auto p-4">
          <AlertDialog.Popup initialFocus={cancelButton} finalFocus={finalFocus}
            className="w-full max-w-sm border border-t-2 border-t-primary bg-popover text-popover-foreground shadow-xl">
            <div className="p-5 sm:p-6">
              <AlertDialog.Title className="text-lg leading-tight font-semibold tracking-tight">{title}</AlertDialog.Title>
              <AlertDialog.Description className="mt-2 text-sm leading-6 wrap-anywhere text-muted-foreground">
                {description}
              </AlertDialog.Description>
            </div>
            <div className="flex flex-wrap justify-end gap-2 border-t bg-muted/40 px-5 py-4 sm:px-6 [&_button:focus-visible]:outline-offset-2 [&_button:focus-visible]:[outline:2px_solid_currentColor]">
              <AlertDialog.Close render={<Button ref={cancelButton} type="button" size="lg" variant="outline" />}>
                {cancelLabel}
              </AlertDialog.Close>
              <Button type="button" size="lg" variant="destructive"
                className="text-[color-mix(in_oklch,var(--destructive)_72%,var(--foreground))]"
                onClick={() => {
                  onClose();
                  onConfirm();
                }}>
                {confirmLabel}
              </Button>
            </div>
          </AlertDialog.Popup>
        </AlertDialog.Viewport>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
