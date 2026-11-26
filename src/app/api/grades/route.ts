import {
  replaceSubjectGrades,
  updateGradeScore,
} from "@/lib/repositories/academic-repository";
import type { GradeRole } from "@/lib/types/academic";

export async function PATCH(request: Request) {
  try {
    const body = (await request.json()) as {
      gradeId: string;
      score: number | null;
    };
    const updated = await updateGradeScore(body.gradeId, body.score);
    return Response.json(updated);
  } catch (error) {
    return Response.json({ error: String(error) }, { status: 400 });
  }
}

export async function PUT(request: Request) {
  try {
    const body = (await request.json()) as {
      subjectId: string;
      items: Array<{
        name: string;
        role: GradeRole;
        weight: number;
        score: number | null;
        maxScore: number;
      }>;
    };
    const updated = await replaceSubjectGrades(body.subjectId, body.items);
    return Response.json(updated);
  } catch (error) {
    return Response.json({ error: String(error) }, { status: 400 });
  }
}
