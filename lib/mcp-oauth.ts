import "server-only";
import { verifyOAuthQueryParams } from "@better-auth/oauth-provider";
import { oauthProviderResourceClient } from "@better-auth/oauth-provider/resource-client";
import { isAPIError } from "better-auth/api";
import { eq } from "drizzle-orm";
import { getAuth, mayAccess, workspaceUrl } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { user } from "@/lib/db/schema";
import {
  chatGptClientId, chatGptRedirectUri, mcpOAuthIssuerPath, mcpOAuthScopes, mcpPath, mcpResourceMetadataPath, mcpScope,
} from "@/lib/mcp-oauth-config";

export function mcpResourceMetadata() {
  const origin = workspaceUrl();
  return {
    resource: new URL(mcpPath, origin).href,
    authorization_servers: [new URL(mcpOAuthIssuerPath, origin).href],
    scopes_supported: mcpOAuthScopes,
    bearer_methods_supported: ["header"],
  };
}

export function mcpOAuthChallenge(error?: "invalid_token" | "insufficient_scope") {
  const metadataUrl = new URL(mcpResourceMetadataPath, workspaceUrl()).href;
  const challenge = [
    'Bearer realm="Label Studio"',
    `resource_metadata="${metadataUrl}"`,
    `scope="${mcpOAuthScopes.join(" ")}"`,
  ];
  if (error) challenge.push(`error="${error}"`);
  return challenge.join(", ");
}

export async function verifiedMcpOAuthQuery(params: URLSearchParams) {
  const signed = new Set(["sig", "ba_param", ...params.getAll("ba_param")]);
  const query = new URLSearchParams([...params].filter(([key]) => signed.has(key)));
  if (query.get("client_id") !== chatGptClientId || query.get("redirect_uri") !== chatGptRedirectUri) return null;

  const { secret } = await getAuth().$context;
  return await verifyOAuthQueryParams(query.toString(), secret) ? query : null;
}

export async function authenticateMcpOAuthToken(token: string) {
  const { resource, authorization_servers: [issuer] } = mcpResourceMetadata();
  const verifier = oauthProviderResourceClient(getAuth()).getActions();
  let subject: string;
  try {
    const claims = await verifier.verifyBearerToken(token, {
      verifyOptions: { issuer, audience: resource, typ: "at+jwt", requiredClaims: ["sub", "azp", "exp"] },
      requiredScopes: [mcpScope],
    });
    if (claims.azp !== chatGptClientId || typeof claims.sub !== "string") return { status: 401 } as const;
    subject = claims.sub;
  } catch (error) {
    if (isAPIError(error) && error.statusCode === 401) return { status: 401 } as const;
    if (isAPIError(error) && error.statusCode === 403) return { status: 403 } as const;
    throw error;
  }

  const account = await getDb().query.user.findFirst({
    columns: { id: true, email: true, emailVerified: true },
    where: eq(user.id, subject),
  });
  if (!account || !mayAccess(account)) return { status: 401 } as const;
  return { status: 200, userId: account.id } as const;
}
