import { createTask } from "@/lib/repositories/academic-repository";
import type {
  TaskPriority,
  TaskStatus,
  TaskSubtask,
  TaskType,
} from "@/lib/types/academic";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      subjectId: string;
      semesterId: string;
      title: string;
      type: TaskType;
      status?: TaskStatus;
      dueDate: string;
      weight?: number;
      priority?: TaskPriority;
      description?: string;
      subtasks?: TaskSubtask[];
    };
    const created = await createTask(body);
    return Response.json(created, { status: 201 });
  } catch (error) {
    return Response.json({ error: String(error) }, { status: 400 });
  }
}
