import { config } from "dotenv";
import { defineConfig } from "drizzle-kit";

config();

const directUrl = process.env.DATABASE_DIRECT_URL?.trim();

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dbCredentials: {
    url: directUrl || (process.env.DATABASE_URL ?? ""),
  },
  strict: true,
  verbose: true,
});
