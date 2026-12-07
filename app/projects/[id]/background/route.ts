import { backgroundImageDataPrefix, backgroundImageType } from "@/lib/background-image";
import { projectIdPattern } from "@/lib/label";
import { loadProject } from "@/lib/projects";
import { getWorkspaceSession } from "@/lib/workspace";

const headers = { "Cache-Control": "private, no-store" };

export async function GET(request: Request, { params }: RouteContext<"/projects/[id]/background">) {
  const { id } = await params;
  if (!projectIdPattern.test(id)) return new Response(null, { status: 404, headers });

  const session = await getWorkspaceSession();
  if (session.status !== "allowed") {
    return new Response(null, { status: session.status === "anonymous" ? 401 : 403, headers });
  }

  const revision = new URL(request.url).searchParams.get("v");
  const project = await loadProject(id);
  if (!project?.backgroundImage?.startsWith(backgroundImageDataPrefix) || String(project.revision) !== revision) {
    return new Response(null, { status: 404, headers });
  }

  const bytes = Buffer.from(project.backgroundImage.slice(backgroundImageDataPrefix.length), "base64");
  return new Response(bytes, { headers: { ...headers, "Content-Type": backgroundImageType } });
}
