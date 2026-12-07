import "server-only";
import { cimd } from "@better-auth/cimd";
import { fetchClientMetadataResource } from "@better-auth/cimd/node";
import { oauthProvider } from "@better-auth/oauth-provider";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { genericOAuth, jwt } from "better-auth/plugins";
import { getDb } from "@/lib/db";
import * as schema from "@/lib/db/schema";
import { projectIdPattern } from "@/lib/label";
import {
  chatGptClientId, mcpOAuthConsentPath, mcpOAuthIssuerPath, mcpOAuthLoginPath, mcpOAuthScopes, mcpPath,
} from "@/lib/mcp-oauth-config";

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
  const origin = workspaceUrl();
  const resource = new URL(mcpPath, origin).href;
  return betterAuth({
    appName: "Label Studio",
    baseURL: origin,
    basePath: mcpOAuthIssuerPath,
    secret: required("BETTER_AUTH_SECRET"),
    disabledPaths: ["/token"],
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
    onAPIError: { errorURL: new URL("/auth/error", origin).href },
    plugins: [
      jwt({ disableSettingJwtHeader: true }),
      oauthProvider({
        loginPage: mcpOAuthLoginPath,
        consentPage: mcpOAuthConsentPath,
        selectAccount: { page: mcpOAuthLoginPath, shouldRedirect: () => false },
        scopes: [...mcpOAuthScopes],
        grantTypes: ["authorization_code", "refresh_token"],
        advertisedMetadata: { token_endpoint_auth_methods_supported: ["private_key_jwt"] },
        resources: [{ identifier: resource, name: "Label Studio", allowedScopes: [...mcpOAuthScopes] }],
        clientRegistrationDefaultResources: [resource],
        accessTokenExpiresIn: 15 * 60,
      }),
      cimd({
        metadataProfile: "mcp-2026-07-28",
        isMetadataDocumentUrlAllowed: (url) => url === chatGptClientId,
        originBoundFields: ["redirect_uris", "post_logout_redirect_uris"],
        fetchClientMetadataResource,
      }),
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

export function workspaceRedirect(path: string) {
  return new Response(null, {
    status: 303,
    headers: { Location: new URL(path, workspaceUrl()).href, "Cache-Control": "no-store" },
  });
}

export async function signInWithY4(
  headers: Headers,
  returnTo: string,
  options?: { prompt?: "login" | "select_account"; oauthQuery?: string },
) {
  const origin = workspaceUrl();
  const body = {
    provider,
    callbackURL: new URL(returnTo, origin).href,
    errorCallbackURL: new URL("/auth/error", origin).href,
    additionalParams: options?.prompt ? { prompt: options.prompt } : undefined,
    oauth_query: options?.oauthQuery,
  };
  const response = await getAuth().api.signInSocial({ headers, body, asResponse: true });
  const location = response.headers.get("location");
  if (!response.ok || !location || new URL(location).origin !== issuer) {
    return workspaceRedirect("/auth/error");
  }

  const responseHeaders = new Headers({ Location: location, "Cache-Control": "no-store" });
  for (const cookie of response.headers.getSetCookie()) responseHeaders.append("Set-Cookie", cookie);
  return new Response(null, { status: 303, headers: responseHeaders });
}
