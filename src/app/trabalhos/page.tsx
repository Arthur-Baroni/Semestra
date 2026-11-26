"use client";

import React, { useMemo, useState } from "react";
import {
  CheckCircle2,
  Kanban,
  List,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { useSemestra } from "@/components/providers/semestra-provider";
import { TaskModal } from "@/components/tasks/task-modal";
import { ConfirmDialog } from "@/components/ui/modal";
import {
  TaskPriorityBadge,
  TaskStatusBadge,
  TaskTypeBadge,
} from "@/components/ui/status-badge";
import type { Task, TaskStatus } from "@/lib/types/academic";
import {
  cn,
  daysUntil,
  formatDateBR,
  formatRelativeDue,
} from "@/lib/utils";

const COLUMNS: Array<{ key: TaskStatus; label: string }> = [
  { key: "todo", label: "A fazer" },
  { key: "in_progress", label: "Em andamento" },
  { key: "done", label: "Entregue" },
];

export default function TrabalhosPage() {
  const { activeSubjects, activeTasks, updateTask, deleteTask } = useSemestra();
  const [view, setView] = useState<"list" | "kanban">("kanban");
  const [search, setSearch] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<"all" | TaskStatus>("all");
  const [dueFilter, setDueFilter] = useState<"all" | "7days" | "overdue">("all");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [deletingTask, setDeletingTask] = useState<Task | null>(null);

  const subjectMap = useMemo(
    () => new Map(activeSubjects.map((s) => [s.id, s])),
    [activeSubjects]
  );

  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activeTasks
      .filter((t) => {
        if (q && !t.title.toLowerCase().includes(q)) return false;
        if (subjectFilter !== "all" && t.subjectId !== subjectFilter) return false;
        if (statusFilter !== "all" && t.status !== statusFilter) return false;
        if (dueFilter === "7days") {
          const d = daysUntil(t.dueDate);
          if (d < 0 || d > 7 || t.status === "done") return false;
        }
        if (dueFilter === "overdue") {
          if (daysUntil(t.dueDate) >= 0 || t.status === "done") return false;
        }
        return true;
      })
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  }, [activeTasks, search, subjectFilter, statusFilter, dueFilter]);

  const toggleSubtask = async (task: Task, subtaskId: string) => {
    const nextSubtasks = task.subtasks.map((st) =>
      st.id === subtaskId ? { ...st, done: !st.done } : st
    );
    await updateTask(task.id, { subtasks: nextSubtasks });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[var(--text)] sm:text-2xl">
            Trabalhos, Provas e Entregas
          </h1>
          <p className="mt-0.5 text-xs text-[var(--muted)] sm:text-sm">
            Alterne entre Lista e Kanban e acompanhe checklists por disciplina.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--surface)] p-1">
            <button
              type="button"
              onClick={() => setView("kanban")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition",
                view === "kanban"
                  ? "bg-[var(--surface-2)] text-[var(--text)]"
                  : "text-[var(--muted)] hover:text-[var(--text)]"
              )}
            >
              <Kanban className="h-3.5 w-3.5" />
              Kanban
            </button>
            <button
              type="button"
              onClick={() => setView("list")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition",
                view === "list"
                  ? "bg-[var(--surface-2)] text-[var(--text)]"
                  : "text-[var(--muted)] hover:text-[var(--text)]"
              )}
            >
              <List className="h-3.5 w-3.5" />
              Lista
            </button>
          </div>

          <button
            type="button"
            disabled={activeSubjects.length === 0}
            onClick={() => {
              setEditingTask(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 py-2 text-xs font-medium text-white transition hover:bg-[var(--accent-hover)] disabled:opacity-40"
          >
            <Plus className="h-3.5 w-3.5" />
            Nova atividade
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--muted)]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar atividade..."
            className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] py-2 pl-9 pr-3 text-xs outline-none focus:border-[var(--accent)]"
          />
        </div>

        <select
          value={subjectFilter}
          onChange={(e) => setSubjectFilter(e.target.value)}
          className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
        >
          <option value="all">Todas as disciplinas</option>
          {activeSubjects.map((sub) => (
            <option key={sub.id} value={sub.id}>
              {sub.code} — {sub.name}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
          className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
        >
          <option value="all">Todos os status</option>
          <option value="todo">A fazer</option>
          <option value="in_progress">Em andamento</option>
          <option value="done">Entregue</option>
        </select>

        <select
          value={dueFilter}
          onChange={(e) => setDueFilter(e.target.value as typeof dueFilter)}
          className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs outline-none focus:border-[var(--accent)]"
        >
          <option value="all">Qualquer prazo</option>
          <option value="7days">Próximos 7 dias</option>
          <option value="overdue">Atrasadas</option>
        </select>
      </div>

      {/* Views */}
      {view === "kanban" ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {COLUMNS.map((col) => {
            const colTasks = filteredTasks.filter((t) => t.status === col.key);
            return (
              <div
                key={col.key}
                className="flex flex-col rounded-xl border border-[var(--border)] bg-[var(--surface)]/70 p-3.5"
              >
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-[var(--text)]">
                      {col.label}
                    </span>
                    <span className="num rounded-full bg-[var(--surface-2)] px-2 py-0.5 text-[11px] font-medium text-[var(--muted)]">
                      {colTasks.length}
                    </span>
                  </div>
                </div>

                <div className="space-y-2.5">
                  {colTasks.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-[var(--border)] p-6 text-center text-xs text-[var(--muted)]">
                      Nenhuma atividade aqui
                    </div>
                  ) : (
                    colTasks.map((task) => {
                      const sub = subjectMap.get(task.subjectId);
                      const doneSubtasks = task.subtasks.filter((s) => s.done).length;
                      const diff = daysUntil(task.dueDate);

                      return (
                        <div
                          key={task.id}
                          className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5 transition hover:border-[var(--border-strong)]"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <TaskTypeBadge type={task.type} />
                              {sub && (
                                <span
                                  className="num rounded px-1.5 py-0.5 text-[10px] font-semibold"
                                  style={{
                                    backgroundColor: `${sub.color}20`,
                                    color: sub.color,
                                  }}
                                >
                                  {sub.code}
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingTask(task);
                                  setModalOpen(true);
                                }}
                                className="rounded p-1 text-[var(--muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
                                title="Editar"
                              >
                                <Pencil className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeletingTask(task)}
                                className="rounded p-1 text-[var(--muted)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]"
                                title="Excluir"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </div>
                          </div>

                          <p className="mt-2 text-sm font-medium text-[var(--text)]">
                            {task.title}
                          </p>
                          {task.description && (
                            <p className="mt-1 line-clamp-2 text-[11px] text-[var(--muted)]">
                              {task.description}
                            </p>
                          )}

                          {task.subtasks.length > 0 && (
                            <div className="mt-2.5 space-y-1 border-t border-[var(--border)] pt-2">
                              <p className="num text-[10px] font-medium text-[var(--muted)]">
                                Checklist ({doneSubtasks}/{task.subtasks.length})
                              </p>
                              {task.subtasks.map((st) => (
                                <label
                                  key={st.id}
                                  className="flex cursor-pointer items-center gap-1.5 text-[11px]"
                                >
                                  <input
                                    type="checkbox"
                                    checked={st.done}
                                    onChange={() => toggleSubtask(task, st.id)}
                                    className="accent-[var(--accent)]"
                                  />
                                  <span
                                    className={
                                      st.done
                                        ? "line-through text-[var(--muted)]"
                                        : "text-[var(--text-secondary)]"
                                    }
                                  >
                                    {st.title}
                                  </span>
                                </label>
                              ))}
                            </div>
                          )}

                          <div className="mt-3 flex items-center justify-between gap-2 border-t border-[var(--border)] pt-2.5 text-[11px]">
                            <div className="flex items-center gap-2">
                              <span
                                className={cn(
                                  "num font-medium",
                                  task.status !== "done" && diff <= 2
                                    ? "text-[var(--danger)]"
                                    : "text-[var(--muted)]"
                                )}
                              >
                                {formatRelativeDue(task.dueDate)}
                              </span>
                              <TaskPriorityBadge priority={task.priority} />
                            </div>

                            <select
                              aria-label="Alterar status"
                              value={task.status}
                              onChange={(e) =>
                                updateTask(task.id, {
                                  status: e.target.value as TaskStatus,
                                })
                              }
                              className="rounded border border-[var(--border)] bg-[var(--surface-2)] px-1.5 py-0.5 text-[11px] text-[var(--text)] outline-none"
                            >
                              <option value="todo">A fazer</option>
                              <option value="in_progress">Em andamento</option>
                              <option value="done">Entregue</option>
                            </select>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]">
          {filteredTasks.length === 0 ? (
            <div className="p-10 text-center text-xs text-[var(--muted)]">
              Nenhuma atividade corresponde aos filtros selecionados.
            </div>
          ) : (
            <ul className="divide-y divide-[var(--border)]">
              {filteredTasks.map((task) => {
                const sub = subjectMap.get(task.subjectId);
                return (
                  <li
                    key={task.id}
                    className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          updateTask(task.id, {
                            status: task.status === "done" ? "todo" : "done",
                          })
                        }
                        className={cn(
                          "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition",
                          task.status === "done"
                            ? "border-[var(--ok)] bg-[var(--ok)] text-white"
                            : "border-[var(--border-strong)] text-transparent hover:border-[var(--ok)]"
                        )}
                      >
                        <CheckCircle2 className="h-3 w-3" />
                      </button>

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <TaskTypeBadge type={task.type} />
                          {sub && (
                            <span
                              className="num rounded px-1.5 py-0.5 text-[10px] font-semibold"
                              style={{
                                backgroundColor: `${sub.color}20`,
                                color: sub.color,
                              }}
                            >
                              {sub.code}
                            </span>
                          )}
                          <TaskStatusBadge status={task.status} />
                          <TaskPriorityBadge priority={task.priority} />
                        </div>

                        <p
                          className={cn(
                            "mt-1 text-sm font-medium",
                            task.status === "done"
                              ? "line-through text-[var(--muted)]"
                              : "text-[var(--text)]"
                          )}
                        >
                          {task.title}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-4 sm:justify-end">
                      <div className="text-right">
                        <p className="num text-xs font-medium text-[var(--text)]">
                          {formatDateBR(task.dueDate)}
                        </p>
                        <p className="num text-[11px] text-[var(--muted)]">
                          {task.weight > 0 ? `Peso ${task.weight}` : "Sem peso"}
                        </p>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingTask(task);
                            setModalOpen(true);
                          }}
                          className="rounded-lg p-1.5 text-[var(--muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingTask(task)}
                          className="rounded-lg p-1.5 text-[var(--muted)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}

      <TaskModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        editingTask={editingTask}
      />

      <ConfirmDialog
        open={Boolean(deletingTask)}
        onClose={() => setDeletingTask(null)}
        onConfirm={async () => {
          if (deletingTask) {
            await deleteTask(deletingTask.id);
          }
        }}
        title="Excluir atividade"
        description={`Deseja remover "${deletingTask?.title}"?`}
        confirmLabel="Excluir"
        danger
      />
    </div>
  );
}
