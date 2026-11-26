"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Plus,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { useSemestra } from "@/components/providers/semestra-provider";
import {
  AttendanceBadge,
  GradeStatusBadge,
  TaskPriorityBadge,
  TaskTypeBadge,
} from "@/components/ui/status-badge";
import { SubjectModal } from "@/components/subjects/subject-modal";
import { TaskModal } from "@/components/tasks/task-modal";
import {
  cn,
  daysUntil,
  formatGrade,
  formatPercent,
  formatRelativeDue,
} from "@/lib/utils";

export function DashboardView() {
  const {
    activeSemester,
    activeSubjects,
    activeTasks,
    semesterPR,
    addAbsence,
    updateTask,
  } = useSemestra();

  const [subjectModalOpen, setSubjectModalOpen] = useState(false);
  const [taskModalOpen, setTaskModalOpen] = useState(false);

  const upcoming7Days = useMemo(() => {
    return activeTasks.filter((t) => {
      if (t.status === "done") return false;
      const d = daysUntil(t.dueDate);
      return d <= 7;
    });
  }, [activeTasks]);

  const urgentTasks = useMemo(() => {
    return activeTasks
      .filter((t) => t.status !== "done")
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
      .slice(0, 6);
  }, [activeTasks]);

  const alertSubjects = useMemo(() => {
    return activeSubjects.filter(
      (s) =>
        s.gradeCalc.status === "at_risk" ||
        s.gradeCalc.status === "critical" ||
        s.attendanceCalc.alertLevel !== "safe"
    );
  }, [activeSubjects]);

  const subjectById = useMemo(() => {
    return new Map(activeSubjects.map((s) => [s.id, s]));
  }, [activeSubjects]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[var(--text)] sm:text-2xl">
            Visão Geral {activeSemester ? `• ${activeSemester.code}` : ""}
          </h1>
          <p className="mt-0.5 text-xs text-[var(--muted)] sm:text-sm">
            {activeSemester?.name ?? "Sem semestre ativo"} — acompanhe médias,
            frequência (75%) e entregas urgentes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setTaskModalOpen(true)}
            disabled={activeSubjects.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-medium text-[var(--text)] transition hover:bg-[var(--surface-2)] disabled:opacity-40"
          >
            <Plus className="h-3.5 w-3.5" />
            Nova tarefa
          </button>
          <button
            type="button"
            onClick={() => setSubjectModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 py-2 text-xs font-medium text-white transition hover:bg-[var(--accent-hover)]"
          >
            <Plus className="h-3.5 w-3.5" />
            Nova disciplina
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <div className="flex items-center justify-between text-xs text-[var(--muted)]">
            <span>Média Geral (PR)</span>
            <TrendingUp className="h-4 w-4 text-[var(--accent)]" />
          </div>
          <p className="num mt-2 text-2xl font-semibold text-[var(--text)]">
            {formatGrade(semesterPR, 2)}
          </p>
          <p className="mt-1 text-[11px] text-[var(--muted)]">
            Meta FATEC: <span className="num text-[var(--text-secondary)]">6,0</span>
          </p>
        </div>

        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <div className="flex items-center justify-between text-xs text-[var(--muted)]">
            <span>Disciplinas</span>
            <BookOpen className="h-4 w-4 text-[var(--text-secondary)]" />
          </div>
          <p className="num mt-2 text-2xl font-semibold text-[var(--text)]">
            {activeSubjects.length}
          </p>
          <p className="mt-1 text-[11px] text-[var(--muted)]">
            {activeSubjects.reduce((acc, s) => acc + s.totalClasses, 0)} aulas totais
          </p>
        </div>

        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <div className="flex items-center justify-between text-xs text-[var(--muted)]">
            <span>Próximos 7 dias</span>
            <CalendarClock className="h-4 w-4 text-[var(--warn)]" />
          </div>
          <p className="num mt-2 text-2xl font-semibold text-[var(--text)]">
            {upcoming7Days.length}
          </p>
          <p className="mt-1 text-[11px] text-[var(--muted)]">
            Entregas e provas pendentes
          </p>
        </div>

        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <div className="flex items-center justify-between text-xs text-[var(--muted)]">
            <span>Em alerta</span>
            <AlertTriangle
              className={cn(
                "h-4 w-4",
                alertSubjects.length > 0
                  ? "text-[var(--danger)]"
                  : "text-[var(--ok)]"
              )}
            />
          </div>
          <p className="num mt-2 text-2xl font-semibold text-[var(--text)]">
            {alertSubjects.length}
          </p>
          <p className="mt-1 text-[11px] text-[var(--muted)]">
            Nota &lt; 6,0 ou faltas ≥ 15%
          </p>
        </div>
      </div>

      {/* Main Grid: Urgent Tasks + Subject Performance */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Desempenho por Matéria */}
        <section className="space-y-3 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[var(--text)]">
              Desempenho por disciplina
            </h2>
            <Link
              href="/disciplinas"
              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)] hover:underline"
            >
              Gerenciar todas
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {activeSubjects.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface)] p-8 text-center">
              <p className="text-sm font-medium text-[var(--text)]">
                Nenhuma disciplina cadastrada neste semestre
              </p>
              <p className="mt-1 text-xs text-[var(--muted)]">
                Cadastre suas matérias para acompanhar médias, simulador P3 e faltas.
              </p>
              <button
                type="button"
                onClick={() => setSubjectModalOpen(true)}
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 py-2 text-xs font-medium text-white"
              >
                <Plus className="h-3.5 w-3.5" />
                Cadastrar primeira matéria
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {activeSubjects.map((sub) => {
                const avg = sub.gradeCalc.currentAverage;
                const avgPct = avg !== null ? Math.min(100, (avg / 10) * 100) : 0;
                const attPct = sub.attendanceCalc.attendancePercentage;

                return (
                  <div
                    key={sub.id}
                    className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 transition hover:border-[var(--border-strong)]"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <Link
                        href={`/disciplinas/${sub.id}`}
                        className="group flex min-w-0 items-center gap-2.5"
                      >
                        <span
                          className="h-3 w-3 shrink-0 rounded-full"
                          style={{ backgroundColor: sub.color }}
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="num text-xs font-semibold text-[var(--muted)]">
                              {sub.code}
                            </span>
                            <span className="truncate text-sm font-semibold text-[var(--text)] group-hover:text-[var(--accent)]">
                              {sub.name}
                            </span>
                          </div>
                          <p className="truncate text-[11px] text-[var(--muted)]">
                            {sub.professor || "Sem professor"} • {sub.room || "Sala não def."}
                          </p>
                        </div>
                      </Link>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <GradeStatusBadge status={sub.gradeCalc.status} />
                        <AttendanceBadge
                          level={sub.attendanceCalc.alertLevel}
                          isExceeded={sub.attendanceCalc.isExceeded}
                        />
                      </div>
                    </div>

                    {/* Progress bars: Nota + Presença */}
                    <div className="mt-3.5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <div className="mb-1 flex items-center justify-between text-[11px]">
                          <span className="text-[var(--muted)]">Média atual</span>
                          <span className="num font-semibold text-[var(--text)]">
                            {formatGrade(avg, 2)} / 10,0
                          </span>
                        </div>
                        <div className="relative h-2 overflow-hidden rounded-full bg-[var(--surface-2)]">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{
                              width: `${avgPct}%`,
                              backgroundColor:
                                sub.gradeCalc.status === "critical"
                                  ? "var(--danger)"
                                  : sub.gradeCalc.status === "at_risk"
                                  ? "var(--warn)"
                                  : "var(--ok)",
                            }}
                          />
                          {/* Marker 6.0 */}
                          <div
                            className="absolute top-0 h-full w-0.5 bg-[var(--text)]/50"
                            style={{ left: "60%" }}
                            title="Média 6,0"
                          />
                        </div>
                      </div>

                      <div>
                        <div className="mb-1 flex items-center justify-between text-[11px]">
                          <span className="text-[var(--muted)]">
                            Presença ({sub.attendanceCalc.totalAbsences}/
                            {sub.attendanceCalc.maxAllowedAbsences} faltas)
                          </span>
                          <span className="num font-semibold text-[var(--text)]">
                            {formatPercent(attPct, 1)}
                          </span>
                        </div>
                        <div className="relative h-2 overflow-hidden rounded-full bg-[var(--surface-2)]">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{
                              width: `${attPct}%`,
                              backgroundColor:
                                sub.attendanceCalc.alertLevel === "danger"
                                  ? "var(--danger)"
                                  : sub.attendanceCalc.alertLevel === "warning"
                                  ? "var(--warn)"
                                  : "var(--ok)",
                            }}
                          />
                          <div
                            className="absolute top-0 h-full w-0.5 bg-[var(--text)]/50"
                            style={{ left: "75%" }}
                            title="Mínimo 75%"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Simulator & Quick Absence Actions */}
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-2.5">
                      <p className="flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)]">
                        <Sparkles className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                        <span>{sub.gradeCalc.simulatorMessage}</span>
                      </p>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            addAbsence({
                              subjectId: sub.id,
                              date: new Date().toISOString().slice(0, 10),
                              classesMissed: 2,
                              reason: "Registro rápido",
                            })
                          }
                          className="num rounded-md border border-[var(--border)] bg-[var(--surface-2)] px-2 py-1 text-[11px] font-medium text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text)]"
                          title="Registrar +2 faltas hoje"
                        >
                          +2 faltas
                        </button>
                        <Link
                          href={`/disciplinas/${sub.id}`}
                          className="rounded-md bg-[var(--surface-2)] px-2 py-1 text-[11px] font-medium text-[var(--accent)] transition hover:bg-[var(--accent-soft)]"
                        >
                          Abrir
                        </Link>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Próximas Provas e Trabalhos */}
        <section className="space-y-3 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[var(--text)]">
              Próximas provas e trabalhos
            </h2>
            <Link
              href="/trabalhos"
              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)] hover:underline"
            >
              Ver Kanban
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)]">
            {urgentTasks.length === 0 ? (
              <div className="p-8 text-center">
                <CheckCircle2 className="mx-auto h-7 w-7 text-[var(--ok)]" />
                <p className="mt-2 text-sm font-medium text-[var(--text)]">
                  Tudo entregue!
                </p>
                <p className="mt-0.5 text-xs text-[var(--muted)]">
                  Nenhuma entrega pendente no momento.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-[var(--border)]">
                {urgentTasks.map((task) => {
                  const sub = subjectById.get(task.subjectId);
                  const diff = daysUntil(task.dueDate);
                  const isUrgent = diff <= 3;

                  return (
                    <li
                      key={task.id}
                      className="flex items-start gap-3 p-3.5 transition hover:bg-[var(--surface-2)]/50"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          updateTask(task.id, { status: "done" })
                        }
                        title="Marcar como entregue"
                        className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border border-[var(--border-strong)] text-transparent transition hover:border-[var(--ok)] hover:text-[var(--ok)]"
                      >
                        <CheckCircle2 className="h-3 w-3" />
                      </button>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <TaskTypeBadge type={task.type} />
                          {sub && (
                            <span
                              className="num inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-semibold"
                              style={{
                                backgroundColor: `${sub.color}20`,
                                color: sub.color,
                              }}
                            >
                              {sub.code}
                            </span>
                          )}
                          <TaskPriorityBadge priority={task.priority} />
                        </div>

                        <p className="mt-1 truncate text-sm font-medium text-[var(--text)]">
                          {task.title}
                        </p>

                        <div className="mt-1 flex items-center justify-between text-[11px]">
                          <span
                            className={cn(
                              "num font-medium",
                              isUrgent
                                ? "text-[var(--danger)]"
                                : "text-[var(--muted)]"
                            )}
                          >
                            {formatRelativeDue(task.dueDate)}
                          </span>
                          {task.weight > 0 && (
                            <span className="num text-[var(--muted)]">
                              Peso {task.weight}
                            </span>
                          )}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>
      </div>

      <SubjectModal
        open={subjectModalOpen}
        onClose={() => setSubjectModalOpen(false)}
      />
      <TaskModal
        open={taskModalOpen}
        onClose={() => setTaskModalOpen(false)}
      />
    </div>
  );
}
