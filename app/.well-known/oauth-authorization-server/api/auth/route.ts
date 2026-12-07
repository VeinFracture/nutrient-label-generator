import { oauthProviderAuthServerMetadata } from "@better-auth/oauth-provider";
import { connection } from "next/server";
import { getAuth } from "@/lib/auth";

export async function GET(request: Request) {
  await connection();
  return oauthProviderAuthServerMetadata(getAuth(), {
    headers: { "Access-Control-Allow-Origin": "*" },
  })(request);
}
