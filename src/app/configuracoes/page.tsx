"use client";

import React, { useRef, useState } from "react";
import {
  CheckCircle2,
  Database,
  Download,
  Moon,
  Plus,
  RotateCcw,
  Sun,
  Trash2,
  Upload,
} from "lucide-react";
import { useSemestra } from "@/components/providers/semestra-provider";
import { useTheme } from "@/components/providers/theme-provider";
import { useToast } from "@/components/providers/toast-provider";
import { ConfirmDialog } from "@/components/ui/modal";
import type { BackupPayload } from "@/lib/types/academic";
import { cn, formatDateBR } from "@/lib/utils";

export default function ConfiguracoesPage() {
  const {
    data,
    activeSemester,
    switchSemester,
    createSemester,
    deleteSemester,
    importBackup,
    reseedDatabase,
  } = useSemestra();
  const { theme, setTheme } = useTheme();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [code, setCode] = useState("2027.1");
  const [name, setName] = useState("1º Semestre 2027");
  const [startDate, setStartDate] = useState("2027-02-08");
  const [endDate, setEndDate] = useState("2027-06-30");
  const [setActiveOnCreate, setSetActiveOnCreate] = useState(true);
  const [creatingSem, setCreatingSem] = useState(false);

  const [reseedConfirm, setReseedConfirm] = useState(false);
  const [deletingSemId, setDeletingSemId] = useState<string | null>(null);

  const handleCreateSemester = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingSem(true);
    try {
      await createSemester({
        code: code.trim(),
        name: name.trim(),
        startDate,
        endDate,
        isActive: setActiveOnCreate,
      });
    } finally {
      setCreatingSem(false);
    }
  };

  const handleExportJson = async () => {
    try {
      const res = await fetch("/api/backup");
      if (!res.ok) throw new Error();
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `semestra-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast({ title: "Backup JSON exportado", type: "success" });
    } catch {
      toast({ title: "Erro ao exportar backup", type: "error" });
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as BackupPayload;
      await importBackup(parsed);
    } catch {
      toast({
        title: "Arquivo inválido",
        description: "Selecione um backup JSON válido exportado pelo Semestra.",
        type: "error",
      });
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-[var(--text)] sm:text-2xl">
          Configurações & Semestres
        </h1>
        <p className="mt-0.5 text-xs text-[var(--muted)] sm:text-sm">
          Gerencie semestres acadêmicos, tema visual e backup JSON sincronizado com o Neon.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Semestres */}
        <section className="space-y-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 lg:col-span-7">
          <div>
            <h2 className="text-sm font-semibold text-[var(--text)]">
              Gestão de Semestres
            </h2>
            <p className="mt-0.5 text-xs text-[var(--muted)]">
              Alterne o semestre ativo ou crie novos períodos letivos.
            </p>
          </div>

          <div className="space-y-2">
            {(data?.semesters ?? []).map((sem) => {
              const isAct = sem.id === activeSemester?.id;
              return (
                <div
                  key={sem.id}
                  className={cn(
                    "flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3.5",
                    isAct
                      ? "border-[var(--accent)]/50 bg-[var(--accent-soft)]"
                      : "border-[var(--border)] bg-[var(--surface-2)]/50"
                  )}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="num text-sm font-semibold text-[var(--text)]">
                        {sem.code}
                      </span>
                      <span className="text-xs font-medium text-[var(--text-secondary)]">
                        {sem.name}
                      </span>
                      {isAct && (
                        <span className="inline-flex items-center gap-1 rounded bg-[var(--accent)] px-1.5 py-0.5 text-[10px] font-semibold text-white">
                          <CheckCircle2 className="h-3 w-3" /> Ativo
                        </span>
                      )}
                    </div>
                    <p className="num mt-0.5 text-[11px] text-[var(--muted)]">
                      {formatDateBR(sem.startDate)} até {formatDateBR(sem.endDate)}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {!isAct && (
                      <button
                        type="button"
                        onClick={() => switchSemester(sem.id)}
                        className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--text)] hover:border-[var(--accent)]"
                      >
                        Ativar
                      </button>
                    )}
                    {(data?.semesters.length ?? 0) > 1 && (
                      <button
                        type="button"
                        onClick={() => setDeletingSemId(sem.id)}
                        className="rounded-lg p-1.5 text-[var(--muted)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]"
                        title="Excluir semestre"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <form
            onSubmit={handleCreateSemester}
            className="space-y-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/50 p-4"
          >
            <p className="text-xs font-semibold text-[var(--text)]">
              Criar novo semestre
            </p>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <input
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Código (ex: 2027.1)"
                className="num rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs outline-none"
              />
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nome (ex: 1º Semestre 2027)"
                className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs outline-none"
              />
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="num rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs outline-none"
              />
              <input
                type="date"
                required
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="num rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                <input
                  type="checkbox"
                  checked={setActiveOnCreate}
                  onChange={(e) => setSetActiveOnCreate(e.target.checked)}
                  className="accent-[var(--accent)]"
                />
                Definir como semestre ativo
              </label>

              <button
                type="submit"
                disabled={creatingSem}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 py-2 text-xs font-medium text-white hover:bg-[var(--accent-hover)] disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" />
                {creatingSem ? "Criando..." : "Criar semestre"}
              </button>
            </div>
          </form>
        </section>

        {/* Aparência & Backup JSON */}
        <section className="space-y-5 lg:col-span-5">
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
            <h2 className="text-sm font-semibold text-[var(--text)]">
              Aparência
            </h2>
            <p className="mt-0.5 text-xs text-[var(--muted)]">
              Escolha entre Dark mode padrão ou Light mode.
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setTheme("dark")}
                className={cn(
                  "flex items-center justify-center gap-2 rounded-xl border py-2.5 text-xs font-medium transition",
                  theme === "dark"
                    ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                    : "border-[var(--border)] bg-[var(--surface-2)] text-[var(--text-secondary)]"
                )}
              >
                <Moon className="h-4 w-4" />
                Dark Mode
              </button>
              <button
                type="button"
                onClick={() => setTheme("light")}
                className={cn(
                  "flex items-center justify-center gap-2 rounded-xl border py-2.5 text-xs font-medium transition",
                  theme === "light"
                    ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                    : "border-[var(--border)] bg-[var(--surface-2)] text-[var(--text-secondary)]"
                )}
              >
                <Sun className="h-4 w-4" />
                Light Mode
              </button>
            </div>
          </div>

          <div className="space-y-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
            <div className="flex items-center gap-2">
              <Database className="h-4 w-4 text-[var(--accent)]" />
              <h2 className="text-sm font-semibold text-[var(--text)]">
                Backup & Banco Neon
              </h2>
            </div>
            <p className="text-xs text-[var(--muted)]">
              Exporte todos os semestres, matérias, notas, faltas e tarefas em JSON ou importe um arquivo salvo.
            </p>

            <div className="flex flex-col gap-2 pt-1">
              <button
                type="button"
                onClick={handleExportJson}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-4 py-2.5 text-xs font-medium text-[var(--text)] transition hover:border-[var(--accent)]"
              >
                <Download className="h-4 w-4" />
                Exportar backup em JSON
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleImportFile}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-4 py-2.5 text-xs font-medium text-[var(--text)] transition hover:border-[var(--accent)]"
              >
                <Upload className="h-4 w-4" />
                Importar backup JSON
              </button>

              <button
                type="button"
                onClick={() => setReseedConfirm(true)}
                className="mt-1 inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--danger)]/30 bg-[var(--danger-soft)] px-4 py-2.5 text-xs font-medium text-[var(--danger)]"
              >
                <RotateCcw className="h-4 w-4" />
                Restaurar dados de exemplo FATEC
              </button>
            </div>
          </div>
        </section>
      </div>

      <ConfirmDialog
        open={reseedConfirm}
        onClose={() => setReseedConfirm(false)}
        onConfirm={reseedDatabase}
        title="Restaurar dados de exemplo"
        description="Isso substituirá os dados atuais no banco Neon pelo conjunto inicial de exemplo FATEC (2026.1 e 2026.2). Deseja continuar?"
        confirmLabel="Restaurar"
        danger
      />

      <ConfirmDialog
        open={Boolean(deletingSemId)}
        onClose={() => setDeletingSemId(null)}
        onConfirm={async () => {
          if (deletingSemId) await deleteSemester(deletingSemId);
        }}
        title="Excluir semestre"
        description="Todas as disciplinas, notas e tarefas vinculadas a este semestre serão removidas permanentemente."
        confirmLabel="Excluir"
        danger
      />
    </div>
  );
}
