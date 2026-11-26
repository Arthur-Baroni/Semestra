"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Layers,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useSemestra } from "@/components/providers/semestra-provider";
import { ConfirmDialog, Modal } from "@/components/ui/modal";
import { calculateSubjectAttendance } from "@/lib/domain/attendance";
import {
  calculateSemesterPR,
  calculateSubjectGrades,
} from "@/lib/domain/grades";
import type { Semester } from "@/lib/types/academic";
import { cn, formatDateBR, formatGrade } from "@/lib/utils";

export default function SemestresPage() {
  const {
    data,
    activeSemester,
    switchSemester,
    createSemester,
    updateSemester,
    deleteSemester,
  } = useSemestra();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingSemester, setEditingSemester] = useState<Semester | null>(null);
  const [deletingSemester, setDeletingSemester] = useState<Semester | null>(
    null
  );
  const [generatingSix, setGeneratingSix] = useState(false);

  const semesterSummaries = useMemo(() => {
    if (!data) return [];
    return [...data.semesters]
      .sort((a, b) => a.code.localeCompare(b.code))
      .map((sem) => {
        const subjects = data.subjects.filter((s) => s.semesterId === sem.id);
        const tasks = data.tasks.filter((t) => t.semesterId === sem.id);
        const pendingTasks = tasks.filter((t) => t.status !== "done").length;

        const subjectGrades = subjects.map((sub) => {
          const grades = data.grades.filter((g) => g.subjectId === sub.id);
          return { subject: sub, result: calculateSubjectGrades(sub, grades) };
        });
        const pr = calculateSemesterPR(subjectGrades);

        const alertCount = subjects.filter((sub, idx) => {
          const gStatus = subjectGrades[idx].result.status;
          const abs = data.absences.filter((a) => a.subjectId === sub.id);
          const att = calculateSubjectAttendance(sub, abs);
          return (
            gStatus === "at_risk" ||
            gStatus === "critical" ||
            att.alertLevel !== "safe"
          );
        }).length;

        return {
          sem,
          subjectCount: subjects.length,
          pendingTasks,
          totalTasks: tasks.length,
          pr,
          alertCount,
        };
      });
  }, [data]);

  const handleGenerateSixSemesters = async () => {
    if (!data) return;
    setGeneratingSix(true);
    try {
      const existingNames = new Set(
        data.semesters.map((s) => s.name.toLowerCase())
      );
      const baseYear = new Date().getFullYear();

      for (let i = 1; i <= 6; i++) {
        const semName = `${i}º Semestre`;
        if (existingNames.has(semName.toLowerCase())) continue;

        const yearOffset = Math.floor((i - 1) / 2);
        const half = i % 2 === 1 ? 1 : 2;
        const year = baseYear + yearOffset;
        const code = `${year}.${half}`;
        const startDate = half === 1 ? `${year}-02-05` : `${year}-08-03`;
        const endDate = half === 1 ? `${year}-06-30` : `${year}-12-18`;

        await createSemester({
          code,
          name: semName,
          startDate,
          endDate,
          isActive: data.semesters.length === 0 && i === 1,
        });
      }
    } finally {
      setGeneratingSix(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[var(--text)] sm:text-2xl">
            Semestres da Graduação
          </h1>
          <p className="mt-0.5 text-xs text-[var(--muted)] sm:text-sm">
            Organize seus 6 semestres na FATEC. Clique em um semestre para criar e gerenciar as matérias dele.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={generatingSix}
            onClick={handleGenerateSixSemesters}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-medium text-[var(--text)] transition hover:bg-[var(--surface-2)] disabled:opacity-50"
          >
            <Sparkles className="h-3.5 w-3.5 text-[var(--accent)]" />
            {generatingSix ? "Criando..." : "Gerar 1º ao 6º Semestre"}
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingSemester(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 py-2 text-xs font-medium text-white transition hover:bg-[var(--accent-hover)]"
          >
            <Plus className="h-3.5 w-3.5" />
            Novo semestre
          </button>
        </div>
      </div>

      {semesterSummaries.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface)] p-10 text-center">
          <Layers className="mx-auto h-8 w-8 text-[var(--muted)]" />
          <p className="mt-2 text-sm font-medium text-[var(--text)]">
            Nenhum semestre cadastrado
          </p>
          <p className="mt-1 text-xs text-[var(--muted)]">
            Crie seu primeiro semestre ou gere automaticamente os 6 semestres da graduação.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {semesterSummaries.map(
            ({ sem, subjectCount, pendingTasks, totalTasks, pr, alertCount }) => {
              const isActive = sem.id === activeSemester?.id;
              return (
                <div
                  key={sem.id}
                  className={cn(
                    "flex flex-col justify-between rounded-xl border bg-[var(--surface)] p-4 transition hover:border-[var(--border-strong)]",
                    isActive
                      ? "border-[var(--accent)]/60 ring-1 ring-[var(--accent)]/20"
                      : "border-[var(--border)]"
                  )}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="num rounded bg-[var(--surface-2)] px-2 py-0.5 text-[11px] font-semibold text-[var(--text-secondary)]">
                            {sem.code}
                          </span>
                          {isActive && (
                            <span className="inline-flex items-center gap-1 rounded bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--accent)]">
                              <CheckCircle2 className="h-3 w-3" />
                              Semestre ativo
                            </span>
                          )}
                        </div>
                        <Link
                          href={`/semestres/${sem.id}`}
                          className="mt-2 block text-base font-semibold text-[var(--text)] hover:text-[var(--accent)]"
                        >
                          {sem.name}
                        </Link>
                        <p className="num mt-0.5 text-[11px] text-[var(--muted)]">
                          {formatDateBR(sem.startDate)} — {formatDateBR(sem.endDate)}
                        </p>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingSemester(sem);
                            setModalOpen(true);
                          }}
                          className="rounded-lg p-1.5 text-[var(--muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
                          title="Editar semestre"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        {(data?.semesters.length ?? 0) > 1 && (
                          <button
                            type="button"
                            onClick={() => setDeletingSemester(sem)}
                            className="rounded-lg p-1.5 text-[var(--muted)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]"
                            title="Excluir semestre"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/50 p-3">
                      <div>
                        <p className="text-[10px] text-[var(--muted)]">Matérias</p>
                        <p className="num mt-0.5 text-sm font-semibold text-[var(--text)]">
                          {subjectCount}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-[var(--muted)]">Média PR</p>
                        <p className="num mt-0.5 text-sm font-semibold text-[var(--text)]">
                          {formatGrade(pr, 2)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-[var(--muted)]">Entregas</p>
                        <p className="num mt-0.5 text-sm font-semibold text-[var(--text)]">
                          {totalTasks - pendingTasks}/{totalTasks}
                        </p>
                      </div>
                    </div>

                    {alertCount > 0 && (
                      <p className="mt-2.5 text-[11px] font-medium text-[var(--warn)]">
                        {alertCount} matéria(s) em atenção de nota ou falta
                      </p>
                    )}
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-[var(--border)] pt-3">
                    {!isActive ? (
                      <button
                        type="button"
                        onClick={() => switchSemester(sem.id)}
                        className="rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--text)]"
                      >
                        Definir como ativo
                      </button>
                    ) : (
                      <span className="text-[11px] text-[var(--muted)]">
                        Exibido no Dashboard
                      </span>
                    )}

                    <Link
                      href={`/semestres/${sem.id}`}
                      className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-medium text-white transition hover:bg-[var(--accent-hover)]"
                    >
                      <BookOpen className="h-3.5 w-3.5" />
                      Matérias
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              );
            }
          )}
        </div>
      )}

      <SemesterFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        editingSemester={editingSemester}
        onSave={async (values) => {
          if (editingSemester) {
            await updateSemester(editingSemester.id, values);
          } else {
            await createSemester(values);
          }
        }}
      />

      <ConfirmDialog
        open={Boolean(deletingSemester)}
        onClose={() => setDeletingSemester(null)}
        onConfirm={async () => {
          if (deletingSemester) await deleteSemester(deletingSemester.id);
        }}
        title="Excluir semestre"
        description={`Tem certeza que deseja excluir "${deletingSemester?.name}"? Todas as matérias, notas, faltas e tarefas deste semestre serão removidas.`}
        confirmLabel="Excluir"
        danger
      />
    </div>
  );
}

function SemesterFormModal({
  open,
  onClose,
  editingSemester,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  editingSemester: Semester | null;
  onSave: (values: {
    code: string;
    name: string;
    startDate: string;
    endDate: string;
    isActive?: boolean;
  }) => Promise<void>;
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingSemester ? "Editar Semestre" : "Novo Semestre"}
      description="Defina o nome (ex.: 1º Semestre) e o período letivo."
      maxWidthClass="max-w-md"
    >
      {open && (
        <SemesterFormBody
          key={editingSemester?.id ?? "new"}
          onClose={onClose}
          editingSemester={editingSemester}
          onSave={onSave}
        />
      )}
    </Modal>
  );
}

function SemesterFormBody({
  onClose,
  editingSemester,
  onSave,
}: {
  onClose: () => void;
  editingSemester: Semester | null;
  onSave: (values: {
    code: string;
    name: string;
    startDate: string;
    endDate: string;
    isActive?: boolean;
  }) => Promise<void>;
}) {
  const [name, setName] = useState(() => editingSemester?.name ?? "1º Semestre");
  const [code, setCode] = useState(() => editingSemester?.code ?? "2026.2");
  const [startDate, setStartDate] = useState(
    () => editingSemester?.startDate ?? "2026-08-03"
  );
  const [endDate, setEndDate] = useState(
    () => editingSemester?.endDate ?? "2026-12-18"
  );
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave({
        code: code.trim(),
        name: name.trim(),
        startDate,
        endDate,
        isActive: editingSemester ? undefined : isActive,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
          Nome do semestre *
        </label>
        <input
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Ex.: 1º Semestre"
          className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
        />
      </div>

      <div>
        <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
          Período / Código *
        </label>
        <input
          required
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="Ex.: 2026.2"
          className="num w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
            Início
          </label>
          <input
            type="date"
            required
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="num w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-2 text-xs outline-none"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
            Término
          </label>
          <input
            type="date"
            required
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="num w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-2 text-xs outline-none"
          />
        </div>
      </div>

      {!editingSemester && (
        <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
            className="accent-[var(--accent)]"
          />
          Definir como semestre ativo
        </label>
      )}

      <div className="flex items-center justify-end gap-2 pt-1">
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-4 py-2 text-xs font-medium text-[var(--text)]"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-medium text-white hover:bg-[var(--accent-hover)] disabled:opacity-50"
        >
          {saving ? "Salvando..." : editingSemester ? "Salvar" : "Criar semestre"}
        </button>
      </div>
    </form>
  );
}
