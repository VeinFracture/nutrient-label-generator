"use client";

import { Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCopyText } from "./use-copy-text";

export function AgentPrompt({ endpoint, codexCommand }: { endpoint: string; codexCommand: string }) {
  const prompt = `Set up Label Studio in my MCP client. Register a server named label-studio using Streamable HTTP at ${endpoint}. Configure bearer authentication using the LABEL_STUDIO_MCP_TOKEN environment variable.

For Codex CLI, run this command and verify the server appears in codex mcp list.

${codexCommand}

If the token variable is missing, ask me to set it locally before restarting the client.`;
  const { copy, copyStatus } = useCopyText(prompt, "Prompt");

  return (
    <section aria-labelledby="agent-prompt-heading" className="mt-6 border bg-card p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="agent-prompt-heading" className="text-lg font-semibold tracking-tight">Agent prompt</h2>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Paste this into your agent to have it configure the Label Studio MCP server.
          </p>
        </div>
        <Button type="button" size="lg" variant="outline" onClick={copy}>
          <Copy /> Copy prompt
        </Button>
      </div>
      <pre className="mt-4 border bg-muted/40 p-3 font-sans text-sm leading-6 whitespace-pre-wrap wrap-anywhere">{prompt}</pre>
      <p role="status" className={copyStatus ? "mt-2 text-sm text-muted-foreground" : "sr-only"}>{copyStatus}</p>
    </section>
  );
}
