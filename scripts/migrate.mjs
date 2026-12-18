#!/usr/bin/env node
import { config as loadEnv } from "dotenv";
import pg from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";

loadEnv({ path: ".env" });

const url = process.env.DATABASE_DIRECT_URL?.trim() || process.env.DATABASE_URL?.trim();

if (!url) {
  console.error("ОШИБКА: DATABASE_DIRECT_URL (или DATABASE_URL) не задан(а) в .env");
  process.exit(1);
}

let host = "<неизвестно>";
try { host = new URL(url).hostname; } catch {}

if (url.includes("-pooler") || url.includes("pgbouncer=true")) {
  console.error(
    "ОШИБКА: строка подключения выглядит как pooled (-pooler в hostname или pgbouncer=true).\n" +
    "Миграции НЕЛЬЗЯ применять через pooled."
  );
  process.exit(2);
}

const pool = new pg.Pool({ connectionString: url });
const db = drizzle(pool);

console.log("Соединение:", host);
console.log("Пытаюсь применить миграции из ./drizzle ...");

try {
  await migrate(db, { migrationsFolder: "./drizzle" });
  console.log("\n✓ МИГРАЦИЯ УСПЕШНО ПРИМЕНЕНА");
} catch (err) {
  console.error("\n✗ МИГРАЦИЯ НЕ УДАЛАСЬ");
  console.error("   ОШИБКА:", err?.message ?? String(err));
  if (err?.cause) console.error("   Причина:", err.cause?.message ?? String(err.cause));
  process.exit(1);
} finally {
  await pool.end().catch(() => {});
}
