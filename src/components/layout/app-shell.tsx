"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  BookOpen,
  CalendarDays,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  Layers,
  LayoutDashboard,
  Lock,
  Moon,
  Settings,
  Sun,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useTheme } from "@/components/providers/theme-provider";
import { useSemestra } from "@/components/providers/semestra-provider";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", shortLabel: "Início", icon: LayoutDashboard },
  { href: "/semestres", label: "Semestres", shortLabel: "Semestres", icon: Layers },
  { href: "/disciplinas", label: "Disciplinas", shortLabel: "Matérias", icon: BookOpen },
  { href: "/trabalhos", label: "Trabalhos", shortLabel: "Tarefas", icon: CheckSquare },
  { href: "/agenda", label: "Agenda", shortLabel: "Agenda", icon: CalendarDays },
  { href: "/analises", label: "Análises", shortLabel: "Análises", icon: BarChart3 },
  { href: "/configuracoes", label: "Configurações", shortLabel: "Config", icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const { data, activeSemester, switchSemester, loading, error, refresh } =
    useSemestra();
  const [collapsed, setCollapsed] = useState(false);

  if (pathname === "/login") {
    return <>{children}</>;
  }

  const handleLock = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  const isNavActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <div className="flex min-h-screen bg-[var(--bg)] text-[var(--text)]">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "sticky top-0 hidden h-screen shrink-0 flex-col border-r border-[var(--border)] bg-[var(--surface)] transition-all duration-200 md:flex",
          collapsed ? "w-[68px]" : "w-[244px]"
        )}
      >
        <div className="flex h-14 items-center justify-between border-b border-[var(--border)] px-3.5">
          <Link
            href="/"
            className="flex items-center gap-2.5 overflow-hidden font-semibold tracking-tight"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--accent)] text-white shadow-sm">
              <GraduationCap className="h-4 w-4" />
            </div>
            {!collapsed && (
              <div className="flex flex-col leading-none">
                <span className="text-sm font-semibold">Semestra</span>
                <span className="mt-0.5 text-[10px] font-medium text-[var(--muted)]">
                  FATEC Workspace
                </span>
              </div>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="rounded-md p-1 text-[var(--muted)] transition hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
            aria-label={collapsed ? "Expandir barra lateral" : "Recolher barra lateral"}
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        </div>

        {/* Semester selector */}
        {!collapsed && (
          <div className="border-b border-[var(--border)] px-3 py-3">
            <label className="mb-1.5 block text-[11px] font-medium text-[var(--muted)]">
              Semestre ativo
            </label>
            <select
              value={activeSemester?.id ?? ""}
              onChange={(e) => {
                if (e.target.value) switchSemester(e.target.value);
              }}
              className="num w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1.5 text-xs font-medium text-[var(--text)] outline-none transition focus:border-[var(--accent)]"
            >
              {(data?.semesters ?? []).map((sem) => (
                <option key={sem.id} value={sem.id}>
                  {sem.code} — {sem.name}
                </option>
              ))}
            </select>
          </div>
        )}

        <nav className="flex-1 space-y-1 overflow-y-auto px-2.5 py-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isNavActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                title={collapsed ? item.label : undefined}
                className={cn(
                  "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition",
                  active
                    ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                    : "text-[var(--text-secondary)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]",
                  collapsed && "justify-center px-0"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        <div className="space-y-1 border-t border-[var(--border)] p-2.5">
          <button
            type="button"
            onClick={toggleTheme}
            title={theme === "dark" ? "Mudar para modo claro" : "Mudar para modo escuro"}
            className={cn(
              "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-[var(--text-secondary)] transition hover:bg-[var(--surface-2)] hover:text-[var(--text)]",
              collapsed && "justify-center px-0"
            )}
          >
            {theme === "dark" ? (
              <Sun className="h-4 w-4 shrink-0" />
            ) : (
              <Moon className="h-4 w-4 shrink-0" />
            )}
            {!collapsed && (
              <span>{theme === "dark" ? "Tema Claro" : "Tema Escuro"}</span>
            )}
          </button>
          <button
            type="button"
            onClick={handleLock}
            title="Bloquear acesso"
            className={cn(
              "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium text-[var(--muted)] transition hover:bg-[var(--surface-2)] hover:text-[var(--text)]",
              collapsed && "justify-center px-0"
            )}
          >
            <Lock className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Bloquear painel</span>}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile Header */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--surface)]/95 px-4 backdrop-blur-md md:hidden">
          <Link href="/" className="flex items-center gap-2 font-semibold">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--accent)] text-white">
              <GraduationCap className="h-4 w-4" />
            </div>
            <span className="text-sm font-semibold">Semestra</span>
          </Link>

          <div className="flex items-center gap-1.5">
            <select
              aria-label="Selecionar semestre"
              value={activeSemester?.id ?? ""}
              onChange={(e) => {
                if (e.target.value) switchSemester(e.target.value);
              }}
              className="num rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2 py-1 text-xs font-medium text-[var(--text)] outline-none"
            >
              {(data?.semesters ?? []).map((sem) => (
                <option key={sem.id} value={sem.id}>
                  {sem.code}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Alternar tema"
              className="rounded-lg border border-[var(--border)] bg-[var(--surface-2)] p-1.5 text-[var(--text-secondary)]"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>
            <Link
              href="/analises"
              aria-label="Análises"
              className="rounded-lg border border-[var(--border)] bg-[var(--surface-2)] p-1.5 text-[var(--text-secondary)]"
            >
              <BarChart3 className="h-4 w-4" />
            </Link>
            <Link
              href="/configuracoes"
              aria-label="Configurações"
              className="rounded-lg border border-[var(--border)] bg-[var(--surface-2)] p-1.5 text-[var(--text-secondary)]"
            >
              <Settings className="h-4 w-4" />
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-24 pt-5 sm:px-6 md:pb-10 md:pt-7">
          {loading ? (
            <div className="space-y-4">
              <div className="h-8 w-52 animate-pulse rounded-lg bg-[var(--surface-2)]" />
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                {[1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="h-24 animate-pulse rounded-xl border border-[var(--border)] bg-[var(--surface)]"
                  />
                ))}
              </div>
              <div className="h-72 animate-pulse rounded-xl border border-[var(--border)] bg-[var(--surface)]" />
            </div>
          ) : error ? (
            <div className="rounded-xl border border-[var(--danger)]/30 bg-[var(--danger-soft)] p-5">
              <h2 className="text-sm font-semibold text-[var(--danger)]">
                Não foi possível conectar ao banco Neon
              </h2>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">{error}</p>
              <button
                type="button"
                onClick={refresh}
                className="mt-3 rounded-lg bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--text)] border border-[var(--border)]"
              >
                Tentar novamente
              </button>
            </div>
          ) : (
            children
          )}
        </main>

        {/* Mobile Bottom Navigation */}
        <nav className="fixed bottom-0 left-0 right-0 z-30 flex items-center justify-around border-t border-[var(--border)] bg-[var(--surface)]/95 px-1 py-1.5 backdrop-blur-md md:hidden">
          {NAV_ITEMS.slice(0, 5).map((item) => {
            const Icon = item.icon;
            const active = isNavActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex flex-1 flex-col items-center gap-0.5 rounded-lg py-1 text-[10px] font-medium transition",
                  active ? "text-[var(--accent)]" : "text-[var(--muted)]"
                )}
              >
                <Icon className="h-4 w-4" />
                <span>{item.shortLabel}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
