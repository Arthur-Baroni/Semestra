"use client";

import React, { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import {
  useSemestra,
  type EnrichedSubject,
} from "@/components/providers/semestra-provider";
import type { FormulaType, GradeRole } from "@/lib/types/academic";
import { SUBJECT_COLORS, WEEKDAY_NAMES } from "@/lib/utils";

interface SubjectModalProps {
  open: boolean;
  onClose: () => void;
  editingSubject?: EnrichedSubject | null;
  defaultSemesterId?: string;
}

interface ScheduleDraft {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  room: string;
}

interface GradeDraft {
  name: string;
  role: GradeRole;
  weight: number;
  score: string;
  maxScore: number;
}

function normalizeEditableRole(role: GradeRole): GradeRole {
  if (role === "p1" || role === "p2" || role === "exam") return "exam";
  return "work";
}

export function SubjectModal({
  open,
  onClose,
  editingSubject,
  defaultSemesterId,
}: SubjectModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingSubject ? "Editar Disciplina" : "Nova Disciplina"}
      description="Defina carga horária, horários e adicione as avaliações e pesos conforme o professor."
      maxWidthClass="max-w-2xl"
    >
      {open && (
        <SubjectFormBody
          key={`${editingSubject?.id ?? "new"}-${defaultSemesterId ?? ""}`}
          onClose={onClose}
          editingSubject={editingSubject}
          defaultSemesterId={defaultSemesterId}
        />
      )}
    </Modal>
  );
}

function SubjectFormBody({
  onClose,
  editingSubject,
  defaultSemesterId,
}: {
  onClose: () => void;
  editingSubject?: EnrichedSubject | null;
  defaultSemesterId?: string;
}) {
  const { activeSemester, createSubject, updateSubject } = useSemestra();
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState(() => editingSubject?.name ?? "");
  const [code, setCode] = useState(() => editingSubject?.code ?? "");
  const [professor, setProfessor] = useState(
    () => editingSubject?.professor ?? ""
  );
  const [room, setRoom] = useState(() => editingSubject?.room ?? "");
  const [totalClasses, setTotalClasses] = useState(
    () => editingSubject?.totalClasses ?? 80
  );
  const [color, setColor] = useState(
    () => editingSubject?.color ?? SUBJECT_COLORS[0]
  );
  const [formulaType, setFormulaType] = useState<FormulaType>(
    () => editingSubject?.formulaType ?? "weighted"
  );
  const [hasP3, setHasP3] = useState(() => editingSubject?.hasP3 ?? false);
  const [schedules, setSchedules] = useState<ScheduleDraft[]>(() =>
    editingSubject && editingSubject.schedules.length > 0
      ? editingSubject.schedules.map((s) => ({
          dayOfWeek: s.dayOfWeek,
          startTime: s.startTime,
          endTime: s.endTime,
          room: s.room ?? "",
        }))
      : [{ dayOfWeek: 1, startTime: "19:00", endTime: "22:30", room: "" }]
  );

  // Avaliações começam vazias ao criar nova matéria — o usuário define livremente!
  const [grades, setGrades] = useState<GradeDraft[]>(() =>
    editingSubject
      ? editingSubject.grades
          .filter((g) => g.role !== "p3")
          .sort((a, b) => a.orderIndex - b.orderIndex)
          .map((g) => ({
            name: g.name,
            role: normalizeEditableRole(g.role),
            weight: g.weight,
            score: g.score !== null ? String(g.score) : "",
            maxScore: g.maxScore,
          }))
      : []
  );

  const totalWeight = grades.reduce((acc, g) => acc + (Number(g.weight) || 0), 0);

  const addAssessment = (role: GradeRole) => {
    const sameTypeCount =
      grades.filter((g) => normalizeEditableRole(g.role) === role).length + 1;
    setGrades((prev) => [
      ...prev,
      {
        name:
          role === "exam"
            ? `Prova ${sameTypeCount}`
            : `Trabalho ${sameTypeCount}`,
        role,
        weight: formulaType === "arithmetic" ? 1 : 0,
        score: "",
        maxScore: 10,
      },
    ]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetSemesterId =
      editingSubject?.semesterId ?? defaultSemesterId ?? activeSemester?.id;
    if (!targetSemesterId) return;
    setSaving(true);
    try {
      const existingP3 = editingSubject?.grades.find((g) => g.role === "p3");
      const gradePayload = grades.map((g) => ({
        name: g.name.trim() || "Avaliação",
        role: g.role,
        weight: formulaType === "arithmetic" ? 1 : Number(g.weight) || 0,
        score: g.score.trim() === "" ? null : Number(g.score),
        maxScore: Number(g.maxScore) || 10,
      }));

      if (hasP3) {
        gradePayload.push({
          name: "P3 (Substitutiva)",
          role: "p3",
          weight: 0,
          score: existingP3?.score ?? null,
          maxScore: 10,
        });
      }

      const payload = {
        semesterId: targetSemesterId,
        name: name.trim(),
        code: code.trim().toUpperCase(),
        professor: professor.trim(),
        room: room.trim(),
        totalClasses: Number(totalClasses) || 80,
        color,
        formulaType,
        hasP3,
        passingGrade: 6.0,
        schedules: schedules.map((s) => ({
          dayOfWeek: Number(s.dayOfWeek),
          startTime: s.startTime,
          endTime: s.endTime,
          room: s.room.trim() || room.trim() || null,
        })),
        grades: gradePayload,
      };

      if (editingSubject) {
        await updateSubject(editingSubject.id, payload);
      } else {
        await createSubject(payload);
      }
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
            Nome da disciplina *
          </label>
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ex.: Engenharia de Software II"
            className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
            Sigla *
          </label>
          <input
            required
            maxLength={10}
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="ESW2"
            className="num w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm uppercase outline-none focus:border-[var(--accent)]"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
            Professor(a)
          </label>
          <input
            value={professor}
            onChange={(e) => setProfessor(e.target.value)}
            placeholder="Prof. Ricardo"
            className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
            Sala / Bloco
          </label>
          <input
            value={room}
            onChange={(e) => setRoom(e.target.value)}
            placeholder="Lab 04"
            className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
            Carga horária (aulas)
          </label>
          <select
            value={totalClasses}
            onChange={(e) => setTotalClasses(Number(e.target.value))}
            className="num w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
          >
            <option value={40}>40 aulas (2/sem — máx 10 faltas)</option>
            <option value={80}>80 aulas (4/sem — máx 20 faltas)</option>
            <option value={60}>60 aulas (máx 15 faltas)</option>
            <option value={120}>120 aulas (máx 30 faltas)</option>
          </select>
        </div>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
          Cor de identificação
        </label>
        <div className="flex flex-wrap gap-2">
          {SUBJECT_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setColor(c)}
              className="h-7 w-7 rounded-full border-2 transition"
              style={{
                backgroundColor: c,
                borderColor: color === c ? "var(--text)" : "transparent",
                transform: color === c ? "scale(1.1)" : "scale(1)",
              }}
              aria-label={`Cor ${c}`}
            />
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/50 p-3.5">
        <div className="mb-2.5 flex items-center justify-between">
          <span className="text-xs font-semibold text-[var(--text)]">
            Horários na semana
          </span>
          <button
            type="button"
            onClick={() =>
              setSchedules((prev) => [
                ...prev,
                { dayOfWeek: 3, startTime: "19:00", endTime: "20:40", room: "" },
              ])
            }
            className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)] hover:underline"
          >
            <Plus className="h-3.5 w-3.5" /> Adicionar dia
          </button>
        </div>
        <div className="space-y-2">
          {schedules.map((sch, idx) => (
            <div key={idx} className="grid grid-cols-12 items-center gap-2">
              <select
                value={sch.dayOfWeek}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setSchedules((prev) =>
                    prev.map((item, i) =>
                      i === idx ? { ...item, dayOfWeek: val } : item
                    )
                  );
                }}
                className="col-span-5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 py-1.5 text-xs outline-none sm:col-span-4"
              >
                {Object.entries(WEEKDAY_NAMES).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
              <input
                type="time"
                value={sch.startTime}
                onChange={(e) =>
                  setSchedules((prev) =>
                    prev.map((item, i) =>
                      i === idx ? { ...item, startTime: e.target.value } : item
                    )
                  )
                }
                className="num col-span-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 py-1.5 text-xs outline-none"
              />
              <input
                type="time"
                value={sch.endTime}
                onChange={(e) =>
                  setSchedules((prev) =>
                    prev.map((item, i) =>
                      i === idx ? { ...item, endTime: e.target.value } : item
                    )
                  )
                }
                className="num col-span-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 py-1.5 text-xs outline-none"
              />
              <button
                type="button"
                disabled={schedules.length <= 1}
                onClick={() =>
                  setSchedules((prev) => prev.filter((_, i) => i !== idx))
                }
                className="col-span-1 flex justify-center text-[var(--muted)] hover:text-[var(--danger)] disabled:opacity-30"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/50 p-3.5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-xs font-semibold text-[var(--text)]">
              Avaliações e Pesos (opcional agora — editável depois)
            </span>
            <p className="text-[11px] text-[var(--muted)]">
              Adicione quantas provas, trabalhos ou atividades essa matéria tiver.
              {formulaType === "weighted" && grades.length > 0 && (
                <span className="num ml-1 text-[var(--text-secondary)]">
                  (Soma dos pesos: {totalWeight})
                </span>
              )}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={formulaType}
              onChange={(e) => setFormulaType(e.target.value as FormulaType)}
              className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs font-medium outline-none"
            >
              <option value="weighted">Por Peso (Ponderada)</option>
              <option value="arithmetic">Média Aritmética Simples</option>
            </select>
            <label className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
              <input
                type="checkbox"
                checked={hasP3}
                onChange={(e) => setHasP3(e.target.checked)}
                className="accent-[var(--accent)]"
              />
              Tem substitutiva (P3)
            </label>
          </div>
        </div>

        {grades.length === 0 ? (
          <p className="rounded-lg border border-dashed border-[var(--border)] bg-[var(--surface)]/40 py-4 text-center text-xs text-[var(--muted)]">
            Nenhuma avaliação definida ainda. Adicione abaixo ou depois na página da matéria.
          </p>
        ) : (
          <div className="space-y-2">
            {grades.map((g, idx) => (
              <div key={idx} className="grid grid-cols-12 items-center gap-2">
                <input
                  value={g.name}
                  onChange={(e) =>
                    setGrades((prev) =>
                      prev.map((item, i) =>
                        i === idx ? { ...item, name: e.target.value } : item
                      )
                    )
                  }
                  placeholder="Ex.: Prova 1, Trabalho..."
                  className="col-span-5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs outline-none"
                />
                <select
                  value={normalizeEditableRole(g.role)}
                  onChange={(e) =>
                    setGrades((prev) =>
                      prev.map((item, i) =>
                        i === idx
                          ? { ...item, role: e.target.value as GradeRole }
                          : item
                      )
                    )
                  }
                  className="col-span-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 py-1.5 text-xs outline-none"
                >
                  <option value="exam">Prova</option>
                  <option value="work">Trabalho / Ativ.</option>
                </select>
                {formulaType === "weighted" ? (
                  <div className="col-span-3 flex items-center gap-1">
                    <span className="text-[11px] text-[var(--muted)]">Peso</span>
                    <input
                      type="number"
                      min={0}
                      step="any"
                      value={g.weight}
                      onChange={(e) =>
                        setGrades((prev) =>
                          prev.map((item, i) =>
                            i === idx
                              ? { ...item, weight: Number(e.target.value) }
                              : item
                          )
                        )
                      }
                      className="num w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 py-1.5 text-xs outline-none"
                    />
                  </div>
                ) : (
                  <span className="col-span-3 text-center text-[11px] text-[var(--muted)]">
                    Peso igual
                  </span>
                )}
                <button
                  type="button"
                  onClick={() =>
                    setGrades((prev) => prev.filter((_, i) => i !== idx))
                  }
                  className="col-span-1 flex justify-center text-[var(--muted)] hover:text-[var(--danger)]"
                  title="Remover avaliação"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => addAssessment("exam")}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--accent)] hover:border-[var(--accent)]"
          >
            <Plus className="h-3.5 w-3.5" /> Adicionar Prova
          </button>
          <button
            type="button"
            onClick={() => addAssessment("work")}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text)]"
          >
            <Plus className="h-3.5 w-3.5" /> Adicionar Trabalho / Atividade
          </button>
        </div>
      </div>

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
          className="rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-medium text-white transition hover:bg-[var(--accent-hover)] disabled:opacity-50"
        >
          {saving
            ? "Salvando..."
            : editingSubject
            ? "Salvar alterações"
            : "Criar disciplina"}
        </button>
      </div>
    </form>
  );
}
