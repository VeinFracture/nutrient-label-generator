import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { and, desc, eq, isNull, sql } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { project, user } from "@/lib/db/schema";
import type { ProjectContent } from "@/lib/label";
import { requireWorkspaceUser } from "@/lib/workspace";

export const projectListTag = "projects";
export const projectTag = (id: string) => `project:${id}`;

function projectSummaries() {
  return getDb().select({
    id: project.id,
    name: project.name,
    title: sql<string>`${project.label}->>'title'`,
    servings: sql<string>`${project.label}->>'servings'`,
    inkColor: sql<string>`${project.label}->>'inkColor'`,
    backgroundColor: sql<string>`${project.label}->>'backgroundColor'`,
    categoryColor: sql<string>`${project.label}->>'categoryColor'`,
    updatedAt: project.updatedAt,
    updatedBy: user.name,
  }).from(project)
    .leftJoin(user, eq(project.updatedBy, user.id))
    .orderBy(desc(project.updatedAt), project.id);
}

async function readProjects() {
  "use cache";
  cacheTag(projectListTag);
  cacheLife("minutes");
  return projectSummaries();
}

export async function loadProjectPage(offset: number, limit: number) {
  return projectSummaries().offset(offset).limit(limit);
}

export async function loadProject(id: string) {
  const [record] = await getDb().select({
    id: project.id,
    name: project.name,
    label: project.label,
    revision: project.revision,
    backgroundImage: project.backgroundImage,
  }).from(project).where(eq(project.id, id)).limit(1);
  return record;
}

async function readProject(id: string) {
  "use cache";
  cacheTag(projectTag(id));
  cacheLife("minutes");
  return loadProject(id);
}

export async function listProjects() {
  await requireWorkspaceUser();
  return readProjects();
}

export async function getProject(id: string) {
  await requireWorkspaceUser(`/projects/${id}`);
  return readProject(id);
}

export async function writeProject(
  id: string,
  revision: number | null,
  { name, label }: ProjectContent,
  image: string | null | undefined,
  userId: string,
) {
  const db = getDb();
  const values = {
    name,
    label,
    ...(image !== undefined && { backgroundImage: image }),
    updatedBy: userId,
  };

  if (revision !== null) {
    const [saved] = await db.update(project).set({
      ...values,
      revision: sql`${project.revision} + 1`,
      updatedAt: sql`now()`,
    }).where(and(eq(project.id, id), eq(project.revision, revision)))
      .returning({ revision: project.revision });
    return saved?.revision;
  }

  const [saved] = await db.insert(project).values({
    ...values,
    id,
    createdBy: userId,
  }).onConflictDoNothing().returning({ revision: project.revision });
  if (saved) return saved.revision;

  // The first save can be retried if the response was lost after the insert.
  const [existing] = await db.select({ revision: project.revision }).from(project).where(and(
    eq(project.id, id),
    eq(project.revision, 1),
    eq(project.createdBy, userId),
    eq(project.name, name),
    eq(project.label, label),
    image ? eq(project.backgroundImage, image) : isNull(project.backgroundImage),
  ));
  return existing?.revision;
}
