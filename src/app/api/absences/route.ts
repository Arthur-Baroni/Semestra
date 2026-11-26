import {
  createAbsence,
  deleteAbsence,
} from "@/lib/repositories/academic-repository";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      subjectId: string;
      date: string;
      classesMissed: number;
      reason?: string | null;
    };
    const created = await createAbsence(body);
    return Response.json(created, { status: 201 });
  } catch (error) {
    return Response.json({ error: String(error) }, { status: 400 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return Response.json({ error: "ID obrigatório." }, { status: 400 });
    }
    await deleteAbsence(id);
    return Response.json({ ok: true });
  } catch (error) {
    return Response.json({ error: String(error) }, { status: 400 });
  }
}
