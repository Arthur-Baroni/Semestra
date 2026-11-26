import { db } from "./index";
import {
  absences,
  classSchedules,
  gradeComponents,
  semesters,
  subjects,
  tasks,
} from "./schema";
import { count } from "drizzle-orm";

try {
  process.loadEnvFile(".env.local");
} catch {
  // Ignore when running in hosted environment
}

function addDaysISO(base: Date, offset: number): string {
  const d = new Date(base);
  d.setDate(d.getDate() + offset);
  return d.toISOString().slice(0, 10);
}

export async function seedDatabase(force = false): Promise<{ seeded: boolean }> {
  const [{ value }] = await db.select({ value: count() }).from(semesters);
  if (Number(value) > 0 && !force) {
    return { seeded: false };
  }

  if (force) {
    await db.delete(semesters);
  }

  const today = new Date();

  // Semestre anterior (2026.1) para comparativo histórico
  const [semPrev, semActive] = await db
    .insert(semesters)
    .values([
      {
        code: "2026.1",
        name: "1º Semestre 2026",
        startDate: "2026-02-09",
        endDate: "2026-06-30",
        isActive: false,
      },
      {
        code: "2026.2",
        name: "2º Semestre 2026",
        startDate: "2026-08-03",
        endDate: "2026-12-18",
        isActive: true,
      },
    ])
    .returning();

  // Matérias do semestre anterior (histórico concluído)
  const prevSubjects = await db
    .insert(subjects)
    .values([
      {
        semesterId: semPrev.id,
        name: "Algoritmos e Lógica de Programação",
        code: "ALP1",
        professor: "Prof. Carlos Eduardo",
        room: "Lab 01",
        totalClasses: 80,
        color: "#38bdf8",
        formulaType: "weighted",
        hasP3: true,
        passingGrade: 6.0,
        notes: "Semestre concluído com foco em C e estruturas básicas.",
        links: [],
      },
      {
        semesterId: semPrev.id,
        name: "Engenharia de Software I",
        code: "ESW1",
        professor: "Prof. Ricardo Almeida",
        room: "Sala A-04",
        totalClasses: 80,
        color: "#a78bfa",
        formulaType: "weighted",
        hasP3: true,
        passingGrade: 6.0,
        notes: "Documentação UML e levantamento de requisitos.",
        links: [],
      },
      {
        semesterId: semPrev.id,
        name: "Modelagem de Banco de Dados",
        code: "MBD1",
        professor: "Profa. Camila Nogueira",
        room: "Lab 03",
        totalClasses: 40,
        color: "#34d399",
        formulaType: "arithmetic",
        hasP3: true,
        passingGrade: 6.0,
        notes: "MER, DER e normalização até 3FN.",
        links: [],
      },
      {
        semesterId: semPrev.id,
        name: "Sistemas Operacionais I",
        code: "SOP1",
        professor: "Prof. Fábio Henrique",
        room: "Lab 02",
        totalClasses: 80,
        color: "#fb923c",
        formulaType: "weighted",
        hasP3: true,
        passingGrade: 6.0,
        notes: "Processos, threads e gerenciamento de memória.",
        links: [],
      },
    ])
    .returning();

  await db.insert(gradeComponents).values([
    { subjectId: prevSubjects[0].id, name: "P1", role: "p1", weight: 40, score: 8.2, maxScore: 10, orderIndex: 0 },
    { subjectId: prevSubjects[0].id, name: "P2", role: "p2", weight: 40, score: 7.8, maxScore: 10, orderIndex: 1 },
    { subjectId: prevSubjects[0].id, name: "Listas", role: "work", weight: 20, score: 9.0, maxScore: 10, orderIndex: 2 },

    { subjectId: prevSubjects[1].id, name: "P1", role: "p1", weight: 35, score: 7.0, maxScore: 10, orderIndex: 0 },
    { subjectId: prevSubjects[1].id, name: "P2", role: "p2", weight: 35, score: 7.6, maxScore: 10, orderIndex: 1 },
    { subjectId: prevSubjects[1].id, name: "Projeto", role: "work", weight: 30, score: 8.5, maxScore: 10, orderIndex: 2 },

    { subjectId: prevSubjects[2].id, name: "P1", role: "p1", weight: 50, score: 8.5, maxScore: 10, orderIndex: 0 },
    { subjectId: prevSubjects[2].id, name: "P2", role: "p2", weight: 50, score: 8.0, maxScore: 10, orderIndex: 1 },

    { subjectId: prevSubjects[3].id, name: "P1", role: "p1", weight: 40, score: 5.5, maxScore: 10, orderIndex: 0 },
    { subjectId: prevSubjects[3].id, name: "P2", role: "p2", weight: 40, score: 6.8, maxScore: 10, orderIndex: 1 },
    { subjectId: prevSubjects[3].id, name: "Labs", role: "work", weight: 20, score: 7.5, maxScore: 10, orderIndex: 2 },
  ]);

  await db.insert(tasks).values([
    {
      subjectId: prevSubjects[0].id,
      semesterId: semPrev.id,
      title: "Projeto Integrador - Algoritmos",
      type: "trabalho",
      status: "done",
      dueDate: "2026-06-15",
      weight: 2.0,
      priority: "high",
      description: "Entrega final em C.",
      subtasks: [{ id: "st-prev-1", title: "Implementar menu principal", done: true }],
    },
    {
      subjectId: prevSubjects[1].id,
      semesterId: semPrev.id,
      title: "Especificação de Requisitos",
      type: "trabalho",
      status: "done",
      dueDate: "2026-06-10",
      weight: 3.0,
      priority: "medium",
      description: "Documento SRS completo.",
      subtasks: [],
    },
    {
      subjectId: prevSubjects[2].id,
      semesterId: semPrev.id,
      title: "DER Sistema Acadêmico",
      type: "atividade",
      status: "done",
      dueDate: "2026-05-20",
      weight: 1.5,
      priority: "medium",
      description: "Modelo conceitual e lógico.",
      subtasks: [],
    },
  ]);

  // 5 matérias realistas do semestre ativo (2026.2)
  const activeSubjects = await db
    .insert(subjects)
    .values([
      {
        semesterId: semActive.id,
        name: "Engenharia de Software II",
        code: "ESW2",
        professor: "Prof. Ricardo Almeida",
        room: "Lab 04",
        totalClasses: 80,
        color: "#6366f1",
        formulaType: "weighted",
        hasP3: true,
        passingGrade: 6.0,
        notes:
          "Projeto semestral em equipe usando Scrum + entrega de arquitetura em camadas e testes automatizados.",
        links: [
          { id: "lnk-1", label: "Teams da Turma", url: "https://teams.microsoft.com" },
          { id: "lnk-2", label: "Drive de Materiais", url: "https://drive.google.com" },
        ],
      },
      {
        semesterId: semActive.id,
        name: "Banco de Dados Avançado",
        code: "BDA1",
        professor: "Profa. Camila Nogueira",
        room: "Lab 02",
        totalClasses: 80,
        color: "#f59e0b",
        formulaType: "weighted",
        hasP3: true,
        passingGrade: 6.0,
        notes:
          "Foco em tuning de queries PostgreSQL, índices B-Tree/GIN, triggers e controle de transações.",
        links: [
          { id: "lnk-3", label: "Repositório de SQL", url: "https://github.com" },
        ],
      },
      {
        semesterId: semActive.id,
        name: "Estrutura de Dados",
        code: "EDD1",
        professor: "Prof. Marcelo Tavares",
        room: "Sala B-12",
        totalClasses: 80,
        color: "#ef4444",
        formulaType: "weighted",
        hasP3: true,
        passingGrade: 6.0,
        notes:
          "Revisar árvores AVL, grafos (Dijkstra/BFS) e tabelas hash antes da P2.",
        links: [
          { id: "lnk-4", label: "Lista de Exercícios", url: "https://github.com" },
        ],
      },
      {
        semesterId: semActive.id,
        name: "Programação Web III",
        code: "PW3",
        professor: "Prof. Thiago Mendes",
        room: "Lab 05",
        totalClasses: 40,
        color: "#10b981",
        formulaType: "arithmetic",
        hasP3: true,
        passingGrade: 6.0,
        notes:
          "Stack com Next.js App Router, APIs REST e deploy serverless.",
        links: [
          { id: "lnk-5", label: "Documentação Next.js", url: "https://nextjs.org/docs" },
        ],
      },
      {
        semesterId: semActive.id,
        name: "Gestão Ágil de Projetos",
        code: "GAP1",
        professor: "Profa. Beatriz Costa",
        room: "Sala A-03",
        totalClasses: 40,
        color: "#06b6d4",
        formulaType: "weighted",
        hasP3: false,
        passingGrade: 6.0,
        notes:
          "Sprints, OKRs, métricas de fluxo (lead time e cycle time) e estudo de caso final.",
        links: [],
      },
    ])
    .returning();

  const [esw2, bda1, edd1, pw3, gap1] = activeSubjects;

  // Grade horária semanal (Seg=1 ... Sáb=6)
  await db.insert(classSchedules).values([
    { subjectId: esw2.id, dayOfWeek: 1, startTime: "19:00", endTime: "20:40", room: "Lab 04" },
    { subjectId: esw2.id, dayOfWeek: 3, startTime: "20:50", endTime: "22:30", room: "Lab 04" },
    { subjectId: bda1.id, dayOfWeek: 2, startTime: "19:00", endTime: "22:30", room: "Lab 02" },
    { subjectId: edd1.id, dayOfWeek: 4, startTime: "19:00", endTime: "22:30", room: "Sala B-12" },
    { subjectId: pw3.id, dayOfWeek: 5, startTime: "19:00", endTime: "20:40", room: "Lab 05" },
    { subjectId: gap1.id, dayOfWeek: 6, startTime: "08:00", endTime: "11:30", room: "Sala A-03" },
  ]);

  // Componentes de notas
  await db.insert(gradeComponents).values([
    // ESW2 (Ponderada: P1 35%, P2 35%, Projeto 30% + P3)
    { subjectId: esw2.id, name: "P1", role: "p1", weight: 35, score: 7.4, maxScore: 10, orderIndex: 0 },
    { subjectId: esw2.id, name: "P2", role: "p2", weight: 35, score: null, maxScore: 10, orderIndex: 1 },
    { subjectId: esw2.id, name: "Projeto Ágil", role: "work", weight: 30, score: 8.2, maxScore: 10, orderIndex: 2 },
    { subjectId: esw2.id, name: "P3 (Substitutiva)", role: "p3", weight: 0, score: null, maxScore: 10, orderIndex: 3 },

    // BDA1 (Ponderada: P1 40%, P2 40%, Labs 20% + P3) -> Em risco!
    { subjectId: bda1.id, name: "P1", role: "p1", weight: 40, score: 4.8, maxScore: 10, orderIndex: 0 },
    { subjectId: bda1.id, name: "P2", role: "p2", weight: 40, score: null, maxScore: 10, orderIndex: 1 },
    { subjectId: bda1.id, name: "Labs SQL", role: "work", weight: 20, score: 6.5, maxScore: 10, orderIndex: 2 },
    { subjectId: bda1.id, name: "P3 (Substitutiva)", role: "p3", weight: 0, score: null, maxScore: 10, orderIndex: 3 },

    // EDD1 (Ponderada: P1 40%, P2 40%, Listas 20% + P3) -> Crítico!
    { subjectId: edd1.id, name: "P1", role: "p1", weight: 40, score: 3.9, maxScore: 10, orderIndex: 0 },
    { subjectId: edd1.id, name: "P2", role: "p2", weight: 40, score: null, maxScore: 10, orderIndex: 1 },
    { subjectId: edd1.id, name: "Listas C++", role: "work", weight: 20, score: 5.0, maxScore: 10, orderIndex: 2 },
    { subjectId: edd1.id, name: "P3 (Substitutiva)", role: "p3", weight: 0, score: null, maxScore: 10, orderIndex: 3 },

    // PW3 (Aritmética)
    { subjectId: pw3.id, name: "Avaliação 1", role: "p1", weight: 33.3, score: 8.5, maxScore: 10, orderIndex: 0 },
    { subjectId: pw3.id, name: "Avaliação 2", role: "p2", weight: 33.3, score: null, maxScore: 10, orderIndex: 1 },
    { subjectId: pw3.id, name: "Projeto Full-Stack", role: "work", weight: 33.4, score: 9.0, maxScore: 10, orderIndex: 2 },
    { subjectId: pw3.id, name: "P3 (Substitutiva)", role: "p3", weight: 0, score: null, maxScore: 10, orderIndex: 3 },

    // GAP1 (Ponderada sem P3)
    { subjectId: gap1.id, name: "Prova Teórica", role: "p1", weight: 50, score: 6.5, maxScore: 10, orderIndex: 0 },
    { subjectId: gap1.id, name: "Seminário OKRs", role: "work", weight: 30, score: null, maxScore: 10, orderIndex: 1 },
    { subjectId: gap1.id, name: "Estudo de Caso", role: "work", weight: 20, score: 7.5, maxScore: 10, orderIndex: 2 },
  ]);

  // Faltas registradas
  await db.insert(absences).values([
    // ESW2: 6/80 = 7.5% (Verde)
    { subjectId: esw2.id, date: addDaysISO(today, -28), classesMissed: 2, reason: "Consulta médica" },
    { subjectId: esw2.id, date: addDaysISO(today, -14), classesMissed: 4, reason: "Imprevisto no trabalho" },

    // BDA1: 14/80 = 17.5% (Amarelo - atenção)
    { subjectId: bda1.id, date: addDaysISO(today, -45), classesMissed: 4, reason: "Trânsito na rodovia" },
    { subjectId: bda1.id, date: addDaysISO(today, -31), classesMissed: 4, reason: "Reunião de estágio" },
    { subjectId: bda1.id, date: addDaysISO(today, -17), classesMissed: 4, reason: "Gripe" },
    { subjectId: bda1.id, date: addDaysISO(today, -3), classesMissed: 2, reason: "Cheguei após o 2º horário" },

    // EDD1: 17/80 = 21.25% (Vermelho - perigo!)
    { subjectId: edd1.id, date: addDaysISO(today, -50), classesMissed: 4, reason: "Viagem a trabalho" },
    { subjectId: edd1.id, date: addDaysISO(today, -36), classesMissed: 4, reason: "Indisposição" },
    { subjectId: edd1.id, date: addDaysISO(today, -22), classesMissed: 4, reason: "Sem justificativa" },
    { subjectId: edd1.id, date: addDaysISO(today, -8), classesMissed: 4, reason: "Atraso de transporte" },
    { subjectId: edd1.id, date: addDaysISO(today, -1), classesMissed: 1, reason: "Saída antecipada" },

    // PW3: 2/40 = 5.0% (Verde)
    { subjectId: pw3.id, date: addDaysISO(today, -12), classesMissed: 2, reason: "Evento técnico" },

    // GAP1: 4/40 = 10.0% (Verde)
    { subjectId: gap1.id, date: addDaysISO(today, -19), classesMissed: 4, reason: "Compromisso familiar" },
  ]);

  // Trabalhos, Provas e Atividades
  await db.insert(tasks).values([
    {
      subjectId: bda1.id,
      semesterId: semActive.id,
      title: "Prova P2 - Índices e Tuning SQL",
      type: "prova",
      status: "in_progress",
      dueDate: addDaysISO(today, 2),
      weight: 4.0,
      priority: "high",
      description: "Revisar EXPLAIN ANALYZE, planos de execução e isolamento MVCC.",
      subtasks: [
        { id: "st-1", title: "Revisar slides de índices B-Tree vs Hash", done: true },
        { id: "st-2", title: "Refazer lista de otimização de joins", done: false },
        { id: "st-3", title: "Testar locks no pgAdmin", done: false },
      ],
    },
    {
      subjectId: edd1.id,
      semesterId: semActive.id,
      title: "Lista 4 - Grafos e Caminho Mínimo",
      type: "atividade",
      status: "todo",
      dueDate: addDaysISO(today, 4),
      weight: 1.0,
      priority: "high",
      description: "Implementar BFS, DFS e Dijkstra em C++ sem STL pronto para o grafo.",
      subtasks: [
        { id: "st-4", title: "Implementar lista de adjacência", done: true },
        { id: "st-5", title: "Implementar algoritmo de Dijkstra", done: false },
      ],
    },
    {
      subjectId: esw2.id,
      semesterId: semActive.id,
      title: "Entrega Sprint 3 - Testes E2E e Diagramas",
      type: "trabalho",
      status: "in_progress",
      dueDate: addDaysISO(today, 6),
      weight: 3.0,
      priority: "medium",
      description: "Subir cobertura de testes e atualizar diagrama de sequência no repositório.",
      subtasks: [
        { id: "st-6", title: "Atualizar diagrama de sequência", done: true },
        { id: "st-7", title: "Gravar vídeo de demo da sprint", done: false },
      ],
    },
    {
      subjectId: gap1.id,
      semesterId: semActive.id,
      title: "Seminário de Métricas Ágeis e OKRs",
      type: "seminario",
      status: "todo",
      dueDate: addDaysISO(today, 9),
      weight: 3.0,
      priority: "medium",
      description: "Apresentação em grupo de 15 minutos sobre estudo de caso real.",
      subtasks: [
        { id: "st-8", title: "Montar slides de métricas Kanban", done: false },
        { id: "st-9", title: "Ensaiar transição entre falas", done: false },
      ],
    },
    {
      subjectId: pw3.id,
      semesterId: semActive.id,
      title: "Deploy Projeto Next.js + PostgreSQL",
      type: "trabalho",
      status: "done",
      dueDate: addDaysISO(today, -3),
      weight: 3.3,
      priority: "low",
      description: "Aplicação full-stack publicada na Vercel com API REST.",
      subtasks: [
        { id: "st-10", title: "Configurar variáveis de ambiente", done: true },
        { id: "st-11", title: "Validar responsividade mobile", done: true },
      ],
    },
    {
      subjectId: edd1.id,
      semesterId: semActive.id,
      title: "Prova P2 - Árvores Balanceadas e Grafos",
      type: "prova",
      status: "todo",
      dueDate: addDaysISO(today, 12),
      weight: 4.0,
      priority: "high",
      description: "Rotações AVL, remoção em árvore binária e representação de grafos.",
      subtasks: [],
    },
  ]);

  return { seeded: true };
}

// Permite executar diretamente com `npm run db:seed`
const isDirectRun =
  typeof process !== "undefined" &&
  process.argv[1] &&
  process.argv[1].replace(/\\/g, "/").endsWith("seed.ts");

if (isDirectRun) {
  seedDatabase(false)
    .then((res) => {
      console.log(
        res.seeded
          ? "Seed do Semestra aplicado com sucesso no Neon!"
          : "Banco já possui dados — seed ignorado."
      );
      process.exit(0);
    })
    .catch((err) => {
      console.error("Erro ao rodar seed:", err);
      process.exit(1);
    });
}
