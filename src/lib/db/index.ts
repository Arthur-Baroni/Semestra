import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

function getDatabaseUrl(): string {
  if (!process.env.DATABASE_URL) {
    try {
      process.loadEnvFile(".env.local");
    } catch {
      // Ignore if .env.local is not present (e.g. hosted environment)
    }
  }
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      "DATABASE_URL não configurada. Defina DATABASE_URL em .env.local ou nas variáveis de ambiente da Vercel."
    );
  }
  return url;
}

const sql = neon(getDatabaseUrl());

export const db = drizzle(sql, { schema });
export * from "./schema";
