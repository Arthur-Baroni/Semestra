"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Clock,
  MapPin,
  Pencil,
  Plus,
  Search,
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
import {
  cn,
  formatGrade,
  formatPercent,
  WEEKDAY_SHORT,
} from "@/lib/utils";

export default function DisciplinasPage() {
  const { activeSemester, activeSubjects, deleteSubject } = useSemestra();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "alert" | "approved">("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState<EnrichedSubject | null>(
    null
  );
  const [deletingSubject, setDeletingSubject] =
    useState<EnrichedSubject | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activeSubjects.filter((sub) => {
      const matchesQuery =
        !q ||
        sub.name.toLowerCase().includes(q) ||
        sub.code.toLowerCase().includes(q) ||
        sub.professor.toLowerCase().includes(q);
      if (!matchesQuery) return false;
      if (filter === "alert") {
        return (
          sub.gradeCalc.status === "at_risk" ||
          sub.gradeCalc.status === "critical" ||
          sub.attendanceCalc.alertLevel !== "safe"
        );
      }
      if (filter === "approved") {
        return (
          sub.gradeCalc.status === "approved" &&
          sub.attendanceCalc.alertLevel === "safe"
        );
      }
      return true;
    });
  }, [activeSubjects, search, filter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[var(--text)] sm:text-2xl">
            Disciplinas {activeSemester ? `• ${activeSemester.code}` : ""}
          </h1>
          <p className="mt-0.5 text-xs text-[var(--muted)] sm:text-sm">
            Gerencie suas matérias, fórmulas de nota, simulador de média e frequência.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingSubject(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 py-2 text-xs font-medium text-white transition hover:bg-[var(--accent-hover)]"
        >
          <Plus className="h-3.5 w-3.5" />
          Nova disciplina
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--muted)]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por matéria, sigla ou prof..."
            className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] py-2 pl-9 pr-3 text-xs text-[var(--text)] outline-none focus:border-[var(--accent)]"
          />
        </div>

        <div className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--surface)] p-1">
          {[
            { key: "all", label: "Todas" },
            { key: "alert", label: "Em alerta" },
            { key: "approved", label: "Regulares" },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key as typeof filter)}
              className={cn(
                "rounded-md px-3 py-1 text-xs font-medium transition",
                filter === tab.key
                  ? "bg-[var(--surface-2)] text-[var(--text)]"
                  : "text-[var(--muted)] hover:text-[var(--text)]"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface)] p-10 text-center">
          <BookOpen className="mx-auto h-8 w-8 text-[var(--muted)]" />
          <p className="mt-2 text-sm font-medium text-[var(--text)]">
            Nenhuma disciplina encontrada
          </p>
          <p className="mt-1 text-xs text-[var(--muted)]">
            {activeSubjects.length === 0
              ? "Comece adicionando sua primeira matéria deste semestre."
              : "Tente ajustar o termo de busca ou o filtro selecionado."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filtered.map((sub) => (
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
                      className="rounded-lg p-1.5 text-[var(--muted)] transition hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
                      title="Editar disciplina"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingSubject(sub)}
                      className="rounded-lg p-1.5 text-[var(--muted)] transition hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]"
                      title="Excluir disciplina"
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
                  Detalhes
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
      />

      <ConfirmDialog
        open={Boolean(deletingSubject)}
        onClose={() => setDeletingSubject(null)}
        onConfirm={async () => {
          if (deletingSubject) {
            await deleteSubject(deletingSubject.id);
          }
        }}
        title="Excluir disciplina"
        description={`Tem certeza que deseja excluir "${deletingSubject?.name}"? Todas as notas, faltas e tarefas vinculadas serão removidas.`}
        confirmLabel="Excluir"
        danger
      />
    </div>
  );
}
