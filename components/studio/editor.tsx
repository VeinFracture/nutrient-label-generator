"use client";

import { useEffect, useId, useRef, useState, useTransition, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Download, Eye, Save, X } from "lucide-react";
import { saveProject } from "@/app/projects/actions";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label as FieldLabel } from "@/components/ui/label";
import { maxBackgroundBytes, servingsPattern, type Label, type ProjectContent } from "@/lib/label";
import { exportLabel } from "@/lib/render-label";
import { ConfirmationPopup } from "./confirmation-popup";
import { IngredientGroups } from "./ingredient-groups";
import { LabelPreview } from "./label-preview";

type StoredProject = { id: string; revision: number; backgroundImage: string | null };
type SaveIssue = Exclude<Awaited<ReturnType<typeof saveProject>>, { status: "saved" }>;
type BackgroundChange = File | "remove" | null;

const colors = [
  ["backgroundColor", "Background"],
  ["inkColor", "Text and rules"],
  ["categoryColor", "Category bars"],
] as const;
const fieldClass = "h-10 border-border bg-background";

export function Editor({ initialContent, stored }: { initialContent: ProjectContent; stored?: StoredProject }) {
  const router = useRouter();
  const editorId = useId();
  const formId = `${editorId}-form`;
  const previewId = `${editorId}-preview`;
  const requestId = useRef<string>(null);
  const form = useRef<HTMLFormElement>(null);
  const projectsLink = useRef<HTMLAnchorElement>(null);
  const [content, setContent] = useState(initialContent);
  const [savedContent, setSavedContent] = useState(initialContent);
  const [project, setProject] = useState(stored);
  const [backgroundChange, setBackgroundChange] = useState<BackgroundChange>(null);
  const [saveIssue, setSaveIssue] = useState<SaveIssue>();
  const [uploadError, setUploadError] = useState("");
  const [exportMessage, setExportMessage] = useState("");
  const [discardOpen, setDiscardOpen] = useState(false);
  const [saving, startSave] = useTransition();
  const [exporting, startExport] = useTransition();
  const isDirty = content !== savedContent || backgroundChange !== null;
  const background = backgroundChange === "remove" ? null : backgroundChange ?? project?.backgroundImage ?? null;

  useEffect(() => {
    if (!isDirty) return;
    const confirmExit = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", confirmExit);
    return () => window.removeEventListener("beforeunload", confirmExit);
  }, [isDirty]);

  function changeLabel(fields: Partial<Label>) {
    setContent((current) => ({ ...current, label: { ...current.label, ...fields } }));
  }

  function resetDraft() {
    setContent(savedContent);
    setBackgroundChange(null);
    setSaveIssue(undefined);
    setUploadError("");
    setExportMessage("");
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || (project && !isDirty)) return;

    const id = project?.id ?? (requestId.current ??= crypto.randomUUID());
    const data = new FormData();
    data.set("content", JSON.stringify(content));
    if (backgroundChange) data.set("background", backgroundChange);
    setSaveIssue(undefined);

    startSave(async () => {
      try {
        const result = await saveProject(id, project?.revision ?? null, data);
        if (result.status !== "saved") {
          setSaveIssue(result);
          return;
        }

        if (!project) {
          requestId.current = null;
          resetDraft();
          router.replace(`/projects/${result.id}`);
          return;
        }

        setProject({
          id: result.id,
          revision: result.revision,
          backgroundImage: result.image === undefined ? project.backgroundImage : result.image,
        });
        setContent(result.content);
        setSavedContent(result.content);
        setBackgroundChange(null);
      } catch {
        setSaveIssue({ status: "error", message: "The save didn’t complete. Check your connection and try again." });
      }
    });
  }

  function download() {
    if (!form.current?.reportValidity() || exporting) return;
    setExportMessage("");
    startExport(async () => {
      try {
        await exportLabel(content.label, content.name, background);
        setExportMessage("PNG downloaded.");
      } catch {
        setExportMessage("The PNG could not be exported. Check the background image and try again.");
      }
    });
  }

  return (
    <main>
      <div className="border-b bg-background">
        <div className="studio-width py-5 sm:py-6">
          <Link href="/projects" ref={projectsLink}
            className={buttonVariants({ variant: "ghost", size: "sm", className: "-ml-2.5 text-muted-foreground" })}
            onNavigate={(event) => {
              if (!isDirty) return;
              event.preventDefault();
              setDiscardOpen(true);
            }}>
            <ArrowLeft /> All projects
          </Link>
          <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
            <div className="min-w-0">
              <h1 className="wrap-anywhere text-3xl leading-tight font-semibold tracking-[-0.05em] sm:text-4xl">
                {project ? savedContent.name : "New project"}
              </h1>
              <p className="mt-1.5 flex items-center gap-2 text-xs text-muted-foreground" role="status">
                <span aria-hidden="true" className={`size-1.5 rounded-full ${isDirty ? "bg-amber-600" : "bg-primary"}`} />
                {saving ? "Saving…" : isDirty ? "Unsaved changes" : project ? "Saved" : "Draft"}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <a href={`#${previewId}`} className={buttonVariants({ size: "lg", variant: "ghost", className: "xl:hidden" })}><Eye /> Preview</a>
              <Button type="button" size="lg" variant="outline" disabled={exporting || saving} onClick={download}>
                <Download /> {exporting ? "Exporting…" : "Export PNG"}
              </Button>
              <Button type="submit" form={formId} size="lg" disabled={saving || (!!project && !isDirty)}>
                <Save /> {project ? "Save changes" : "Save project"}
              </Button>
            </div>
          </div>
          {exportMessage && <p className="mt-3 text-sm text-muted-foreground" role="status">{exportMessage}</p>}
        </div>
      </div>

      <div className="studio-width grid items-start gap-5 pt-5 pb-12 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.04fr)]">
        <form ref={form} id={formId} onSubmit={submit} className="min-w-0">
          {saveIssue && (
            <div role="alert" className="mb-4 border border-destructive/40 bg-destructive/5 p-4 text-sm">
              {saveIssue.status === "error" && <p>{saveIssue.message}</p>}
              {saveIssue.status === "expired" && (
                <p>Your session expired. <a className="font-semibold underline" href="/" target="_blank" rel="noopener">Sign in in a new tab</a>, then return here and save again.</p>
              )}
              {saveIssue.status === "conflict" && (
                <>
                  <p>This project changed while you were editing. Your draft is still here.</p>
                  <a className="mt-2 inline-block font-semibold underline" href={`/projects/${saveIssue.id}`} target="_blank" rel="noopener">
                    Open the saved version in a new tab
                  </a>
                </>
              )}
            </div>
          )}
          <fieldset disabled={saving} className="grid min-w-0 gap-4">
            <section aria-labelledby={`${editorId}-details`} className="border bg-background p-5">
              <h2 id={`${editorId}-details`} className="font-semibold">Label details</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div className="grid gap-2 sm:col-span-2">
                  <FieldLabel htmlFor={`${editorId}-name`}>Project name</FieldLabel>
                  <Input id={`${editorId}-name`} required maxLength={100} value={content.name} placeholder="Enter a project name"
                    className={fieldClass} onChange={(event) => setContent({ ...content, name: event.target.value })} />
                </div>
                <div className="grid gap-2">
                  <FieldLabel htmlFor={`${editorId}-title`}>Label heading</FieldLabel>
                  <Input id={`${editorId}-title`} required maxLength={72} value={content.label.title} className={fieldClass}
                    onChange={(event) => changeLabel({ title: event.target.value })} />
                </div>
                <div className="grid gap-2">
                  <FieldLabel htmlFor={`${editorId}-servings`}>Servings per container</FieldLabel>
                  <Input id={`${editorId}-servings`} required inputMode="numeric" pattern={servingsPattern.source} maxLength={5}
                    title="Enter between 1 and 10,000 servings." value={content.label.servings} className={fieldClass}
                    onChange={(event) => changeLabel({ servings: event.target.value })} />
                </div>
              </div>
            </section>

            <IngredientGroups editorId={editorId} categories={content.label.categories} onChange={(categories) => changeLabel({ categories })} />

            <section aria-labelledby={`${editorId}-appearance`} className="border bg-background p-5">
              <h2 id={`${editorId}-appearance`} className="font-semibold">Appearance</h2>
              <div className="mt-4 grid grid-cols-3 gap-3">
                {colors.map(([key, name]) => (
                  <div key={key} className="grid content-start gap-2">
                    <FieldLabel htmlFor={`${editorId}-${key}`} className="text-xs leading-4 sm:text-sm">{name}</FieldLabel>
                    <input type="color" id={`${editorId}-${key}`} value={content.label[key]}
                      className="h-9 w-full cursor-pointer border bg-background p-0.5 focus-visible:outline-2 focus-visible:outline-primary"
                      onChange={(event) => changeLabel({ [key]: event.target.value })} />
                  </div>
                ))}
              </div>
              <div className="mt-5 grid gap-2 border-t pt-4">
                <FieldLabel htmlFor={`${editorId}-image`}>Background image</FieldLabel>
                <div className="flex flex-wrap items-center gap-2">
                  <Input type="file" id={`${editorId}-image`} accept="image/png,image/jpeg,image/webp"
                    aria-describedby={`${editorId}-image-info`} className="max-w-full sm:max-w-80"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      event.currentTarget.value = "";
                      if (!file) return;
                      if (file.size > maxBackgroundBytes || !file.size) {
                        setUploadError("Choose an image up to 4 MB.");
                        return;
                      }
                      setUploadError("");
                      setBackgroundChange(file);
                    }} />
                  {background && (
                    <Button type="button" size="sm" variant="ghost" onClick={() => {
                      setBackgroundChange(project?.backgroundImage ? "remove" : null);
                      setUploadError("");
                    }}>
                      <X /> Remove image
                    </Button>
                  )}
                </div>
                <p id={`${editorId}-image-info`} className="wrap-anywhere text-xs leading-5 text-muted-foreground">
                  {background instanceof File ? background.name : background ? "Background image applied." : "PNG, JPEG, or still WebP up to 4 MB."}
                </p>
                {uploadError && <p role="alert" className="text-xs text-destructive">{uploadError}</p>}
              </div>
            </section>
          </fieldset>
        </form>

        <LabelPreview id={previewId} label={content.label} background={background} />
      </div>

      <ConfirmationPopup
        open={discardOpen}
        onClose={() => setDiscardOpen(false)}
        onConfirm={() => {
          resetDraft();
          router.push("/projects");
        }}
        title="Discard unsaved changes?"
        description="Your edits will be lost if you return to All projects."
        cancelLabel="Keep editing"
        confirmLabel="Discard changes"
        finalFocus={projectsLink}
      />
    </main>
  );
}
