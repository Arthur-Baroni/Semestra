import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatGrade(value: number | null | undefined, digits = 1): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  return value.toFixed(digits).replace(".", ",");
}

export function formatPercent(value: number, digits = 1): string {
  return `${value.toFixed(digits).replace(".", ",")}%`;
}

export function formatDateBR(isoDate: string): string {
  if (!isoDate) return "—";
  const [y, m, d] = isoDate.split("-");
  if (!y || !m || !d) return isoDate;
  return `${d}/${m}/${y}`;
}

export function formatShortDateBR(isoDate: string): string {
  if (!isoDate) return "—";
  const [, m, d] = isoDate.split("-");
  if (!m || !d) return isoDate;
  return `${d}/${m}`;
}

export function daysUntil(isoDate: string): number {
  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);
  const start = new Date(`${todayStr}T00:00:00`);
  const target = new Date(`${isoDate}T00:00:00`);
  return Math.round((target.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
}

export function formatRelativeDue(isoDate: string): string {
  const diff = daysUntil(isoDate);
  if (diff < -1) return `Atrasado ${Math.abs(diff)}d`;
  if (diff === -1) return "Ontem";
  if (diff === 0) return "Hoje";
  if (diff === 1) return "Amanhã";
  if (diff <= 7) return `Em ${diff} dias`;
  return formatShortDateBR(isoDate);
}

export const WEEKDAY_NAMES: Record<number, string> = {
  1: "Segunda",
  2: "Terça",
  3: "Quarta",
  4: "Quinta",
  5: "Sexta",
  6: "Sábado",
};

export const WEEKDAY_SHORT: Record<number, string> = {
  1: "Seg",
  2: "Ter",
  3: "Qua",
  4: "Qui",
  5: "Sex",
  6: "Sáb",
};

export const SUBJECT_COLORS = [
  "#6366f1",
  "#38bdf8",
  "#10b981",
  "#f59e0b",
  "#ef4444",
  "#a78bfa",
  "#06b6d4",
  "#ec4899",
];
