"use client";

import React, { use, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  MapPin,
  Pencil,
  Plus,
  Trash2,
  User,
} from "lucide-react";
import {
  useSemestra,
  type EnrichedSubject,
} from "@/components/providers/semestra-provider";
import { SubjectModal } from "@/components/subjects/subject-modal";
import { ConfirmDialog } from "@/components/ui/modal";
import { AttendanceBadge, GradeStatusBadge } from "@/components/ui/status-badge";
import { calculateSubjectAttendance } from "@/lib/domain/attendance";
import {
  calculateSemesterPR,
  calculateSubjectGrades,
} from "@/lib/domain/grades";
import {
  formatDateBR,
  formatGrade,
  formatPercent,
  WEEKDAY_SHORT,
} from "@/lib/utils";

export default function SemestreDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { data, activeSemester, switchSemester, deleteSubject } = useSemestra();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState<EnrichedSubject | null>(
    null
  );
  const [deletingSubject, setDeletingSubject] =
    useState<EnrichedSubject | null>(null);

  const semester = useMemo(() => {
    return data?.semesters.find((s) => s.id === id) ?? null;
  }, [data, id]);

  const semesterSubjects = useMemo<EnrichedSubject[]>(() => {
    if (!data || !semester) return [];
    return data.subjects
      .filter((s) => s.semesterId === semester.id)
      .map((subject) => {
        const schedules = data.schedules.filter(
          (sc) => sc.subjectId === subject.id
        );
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
  }, [data, semester]);

  const semesterPR = useMemo(() => {
    return calculateSemesterPR(
      semesterSubjects.map((s) => ({ subject: s, result: s.gradeCalc }))
    );
  }, [semesterSubjects]);

  if (!semester) {
    return (
      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center">
        <p className="text-sm font-medium text-[var(--text)]">
          Semestre não encontrado
        </p>
        <Link
          href="/semestres"
          className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent)] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Voltar para semestres
        </Link>
      </div>
    );
  }

  const isActive = semester.id === activeSemester?.id;

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <Link
          href="/semestres"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--muted)] transition hover:text-[var(--text)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Semestres
        </Link>

        <div className="flex flex-col gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="num rounded bg-[var(--surface-2)] px-2 py-0.5 text-xs font-semibold text-[var(--text-secondary)]">
                {semester.code}
              </span>
              {isActive && (
                <span className="inline-flex items-center gap-1 rounded bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--accent)]">
                  <CheckCircle2 className="h-3 w-3" />
                  Ativo no Dashboard
                </span>
              )}
            </div>
            <h1 className="mt-1.5 text-xl font-semibold text-[var(--text)] sm:text-2xl">
              {semester.name}
            </h1>
            <p className="num mt-1 text-xs text-[var(--muted)]">
              {formatDateBR(semester.startDate)} até {formatDateBR(semester.endDate)}{" "}
              • {semesterSubjects.length} matéria(s) • Média PR:{" "}
              <span className="font-semibold text-[var(--text)]">
                {formatGrade(semesterPR, 2)}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!isActive && (
              <button
                type="button"
                onClick={() => switchSemester(semester.id)}
                className="rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-xs font-medium text-[var(--text)] hover:border-[var(--accent)]"
              >
                Definir como ativo
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setEditingSubject(null);
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 py-2 text-xs font-medium text-white transition hover:bg-[var(--accent-hover)]"
            >
              <Plus className="h-3.5 w-3.5" />
              Criar matéria
            </button>
          </div>
        </div>
      </div>

      {/* Lista de Matérias do Semestre */}
      {semesterSubjects.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface)] p-10 text-center">
          <BookOpen className="mx-auto h-8 w-8 text-[var(--muted)]" />
          <p className="mt-2 text-sm font-medium text-[var(--text)]">
            Nenhuma matéria cadastrada em {semester.name}
          </p>
          <p className="mt-1 text-xs text-[var(--muted)]">
            Clique em &ldquo;Criar matéria&rdquo; para adicionar suas disciplinas e depois configurar provas, pesos, faltas e trabalhos.
          </p>
          <button
            type="button"
            onClick={() => {
              setEditingSubject(null);
              setModalOpen(true);
            }}
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 py-2 text-xs font-medium text-white"
          >
            <Plus className="h-3.5 w-3.5" />
            Criar primeira matéria
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {semesterSubjects.map((sub) => (
            <div
              key={sub.id}
              className="flex flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 transition hover:border-[var(--border-strong)]"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div
                      className="h-9 w-1.5 shrink-0 rounded-full"
                      style={{ backgroundColor: sub.color }}
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="num rounded bg-[var(--surface-2)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--text-secondary)]">
                          {sub.code}
                        </span>
                        <span className="num text-[11px] text-[var(--muted)]">
                          {sub.totalClasses} aulas
                        </span>
                      </div>
                      <Link
                        href={`/disciplinas/${sub.id}`}
                        className="mt-1 block truncate text-base font-semibold text-[var(--text)] hover:text-[var(--accent)]"
                      >
                        {sub.name}
                      </Link>
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingSubject(sub);
                        setModalOpen(true);
                      }}
                      className="rounded-lg p-1.5 text-[var(--muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
                      title="Editar matéria"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingSubject(sub)}
                      className="rounded-lg p-1.5 text-[var(--muted)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]"
                      title="Excluir matéria"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[var(--muted)]">
                  <span className="inline-flex items-center gap-1">
                    <User className="h-3.5 w-3.5" />
                    {sub.professor || "Professor não informado"}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" />
                    {sub.room || "Sala não informada"}
                  </span>
                </div>

                {sub.schedules.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {sub.schedules.map((sc) => (
                      <span
                        key={sc.id}
                        className="num inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--surface-2)] px-2 py-0.5 text-[11px] text-[var(--text-secondary)]"
                      >
                        <Clock className="h-3 w-3 text-[var(--muted)]" />
                        {WEEKDAY_SHORT[sc.dayOfWeek]} {sc.startTime}–{sc.endTime}
                      </span>
                    ))}
                  </div>
                )}

                <div className="mt-4 grid grid-cols-2 gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/50 p-3">
                  <div>
                    <p className="text-[11px] text-[var(--muted)]">Média atual</p>
                    <div className="mt-1 flex items-center gap-2">
                      <span className="num text-lg font-semibold text-[var(--text)]">
                        {formatGrade(sub.gradeCalc.currentAverage, 2)}
                      </span>
                      <GradeStatusBadge status={sub.gradeCalc.status} />
                    </div>
                  </div>
                  <div>
                    <p className="text-[11px] text-[var(--muted)]">
                      Faltas ({sub.attendanceCalc.totalAbsences}/
                      {sub.attendanceCalc.maxAllowedAbsences})
                    </p>
                    <div className="mt-1 flex items-center gap-2">
                      <span className="num text-lg font-semibold text-[var(--text)]">
                        {formatPercent(sub.attendanceCalc.absencePercentage, 1)}
                      </span>
                      <AttendanceBadge
                        level={sub.attendanceCalc.alertLevel}
                        isExceeded={sub.attendanceCalc.isExceeded}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between gap-2 pt-1">
                <p className="truncate text-[11px] text-[var(--text-secondary)]">
                  {sub.gradeCalc.simulatorMessage}
                </p>
                <Link
                  href={`/disciplinas/${sub.id}`}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[var(--surface-2)] px-3 py-1.5 text-xs font-medium text-[var(--accent)] transition hover:bg-[var(--accent-soft)]"
                >
                  Abrir matéria
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      <SubjectModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        editingSubject={editingSubject}
        defaultSemesterId={semester.id}
      />

      <ConfirmDialog
        open={Boolean(deletingSubject)}
        onClose={() => setDeletingSubject(null)}
        onConfirm={async () => {
          if (deletingSubject) await deleteSubject(deletingSubject.id);
        }}
        title="Excluir matéria"
        description={`Tem certeza que deseja excluir "${deletingSubject?.name}"?`}
        confirmLabel="Excluir"
        danger
      />
    </div>
  );
}
