"use server";

import { generateMcpToken, revokeMcpToken } from "@/lib/mcp-tokens";
import { getWorkspaceSession } from "@/lib/workspace";

export type TokenState = {
  active: boolean;
  token?: string;
  revoked?: boolean;
  error?: string;
};

export async function manageMcpToken(state: TokenState, form: FormData): Promise<TokenState> {
  const session = await getWorkspaceSession();
  if (session.status !== "allowed") {
    return { active: false, error: "Sign in to manage your MCP token." };
  }

  const operation = form.get("operation");
  try {
    if (operation === "generate") {
      const token = await generateMcpToken(session.user.id);
      return { active: true, token };
    }
    if (operation === "revoke") {
      await revokeMcpToken(session.user.id);
      return { active: false, revoked: true };
    }
  } catch {
    return { active: state?.active === true, error: "Your MCP token could not be updated. Try again." };
  }
  return { active: state?.active === true, error: "Choose an MCP token action." };
}
