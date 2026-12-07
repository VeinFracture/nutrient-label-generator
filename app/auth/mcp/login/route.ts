import { headers } from "next/headers";
import { signInWithY4, workspaceRedirect } from "@/lib/auth";
import { verifiedMcpOAuthQuery } from "@/lib/mcp-oauth";

export async function GET(request: Request) {
  const requestHeaders = await headers();
  const query = await verifiedMcpOAuthQuery(new URL(request.url).searchParams);
  if (!query) return workspaceRedirect("/auth/error?error=invalid_mcp_request");

  const prompts = query.get("prompt")?.split(" ") ?? [];
  const reauthenticate = prompts.includes("login") || query.has("max_age");
  const prompt = reauthenticate ? "login" : prompts.includes("select_account") ? "select_account" : undefined;
  return signInWithY4(requestHeaders, "/projects/mcp", { oauthQuery: query.toString(), prompt });
}
