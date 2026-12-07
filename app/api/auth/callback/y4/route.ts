import { headers } from "next/headers";
import { getAuth } from "@/lib/auth";

export async function GET(request: Request) {
  await headers();
  return getAuth().handler(request);
}
