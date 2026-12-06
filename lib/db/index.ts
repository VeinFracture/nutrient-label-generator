import "server-only";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

function connect() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is required.");
  return drizzle(postgres(url), { schema });
}

const database = globalThis as typeof globalThis & { labelStudioDb?: ReturnType<typeof connect> };

export function getDb() {
  return database.labelStudioDb ??= connect();
}
