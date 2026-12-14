/**
 * Seed orchestrator.
 *
 * Runs the external seed only when a database is reachable:
 * - Postgres (drizzle) when DATABASE_URL is set
 * - Otherwise the local JSON fallback store
 */
import { usePostgres } from "@/data/backend";

export async function ensureSeed(): Promise<void> {
  if (usePostgres()) {
    const pg = await import("./pg/seed");
    return pg.ensureSeed();
  }
  const json = await import("./seed-json");
  return json.ensureSeed();
}
