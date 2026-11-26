import { connection } from "next/server";
import { seedDatabase } from "@/lib/db/seed";
import {
  exportBackupPayload,
  importBackupPayload,
} from "@/lib/repositories/academic-repository";
import type { BackupPayload } from "@/lib/types/academic";

export async function GET() {
  await connection();
  try {
    const payload = await exportBackupPayload();
    return new Response(JSON.stringify(payload, null, 2), {
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": `attachment; filename="semestra-backup-${new Date()
          .toISOString()
          .slice(0, 10)}.json"`,
      },
    });
  } catch (error) {
    return Response.json({ error: String(error) }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const action = searchParams.get("action");

    if (action === "reseed") {
      await seedDatabase(true);
      return Response.json({ ok: true });
    }

    const payload = (await request.json()) as BackupPayload;
    await importBackupPayload(payload);
    return Response.json({ ok: true });
  } catch (error) {
    return Response.json({ error: String(error) }, { status: 400 });
  }
}
