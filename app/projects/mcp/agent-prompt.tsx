"use client";

import { Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCopyText } from "./use-copy-text";

export function AgentPrompt({ endpoint }: { endpoint: string }) {
  const prompt = `Use the Label Studio MCP server at ${endpoint} over Streamable HTTP to create or edit my label.

For a new label, call create_label. For an existing label, use list_labels to find the project and get_label to read its current fields and revision. Call update_label with that revision and the requested changes. When editing categories or ingredients, send the full categories list and preserve unchanged entries and their IDs.

If the revision changed, read the label again before retrying. Ask me if a newer edit conflicts with my request. After saving, give me the project link.

My request
[Describe the label to create or the changes to make.]`;
  const { copy, copyStatus } = useCopyText(prompt, "Prompt");

  return (
    <section aria-labelledby="agent-prompt-heading" className="mt-6 border bg-card p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="agent-prompt-heading" className="text-lg font-semibold tracking-tight">Agent prompt</h2>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Paste this into your agent and replace the last line with your label request.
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
