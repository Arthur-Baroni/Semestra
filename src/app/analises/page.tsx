"use client";

import React, { useMemo } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useSemestra } from "@/components/providers/semestra-provider";
import { calculateSubjectAttendance } from "@/lib/domain/attendance";
import {
  calculateSemesterPR,
  calculateSubjectGrades,
} from "@/lib/domain/grades";

export default function AnalisesPage() {
  const { data, activeSemester, activeSubjects } = useSemestra();

  const gradesChartData = useMemo(() => {
    return activeSubjects.map((sub) => {
      const avg = sub.gradeCalc.currentAverage ?? 0;
      const color =
        sub.gradeCalc.currentAverage === null
          ? "#64748b"
          : avg >= 6
          ? "#10b981"
          : avg >= 4.5
          ? "#f59e0b"
          : "#ef4444";
      return {
        code: sub.code,
        name: sub.name,
        media: Number(avg.toFixed(2)),
        fill: color,
      };
    });
  }, [activeSubjects]);

  const attendanceChartData = useMemo(() => {
    return activeSubjects.map((sub) => {
      const pct = sub.attendanceCalc.absencePercentage;
      const fill =
        sub.attendanceCalc.alertLevel === "danger"
          ? "#ef4444"
          : sub.attendanceCalc.alertLevel === "warning"
          ? "#f59e0b"
          : "#10b981";
      return {
        code: sub.code,
        name: sub.name,
        faltasPct: pct,
        faltasCount: sub.attendanceCalc.totalAbsences,
        maxFaltas: sub.attendanceCalc.maxAllowedAbsences,
        fill,
      };
    });
  }, [activeSubjects]);

  const semesterHistoryData = useMemo(() => {
    if (!data) return [];
    const sortedSems = [...data.semesters].sort((a, b) =>
      a.code.localeCompare(b.code)
    );
    return sortedSems.map((sem) => {
      const semSubjects = data.subjects.filter((s) => s.semesterId === sem.id);
      const subjectResults = semSubjects.map((sub) => {
        const subGrades = data.grades.filter((g) => g.subjectId === sub.id);
        return {
          subject: sub,
          result: calculateSubjectGrades(sub, subGrades),
        };
      });
      const pr = calculateSemesterPR(subjectResults) ?? 0;
      const semTasks = data.tasks.filter((t) => t.semesterId === sem.id);
      const doneTasks = semTasks.filter((t) => t.status === "done").length;
      const completionRate =
        semTasks.length > 0
          ? Math.round((doneTasks / semTasks.length) * 100)
          : 0;

      const avgAttendance =
        semSubjects.length > 0
          ? Math.round(
              (semSubjects.reduce((acc, sub) => {
                const subAbs = data.absences.filter((a) => a.subjectId === sub.id);
                return acc + calculateSubjectAttendance(sub, subAbs).attendancePercentage;
              }, 0) /
                semSubjects.length) *
                10
            ) / 10
          : 100;

      return {
        semestre: sem.code,
        pr: Number(pr.toFixed(2)),
        conclusao: completionRate,
        presenca: avgAttendance,
      };
    });
  }, [data]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-[var(--text)] sm:text-2xl">
          Análises de Desempenho {activeSemester ? `• ${activeSemester.code}` : ""}
        </h1>
        <p className="mt-0.5 text-xs text-[var(--muted)] sm:text-sm">
          Comparativo de médias (corte 6,0), limite de faltas (25%) e evolução histórica.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Gráfico de Médias */}
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-[var(--text)]">
              Média Atual por Disciplina
            </h2>
            <p className="text-xs text-[var(--muted)]">
              Linha tracejada marca a média de aprovação FATEC (6,0)
            </p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={gradesChartData} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis
                  dataKey="code"
                  tick={{ fill: "var(--muted)", fontSize: 12 }}
                  axisLine={{ stroke: "var(--border)" }}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 10]}
                  tick={{ fill: "var(--muted)", fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: "var(--surface-2)" }}
                  contentStyle={{
                    backgroundColor: "var(--surface)",
                    borderColor: "var(--border-strong)",
                    borderRadius: "10px",
                    fontSize: "12px",
                    color: "var(--text)",
                  }}
                />
                <ReferenceLine
                  y={6}
                  stroke="#f59e0b"
                  strokeDasharray="5 5"
                  label={{
                    value: "Média 6,0",
                    position: "insideTopRight",
                    fill: "#f59e0b",
                    fontSize: 11,
                  }}
                />
                <Bar dataKey="media" name="Média" radius={[6, 6, 0, 0]} maxBarSize={48}>
                  {gradesChartData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Gráfico de Faltas */}
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-[var(--text)]">
              Percentual de Faltas por Disciplina
            </h2>
            <p className="text-xs text-[var(--muted)]">
              Linha tracejada indica o limite máximo de 25% (regra dos 75%)
            </p>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={attendanceChartData} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis
                  dataKey="code"
                  tick={{ fill: "var(--muted)", fontSize: 12 }}
                  axisLine={{ stroke: "var(--border)" }}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 30]}
                  unit="%"
                  tick={{ fill: "var(--muted)", fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: "var(--surface-2)" }}
                  contentStyle={{
                    backgroundColor: "var(--surface)",
                    borderColor: "var(--border-strong)",
                    borderRadius: "10px",
                    fontSize: "12px",
                    color: "var(--text)",
                  }}
                />
                <ReferenceLine
                  y={25}
                  stroke="#ef4444"
                  strokeDasharray="5 5"
                  label={{
                    value: "Limite 25%",
                    position: "insideTopRight",
                    fill: "#ef4444",
                    fontSize: 11,
                  }}
                />
                <Bar dataKey="faltasPct" name="% Faltas" radius={[6, 6, 0, 0]} maxBarSize={48}>
                  {attendanceChartData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Histórico entre Semestres */}
      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
        <div className="mb-4">
          <h2 className="text-sm font-semibold text-[var(--text)]">
            Evolução entre Semestres (PR & Taxa de Entrega)
          </h2>
          <p className="text-xs text-[var(--muted)]">
            Acompanhe sua evolução acadêmica ao longo da graduação
          </p>
        </div>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={semesterHistoryData} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
              <XAxis
                dataKey="semestre"
                tick={{ fill: "var(--muted)", fontSize: 12 }}
                axisLine={{ stroke: "var(--border)" }}
                tickLine={false}
              />
              <YAxis
                yAxisId="left"
                domain={[0, 10]}
                tick={{ fill: "var(--muted)", fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                yAxisId="right"
                orientation="right"
                domain={[0, 100]}
                unit="%"
                tick={{ fill: "var(--muted)", fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "var(--surface)",
                  borderColor: "var(--border-strong)",
                  borderRadius: "10px",
                  fontSize: "12px",
                  color: "var(--text)",
                }}
              />
              <Line
                yAxisId="left"
                type="monotone"
                dataKey="pr"
                name="Média Geral (PR)"
                stroke="#6366f1"
                strokeWidth={2.5}
                dot={{ r: 4 }}
              />
              <Line
                yAxisId="right"
                type="monotone"
                dataKey="conclusao"
                name="% Entregas Concluídas"
                stroke="#10b981"
                strokeWidth={2.5}
                dot={{ r: 4 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
