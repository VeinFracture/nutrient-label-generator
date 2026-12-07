import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { genericOAuth } from "better-auth/plugins";
import { getDb } from "@/lib/db";
import * as schema from "@/lib/db/schema";
import { projectIdPattern } from "@/lib/label";

export const provider = "y4";
export const issuer = "https://account.y4.gg";
export const permissionError = "/auth/error?error=permission_denied";

function required(name: string) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} is required.`);
  return value;
}

export function workspaceUrl() {
  return new URL(required("BETTER_AUTH_URL")).origin;
}

export function projectReturnPath(value: string | null) {
  if (value === "/projects/new" || value === "/projects/mcp") return value;
  if (value?.startsWith("/projects/") && projectIdPattern.test(value.slice("/projects/".length))) return value;
  return "/projects";
}

export function mayAccess(user: { email?: string; emailVerified?: boolean }) {
  const email = user.email?.trim().toLowerCase();
  return !!email && user.emailVerified === true &&
    (process.env.ALLOWED_EMAILS ?? "").toLowerCase().split(",").some((entry) => entry.trim() === email);
}

function configureAuth() {
  return betterAuth({
    appName: "Label Studio",
    baseURL: workspaceUrl(),
    secret: required("BETTER_AUTH_SECRET"),
    database: drizzleAdapter(getDb(), { provider: "pg", schema, transaction: true }),
    account: {
      accountLinking: { enabled: false },
      encryptOAuthTokens: true,
      storeStateStrategy: "cookie",
    },
    session: { expiresIn: 12 * 60 * 60, disableSessionRefresh: true },
    user: {
      validateUserInfo({ user, source }) {
        if (source.oauth?.providerId !== provider || !mayAccess(user)) {
          return { error: "permission_denied" };
        }
      },
    },
    onAPIError: { errorURL: new URL("/auth/error", workspaceUrl()).href },
    plugins: [
      genericOAuth({
        config: [{
          providerId: provider,
          name: "y4account",
          discoveryUrl: `${issuer}/.well-known/openid-configuration`,
          clientId: required("Y4_OIDC_CLIENT_ID"),
          clientSecret: required("Y4_OIDC_CLIENT_SECRET"),
          tokenEndpointAuth: { method: "client_secret_basic" },
          scopes: ["openid", "profile", "email"],
          pkce: true,
          requireIdTokenVerification: true,
          requireEmailVerification: true,
          overrideUserInfo: true,
          disableProviderLogout: true,
        }],
      }),
      nextCookies(),
    ],
  });
}

let auth: ReturnType<typeof configureAuth> | undefined;

export function getAuth() {
  return auth ??= configureAuth();
}

export async function workspaceSession(headers: Headers) {
  const session = await getAuth().api.getSession({ headers });
  if (!session) return { status: "anonymous" } as const;
  if (!mayAccess(session.user)) return { status: "denied" } as const;
  const { id, name, email } = session.user;
  return { status: "allowed", user: { id, name, email } } as const;
}
