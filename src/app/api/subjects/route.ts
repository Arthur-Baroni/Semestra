import {
  createSubject,
  type SubjectUpsertInput,
} from "@/lib/repositories/academic-repository";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as SubjectUpsertInput;
    const created = await createSubject(body);
    return Response.json(created, { status: 201 });
  } catch (error) {
    return Response.json({ error: String(error) }, { status: 400 });
  }
}
