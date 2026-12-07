import "server-only";
import { randomUUID } from "node:crypto";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { revalidateTag } from "next/cache";
import { z } from "zod";
import { workspaceUrl } from "@/lib/auth";
import { prepareBackground } from "@/lib/background-image";
import { emptyProject, maxBackgroundBytes, projectIdPattern, type ProjectContent } from "@/lib/label";
import { projectContentSchema } from "@/lib/label-validation";
import { loadProject, loadProjectPage, projectListTag, projectTag, writeProject } from "@/lib/projects";

const labelId = z.string().regex(projectIdPattern).describe("Label project UUID.");
const labelFields = projectContentSchema.shape.label.partial().strict().describe(
  "Label fields to set. If provided, categories replace the full list and must include UUID v4 identifiers for each category and ingredient.",
);
const backgroundInput = z.string().min(1).max(4 * Math.ceil(maxBackgroundBytes / 3)).nullable().optional().describe(
  "Base64-encoded PNG, JPEG, or still WebP up to 4 MB. Omit to keep the current image, or pass null to remove it.",
);
const conflictMessage = "The label changed since you read it. Call get_label for the latest revision, then retry your edit.";
const readOnly = { readOnlyHint: true, openWorldHint: false };
const write = { destructiveHint: false, openWorldHint: false };

function labelUrl(id: string) {
  return new URL(`/projects/${id}`, workspaceUrl()).href;
}

function result(data: Record<string, unknown>): CallToolResult {
  return { structuredContent: data, content: [{ type: "text", text: JSON.stringify(data) }] };
}

function error(text: string): CallToolResult {
  return { isError: true, content: [{ type: "text", text }] };
}

async function saveLabel(
  userId: string,
  id: string,
  revision: number | null,
  content: ProjectContent,
  backgroundImage: string | null | undefined,
) {
  let image: string | null | undefined = backgroundImage;
  if (typeof backgroundImage === "string") {
    const bytes = Buffer.from(backgroundImage, "base64");
    if (bytes.toString("base64") !== backgroundImage) {
      return error("Provide a base64-encoded image without a data URL prefix.");
    }
    const prepared = await prepareBackground(new File([bytes], "background"));
    if (prepared.error !== undefined) return error(prepared.error);
    image = prepared.image;
  }

  let savedRevision: number | undefined;
  try {
    savedRevision = await writeProject(id, revision, content, image, userId);
  } catch {
    return error("The database could not save this label. Try again.");
  }

  if (savedRevision === undefined) {
    return error(revision === null ? "That project ID is already in use." : conflictMessage);
  }

  revalidateTag(projectListTag, { expire: 0 });
  revalidateTag(projectTag(id), { expire: 0 });
  return result({ id, name: content.name, revision: savedRevision, url: labelUrl(id) });
}

export function createLabelMcpServer(userId: string) {
  const server = new McpServer({ name: "label-studio", version: "1.0.0" });

  server.registerTool("list_labels", {
    title: "List labels",
    description: "List label projects in the shared workspace, most recently edited first.",
    inputSchema: z.strictObject({
      offset: z.number().int().min(0).optional().describe("Use nextOffset from the previous page."),
    }),
    annotations: readOnly,
  }, async ({ offset = 0 }) => {
    const pageSize = 25;
    try {
      const projects = await loadProjectPage(offset, pageSize + 1);
      return result({
        labels: projects.slice(0, pageSize).map(({ id, name, title, updatedAt }) => ({
          id, name, title, updatedAt, url: labelUrl(id),
        })),
        nextOffset: projects.length > pageSize ? offset + pageSize : null,
      });
    } catch {
      return error("The database could not list labels. Try again.");
    }
  });

  server.registerTool("get_label", {
    title: "Read a label",
    description: "Read the current label data and revision for a project. Use the revision when editing the label.",
    inputSchema: z.strictObject({ id: labelId }),
    annotations: readOnly,
  }, async ({ id }) => {
    try {
      const project = await loadProject(id);
      if (!project) return error("No label was found with that project ID.");
      const { name, label, revision, backgroundImage } = project;
      return result({ id, name, label, revision, hasBackgroundImage: !!backgroundImage, url: labelUrl(id) });
    } catch {
      return error("The database could not read this label. Try again.");
    }
  });

  server.registerTool("export_label_png", {
    title: "Export label as PNG",
    description: "Render the saved label, including its ingredients, styling, and background, as a PNG image to show in chat. Use the project ID from list_labels, get_label, or create_label.",
    inputSchema: z.strictObject({ id: labelId }),
    annotations: readOnly,
  }, async ({ id }) => {
    try {
      const project = await loadProject(id);
      if (!project) return error("No label was found with that project ID.");

      const { renderLabelPng } = await import("@/lib/render-label-png");
      const png = await renderLabelPng(project.label, project.backgroundImage);
      return { content: [{ type: "image", mimeType: "image/png", data: png.toString("base64") }] };
    } catch {
      return error("Could not export this label as a PNG. Try again.");
    }
  });

  server.registerTool("create_label", {
    title: "Create a label",
    description: "Create and save a label project. Omitted label fields use the studio defaults.",
    inputSchema: z.strictObject({
      id: labelId.optional().describe("Optional UUID v4 to reuse when retrying a create request."),
      name: projectContentSchema.shape.name,
      label: labelFields.optional(),
      backgroundImage: backgroundInput,
    }),
    annotations: write,
  }, async ({ id = randomUUID(), name, label, backgroundImage }) =>
    saveLabel(userId, id, null, { name, label: { ...emptyProject.label, ...label } }, backgroundImage));

  server.registerTool("update_label", {
    title: "Edit a label",
    description: "Edit a label project using the revision from get_label. Omitted fields keep their saved values.",
    inputSchema: z.strictObject({
      id: labelId,
      revision: z.number().int().min(1).describe("Current revision from get_label."),
      name: projectContentSchema.shape.name.optional(),
      label: labelFields.optional(),
      backgroundImage: backgroundInput,
    }).refine(
      ({ name, label, backgroundImage }) => name !== undefined || Object.keys(label ?? {}).length > 0 || backgroundImage !== undefined,
      "Provide at least one field to update.",
    ),
    annotations: { ...write, destructiveHint: true },
  }, async ({ id, revision, name, label, backgroundImage }) => {
    let project;
    try {
      project = await loadProject(id);
    } catch {
      return error("The database could not read this label. Try again.");
    }
    if (!project) return error("No label was found with that project ID.");
    if (project.revision !== revision) return error(conflictMessage);

    return saveLabel(userId, id, revision, {
      name: name ?? project.name,
      label: { ...project.label, ...label },
    }, backgroundImage);
  });

  return server;
}
