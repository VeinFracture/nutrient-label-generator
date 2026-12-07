import { connection } from "next/server";
import { mcpResourceMetadata } from "@/lib/mcp-oauth";

export async function GET() {
  await connection();
  return Response.json(mcpResourceMetadata(), {
    headers: { "Cache-Control": "public, max-age=60", "Access-Control-Allow-Origin": "*" },
  });
}
