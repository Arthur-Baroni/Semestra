"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  Plus,
} from "lucide-react";
import { useSemestra } from "@/components/providers/semestra-provider";
import { TaskModal } from "@/components/tasks/task-modal";
import { TaskTypeBadge } from "@/components/ui/status-badge";
import { cn, formatDateBR, WEEKDAY_NAMES } from "@/lib/utils";

const MONTH_NAMES = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

export default function AgendaPage() {
  const { activeSubjects, activeTasks } = useSemestra();

  const [monthCursor, setMonthCursor] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const [selectedDate, setSelectedDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [taskModalOpen, setTaskModalOpen] = useState(false);

  const subjectMap = useMemo(
    () => new Map(activeSubjects.map((s) => [s.id, s])),
    [activeSubjects]
  );

  // Weekly grid grouped by dayOfWeek 1..6
  const weeklyGrid = useMemo(() => {
    const days: Record<
      number,
      Array<{
        id: string;
        subjectId: string;
        subjectCode: string;
        subjectName: string;
        color: string;
        startTime: string;
        endTime: string;
        room: string;
      }>
    > = { 1: [], 2: [], 3: [], 4: [], 5: [], 6: [] };

    for (const sub of activeSubjects) {
      for (const sc of sub.schedules) {
        if (days[sc.dayOfWeek]) {
          days[sc.dayOfWeek].push({
            id: sc.id,
            subjectId: sub.id,
            subjectCode: sub.code,
            subjectName: sub.name,
            color: sub.color,
            startTime: sc.startTime,
            endTime: sc.endTime,
            room: sc.room || sub.room,
          });
        }
      }
    }

    for (const key of Object.keys(days)) {
      days[Number(key)].sort((a, b) => a.startTime.localeCompare(b.startTime));
    }
    return days;
  }, [activeSubjects]);

  // All absences of active subjects indexed by date
  const absencesByDate = useMemo(() => {
    const map = new Map<
      string,
      Array<{ id: string; subjectCode: string; subjectName: string; color: string; qty: number }>
    >();
    for (const sub of activeSubjects) {
      for (const ab of sub.absences) {
        const list = map.get(ab.date) ?? [];
        list.push({
          id: ab.id,
          subjectCode: sub.code,
          subjectName: sub.name,
          color: sub.color,
          qty: ab.classesMissed,
        });
        map.set(ab.date, list);
      }
    }
    return map;
  }, [activeSubjects]);

  const tasksByDate = useMemo(() => {
    const map = new Map<string, typeof activeTasks>();
    for (const t of activeTasks) {
      const list = map.get(t.dueDate) ?? [];
      list.push(t);
      map.set(t.dueDate, list);
    }
    return map;
  }, [activeTasks]);

  const calendarDays = useMemo(() => {
    const first = new Date(monthCursor.year, monthCursor.month, 1);
    const startOffset = first.getDay(); // 0=Dom ... 6=Sáb
    const totalDays = new Date(
      monthCursor.year,
      monthCursor.month + 1,
      0
    ).getDate();

    const cells: Array<{ dateStr: string | null; dayNum: number | null }> = [];
    for (let i = 0; i < startOffset; i++) {
      cells.push({ dateStr: null, dayNum: null });
    }
    for (let d = 1; d <= totalDays; d++) {
      const dateStr = `${monthCursor.year}-${pad2(monthCursor.month + 1)}-${pad2(d)}`;
      cells.push({ dateStr, dayNum: d });
    }
    return cells;
  }, [monthCursor]);

  const selectedDayTasks = tasksByDate.get(selectedDate) ?? [];
  const selectedDayAbsences = absencesByDate.get(selectedDate) ?? [];

  const shiftMonth = (delta: number) => {
    setMonthCursor((prev) => {
      const d = new Date(prev.year, prev.month + delta, 1);
      return { year: d.getFullYear(), month: d.getMonth() };
    });
  };

  return (
    <div className="space-y-7">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-[var(--text)] sm:text-2xl">
            Agenda & Grade Horária
          </h1>
          <p className="mt-0.5 text-xs text-[var(--muted)] sm:text-sm">
            Grade semanal de segunda a sábado e calendário mensal de provas, entregas e faltas.
          </p>
        </div>

        <button
          type="button"
          disabled={activeSubjects.length === 0}
          onClick={() => setTaskModalOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 py-2 text-xs font-medium text-white transition hover:bg-[var(--accent-hover)] disabled:opacity-40"
        >
          <Plus className="h-3.5 w-3.5" />
          Agendar prova / entrega
        </button>
      </div>

      {/* Grade Semanal */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-[var(--text)]">
          Grade Horária Semanal (Segunda a Sábado)
        </h2>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
          {[1, 2, 3, 4, 5, 6].map((dayNum) => {
            const items = weeklyGrid[dayNum] ?? [];
            return (
              <div
                key={dayNum}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3"
              >
                <div className="mb-2.5 flex items-center justify-between border-b border-[var(--border)] pb-2">
                  <span className="text-xs font-semibold text-[var(--text)]">
                    {WEEKDAY_NAMES[dayNum]}
                  </span>
                  <span className="num text-[11px] text-[var(--muted)]">
                    {items.length}
                  </span>
                </div>

                {items.length === 0 ? (
                  <p className="py-4 text-center text-[11px] text-[var(--muted)]">
                    Sem aulas
                  </p>
                ) : (
                  <div className="space-y-2">
                    {items.map((item) => (
                      <Link
                        key={item.id}
                        href={`/disciplinas/${item.subjectId}`}
                        className="block rounded-lg border border-[var(--border)] bg-[var(--surface-2)]/70 p-2.5 transition hover:border-[var(--border-strong)]"
                        style={{ borderLeftWidth: 3, borderLeftColor: item.color }}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="num text-[11px] font-semibold text-[var(--text)]">
                            {item.subjectCode}
                          </span>
                        </div>
                        <p className="mt-0.5 line-clamp-2 text-xs font-medium text-[var(--text-secondary)]">
                          {item.subjectName}
                        </p>
                        <div className="mt-1.5 space-y-0.5 text-[10px] text-[var(--muted)]">
                          <p className="num flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {item.startTime} – {item.endTime}
                          </p>
                          {item.room && (
                            <p className="flex items-center gap-1">
                              <MapPin className="h-3 w-3" />
                              {item.room}
                            </p>
                          )}
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Calendário Mensal */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 lg:col-span-8">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[var(--text)]">
              {MONTH_NAMES[monthCursor.month]} {monthCursor.year}
            </h2>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => shiftMonth(-1)}
                className="rounded-lg border border-[var(--border)] bg-[var(--surface-2)] p-1.5 text-[var(--text-secondary)] hover:text-[var(--text)]"
                aria-label="Mês anterior"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => shiftMonth(1)}
                className="rounded-lg border border-[var(--border)] bg-[var(--surface-2)] p-1.5 text-[var(--text-secondary)] hover:text-[var(--text)]"
                aria-label="Próximo mês"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-[var(--muted)]">
            {["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"].map((d) => (
              <div key={d} className="py-1.5">
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {calendarDays.map((cell, idx) => {
              if (!cell.dateStr || !cell.dayNum) {
                return <div key={`empty-${idx}`} className="h-16 sm:h-20" />;
              }
              const dayTasks = tasksByDate.get(cell.dateStr) ?? [];
              const dayAbs = absencesByDate.get(cell.dateStr) ?? [];
              const isSelected = selectedDate === cell.dateStr;
              const isToday =
                cell.dateStr === new Date().toISOString().slice(0, 10);

              return (
                <button
                  key={cell.dateStr}
                  type="button"
                  onClick={() => setSelectedDate(cell.dateStr!)}
                  className={cn(
                    "flex h-16 flex-col items-start justify-between rounded-lg border p-1.5 text-left transition sm:h-20",
                    isSelected
                      ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                      : "border-[var(--border)] bg-[var(--surface-2)]/40 hover:border-[var(--border-strong)]"
                  )}
                >
                  <span
                    className={cn(
                      "num rounded px-1 text-[11px] font-medium",
                      isToday
                        ? "bg-[var(--accent)] text-white"
                        : "text-[var(--text)]"
                    )}
                  >
                    {cell.dayNum}
                  </span>

                  <div className="flex w-full flex-wrap gap-1">
                    {dayTasks.slice(0, 3).map((t) => (
                      <span
                        key={t.id}
                        className="h-1.5 w-1.5 rounded-full"
                        style={{
                          backgroundColor:
                            t.type === "prova"
                              ? "var(--danger)"
                              : "var(--accent)",
                        }}
                        title={t.title}
                      />
                    ))}
                    {dayAbs.length > 0 && (
                      <span
                        className="h-1.5 w-1.5 rounded-full bg-[var(--warn)]"
                        title="Falta registrada"
                      />
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-3 flex flex-wrap gap-4 text-[11px] text-[var(--muted)]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[var(--danger)]" />
              Prova
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[var(--accent)]" />
              Entrega / Trabalho
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[var(--warn)]" />
              Falta registrada
            </span>
          </div>
        </div>

        {/* Painel do dia selecionado */}
        <div className="flex flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 lg:col-span-4">
          <div>
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
              <div className="flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-[var(--accent)]" />
                <span className="num text-sm font-semibold text-[var(--text)]">
                  {formatDateBR(selectedDate)}
                </span>
              </div>
              <button
                type="button"
                disabled={activeSubjects.length === 0}
                onClick={() => setTaskModalOpen(true)}
                className="inline-flex items-center gap-1 rounded-md bg-[var(--surface-2)] px-2 py-1 text-[11px] font-medium text-[var(--accent)] hover:bg-[var(--accent-soft)]"
              >
                <Plus className="h-3 w-3" />
                Evento
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <p className="mb-2 text-xs font-semibold text-[var(--text-secondary)]">
                  Provas e Entregas ({selectedDayTasks.length})
                </p>
                {selectedDayTasks.length === 0 ? (
                  <p className="text-xs text-[var(--muted)]">
                    Nenhuma prova ou entrega nesta data.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {selectedDayTasks.map((t) => {
                      const sub = subjectMap.get(t.subjectId);
                      return (
                        <div
                          key={t.id}
                          className="rounded-lg border border-[var(--border)] bg-[var(--surface-2)]/60 p-2.5"
                        >
                          <div className="flex items-center gap-1.5">
                            <TaskTypeBadge type={t.type} />
                            {sub && (
                              <span
                                className="num text-[11px] font-semibold"
                                style={{ color: sub.color }}
                              >
                                {sub.code}
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-xs font-medium text-[var(--text)]">
                            {t.title}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold text-[var(--text-secondary)]">
                  Faltas registradas ({selectedDayAbsences.length})
                </p>
                {selectedDayAbsences.length === 0 ? (
                  <p className="text-xs text-[var(--muted)]">
                    Nenhuma falta lançada neste dia.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {selectedDayAbsences.map((ab) => (
                      <div
                        key={ab.id}
                        className="flex items-center justify-between rounded-lg border border-[var(--warn)]/30 bg-[var(--warn-soft)] px-3 py-2 text-xs"
                      >
                        <span className="font-medium text-[var(--text)]">
                          {ab.subjectCode} — {ab.subjectName}
                        </span>
                        <span className="num font-semibold text-[var(--warn)]">
                          -{ab.qty} aula(s)
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      <TaskModal
        open={taskModalOpen}
        onClose={() => setTaskModalOpen(false)}
        defaultDate={selectedDate}
      />
    </div>
  );
}
