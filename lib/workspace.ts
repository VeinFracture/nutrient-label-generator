import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { permissionError, workspaceSession } from "@/lib/auth";

export const getWorkspaceSession = cache(async () => workspaceSession(await headers()));

export async function requireWorkspaceUser(returnTo = "/projects") {
  const session = await getWorkspaceSession();
  if (session.status === "denied") redirect(permissionError);
  if (session.status === "anonymous") redirect(`/?next=${encodeURIComponent(returnTo)}`);
  return session.user;
}
