import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Suspense } from "react";
import { StudioBar, StudioLoading } from "@/components/studio/chrome";
import { buttonVariants } from "@/components/ui/button";
import { workspaceUrl } from "@/lib/auth";
import { mcpPath } from "@/lib/mcp-oauth-config";
import { hasMcpToken } from "@/lib/mcp-tokens";
import { requireWorkspaceUser } from "@/lib/workspace";
import { AgentPrompt } from "./agent-prompt";
import { ConnectionSetup, CopyServerUrl } from "./connection-setup";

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
  const endpoint = new URL(mcpPath, workspaceUrl()).href;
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

      <section aria-labelledby="chatgpt-heading" className="mt-6 border bg-card p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 id="chatgpt-heading" className="text-lg font-semibold tracking-tight">Connect ChatGPT</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              You can use different email addresses for ChatGPT and Label Studio.
            </p>
          </div>
          <a href="https://chatgpt.com/plugins" target="_blank" rel="noreferrer" className={buttonVariants({ variant: "outline", size: "lg" })}>
            Open ChatGPT Plugins
          </a>
        </div>
        <CopyServerUrl url={endpoint} />
        <ol className="mt-4 list-decimal space-y-1 pl-5 text-sm leading-6 text-muted-foreground">
          <li>Sign in to ChatGPT and choose <strong>Add custom MCP server</strong>.</li>
          <li>Paste the server URL, choose <strong>OAuth</strong> with <strong>Client ID Metadata Document (CIMD)</strong>, and create the plugin.</li>
          <li>When ChatGPT prompts you to connect, sign in with your y4account and select <strong>Allow access</strong>.</li>
        </ol>
      </section>

      <ConnectionSetup active={active} codexCommand={codexCommand}>
        <h2 id="connection-heading" className="text-lg font-semibold tracking-tight">Connect your agent</h2>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          Add Label Studio as a remote MCP server in your client. Replace <code>YOUR_TOKEN</code> with your access token.
        </p>
        <dl className="mt-4 divide-y border bg-muted/40 px-3 text-sm">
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
