import { deleteTask, updateTask } from "@/lib/repositories/academic-repository";
import type {
  TaskPriority,
  TaskStatus,
  TaskSubtask,
  TaskType,
} from "@/lib/types/academic";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = (await request.json()) as Partial<{
      subjectId: string;
      title: string;
      type: TaskType;
      status: TaskStatus;
      dueDate: string;
      weight: number;
      priority: TaskPriority;
      description: string;
      subtasks: TaskSubtask[];
    }>;
    const updated = await updateTask(id, body);
    return Response.json(updated);
  } catch (error) {
    return Response.json({ error: String(error) }, { status: 400 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    await deleteTask(id);
    return Response.json({ ok: true });
  } catch (error) {
    return Response.json({ error: String(error) }, { status: 400 });
  }
}
