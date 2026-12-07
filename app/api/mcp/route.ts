import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { workspaceUrl } from "@/lib/auth";
import { createLabelMcpServer } from "@/lib/mcp";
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

export async function POST(request: Request) {
  try {
    const origin = request.headers.get("origin");
    if (origin !== null && origin !== workspaceUrl()) return mcpError(403, "Invalid origin.");

    const userId = await authenticateMcpToken(request.headers.get("authorization"));
    if (!userId) {
      return mcpError(401, "A valid Label Studio token is required.", { "WWW-Authenticate": 'Bearer realm="Label Studio"' });
    }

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

export function GET() {
  return mcpError(405, "Method not allowed.", { Allow: "POST" });
}

export const DELETE = GET;
