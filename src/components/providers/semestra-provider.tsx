"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { usePathname } from "next/navigation";
import { calculateSubjectAttendance } from "@/lib/domain/attendance";
import {
  calculateSemesterPR,
  calculateSubjectGrades,
} from "@/lib/domain/grades";
import type {
  Absence,
  AttendanceCalculationResult,
  BackupPayload,
  ClassSchedule,
  GradeCalculationResult,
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
import type { SubjectUpsertInput } from "@/lib/repositories/academic-repository";
import { useToast } from "./toast-provider";

export interface EnrichedSubject extends Subject {
  schedules: ClassSchedule[];
  grades: GradeComponent[];
  absences: Absence[];
  tasks: Task[];
  gradeCalc: GradeCalculationResult;
  attendanceCalc: AttendanceCalculationResult;
}

interface SemestraContextValue {
  data: WorkspaceData | null;
  loading: boolean;
  error: string | null;
  activeSemester: Semester | null;
  activeSubjects: EnrichedSubject[];
  activeTasks: Task[];
  semesterPR: number | null;
  refresh: () => Promise<void>;
  switchSemester: (semesterId: string) => Promise<void>;
  createSemester: (input: {
    code: string;
    name: string;
    startDate: string;
    endDate: string;
    isActive?: boolean;
  }) => Promise<void>;
  updateSemester: (
    semesterId: string,
    input: {
      code?: string;
      name?: string;
      startDate?: string;
      endDate?: string;
    }
  ) => Promise<void>;
  deleteSemester: (id: string) => Promise<void>;
  createSubject: (input: SubjectUpsertInput) => Promise<Subject | null>;
  updateSubject: (
    id: string,
    input: Partial<SubjectUpsertInput>
  ) => Promise<void>;
  deleteSubject: (id: string) => Promise<void>;
  updateGradeScore: (gradeId: string, score: number | null) => Promise<void>;
  replaceGrades: (
    subjectId: string,
    items: Array<{
      name: string;
      role: GradeRole;
      weight: number;
      score: number | null;
      maxScore: number;
    }>
  ) => Promise<void>;
  updateSubjectNotesAndLinks: (
    id: string,
    notes: string,
    links: SubjectLink[]
  ) => Promise<void>;
  addAbsence: (input: {
    subjectId: string;
    date: string;
    classesMissed: number;
    reason?: string;
  }) => Promise<void>;
  removeAbsence: (id: string) => Promise<void>;
  createTask: (input: {
    subjectId: string;
    semesterId?: string;
    title: string;
    type: TaskType;
    status?: TaskStatus;
    dueDate: string;
    weight?: number;
    priority?: TaskPriority;
    description?: string;
    subtasks?: TaskSubtask[];
  }) => Promise<void>;
  updateTask: (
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
  ) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  importBackup: (payload: BackupPayload) => Promise<void>;
  reseedDatabase: () => Promise<void>;
}

const SemestraContext = createContext<SemestraContextValue | null>(null);

export function SemestraProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { toast } = useToast();
  const [data, setData] = useState<WorkspaceData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/workspace", { cache: "no-store" });
      if (res.status === 401) {
        setLoading(false);
        return;
      }
      if (!res.ok) {
        throw new Error("Falha ao carregar dados do servidor.");
      }
      const json = (await res.json()) as WorkspaceData;
      setError(null);
      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro desconhecido");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (pathname === "/login") return;
    let cancelled = false;
    fetch("/api/workspace", { cache: "no-store" })
      .then(async (res) => {
        if (cancelled || res.status === 401) return;
        if (!res.ok) {
          throw new Error("Falha ao carregar dados do servidor.");
        }
        const json = (await res.json()) as WorkspaceData;
        if (!cancelled) {
          setError(null);
          setData(json);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Erro desconhecido");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [pathname]);

  const effectiveLoading = pathname === "/login" ? false : loading;

  const activeSemester = useMemo(() => {
    if (!data || data.semesters.length === 0) return null;
    return data.semesters.find((s) => s.isActive) ?? data.semesters[0];
  }, [data]);

  const activeSubjects = useMemo<EnrichedSubject[]>(() => {
    if (!data || !activeSemester) return [];
    return data.subjects
      .filter((s) => s.semesterId === activeSemester.id)
      .map((subject) => {
        const schedules = data.schedules.filter((sc) => sc.subjectId === subject.id);
        const grades = data.grades.filter((g) => g.subjectId === subject.id);
        const absences = data.absences.filter((a) => a.subjectId === subject.id);
        const tasks = data.tasks.filter((t) => t.subjectId === subject.id);
        return {
          ...subject,
          schedules,
          grades,
          absences,
          tasks,
          gradeCalc: calculateSubjectGrades(subject, grades),
          attendanceCalc: calculateSubjectAttendance(subject, absences),
        };
      });
  }, [data, activeSemester]);

  const activeTasks = useMemo(() => {
    if (!data || !activeSemester) return [];
    return data.tasks.filter((t) => t.semesterId === activeSemester.id);
  }, [data, activeSemester]);

  const semesterPR = useMemo(() => {
    return calculateSemesterPR(
      activeSubjects.map((s) => ({ subject: s, result: s.gradeCalc }))
    );
  }, [activeSubjects]);

  async function apiCall(
    url: string,
    options: RequestInit,
    successMsg?: string
  ) {
    const res = await fetch(url, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(options.headers || {}),
      },
    });
    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      const message = errBody.error || "Erro na operação.";
      toast({ title: "Ops!", description: message, type: "error" });
      throw new Error(message);
    }
    if (successMsg) {
      toast({ title: successMsg, type: "success" });
    }
    return res.json();
  }

  const switchSemester = async (semesterId: string) => {
    await apiCall(
      "/api/semesters",
      { method: "PATCH", body: JSON.stringify({ semesterId }) },
      "Semestre ativo alterado"
    );
    await refresh();
  };

  const createSemester = async (input: {
    code: string;
    name: string;
    startDate: string;
    endDate: string;
    isActive?: boolean;
  }) => {
    await apiCall(
      "/api/semesters",
      { method: "POST", body: JSON.stringify(input) },
      `Semestre ${input.code} criado`
    );
    await refresh();
  };

  const updateSemester = async (
    semesterId: string,
    input: {
      code?: string;
      name?: string;
      startDate?: string;
      endDate?: string;
    }
  ) => {
    await apiCall(
      "/api/semesters",
      { method: "PATCH", body: JSON.stringify({ semesterId, ...input }) },
      "Semestre atualizado"
    );
    await refresh();
  };

  const deleteSemester = async (id: string) => {
    await apiCall(
      `/api/semesters?id=${encodeURIComponent(id)}`,
      { method: "DELETE" },
      "Semestre removido"
    );
    await refresh();
  };

  const createSubject = async (input: SubjectUpsertInput) => {
    const created = (await apiCall(
      "/api/subjects",
      { method: "POST", body: JSON.stringify(input) },
      `Disciplina ${input.code.toUpperCase()} criada`
    )) as Subject;
    await refresh();
    return created;
  };

  const updateSubject = async (
    id: string,
    input: Partial<SubjectUpsertInput>
  ) => {
    await apiCall(
      `/api/subjects/${id}`,
      { method: "PATCH", body: JSON.stringify(input) },
      "Disciplina atualizada"
    );
    await refresh();
  };

  const deleteSubject = async (id: string) => {
    await apiCall(
      `/api/subjects/${id}`,
      { method: "DELETE" },
      "Disciplina removida"
    );
    await refresh();
  };

  const updateGradeScore = async (gradeId: string, score: number | null) => {
    await apiCall(
      "/api/grades",
      { method: "PATCH", body: JSON.stringify({ gradeId, score }) },
      "Nota atualizada"
    );
    await refresh();
  };

  const replaceGrades = async (
    subjectId: string,
    items: Array<{
      name: string;
      role: GradeRole;
      weight: number;
      score: number | null;
      maxScore: number;
    }>
  ) => {
    await apiCall(
      "/api/grades",
      { method: "PUT", body: JSON.stringify({ subjectId, items }) },
      "Fórmula e avaliações atualizadas"
    );
    await refresh();
  };

  const updateSubjectNotesAndLinks = async (
    id: string,
    notes: string,
    links: SubjectLink[]
  ) => {
    await apiCall(
      `/api/subjects/${id}`,
      { method: "PATCH", body: JSON.stringify({ notes, links }) },
      "Anotações e links salvos"
    );
    await refresh();
  };

  const addAbsence = async (input: {
    subjectId: string;
    date: string;
    classesMissed: number;
    reason?: string;
  }) => {
    await apiCall(
      "/api/absences",
      { method: "POST", body: JSON.stringify(input) },
      `+${input.classesMissed} falta(s) registrada(s)`
    );
    await refresh();
  };

  const removeAbsence = async (id: string) => {
    await apiCall(
      `/api/absences?id=${encodeURIComponent(id)}`,
      { method: "DELETE" },
      "Registro de falta removido"
    );
    await refresh();
  };

  const createTask = async (input: {
    subjectId: string;
    semesterId?: string;
    title: string;
    type: TaskType;
    status?: TaskStatus;
    dueDate: string;
    weight?: number;
    priority?: TaskPriority;
    description?: string;
    subtasks?: TaskSubtask[];
  }) => {
    const semId = input.semesterId ?? activeSemester?.id;
    if (!semId) return;
    await apiCall(
      "/api/tasks",
      { method: "POST", body: JSON.stringify({ ...input, semesterId: semId }) },
      "Atividade adicionada"
    );
    await refresh();
  };

  const updateTask = async (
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
  ) => {
    await apiCall(
      `/api/tasks/${id}`,
      { method: "PATCH", body: JSON.stringify(input) },
      "Atividade atualizada"
    );
    await refresh();
  };

  const deleteTask = async (id: string) => {
    await apiCall(
      `/api/tasks/${id}`,
      { method: "DELETE" },
      "Atividade removida"
    );
    await refresh();
  };

  const importBackup = async (payload: BackupPayload) => {
    await apiCall(
      "/api/backup",
      { method: "POST", body: JSON.stringify(payload) },
      "Backup restaurado com sucesso"
    );
    await refresh();
  };

  const reseedDatabase = async () => {
    await apiCall(
      "/api/backup?action=reseed",
      { method: "POST" },
      "Dados de exemplo FATEC restaurados"
    );
    await refresh();
  };

  return (
    <SemestraContext.Provider
      value={{
        data,
        loading: effectiveLoading,
        error,
        activeSemester,
        activeSubjects,
        activeTasks,
        semesterPR,
        refresh,
        switchSemester,
        createSemester,
        updateSemester,
        deleteSemester,
        createSubject,
        updateSubject,
        deleteSubject,
        updateGradeScore,
        replaceGrades,
        updateSubjectNotesAndLinks,
        addAbsence,
        removeAbsence,
        createTask,
        updateTask,
        deleteTask,
        importBackup,
        reseedDatabase,
      }}
    >
      {children}
    </SemestraContext.Provider>
  );
}

export function useSemestra() {
  const ctx = useContext(SemestraContext);
  if (!ctx) {
    throw new Error("useSemestra deve ser usado dentro de SemestraProvider");
  }
  return ctx;
}
