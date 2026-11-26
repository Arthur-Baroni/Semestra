"use client";

import React, { use, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ExternalLink,
  Link2,
  MapPin,
  Pencil,
  Plus,
  Save,
  Sparkles,
  Trash2,
  User,
} from "lucide-react";
import { useSemestra } from "@/components/providers/semestra-provider";
import { SubjectModal } from "@/components/subjects/subject-modal";
import { TaskModal } from "@/components/tasks/task-modal";
import { ConfirmDialog } from "@/components/ui/modal";
import {
  AttendanceBadge,
  GradeStatusBadge,
  TaskStatusBadge,
  TaskTypeBadge,
} from "@/components/ui/status-badge";
import { calculateSubjectGrades } from "@/lib/domain/grades";
import type { SubjectLink } from "@/lib/types/academic";
import {
  cn,
  formatDateBR,
  formatGrade,
  formatPercent,
  WEEKDAY_SHORT,
} from "@/lib/utils";

export default function DisciplinaDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const {
    data,
    updateGradeScore,
    replaceGrades,
    updateSubject,
    addAbsence,
    removeAbsence,
    updateSubjectNotesAndLinks,
    updateTask,
    deleteSubject,
  } = useSemestra();

  const subject = useMemo(() => {
    if (!data) return null;
    const base = data.subjects.find((s) => s.id === id);
    if (!base) return null;
    const schedules = data.schedules.filter((sc) => sc.subjectId === base.id);
    const grades = data.grades
      .filter((g) => g.subjectId === base.id)
      .sort((a, b) => a.orderIndex - b.orderIndex);
    const absences = data.absences
      .filter((a) => a.subjectId === base.id)
      .sort((a, b) => b.date.localeCompare(a.date));
    const tasks = data.tasks
      .filter((t) => t.subjectId === base.id)
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
    return { base, schedules, grades, absences, tasks };
  }, [data, id]);

  const [scoreOverrides, setScoreOverrides] = useState<Record<string, string>>(
    {}
  );
  const [simScore, setSimScore] = useState<number | null>(null);

  const [absenceDate, setAbsenceDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [absenceReason, setAbsenceReason] = useState("");

  const [notesOverride, setNotesOverride] = useState<string | null>(null);
  const [linksOverride, setLinksOverride] = useState<SubjectLink[] | null>(null);
  const [newLinkLabel, setNewLinkLabel] = useState("");
  const [newLinkUrl, setNewLinkUrl] = useState("");

  const [newGradeName, setNewGradeName] = useState("");
  const [newGradeRole, setNewGradeRole] = useState<"exam" | "work">("exam");
  const [newGradeWeight, setNewGradeWeight] = useState("1");

  const [editModalOpen, setEditModalOpen] = useState(false);
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);

  const gradeCalc = useMemo(() => {
    if (!subject) return null;
    return calculateSubjectGrades(subject.base, subject.grades);
  }, [subject]);

  const simulatedGrades = useMemo(() => {
    if (!subject || !gradeCalc) return [];
    if (simScore === null || !gradeCalc.nextPendingComponent) {
      return subject.grades;
    }
    return subject.grades.map((g) =>
      g.id === gradeCalc.nextPendingComponent!.id ? { ...g, score: simScore } : g
    );
  }, [subject, gradeCalc, simScore]);

  if (!subject || !gradeCalc) {
    return (
      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-8 text-center">
        <p className="text-sm font-medium text-[var(--text)]">
          Disciplina não encontrada
        </p>
        <Link
          href="/disciplinas"
          className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent)] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Voltar para disciplinas
        </Link>
      </div>
    );
  }

  const { base, schedules, grades, absences, tasks } = subject;
  const simulatedCalc = calculateSubjectGrades(base, simulatedGrades);

  const totalClasses = base.totalClasses || 40;
  const maxAllowed = Math.floor(totalClasses * 0.25);
  const totalAbsences = absences.reduce((sum, a) => sum + a.classesMissed, 0);
  const absencePct = Math.round((totalAbsences / totalClasses) * 1000) / 10;
  const attendancePct = Math.max(0, Math.round((100 - absencePct) * 10) / 10);
  const remaining = Math.max(0, maxAllowed - totalAbsences);
  const isExceeded = totalAbsences > maxAllowed;
  const alertLevel =
    isExceeded || absencePct > 20
      ? "danger"
      : absencePct >= 15
      ? "warning"
      : "safe";

  const enrichedForModal = {
    ...base,
    schedules,
    grades,
    absences,
    tasks,
    gradeCalc,
    attendanceCalc: {
      totalAbsences,
      totalClasses,
      maxAllowedAbsences: maxAllowed,
      remainingAbsences: remaining,
      absencePercentage: absencePct,
      attendancePercentage: attendancePct,
      alertLevel: alertLevel as "safe" | "warning" | "danger",
      isExceeded,
    },
  };

  const notesDraft = notesOverride ?? base.notes;
  const linksDraft = linksOverride ?? base.links;

  const handleSaveGrade = async (gradeId: string, fallbackScore: number | null) => {
    const raw = (
      scoreOverrides[gradeId] ?? (fallbackScore !== null ? String(fallbackScore) : "")
    )
      .trim()
      .replace(",", ".");
    const parsed = raw === "" ? null : Math.min(10, Math.max(0, Number(raw)));
    if (parsed !== null && Number.isNaN(parsed)) return;
    await updateGradeScore(gradeId, parsed);
    setScoreOverrides((prev) => {
      const next = { ...prev };
      delete next[gradeId];
      return next;
    });
  };

  const handleAddGradeComponent = async () => {
    const cleanName = newGradeName.trim();
    if (!cleanName) return;
    const regular = grades.filter((g) => g.role !== "p3");
    const p3 = grades.find((g) => g.role === "p3");
    const nextItems = [
      ...regular.map((g) => ({
        name: g.name,
        role: g.role,
        weight: g.weight,
        score: g.score,
        maxScore: g.maxScore,
      })),
      {
        name: cleanName,
        role: newGradeRole,
        weight:
          base.formulaType === "arithmetic" ? 1 : Number(newGradeWeight) || 0,
        score: null,
        maxScore: 10,
      },
    ];
    if (base.hasP3) {
      nextItems.push({
        name: p3?.name ?? "P3 (Substitutiva)",
        role: "p3",
        weight: 0,
        score: p3?.score ?? null,
        maxScore: 10,
      });
    }
    await replaceGrades(base.id, nextItems);
    setNewGradeName("");
  };

  const handleRemoveGradeComponent = async (gradeId: string) => {
    const nextItems = grades
      .filter((g) => g.id !== gradeId)
      .map((g) => ({
        name: g.name,
        role: g.role,
        weight: g.weight,
        score: g.score,
        maxScore: g.maxScore,
      }));
    await replaceGrades(base.id, nextItems);
  };

  const handleToggleP3 = async (enabled: boolean) => {
    const regular = grades
      .filter((g) => g.role !== "p3")
      .map((g) => ({
        name: g.name,
        role: g.role,
        weight: g.weight,
        score: g.score,
        maxScore: g.maxScore,
      }));
    const existingP3 = grades.find((g) => g.role === "p3");
    const nextGrades = enabled
      ? [
          ...regular,
          {
            name: existingP3?.name ?? "P3 (Substitutiva)",
            role: "p3" as const,
            weight: 0,
            score: existingP3?.score ?? null,
            maxScore: 10,
          },
        ]
      : regular;
    await updateSubject(base.id, { hasP3: enabled, grades: nextGrades });
  };

  const handleAddAbsenceBlock = async (qty: number) => {
    await addAbsence({
      subjectId: base.id,
      date: absenceDate,
      classesMissed: qty,
      reason: absenceReason.trim() || undefined,
    });
    setAbsenceReason("");
  };

  const handleAddLink = () => {
    const label = newLinkLabel.trim();
    const url = newLinkUrl.trim();
    if (!label || !url) return;
    const normalizedUrl =
      url.startsWith("http://") || url.startsWith("https://")
        ? url
        : `https://${url}`;
    setLinksOverride([
      ...linksDraft,
      { id: `lnk-${Date.now()}`, label, url: normalizedUrl },
    ]);
    setNewLinkLabel("");
    setNewLinkUrl("");
  };

  return (
    <div className="space-y-6">
      {/* Top breadcrumb & header */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--muted)]">
          <Link
            href="/semestres"
            className="inline-flex items-center gap-1 transition hover:text-[var(--text)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Semestres
          </Link>
          <span>/</span>
          <Link
            href={`/semestres/${base.semesterId}`}
            className="transition hover:text-[var(--text)]"
          >
            {data?.semesters.find((s) => s.id === base.semesterId)?.name ??
              "Semestre"}
          </Link>
          <span>/</span>
          <Link
            href="/disciplinas"
            className="transition hover:text-[var(--text)]"
          >
            Disciplinas
          </Link>
        </div>

        <div className="flex flex-col gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div
              className="mt-1 h-11 w-1.5 shrink-0 rounded-full"
              style={{ backgroundColor: base.color }}
            />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="num rounded bg-[var(--surface-2)] px-2 py-0.5 text-xs font-semibold text-[var(--text-secondary)]">
                  {base.code}
                </span>
                <GradeStatusBadge status={gradeCalc.status} />
                <AttendanceBadge level={alertLevel} isExceeded={isExceeded} />
              </div>
              <h1 className="mt-1.5 text-xl font-semibold text-[var(--text)]">
                {base.name}
              </h1>
              <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[var(--muted)]">
                <span className="inline-flex items-center gap-1">
                  <User className="h-3.5 w-3.5" />
                  {base.professor || "Professor não definido"}
                </span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" />
                  {base.room || "Sala não definida"}
                </span>
                {schedules.map((sc) => (
                  <span key={sc.id} className="num inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" />
                    {WEEKDAY_SHORT[sc.dayOfWeek]} {sc.startTime}–{sc.endTime}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setEditModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-xs font-medium text-[var(--text)] hover:bg-[var(--surface-3)]"
            >
              <Pencil className="h-3.5 w-3.5" />
              Editar
            </button>
            <button
              type="button"
              onClick={() => setDeleteConfirmOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--danger)]/30 bg-[var(--danger-soft)] px-3 py-2 text-xs font-medium text-[var(--danger)]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Excluir
            </button>
          </div>
        </div>
      </div>

      {/* Main 2-column grid */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Notas + Simulador */}
        <section className="space-y-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 lg:col-span-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-[var(--text)]">
                Avaliações, Pesos & Simulador
              </h2>
              <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[var(--muted)]">
                <span>
                  {base.formulaType === "weighted"
                    ? "Média por peso"
                    : "Média aritmética"}
                </span>
                <label className="inline-flex cursor-pointer items-center gap-1.5 text-[var(--text-secondary)]">
                  <input
                    type="checkbox"
                    checked={base.hasP3}
                    onChange={(e) => handleToggleP3(e.target.checked)}
                    className="accent-[var(--accent)]"
                  />
                  Substitutiva (P3)
                </label>
              </div>
            </div>

            <div className="text-right">
              <span className="text-[11px] text-[var(--muted)]">Média atual</span>
              <p className="num text-2xl font-semibold text-[var(--text)]">
                {formatGrade(gradeCalc.currentAverage, 2)}
              </p>
            </div>
          </div>

          {gradeCalc.p3Applied && (
            <div className="rounded-lg border border-[var(--accent)]/30 bg-[var(--accent-soft)] px-3 py-2 text-xs text-[var(--text)]">
              P3 substitutiva aplicada no lugar de{" "}
              <strong>{gradeCalc.p3ReplacedName}</strong>.
            </div>
          )}

          {/* Lista de componentes */}
          <div className="space-y-2.5">
            {grades.map((g) => (
              <div
                key={g.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/50 px-3.5 py-2.5"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-[var(--text)]">
                      {g.name}
                    </span>
                    {g.role === "p3" ? (
                      <span className="rounded bg-[var(--accent-soft)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--accent)]">
                        Substitutiva
                      </span>
                    ) : base.formulaType === "weighted" ? (
                      <span className="num text-[11px] text-[var(--muted)]">
                        Peso {g.weight}
                      </span>
                    ) : null}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="0"
                    max={g.maxScore}
                    step="0.1"
                    placeholder="—"
                    value={
                      scoreOverrides[g.id] ??
                      (g.score !== null ? String(g.score) : "")
                    }
                    onChange={(e) =>
                      setScoreOverrides((prev) => ({
                        ...prev,
                        [g.id]: e.target.value,
                      }))
                    }
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleSaveGrade(g.id, g.score);
                    }}
                    className="num w-20 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-right text-sm font-medium outline-none focus:border-[var(--accent)]"
                  />
                  <button
                    type="button"
                    onClick={() => handleSaveGrade(g.id, g.score)}
                    className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
                  >
                    Salvar
                  </button>
                  {g.role !== "p3" && (
                    <button
                      type="button"
                      onClick={() => handleRemoveGradeComponent(g.id)}
                      className="rounded-lg p-1.5 text-[var(--muted)] transition hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]"
                      title="Remover avaliação"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Adicionar nova avaliação direto na disciplina */}
          <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-2)]/35 p-3">
            <p className="mb-2 text-xs font-medium text-[var(--text-secondary)]">
              Adicionar prova ou trabalho
            </p>
            <div className="grid grid-cols-12 gap-2">
              <input
                value={newGradeName}
                onChange={(e) => setNewGradeName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddGradeComponent();
                  }
                }}
                placeholder="Ex.: Prova 1, Trabalho API..."
                className="col-span-12 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs outline-none focus:border-[var(--accent)] sm:col-span-5"
              />
              <select
                value={newGradeRole}
                onChange={(e) =>
                  setNewGradeRole(e.target.value as "exam" | "work")
                }
                className="col-span-5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 py-1.5 text-xs outline-none sm:col-span-3"
              >
                <option value="exam">Prova</option>
                <option value="work">Trabalho</option>
              </select>
              {base.formulaType === "weighted" ? (
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={newGradeWeight}
                  onChange={(e) => setNewGradeWeight(e.target.value)}
                  placeholder="Peso"
                  title="Peso da avaliação"
                  className="num col-span-4 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 py-1.5 text-xs outline-none sm:col-span-2"
                />
              ) : (
                <span className="col-span-4 flex items-center justify-center text-[11px] text-[var(--muted)] sm:col-span-2">
                  Igual
                </span>
              )}
              <button
                type="button"
                onClick={handleAddGradeComponent}
                className="col-span-3 inline-flex items-center justify-center gap-1 rounded-lg bg-[var(--accent)] px-2.5 py-1.5 text-xs font-medium text-white hover:bg-[var(--accent-hover)] sm:col-span-2"
              >
                <Plus className="h-3.5 w-3.5" /> Add
              </button>
            </div>
          </div>

          {/* Simulador automático + slider */}
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-4">
            <div className="flex items-start gap-2">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
              <div className="flex-1">
                <p className="text-xs font-semibold text-[var(--text)]">
                  Simulador para fechar com 6,0
                </p>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  {gradeCalc.simulatorMessage}
                </p>
              </div>
            </div>

            {gradeCalc.nextPendingComponent && (
              <div className="mt-3 border-t border-[var(--border)] pt-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[var(--muted)]">
                    Simular nota em{" "}
                    <strong className="text-[var(--text)]">
                      {gradeCalc.nextPendingComponent.name}
                    </strong>
                    :
                  </span>
                  <span className="num font-semibold text-[var(--accent)]">
                    {simScore !== null ? formatGrade(simScore, 1) : "Arraste"}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={10}
                  step={0.5}
                  value={simScore ?? 6}
                  onChange={(e) => setSimScore(Number(e.target.value))}
                  className="mt-2 w-full accent-[var(--accent)]"
                />
                {simScore !== null && (
                  <div className="mt-2 flex items-center justify-between text-xs">
                    <span className="text-[var(--muted)]">Média simulada:</span>
                    <span
                      className={cn(
                        "num font-semibold",
                        (simulatedCalc.currentAverage ?? 0) >= 6
                          ? "text-[var(--ok)]"
                          : "text-[var(--danger)]"
                      )}
                    >
                      {formatGrade(simulatedCalc.currentAverage, 2)}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Controle de Faltas (Regra dos 75%) */}
        <section className="space-y-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 lg:col-span-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-[var(--text)]">
                Controle de Frequência (Regra dos 75%)
              </h2>
              <p className="mt-0.5 text-xs text-[var(--muted)]">
                Carga de <span className="num">{totalClasses}</span> aulas • Máximo de{" "}
                <span className="num">{maxAllowed}</span> faltas (25%)
              </p>
            </div>
            <div className="text-right">
              <span className="text-[11px] text-[var(--muted)]">Presença</span>
              <p className="num text-2xl font-semibold text-[var(--text)]">
                {formatPercent(attendancePct, 1)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/60 p-3">
              <p className="text-[11px] text-[var(--muted)]">Faltas acumuladas</p>
              <p className="num mt-1 text-lg font-semibold text-[var(--text)]">
                {totalAbsences}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/60 p-3">
              <p className="text-[11px] text-[var(--muted)]">Percentual atual</p>
              <p className="num mt-1 text-lg font-semibold text-[var(--text)]">
                {formatPercent(absencePct, 1)}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/60 p-3">
              <p className="text-[11px] text-[var(--muted)]">Ainda pode faltar</p>
              <p
                className={cn(
                  "num mt-1 text-lg font-semibold",
                  remaining === 0 ? "text-[var(--danger)]" : "text-[var(--ok)]"
                )}
              >
                {remaining} aulas
              </p>
            </div>
          </div>

          {/* Barra progressiva 0% -> 25% */}
          <div>
            <div className="mb-1 flex justify-between text-[11px] text-[var(--muted)]">
              <span>0%</span>
              <span>15% Atenção</span>
              <span>20% Alerta</span>
              <span>25% Limite</span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-[var(--surface-2)]">
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: `${Math.min(100, (absencePct / 25) * 100)}%`,
                  backgroundColor:
                    alertLevel === "danger"
                      ? "var(--danger)"
                      : alertLevel === "warning"
                      ? "var(--warn)"
                      : "var(--ok)",
                }}
              />
            </div>
          </div>

          {/* Lançamento rápido em blocos */}
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/60 p-3.5">
            <p className="mb-2.5 text-xs font-semibold text-[var(--text)]">
              Lançar falta rápida
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <input
                type="date"
                value={absenceDate}
                onChange={(e) => setAbsenceDate(e.target.value)}
                className="num rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs outline-none"
              />
              <input
                value={absenceReason}
                onChange={(e) => setAbsenceReason(e.target.value)}
                placeholder="Motivo (opcional)"
                className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs outline-none"
              />
            </div>
            <div className="mt-2.5 grid grid-cols-3 gap-2">
              {[1, 2, 4].map((qty) => (
                <button
                  key={qty}
                  type="button"
                  onClick={() => handleAddAbsenceBlock(qty)}
                  className="num rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] py-2 text-xs font-semibold text-[var(--text)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
                >
                  +{qty} {qty === 1 ? "aula" : "aulas"}
                </button>
              ))}
            </div>
          </div>

          {/* Histórico de faltas */}
          <div>
            <p className="mb-2 text-xs font-semibold text-[var(--text-secondary)]">
              Histórico de faltas ({absences.length})
            </p>
            {absences.length === 0 ? (
              <p className="rounded-lg border border-dashed border-[var(--border)] p-4 text-center text-xs text-[var(--muted)]">
                Nenhuma falta registrada até agora.
              </p>
            ) : (
              <ul className="max-h-52 divide-y divide-[var(--border)] overflow-y-auto rounded-xl border border-[var(--border)]">
                {absences.map((ab) => (
                  <li
                    key={ab.id}
                    className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <span className="num font-semibold text-[var(--text)]">
                        {formatDateBR(ab.date)}
                      </span>
                      <span className="num ml-2 rounded bg-[var(--danger-soft)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--danger)]">
                        -{ab.classesMissed} aula(s)
                      </span>
                      {ab.reason && (
                        <p className="mt-0.5 truncate text-[11px] text-[var(--muted)]">
                          {ab.reason}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => removeAbsence(ab.id)}
                      className="rounded p-1 text-[var(--muted)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]"
                      title="Remover falta"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        {/* Trabalhos da matéria */}
        <section className="space-y-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 lg:col-span-6">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[var(--text)]">
              Trabalhos e Provas ({tasks.length})
            </h2>
            <button
              type="button"
              onClick={() => setTaskModalOpen(true)}
              className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent)] px-2.5 py-1.5 text-xs font-medium text-white hover:bg-[var(--accent-hover)]"
            >
              <Plus className="h-3.5 w-3.5" />
              Adicionar
            </button>
          </div>

          {tasks.length === 0 ? (
            <p className="rounded-xl border border-dashed border-[var(--border)] p-6 text-center text-xs text-[var(--muted)]">
              Nenhuma tarefa cadastrada para esta disciplina.
            </p>
          ) : (
            <ul className="divide-y divide-[var(--border)] rounded-xl border border-[var(--border)]">
              {tasks.map((t) => (
                <li
                  key={t.id}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() =>
                        updateTask(t.id, {
                          status: t.status === "done" ? "todo" : "done",
                        })
                      }
                      className={cn(
                        "flex h-4 w-4 shrink-0 items-center justify-center rounded border transition",
                        t.status === "done"
                          ? "border-[var(--ok)] bg-[var(--ok)] text-white"
                          : "border-[var(--border-strong)] text-transparent hover:border-[var(--ok)]"
                      )}
                    >
                      <CheckCircle2 className="h-3 w-3" />
                    </button>
                    <div className="min-w-0">
                      <p
                        className={cn(
                          "truncate text-xs font-medium",
                          t.status === "done"
                            ? "line-through text-[var(--muted)]"
                            : "text-[var(--text)]"
                        )}
                      >
                        {t.title}
                      </p>
                      <div className="mt-1 flex items-center gap-2">
                        <TaskTypeBadge type={t.type} />
                        <span className="num text-[11px] text-[var(--muted)]">
                          {formatDateBR(t.dueDate)}
                        </span>
                      </div>
                    </div>
                  </div>
                  <TaskStatusBadge status={t.status} />
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Anotações e Links úteis */}
        <section className="space-y-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 lg:col-span-6">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[var(--text)]">
              Anotações & Links Úteis
            </h2>
            <button
              type="button"
              onClick={async () => {
                await updateSubjectNotesAndLinks(base.id, notesDraft, linksDraft);
                setNotesOverride(null);
                setLinksOverride(null);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1.5 text-xs font-medium text-[var(--text)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              <Save className="h-3.5 w-3.5" />
              Salvar tudo
            </button>
          </div>

          <textarea
            rows={4}
            value={notesDraft}
            onChange={(e) => setNotesOverride(e.target.value)}
            placeholder="Critérios do professor, tópicos de prova, grupos de projeto..."
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-3 text-xs leading-relaxed text-[var(--text)] outline-none focus:border-[var(--accent)]"
          />

          <div className="space-y-2">
            <p className="text-xs font-medium text-[var(--text-secondary)]">
              Links rápidos (Teams, Drive, GitHub)
            </p>
            <div className="space-y-1.5">
              {linksDraft.map((lnk) => (
                <div
                  key={lnk.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface-2)]/60 px-3 py-1.5 text-xs"
                >
                  <a
                    href={lnk.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-w-0 items-center gap-1.5 font-medium text-[var(--accent)] hover:underline"
                  >
                    <Link2 className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{lnk.label}</span>
                    <ExternalLink className="h-3 w-3 shrink-0" />
                  </a>
                  <button
                    type="button"
                    onClick={() =>
                      setLinksOverride(linksDraft.filter((x) => x.id !== lnk.id))
                    }
                    className="text-[var(--muted)] hover:text-[var(--danger)]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
              <input
                value={newLinkLabel}
                onChange={(e) => setNewLinkLabel(e.target.value)}
                placeholder="Nome (ex.: Drive)"
                className="rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1.5 text-xs outline-none sm:col-span-4"
              />
              <input
                value={newLinkUrl}
                onChange={(e) => setNewLinkUrl(e.target.value)}
                placeholder="https://..."
                className="rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1.5 text-xs outline-none sm:col-span-6"
              />
              <button
                type="button"
                onClick={handleAddLink}
                className="rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1.5 text-xs font-medium text-[var(--text)] hover:bg-[var(--surface-3)] sm:col-span-2"
              >
                + Link
              </button>
            </div>
          </div>
        </section>
      </div>

      <SubjectModal
        open={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        editingSubject={enrichedForModal}
      />

      <TaskModal
        open={taskModalOpen}
        onClose={() => setTaskModalOpen(false)}
        defaultSubjectId={base.id}
      />

      <ConfirmDialog
        open={deleteConfirmOpen}
        onClose={() => setDeleteConfirmOpen(false)}
        onConfirm={async () => {
          await deleteSubject(base.id);
          router.push("/disciplinas");
        }}
        title="Excluir disciplina"
        description={`Tem certeza que deseja excluir "${base.name}"?`}
        confirmLabel="Excluir"
        danger
      />
    </div>
  );
}
