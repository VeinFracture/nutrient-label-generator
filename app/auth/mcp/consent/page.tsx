import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import { MessageScreen } from "@/components/studio/message-screen";
import { getAuth, permissionError, workspaceSession } from "@/lib/auth";
import { verifiedMcpOAuthQuery } from "@/lib/mcp-oauth";
import { mcpOAuthLoginPath } from "@/lib/mcp-oauth-config";

export const metadata: Metadata = { title: "Connect ChatGPT", referrer: "no-referrer" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
const invalidRequest = "/auth/error?error=invalid_mcp_request";

export default function ConsentPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<MessageScreen title="Connect ChatGPT" centered><p role="status">Loading…</p></MessageScreen>}>
      <Consent searchParams={searchParams} />
    </Suspense>
  );
}

async function Consent({ searchParams }: { searchParams: SearchParams }) {
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(await searchParams)) {
    for (const entry of typeof value === "string" ? [value] : value ?? []) params.append(name, entry);
  }

  const query = await verifiedMcpOAuthQuery(params);
  if (!query) redirect(invalidRequest);
  const session = await workspaceSession(await headers());
  if (session.status === "denied") redirect(permissionError);
  if (session.status === "anonymous") redirect(`${mcpOAuthLoginPath}?${query}`);

  const oauthQuery = query.toString();
  const userId = session.user.id;

  async function submit(form: FormData) {
    "use server";

    const requestHeaders = await headers();
    const currentSession = await workspaceSession(requestHeaders);
    if (currentSession.status !== "allowed") redirect(permissionError);
    if (currentSession.user.id !== userId) redirect(invalidRequest);
    const decision = form.get("decision");
    if (decision !== "allow" && decision !== "deny") redirect(invalidRequest);

    let url: string;
    try {
      const response = await getAuth().api.oauth2Consent({
        headers: requestHeaders,
        body: { accept: decision === "allow", oauth_query: oauthQuery },
      });
      url = response.url;
    } catch {
      redirect(invalidRequest);
    }
    redirect(url);
  }

  return (
    <MessageScreen title="Connect ChatGPT to Label Studio" centered>
      <p>Allow ChatGPT to read, create, and edit labels across the shared workspace. Changes will appear under your Label Studio account.</p>
      <dl className="mt-5 grid gap-1 border-y py-3">
        <dt className="font-medium text-foreground">Label Studio account</dt>
        <dd className="wrap-anywhere">{session.user.email}</dd>
      </dl>
      <form action={submit} className="mt-6 flex flex-wrap gap-2">
        <Button type="submit" name="decision" value="allow" size="lg">Allow access</Button>
        <Button type="submit" name="decision" value="deny" size="lg" variant="outline">Deny</Button>
      </form>
    </MessageScreen>
  );
}
