import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Suspense } from "react";
import { StudioBar, StudioLoading } from "@/components/studio/chrome";
import { buttonVariants } from "@/components/ui/button";
import { workspaceUrl } from "@/lib/auth";
import { hasMcpToken } from "@/lib/mcp-tokens";
import { requireWorkspaceUser } from "@/lib/workspace";
import { AgentPrompt } from "./agent-prompt";
import { ConnectionSetup } from "./connection-setup";

export const metadata: Metadata = { title: "MCP setup" };

export default function McpSetupPage() {
  return (
    <>
      <StudioBar />
      <Suspense fallback={<StudioLoading />}>
        <McpSetup />
      </Suspense>
    </>
  );
}

async function McpSetup() {
  const user = await requireWorkspaceUser("/projects/mcp");
  const active = await hasMcpToken(user.id);
  const endpoint = new URL("/api/mcp", workspaceUrl()).href;
  const shellUrl = `'${endpoint.replaceAll("'", "'\\''")}'`;
  const codexCommand = `codex mcp add label-studio --url ${shellUrl} --bearer-token-env-var LABEL_STUDIO_MCP_TOKEN`;

  return (
    <main className="studio-width max-w-5xl pt-7 pb-16 sm:pt-9">
      <Link href="/projects" className={buttonVariants({ variant: "ghost", className: "-ml-3" })}>
        <ArrowLeft /> All projects
      </Link>
      <header className="mt-4 border-b pb-6">
        <h1 className="text-4xl font-semibold tracking-[-0.06em] sm:text-5xl">MCP setup</h1>
        <p className="mt-2 max-w-prose text-sm leading-6 text-muted-foreground">
          Connect an agent to find, create, and edit labels in Label Studio.
        </p>
      </header>

      <ConnectionSetup active={active} codexCommand={codexCommand}>
        <h2 id="connection-heading" className="text-lg font-semibold tracking-tight">Connect your agent</h2>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          Add Label Studio as a remote MCP server in your client. Replace <code>YOUR_TOKEN</code> with your access token.
        </p>
        <dl className="mt-4 divide-y border bg-muted/40 px-3 text-sm">
          <div className="grid gap-1 py-2 sm:grid-cols-[6rem_minmax(0,1fr)]">
            <dt className="font-medium">Server URL</dt>
            <dd><code className="wrap-anywhere">{endpoint}</code></dd>
          </div>
          <div className="grid gap-1 py-2 sm:grid-cols-[6rem_minmax(0,1fr)]">
            <dt className="font-medium">Transport</dt>
            <dd>Streamable HTTP</dd>
          </div>
          <div className="grid gap-1 py-2 sm:grid-cols-[6rem_minmax(0,1fr)]">
            <dt className="font-medium">Header</dt>
            <dd><code className="wrap-anywhere">Authorization: Bearer YOUR_TOKEN</code></dd>
          </div>
        </dl>
      </ConnectionSetup>

      <AgentPrompt endpoint={endpoint} codexCommand={codexCommand} />
    </main>
  );
}
