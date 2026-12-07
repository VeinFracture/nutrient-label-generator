"use client";

import { type ReactNode, useActionState } from "react";
import { Copy, KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { manageMcpToken } from "./actions";
import { useCopyText } from "./use-copy-text";

export function CopyServerUrl({ url }: { url: string }) {
  const { copy, copyStatus } = useCopyText(url, "Server URL");

  return (
    <div className="mt-4">
      <label htmlFor="mcp-server-url" className="text-sm font-medium">Server URL</label>
      <div className="mt-2 flex items-center gap-2">
        <Input id="mcp-server-url" value={url} readOnly spellCheck={false} className="h-9 border-border bg-background font-mono" />
        <Button type="button" onClick={copy} size="lg" variant="outline"><Copy /> Copy URL</Button>
      </div>
      <p role="status" className={copyStatus ? "mt-2 text-sm text-muted-foreground" : "sr-only"}>{copyStatus}</p>
    </div>
  );
}

export function ConnectionSetup({
  active,
  codexCommand,
  children,
}: {
  active: boolean;
  codexCommand: string;
  children: ReactNode;
}) {
  const [state, action, pending] = useActionState(manageMcpToken, { active });

  return (
    <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
      <section aria-labelledby="token-heading" className="min-w-0 border bg-card p-5 sm:p-6">
        <h2 id="token-heading" className="flex items-center gap-2 text-lg font-semibold tracking-tight">
          <KeyRound className="size-4 text-primary" aria-hidden="true" />
          Access token
        </h2>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          Your token gives an agent permission to read and edit all labels in the shared workspace. Its edits appear under your account.
        </p>
        <p className="mt-4 text-sm font-medium" role="status">
          {state.revoked ? "Token revoked." : state.active ? "Token active" : "No active token"}
        </p>
        {state.active && (
          <p className="mt-1 text-sm leading-6 text-muted-foreground">
            Replacing or revoking the token disconnects agents using it.
          </p>
        )}
        {state.token && <NewToken key={state.token} token={state.token} />}
        {state.error && <p className="mt-3 text-sm text-destructive" role="alert">{state.error}</p>}
        <form action={action} className="mt-4 flex flex-wrap gap-2">
          <Button type="submit" name="operation" value="generate" size="lg" disabled={pending}>
            {state.active ? "Replace token" : "Generate token"}
          </Button>
          {state.active && (
            <Button type="submit" name="operation" value="revoke" size="lg" variant="outline" disabled={pending}>
              Revoke token
            </Button>
          )}
        </form>
      </section>

      <section aria-labelledby="connection-heading" className="min-w-0 border bg-card p-5 sm:p-6">
        {children}
        <CodexCommand key={state.token} command={codexCommand} token={state.token} />
      </section>
    </div>
  );
}

function CodexCommand({ command, token }: { command: string; token?: string }) {
  const script = token ? `export LABEL_STUDIO_MCP_TOKEN='${token}'\n${command}` : command;
  const { copy, copyStatus } = useCopyText(script, "Command");

  return (
    <div className="mt-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">Codex CLI</h3>
        <Button type="button" onClick={copy} size="lg" variant="outline"><Copy /> Copy command</Button>
      </div>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">
        {token ? "Run these commands in the terminal where you’ll start Codex." : (
          <>Generate a token to fill in this command, or set <code className="wrap-anywhere">LABEL_STUDIO_MCP_TOKEN</code> in the terminal where you’ll run it and start Codex.</>
        )}
      </p>
      <pre className="mt-2 border bg-muted/40 p-3 text-xs leading-5 whitespace-pre-wrap wrap-anywhere"><code>{script}</code></pre>
      <p role="status" className={copyStatus ? "mt-2 text-sm text-muted-foreground" : "sr-only"}>{copyStatus}</p>
    </div>
  );
}

function NewToken({ token }: { token: string }) {
  const { copy, copyStatus } = useCopyText(token, "Token");

  return (
    <div className="mt-4 border border-primary/30 bg-muted/40 p-3">
      <label htmlFor="mcp-new-token" className="text-sm font-medium">New token</label>
      <p className="mt-1 text-sm text-muted-foreground">Copy and store it now. The studio shows it only when generated.</p>
      <div className="mt-2 flex items-center gap-2">
        <Input id="mcp-new-token" value={token} readOnly spellCheck={false} className="h-9 border-border bg-background font-mono" />
        <Button type="button" onClick={copy} size="lg" variant="outline"><Copy /> Copy</Button>
      </div>
      <p role="status" className={copyStatus ? "mt-2 text-sm text-muted-foreground" : "sr-only"}>{copyStatus}</p>
    </div>
  );
}
