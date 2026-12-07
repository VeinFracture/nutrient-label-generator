import { getAuth, permissionError, workspaceRedirect, workspaceSession } from "@/lib/auth";
import { mcpOAuthIssuerPath } from "@/lib/mcp-oauth-config";

const authorizePath = `${mcpOAuthIssuerPath}/oauth2/authorize`;
const postPaths = new Set(["token", "introspect", "revoke"].map((name) => `${mcpOAuthIssuerPath}/oauth2/${name}`));

export async function GET(request: Request) {
  const path = new URL(request.url).pathname;
  if (path === authorizePath) {
    const session = await workspaceSession(request.headers);
    if (session.status === "denied") return workspaceRedirect(permissionError);
    return getAuth().handler(request);
  }
  if (path === `${mcpOAuthIssuerPath}/jwks`) return getAuth().handler(request);
  return new Response(null, { status: 404 });
}

export async function POST(request: Request) {
  if (!postPaths.has(new URL(request.url).pathname)) return new Response(null, { status: 404 });
  return getAuth().handler(request);
}
