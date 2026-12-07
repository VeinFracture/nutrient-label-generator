import { headers } from "next/headers";
import { permissionError, projectReturnPath, signInWithY4, workspaceRedirect, workspaceSession } from "@/lib/auth";

export async function GET(request: Request) {
  const requestHeaders = await headers();
  const query = new URL(request.url).searchParams;

  try {
    const returnTo = projectReturnPath(query.get("next"));
    const switchAccount = query.get("switch") === "1";

    if (!switchAccount) {
      const session = await workspaceSession(requestHeaders);
      if (session.status === "allowed") return workspaceRedirect(returnTo);
      if (session.status === "denied") return workspaceRedirect(permissionError);
    }

    return await signInWithY4(requestHeaders, returnTo, { prompt: switchAccount ? "select_account" : undefined });
  } catch {
    return new Response(null, {
      status: 303,
      headers: { Location: "/auth/error", "Cache-Control": "no-store" },
    });
  }
}
