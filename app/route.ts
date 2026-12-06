import { headers } from "next/headers";
import { getAuth, issuer, permissionError, projectReturnPath, provider, workspaceSession, workspaceUrl } from "@/lib/auth";

export async function GET(request: Request) {
  const requestHeaders = await headers();
  const query = new URL(request.url).searchParams;

  try {
    const origin = workspaceUrl();
    const redirect = (path: string) => new Response(null, {
      status: 303,
      headers: { Location: new URL(path, origin).href, "Cache-Control": "no-store" },
    });
    const returnTo = projectReturnPath(query.get("next"));

    if (query.get("switch") !== "1") {
      const session = await workspaceSession(requestHeaders);
      if (session.status === "allowed") return redirect(returnTo);
      if (session.status === "denied") return redirect(permissionError);
    }

    const response = await getAuth().api.signInSocial({
      headers: requestHeaders,
      body: {
        provider,
        callbackURL: new URL(returnTo, origin).href,
        errorCallbackURL: new URL("/auth/error", origin).href,
        additionalParams: query.get("switch") === "1" ? { prompt: "select_account" } : undefined,
      },
      asResponse: true,
    });
    const location = response.headers.get("location");
    if (!response.ok || !location || new URL(location).origin !== issuer) {
      return redirect("/auth/error");
    }

    const responseHeaders = new Headers({ Location: location, "Cache-Control": "no-store" });
    for (const cookie of response.headers.getSetCookie()) responseHeaders.append("Set-Cookie", cookie);
    return new Response(null, { status: 303, headers: responseHeaders });
  } catch {
    return new Response(null, {
      status: 303,
      headers: { Location: "/auth/error", "Cache-Control": "no-store" },
    });
  }
}
