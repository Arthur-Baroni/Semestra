import {
  createSemester,
  deleteSemester,
  setActiveSemester,
  updateSemester,
} from "@/lib/repositories/academic-repository";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      code: string;
      name: string;
      startDate: string;
      endDate: string;
      isActive?: boolean;
    };
    const created = await createSemester(body);
    return Response.json(created, { status: 201 });
  } catch (error) {
    return Response.json({ error: String(error) }, { status: 400 });
  }
}

export async function PATCH(request: Request) {
  try {
    const body = (await request.json()) as {
      semesterId: string;
      code?: string;
      name?: string;
      startDate?: string;
      endDate?: string;
    };
    if (
      body.code !== undefined ||
      body.name !== undefined ||
      body.startDate !== undefined ||
      body.endDate !== undefined
    ) {
      const updated = await updateSemester(body.semesterId, {
        code: body.code,
        name: body.name,
        startDate: body.startDate,
        endDate: body.endDate,
      });
      return Response.json(updated);
    }
    await setActiveSemester(body.semesterId);
    return Response.json({ ok: true });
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
    await deleteSemester(id);
    return Response.json({ ok: true });
  } catch (error) {
    return Response.json({ error: String(error) }, { status: 400 });
  }
}
