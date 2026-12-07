import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { mayAccess } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { mcpToken, user } from "@/lib/db/schema";

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function hasMcpToken(userId: string) {
  const [record] = await getDb().select({ userId: mcpToken.userId }).from(mcpToken)
    .where(eq(mcpToken.userId, userId));
  return !!record;
}

export async function generateMcpToken(userId: string) {
  const token = `ls_mcp_${randomBytes(32).toString("base64url")}`;
  const tokenHash = hashToken(token);
  await getDb().insert(mcpToken).values({ userId, tokenHash })
    .onConflictDoUpdate({ target: mcpToken.userId, set: { tokenHash } });
  return token;
}

export async function revokeMcpToken(userId: string) {
  await getDb().delete(mcpToken).where(eq(mcpToken.userId, userId));
}

export async function authenticateMcpToken(authorization: string | null) {
  const token = authorization?.match(/^Bearer (ls_mcp_[A-Za-z0-9_-]{43})$/i)?.[1];
  if (!token) return null;

  const [account] = await getDb().select({
    id: user.id,
    email: user.email,
    emailVerified: user.emailVerified,
  }).from(mcpToken).innerJoin(user, eq(mcpToken.userId, user.id))
    .where(eq(mcpToken.tokenHash, hashToken(token)));

  return account && mayAccess(account) ? account.id : null;
}
