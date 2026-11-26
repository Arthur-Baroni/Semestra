"use client";

import React, { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { useSemestra } from "@/components/providers/semestra-provider";
import type {
  Task,
  TaskPriority,
  TaskStatus,
  TaskSubtask,
  TaskType,
} from "@/lib/types/academic";

interface TaskModalProps {
  open: boolean;
  onClose: () => void;
  editingTask?: Task | null;
  defaultSubjectId?: string;
  defaultDate?: string;
}

export function TaskModal({
  open,
  onClose,
  editingTask,
  defaultSubjectId,
  defaultDate,
}: TaskModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingTask ? "Editar Atividade" : "Nova Prova ou Trabalho"}
      description="Organize entregas, provas e checklist de etapas."
    >
      {open && (
        <TaskFormBody
          key={`${editingTask?.id ?? "new"}-${defaultSubjectId ?? ""}-${defaultDate ?? ""}`}
          onClose={onClose}
          editingTask={editingTask}
          defaultSubjectId={defaultSubjectId}
          defaultDate={defaultDate}
        />
      )}
    </Modal>
  );
}

function TaskFormBody({
  onClose,
  editingTask,
  defaultSubjectId,
  defaultDate,
}: {
  onClose: () => void;
  editingTask?: Task | null;
  defaultSubjectId?: string;
  defaultDate?: string;
}) {
  const { activeSubjects, createTask, updateTask } = useSemestra();
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState(() => editingTask?.title ?? "");
  const [subjectId, setSubjectId] = useState(
    () => editingTask?.subjectId ?? defaultSubjectId ?? activeSubjects[0]?.id ?? ""
  );
  const [type, setType] = useState<TaskType>(() => editingTask?.type ?? "trabalho");
  const [status, setStatus] = useState<TaskStatus>(
    () => editingTask?.status ?? "todo"
  );
  const [dueDate, setDueDate] = useState(
    () =>
      editingTask?.dueDate ?? defaultDate ?? new Date().toISOString().slice(0, 10)
  );
  const [weight, setWeight] = useState(() =>
    editingTask ? String(editingTask.weight) : "2"
  );
  const [priority, setPriority] = useState<TaskPriority>(
    () => editingTask?.priority ?? "medium"
  );
  const [description, setDescription] = useState(
    () => editingTask?.description ?? ""
  );
  const [subtasks, setSubtasks] = useState<TaskSubtask[]>(
    () => editingTask?.subtasks ?? []
  );
  const [newSubtask, setNewSubtask] = useState("");

  const addSubtaskItem = () => {
    const clean = newSubtask.trim();
    if (!clean) return;
    setSubtasks((prev) => [
      ...prev,
      {
        id: `st-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        title: clean,
        done: false,
      },
    ]);
    setNewSubtask("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subjectId) return;
    setSaving(true);
    try {
      const payload = {
        subjectId,
        title: title.trim(),
        type,
        status,
        dueDate,
        weight: Number(weight) || 0,
        priority,
        description: description.trim(),
        subtasks,
      };
      if (editingTask) {
        await updateTask(editingTask.id, payload);
      } else {
        await createTask(payload);
      }
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
          Título *
        </label>
        <input
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Ex.: Entrega Sprint 3 ou Prova P2"
          className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
        />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
            Disciplina *
          </label>
          <select
            required
            value={subjectId}
            onChange={(e) => setSubjectId(e.target.value)}
            className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
          >
            {activeSubjects.map((sub) => (
              <option key={sub.id} value={sub.id}>
                {sub.code} — {sub.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
            Tipo
          </label>
          <select
            value={type}
            onChange={(e) => setType(e.target.value as TaskType)}
            className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
          >
            <option value="trabalho">Trabalho</option>
            <option value="prova">Prova</option>
            <option value="seminario">Seminário</option>
            <option value="atividade">Atividade</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="col-span-2 sm:col-span-1">
          <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
            Data *
          </label>
          <input
            type="date"
            required
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="num w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-2 text-xs outline-none focus:border-[var(--accent)]"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
            Peso na nota
          </label>
          <input
            type="number"
            step="0.5"
            min="0"
            max="10"
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
            className="num w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-2 text-xs outline-none focus:border-[var(--accent)]"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
            Prioridade
          </label>
          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value as TaskPriority)}
            className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2 py-2 text-xs outline-none focus:border-[var(--accent)]"
          >
            <option value="high">Alta</option>
            <option value="medium">Média</option>
            <option value="low">Baixa</option>
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
            Status
          </label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as TaskStatus)}
            className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2 py-2 text-xs outline-none focus:border-[var(--accent)]"
          >
            <option value="todo">A fazer</option>
            <option value="in_progress">Em andamento</option>
            <option value="done">Entregue</option>
          </select>
        </div>
      </div>

      <div>
        <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
          Observações
        </label>
        <textarea
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Conteúdo da prova, requisitos de entrega, grupo..."
          className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
        />
      </div>

      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/50 p-3">
        <span className="mb-2 block text-xs font-semibold text-[var(--text)]">
          Checklist de etapas
        </span>
        <div className="space-y-1.5">
          {subtasks.map((st) => (
            <div key={st.id} className="flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={st.done}
                onChange={() =>
                  setSubtasks((prev) =>
                    prev.map((item) =>
                      item.id === st.id ? { ...item, done: !item.done } : item
                    )
                  )
                }
                className="accent-[var(--accent)]"
              />
              <span
                className={
                  st.done
                    ? "flex-1 line-through text-[var(--muted)]"
                    : "flex-1 text-[var(--text)]"
                }
              >
                {st.title}
              </span>
              <button
                type="button"
                onClick={() =>
                  setSubtasks((prev) => prev.filter((item) => item.id !== st.id))
                }
                className="text-[var(--muted)] hover:text-[var(--danger)]"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
        <div className="mt-2 flex gap-2">
          <input
            value={newSubtask}
            onChange={(e) => setNewSubtask(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addSubtaskItem();
              }
            }}
            placeholder="Nova subtarefa..."
            className="flex-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs outline-none focus:border-[var(--accent)]"
          />
          <button
            type="button"
            onClick={addSubtaskItem}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs font-medium hover:bg-[var(--surface-3)]"
          >
            <Plus className="h-3.5 w-3.5" /> Add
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
          disabled={saving || activeSubjects.length === 0}
          className="rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-medium text-white transition hover:bg-[var(--accent-hover)] disabled:opacity-50"
        >
          {saving ? "Salvando..." : editingTask ? "Salvar" : "Criar atividade"}
        </button>
      </div>
    </form>
  );
}
