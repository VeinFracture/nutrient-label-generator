"use client";

import { useActionState, useState } from "react";
import { Copy, KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { manageMcpToken } from "./actions";

export function TokenControls({ active }: { active: boolean }) {
  const [state, action, pending] = useActionState(manageMcpToken, { active });

  return (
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
  );
}

function NewToken({ token }: { token: string }) {
  const [copyStatus, setCopyStatus] = useState("");

  async function copyToken() {
    try {
      await navigator.clipboard.writeText(token);
      setCopyStatus("Token copied.");
    } catch {
      setCopyStatus("Select the token and copy it manually.");
    }
  }

  return (
    <div className="mt-4 border border-primary/30 bg-muted/40 p-3">
      <label htmlFor="mcp-new-token" className="text-sm font-medium">New token</label>
      <p className="mt-1 text-sm text-muted-foreground">Copy and store it now. The studio shows it only when generated.</p>
      <div className="mt-2 flex items-center gap-2">
        <Input id="mcp-new-token" value={token} readOnly spellCheck={false} className="h-9 border-border bg-background font-mono" />
        <Button type="button" onClick={copyToken} size="lg" variant="outline"><Copy /> Copy</Button>
      </div>
      <p role="status" className={copyStatus ? "mt-2 text-sm text-muted-foreground" : "sr-only"}>{copyStatus}</p>
    </div>
  );
}
