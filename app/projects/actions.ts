"use server";

import { and, eq, isNull, sql } from "drizzle-orm";
import { updateTag } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuth } from "@/lib/auth";
import { prepareBackground } from "@/lib/background-image";
import { getDb } from "@/lib/db";
import { project } from "@/lib/db/schema";
import { projectIdPattern } from "@/lib/label";
import { projectContentSchema } from "@/lib/label-validation";
import { projectListTag, projectTag } from "@/lib/projects";
import { getWorkspaceSession } from "@/lib/workspace";

export async function signOut() {
  await getAuth().api.signOut({ headers: await headers() });
  redirect("/auth/signed-out");
}

export async function saveProject(id: string, revision: number | null, form: FormData) {
  const session = await getWorkspaceSession();
  if (session.status === "anonymous") return { status: "expired" } as const;
  if (session.status === "denied") return { status: "error", message: "Your account cannot edit projects." } as const;

  if (!projectIdPattern.test(id) || (revision !== null && (!Number.isInteger(revision) || revision < 1))) {
    return { status: "error", message: "This project could not be identified." } as const;
  }

  const raw = form.get("content");
  let content: unknown;
  try {
    if (typeof raw !== "string" || raw.length > 100_000) throw new Error();
    content = JSON.parse(raw);
  } catch {
    return { status: "error", message: "The project data could not be read." } as const;
  }
  const parsed = projectContentSchema.safeParse(content);
  if (!parsed.success) {
    return { status: "error", message: parsed.error.issues[0]?.message ?? "Check the label fields." } as const;
  }

  const upload = form.get("background");
  let image: string | null | undefined;
  if (upload === "remove") {
    image = null;
  } else if (upload instanceof File) {
    const result = await prepareBackground(upload);
    if ("error" in result) return { status: "error", message: result.error } as const;
    image = result.image;
  }

  const { name, label } = parsed.data;
  const db = getDb();
  const values = {
    name,
    label,
    ...(image !== undefined && { backgroundImage: image }),
    updatedBy: session.user.id,
  };
  let saved: { revision: number } | undefined;

  try {
    if (revision === null) {
      [saved] = await db.insert(project).values({
        ...values,
        id,
        createdBy: session.user.id,
      }).onConflictDoNothing().returning({ revision: project.revision });

      // The first save can be retried if the response was lost after the insert.
      if (!saved) {
        [saved] = await db.select({ revision: project.revision }).from(project).where(and(
          eq(project.id, id),
          eq(project.revision, 1),
          eq(project.createdBy, session.user.id),
          eq(project.name, name),
          eq(project.label, label),
          image ? eq(project.backgroundImage, image) : isNull(project.backgroundImage),
        ));
      }
    } else {
      [saved] = await db.update(project).set({
        ...values,
        revision: sql`${project.revision} + 1`,
        updatedAt: sql`now()`,
      }).where(and(eq(project.id, id), eq(project.revision, revision)))
        .returning({ revision: project.revision });
    }
  } catch {
    return { status: "error", message: "The database could not save this project. Try again." } as const;
  }

  if (!saved) return { status: "conflict", id } as const;
  updateTag(projectListTag);
  updateTag(projectTag(id));
  return { status: "saved", id, revision: saved.revision, content: parsed.data, image } as const;
}
