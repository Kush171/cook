/**
 * Backend selection for the data layer.
 *
 * Postgres (drizzle) is the production path: set DATABASE_URL in the
 * environment and the app talks to your own Postgres instance
 * (schema lives in src/db/schema.ts, portable to any Postgres).
 *
 * Without DATABASE_URL (local preview / demo) the app transparently
 * falls back to a local JSON file store (data/app-store.json) so the
 * product can be explored without external services.
 */
export function usePostgres(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim());
}

export function databaseUrlHint(): string {
  return process.env.DATABASE_URL?.trim() ? "Postgres (drizzle)" : "локальный JSON-файл";
}
