import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is required to run migrations.");

const client = postgres(url, { max: 1 });
try {
  console.log("Applying database migrations.");
  await drizzle(client).transaction(async (transaction) => {
    // Lock before Drizzle reads its migration journal. Commit or rollback releases the lock.
    await transaction.execute(sql`select pg_advisory_xact_lock(hashtext('nutrient-label-generator:migrations'))`);
    await migrate(transaction, { migrationsFolder: "./drizzle" });
  }, { isolationLevel: "read committed" });
  console.log("Database migrations complete.");
} finally {
  await client.end();
}
