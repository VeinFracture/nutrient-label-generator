import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { desc, eq, sql } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { project, user } from "@/lib/db/schema";
import { requireWorkspaceUser } from "@/lib/workspace";

export const projectListTag = "projects";
export const projectTag = (id: string) => `project:${id}`;

async function readProjects() {
  "use cache";
  cacheTag(projectListTag);
  cacheLife("minutes");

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

async function readProject(id: string) {
  "use cache";
  cacheTag(projectTag(id));
  cacheLife("minutes");

  const [record] = await getDb().select({
    id: project.id,
    name: project.name,
    label: project.label,
    revision: project.revision,
    backgroundImage: project.backgroundImage,
  }).from(project).where(eq(project.id, id)).limit(1);
  return record;
}

export async function listProjects() {
  await requireWorkspaceUser();
  return readProjects();
}

export async function getProject(id: string) {
  await requireWorkspaceUser(`/projects/${id}`);
  return readProject(id);
}
