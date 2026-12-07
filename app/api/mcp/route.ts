import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { workspaceUrl } from "@/lib/auth";
import { createLabelMcpServer } from "@/lib/mcp";
import { authenticateMcpOAuthToken, mcpOAuthChallenge } from "@/lib/mcp-oauth";
import { authenticateMcpToken } from "@/lib/mcp-tokens";

function mcpError(status: number, message: string, headers?: HeadersInit) {
  const responseHeaders = new Headers(headers);
  responseHeaders.set("Cache-Control", "no-store");
  return Response.json({
    jsonrpc: "2.0",
    id: null,
    error: { code: status === 500 ? -32603 : -32000, message },
  }, { status, headers: responseHeaders });
}

async function authenticate(request: Request) {
  const origin = request.headers.get("origin");
  if (origin !== null && origin !== workspaceUrl()) return mcpError(403, "Invalid origin.");

  const authorization = request.headers.get("authorization");
  const jwt = authorization?.match(/^Bearer ([\w-]+\.[\w-]+\.[\w-]+)$/i)?.[1];
  if (jwt) {
    const auth = await authenticateMcpOAuthToken(jwt);
    if (auth.status === 200) return auth.userId;
    if (auth.status === 403) {
      return mcpError(403, "The access token needs permission to manage labels.", {
        "WWW-Authenticate": mcpOAuthChallenge("insufficient_scope"),
      });
    }
  } else {
    const userId = await authenticateMcpToken(authorization);
    if (userId) return userId;
  }

  return mcpError(401, "A valid Label Studio token is required.", {
    "WWW-Authenticate": mcpOAuthChallenge(authorization ? "invalid_token" : undefined),
  });
}

export async function POST(request: Request) {
  try {
    const userId = await authenticate(request);
    if (typeof userId !== "string") return userId;

    const server = createLabelMcpServer(userId);
    const transport = new WebStandardStreamableHTTPServerTransport({
      enableJsonResponse: true,
      maxRequestBodySize: 6 * 1024 * 1024,
    });

    try {
      await server.connect(transport);
      const response = await transport.handleRequest(request);
      response.headers.set("Cache-Control", "no-store");
      return response;
    } finally {
      await server.close();
    }
  } catch {
    return mcpError(500, "Label Studio could not process the request.");
  }
}

function methodNotAllowed() {
  return mcpError(405, "Method not allowed.", { Allow: "POST" });
}

export async function GET(request: Request) {
  try {
    const result = await authenticate(request);
    return typeof result === "string" ? methodNotAllowed() : result;
  } catch {
    return mcpError(500, "Label Studio could not process the request.");
  }
}

export const DELETE = methodNotAllowed;
