import { asc, desc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  absences,
  classSchedules,
  gradeComponents,
  semesters,
  subjects,
  tasks,
} from "@/lib/db/schema";
import { seedDatabase } from "@/lib/db/seed";
import type {
  Absence,
  BackupPayload,
  ClassSchedule,
  FormulaType,
  GradeComponent,
  GradeRole,
  Semester,
  Subject,
  SubjectLink,
  Task,
  TaskPriority,
  TaskStatus,
  TaskSubtask,
  TaskType,
  WorkspaceData,
} from "@/lib/types/academic";

function mapSemester(row: typeof semesters.$inferSelect): Semester {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    startDate: row.startDate,
    endDate: row.endDate,
    isActive: row.isActive,
    createdAt: row.createdAt.toISOString(),
  };
}

function mapSubject(row: typeof subjects.$inferSelect): Subject {
  return {
    id: row.id,
    semesterId: row.semesterId,
    name: row.name,
    code: row.code,
    professor: row.professor,
    room: row.room,
    totalClasses: row.totalClasses,
    color: row.color,
    formulaType: row.formulaType as FormulaType,
    hasP3: row.hasP3,
    passingGrade: row.passingGrade,
    notes: row.notes,
    links: row.links ?? [],
    createdAt: row.createdAt.toISOString(),
  };
}

function mapSchedule(row: typeof classSchedules.$inferSelect): ClassSchedule {
  return {
    id: row.id,
    subjectId: row.subjectId,
    dayOfWeek: row.dayOfWeek,
    startTime: row.startTime,
    endTime: row.endTime,
    room: row.room,
  };
}

function mapGrade(row: typeof gradeComponents.$inferSelect): GradeComponent {
  return {
    id: row.id,
    subjectId: row.subjectId,
    name: row.name,
    role: row.role as GradeRole,
    weight: row.weight,
    score: row.score,
    maxScore: row.maxScore,
    orderIndex: row.orderIndex,
  };
}

function mapAbsence(row: typeof absences.$inferSelect): Absence {
  return {
    id: row.id,
    subjectId: row.subjectId,
    date: row.date,
    classesMissed: row.classesMissed,
    reason: row.reason,
    createdAt: row.createdAt.toISOString(),
  };
}

function mapTask(row: typeof tasks.$inferSelect): Task {
  return {
    id: row.id,
    subjectId: row.subjectId,
    semesterId: row.semesterId,
    title: row.title,
    type: row.type as TaskType,
    status: row.status as TaskStatus,
    dueDate: row.dueDate,
    weight: row.weight,
    priority: row.priority as TaskPriority,
    description: row.description,
    subtasks: row.subtasks ?? [],
    createdAt: row.createdAt.toISOString(),
  };
}

export async function getWorkspaceData(): Promise<WorkspaceData> {
  await seedDatabase(false);

  const [
    semesterRows,
    subjectRows,
    scheduleRows,
    gradeRows,
    absenceRows,
    taskRows,
  ] = await Promise.all([
    db.select().from(semesters).orderBy(desc(semesters.code)),
    db.select().from(subjects).orderBy(asc(subjects.name)),
    db.select().from(classSchedules).orderBy(asc(classSchedules.dayOfWeek), asc(classSchedules.startTime)),
    db.select().from(gradeComponents).orderBy(asc(gradeComponents.orderIndex)),
    db.select().from(absences).orderBy(desc(absences.date)),
    db.select().from(tasks).orderBy(asc(tasks.dueDate)),
  ]);

  return {
    semesters: semesterRows.map(mapSemester),
    subjects: subjectRows.map(mapSubject),
    schedules: scheduleRows.map(mapSchedule),
    grades: gradeRows.map(mapGrade),
    absences: absenceRows.map(mapAbsence),
    tasks: taskRows.map(mapTask),
  };
}

// Semesters
export async function createSemester(input: {
  code: string;
  name: string;
  startDate: string;
  endDate: string;
  isActive?: boolean;
}): Promise<Semester> {
  if (input.isActive) {
    await db.update(semesters).set({ isActive: false });
  }
  const [created] = await db
    .insert(semesters)
    .values({
      code: input.code,
      name: input.name,
      startDate: input.startDate,
      endDate: input.endDate,
      isActive: input.isActive ?? false,
    })
    .returning();
  return mapSemester(created);
}

export async function setActiveSemester(semesterId: string): Promise<void> {
  await db.update(semesters).set({ isActive: false });
  await db
    .update(semesters)
    .set({ isActive: true })
    .where(eq(semesters.id, semesterId));
}

export async function updateSemester(
  semesterId: string,
  input: Partial<{
    code: string;
    name: string;
    startDate: string;
    endDate: string;
  }>
): Promise<Semester> {
  const [updated] = await db
    .update(semesters)
    .set(input)
    .where(eq(semesters.id, semesterId))
    .returning();
  return mapSemester(updated);
}

export async function deleteSemester(semesterId: string): Promise<void> {
  await db.delete(semesters).where(eq(semesters.id, semesterId));
}

// Subjects
export interface SubjectUpsertInput {
  semesterId: string;
  name: string;
  code: string;
  professor: string;
  room: string;
  totalClasses: number;
  color: string;
  formulaType: FormulaType;
  hasP3: boolean;
  passingGrade?: number;
  notes?: string;
  links?: SubjectLink[];
  schedules: Array<{
    dayOfWeek: number;
    startTime: string;
    endTime: string;
    room?: string | null;
  }>;
  grades: Array<{
    id?: string;
    name: string;
    role: GradeRole;
    weight: number;
    score?: number | null;
    maxScore?: number;
  }>;
}

export async function createSubject(input: SubjectUpsertInput): Promise<Subject> {
  const [created] = await db
    .insert(subjects)
    .values({
      semesterId: input.semesterId,
      name: input.name,
      code: input.code.toUpperCase(),
      professor: input.professor,
      room: input.room,
      totalClasses: input.totalClasses,
      color: input.color,
      formulaType: input.formulaType,
      hasP3: input.hasP3,
      passingGrade: input.passingGrade ?? 6.0,
      notes: input.notes ?? "",
      links: input.links ?? [],
    })
    .returning();

  if (input.schedules.length > 0) {
    await db.insert(classSchedules).values(
      input.schedules.map((s) => ({
        subjectId: created.id,
        dayOfWeek: s.dayOfWeek,
        startTime: s.startTime,
        endTime: s.endTime,
        room: s.room ?? input.room,
      }))
    );
  }

  if (input.grades.length > 0) {
    await db.insert(gradeComponents).values(
      input.grades.map((g, idx) => ({
        subjectId: created.id,
        name: g.name,
        role: g.role,
        weight: g.weight,
        score: g.score ?? null,
        maxScore: g.maxScore ?? 10,
        orderIndex: idx,
      }))
    );
  }

  return mapSubject(created);
}

export async function updateSubject(
  id: string,
  input: Partial<SubjectUpsertInput>
): Promise<Subject> {
  const patch: Partial<typeof subjects.$inferInsert> = {};
  if (input.name !== undefined) patch.name = input.name;
  if (input.code !== undefined) patch.code = input.code.toUpperCase();
  if (input.professor !== undefined) patch.professor = input.professor;
  if (input.room !== undefined) patch.room = input.room;
  if (input.totalClasses !== undefined) patch.totalClasses = input.totalClasses;
  if (input.color !== undefined) patch.color = input.color;
  if (input.formulaType !== undefined) patch.formulaType = input.formulaType;
  if (input.hasP3 !== undefined) patch.hasP3 = input.hasP3;
  if (input.passingGrade !== undefined) patch.passingGrade = input.passingGrade;
  if (input.notes !== undefined) patch.notes = input.notes;
  if (input.links !== undefined) patch.links = input.links;

  const [updated] = await db
    .update(subjects)
    .set(patch)
    .where(eq(subjects.id, id))
    .returning();

  if (input.schedules !== undefined) {
    await db.delete(classSchedules).where(eq(classSchedules.subjectId, id));
    if (input.schedules.length > 0) {
      await db.insert(classSchedules).values(
        input.schedules.map((s) => ({
          subjectId: id,
          dayOfWeek: s.dayOfWeek,
          startTime: s.startTime,
          endTime: s.endTime,
          room: s.room ?? updated.room,
        }))
      );
    }
  }

  if (input.grades !== undefined) {
    await db.delete(gradeComponents).where(eq(gradeComponents.subjectId, id));
    if (input.grades.length > 0) {
      await db.insert(gradeComponents).values(
        input.grades.map((g, idx) => ({
          subjectId: id,
          name: g.name,
          role: g.role,
          weight: g.weight,
          score: g.score ?? null,
          maxScore: g.maxScore ?? 10,
          orderIndex: idx,
        }))
      );
    }
  }

  return mapSubject(updated);
}

export async function deleteSubject(id: string): Promise<void> {
  await db.delete(subjects).where(eq(subjects.id, id));
}

// Grade component score update & management
export async function updateGradeScore(
  gradeId: string,
  score: number | null
): Promise<GradeComponent> {
  const [updated] = await db
    .update(gradeComponents)
    .set({ score })
    .where(eq(gradeComponents.id, gradeId))
    .returning();
  return mapGrade(updated);
}

export async function replaceSubjectGrades(
  subjectId: string,
  items: Array<{
    name: string;
    role: GradeRole;
    weight: number;
    score: number | null;
    maxScore: number;
  }>
): Promise<GradeComponent[]> {
  await db.delete(gradeComponents).where(eq(gradeComponents.subjectId, subjectId));
  if (items.length === 0) return [];
  const inserted = await db
    .insert(gradeComponents)
    .values(
      items.map((g, idx) => ({
        subjectId,
        name: g.name,
        role: g.role,
        weight: g.weight,
        score: g.score,
        maxScore: g.maxScore || 10,
        orderIndex: idx,
      }))
    )
    .returning();
  return inserted.map(mapGrade);
}

// Absences
export async function createAbsence(input: {
  subjectId: string;
  date: string;
  classesMissed: number;
  reason?: string | null;
}): Promise<Absence> {
  const [created] = await db
    .insert(absences)
    .values({
      subjectId: input.subjectId,
      date: input.date,
      classesMissed: input.classesMissed,
      reason: input.reason ?? null,
    })
    .returning();
  return mapAbsence(created);
}

export async function deleteAbsence(id: string): Promise<void> {
  await db.delete(absences).where(eq(absences.id, id));
}

// Tasks
export async function createTask(input: {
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
}): Promise<Task> {
  const [created] = await db
    .insert(tasks)
    .values({
      subjectId: input.subjectId,
      semesterId: input.semesterId,
      title: input.title,
      type: input.type,
      status: input.status ?? "todo",
      dueDate: input.dueDate,
      weight: input.weight ?? 0,
      priority: input.priority ?? "medium",
      description: input.description ?? "",
      subtasks: input.subtasks ?? [],
    })
    .returning();
  return mapTask(created);
}

export async function updateTask(
  id: string,
  input: Partial<{
    subjectId: string;
    title: string;
    type: TaskType;
    status: TaskStatus;
    dueDate: string;
    weight: number;
    priority: TaskPriority;
    description: string;
    subtasks: TaskSubtask[];
  }>
): Promise<Task> {
  const [updated] = await db
    .update(tasks)
    .set(input)
    .where(eq(tasks.id, id))
    .returning();
  return mapTask(updated);
}

export async function deleteTask(id: string): Promise<void> {
  await db.delete(tasks).where(eq(tasks.id, id));
}

// Backup Export / Import
export async function exportBackupPayload(): Promise<BackupPayload> {
  const data = await getWorkspaceData();
  return {
    version: "1.0.0",
    exportedAt: new Date().toISOString(),
    data,
  };
}

export async function importBackupPayload(payload: BackupPayload): Promise<void> {
  const { data } = payload;
  if (!data || !Array.isArray(data.semesters) || data.semesters.length === 0) {
    throw new Error("Arquivo de backup inválido ou sem semestres.");
  }

  await db.delete(semesters);

  await db.insert(semesters).values(
    data.semesters.map((s) => ({
      id: s.id,
      code: s.code,
      name: s.name,
      startDate: s.startDate,
      endDate: s.endDate,
      isActive: s.isActive,
    }))
  );

  if (data.subjects.length > 0) {
    await db.insert(subjects).values(
      data.subjects.map((sub) => ({
        id: sub.id,
        semesterId: sub.semesterId,
        name: sub.name,
        code: sub.code,
        professor: sub.professor,
        room: sub.room,
        totalClasses: sub.totalClasses,
        color: sub.color,
        formulaType: sub.formulaType,
        hasP3: sub.hasP3,
        passingGrade: sub.passingGrade,
        notes: sub.notes ?? "",
        links: sub.links ?? [],
      }))
    );
  }

  if (data.schedules.length > 0) {
    await db.insert(classSchedules).values(
      data.schedules.map((sc) => ({
        id: sc.id,
        subjectId: sc.subjectId,
        dayOfWeek: sc.dayOfWeek,
        startTime: sc.startTime,
        endTime: sc.endTime,
        room: sc.room,
      }))
    );
  }

  if (data.grades.length > 0) {
    await db.insert(gradeComponents).values(
      data.grades.map((g) => ({
        id: g.id,
        subjectId: g.subjectId,
        name: g.name,
        role: g.role,
        weight: g.weight,
        score: g.score,
        maxScore: g.maxScore,
        orderIndex: g.orderIndex,
      }))
    );
  }

  if (data.absences.length > 0) {
    await db.insert(absences).values(
      data.absences.map((a) => ({
        id: a.id,
        subjectId: a.subjectId,
        date: a.date,
        classesMissed: a.classesMissed,
        reason: a.reason,
      }))
    );
  }

  if (data.tasks.length > 0) {
    await db.insert(tasks).values(
      data.tasks.map((t) => ({
        id: t.id,
        subjectId: t.subjectId,
        semesterId: t.semesterId,
        title: t.title,
        type: t.type,
        status: t.status,
        dueDate: t.dueDate,
        weight: t.weight,
        priority: t.priority,
        description: t.description ?? "",
        subtasks: t.subtasks ?? [],
      }))
    );
  }
}
