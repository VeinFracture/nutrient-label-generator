import type { Metadata } from "next";
import { Suspense } from "react";
import { ShieldAlert } from "lucide-react";
import { MessageScreen } from "@/components/studio/message-screen";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = { title: "Sign-in error" };

export default function AuthErrorPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string | string[] }>;
}) {
  return (
    <Suspense fallback={<MessageScreen title="Checking sign-in" centered><p role="status">Loading…</p></MessageScreen>}>
      <AuthError searchParams={searchParams} />
    </Suspense>
  );
}

async function AuthError({ searchParams }: { searchParams: Promise<{ error?: string | string[] }> }) {
  const { error } = await searchParams;
  const denied = typeof error === "string" && [
    "permission_denied", "email_not_verified", "email_not_found", "access_denied",
  ].includes(error);

  if (error === "invalid_mcp_request") {
    return (
      <MessageScreen title="Couldn’t connect ChatGPT" centered>
        <p>Start the connection again from ChatGPT to get a new sign-in request.</p>
        <a href="https://chatgpt.com/plugins" className={buttonVariants({ size: "lg", className: "mt-6" })}>
          Open ChatGPT Plugins
        </a>
      </MessageScreen>
    );
  }

  return (
    <MessageScreen title={denied ? "Permission denied" : "Sign-in failed"} centered>
      <p className="flex items-start gap-2.5">
        <ShieldAlert className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
        {denied
          ? "Sign in with a verified y4account email that has access to Label Studio. Contact the workspace administrator if you need access."
          : "Label Studio couldn’t complete sign-in with y4account. Try again or contact the workspace administrator if the problem continues."}
      </p>
      <a href={denied ? "/?switch=1" : "/"} className={buttonVariants({ size: "lg", className: "mt-6" })}>
        {denied ? "Use a different account" : "Try signing in again"}
      </a>
    </MessageScreen>
  );
}
