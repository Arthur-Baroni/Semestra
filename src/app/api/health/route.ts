import { connection } from "next/server";
import { sql } from "drizzle-orm";
import { db } from "@/lib/db";

export async function GET() {
  await connection();
  try {
    await db.execute(sql`SELECT 1`);
    return Response.json({ status: "ok", database: "neon" });
  } catch (error) {
    return Response.json(
      { status: "error", message: String(error) },
      { status: 500 }
    );
  }
}
