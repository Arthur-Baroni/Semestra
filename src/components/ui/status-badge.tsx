import React from "react";
import type {
  AttendanceAlert,
  GradeStatus,
  TaskPriority,
  TaskStatus,
  TaskType,
} from "@/lib/types/academic";
import { cn } from "@/lib/utils";

export function GradeStatusBadge({ status }: { status: GradeStatus }) {
  const map: Record<GradeStatus, { label: string; cls: string }> = {
    approved: {
      label: "Aprovado",
      cls: "bg-[var(--ok-soft)] text-[var(--ok)] border-[var(--ok)]/25",
    },
    at_risk: {
      label: "Em risco",
      cls: "bg-[var(--warn-soft)] text-[var(--warn)] border-[var(--warn)]/25",
    },
    critical: {
      label: "Crítico",
      cls: "bg-[var(--danger-soft)] text-[var(--danger)] border-[var(--danger)]/25",
    },
    pending: {
      label: "Sem notas",
      cls: "bg-[var(--surface-2)] text-[var(--muted)] border-[var(--border)]",
    },
  };
  const cfg = map[status];
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium",
        cfg.cls
      )}
    >
      {cfg.label}
    </span>
  );
}

export function AttendanceBadge({
  level,
  isExceeded,
}: {
  level: AttendanceAlert;
  isExceeded?: boolean;
}) {
  const map: Record<AttendanceAlert, { label: string; cls: string }> = {
    safe: {
      label: "Frequência OK",
      cls: "bg-[var(--ok-soft)] text-[var(--ok)] border-[var(--ok)]/25",
    },
    warning: {
      label: "Atenção (15–20%)",
      cls: "bg-[var(--warn-soft)] text-[var(--warn)] border-[var(--warn)]/25",
    },
    danger: {
      label: isExceeded ? "Limite estourado" : "Perigo (> 20%)",
      cls: "bg-[var(--danger-soft)] text-[var(--danger)] border-[var(--danger)]/25",
    },
  };
  const cfg = map[level];
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium",
        cfg.cls
      )}
    >
      {cfg.label}
    </span>
  );
}

export function TaskTypeBadge({ type }: { type: TaskType }) {
  const labels: Record<TaskType, { label: string; cls: string }> = {
    prova: {
      label: "Prova",
      cls: "bg-[var(--danger-soft)] text-[var(--danger)] border-[var(--danger)]/25",
    },
    trabalho: {
      label: "Trabalho",
      cls: "bg-[var(--accent-soft)] text-[var(--accent)] border-[var(--accent)]/25",
    },
    seminario: {
      label: "Seminário",
      cls: "bg-[var(--warn-soft)] text-[var(--warn)] border-[var(--warn)]/25",
    },
    atividade: {
      label: "Atividade",
      cls: "bg-[var(--surface-2)] text-[var(--text-secondary)] border-[var(--border)]",
    },
  };
  const cfg = labels[type];
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md border px-1.5 py-0.5 text-[11px] font-medium",
        cfg.cls
      )}
    >
      {cfg.label}
    </span>
  );
}

export function TaskPriorityBadge({ priority }: { priority: TaskPriority }) {
  const map: Record<TaskPriority, { label: string; cls: string }> = {
    high: { label: "Alta", cls: "text-[var(--danger)]" },
    medium: { label: "Média", cls: "text-[var(--warn)]" },
    low: { label: "Baixa", cls: "text-[var(--muted)]" },
  };
  const cfg = map[priority];
  return (
    <span className={cn("inline-flex items-center gap-1 text-[11px] font-medium", cfg.cls)}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {cfg.label}
    </span>
  );
}

export function TaskStatusBadge({ status }: { status: TaskStatus }) {
  const map: Record<TaskStatus, { label: string; cls: string }> = {
    todo: {
      label: "A fazer",
      cls: "bg-[var(--surface-2)] text-[var(--text-secondary)] border-[var(--border)]",
    },
    in_progress: {
      label: "Em andamento",
      cls: "bg-[var(--accent-soft)] text-[var(--accent)] border-[var(--accent)]/25",
    },
    done: {
      label: "Entregue",
      cls: "bg-[var(--ok-soft)] text-[var(--ok)] border-[var(--ok)]/25",
    },
  };
  const cfg = map[status];
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium",
        cfg.cls
      )}
    >
      {cfg.label}
    </span>
  );
}
