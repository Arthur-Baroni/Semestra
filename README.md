# Semestra

Plataforma pessoal de gerenciamento acadêmico criada para substituir o fluxo do portal **SIGA (FATEC / Centro Paula Souza)** no dia a dia com uma interface rápida, responsiva e analítica.

## Funcionalidades principais

- **Dashboard do Semestre:** Visão consolidada com Média Geral (PR), disciplinas ativas, entregas dos próximos 7 dias e alertas de nota ou frequência.
- **Gestão de Disciplinas & Simulador de Notas (Padrão FATEC):**
  - Fórmulas personalizadas por matéria (média ponderada ou aritmética) e suporte opcional à **P3 (substitutiva)**.
  - Simulador automático de quanto é necessário tirar na próxima avaliação para atingir média **6,0**.
- **Controle de Frequência (Regra dos 75%):**
  - Registro rápido de faltas (`+1`, `+2`, `+4` aulas) com data e observação, saldo restante até o limite de **25%** e alertas progressivos.
- **Trabalhos, Provas e Entregas:** Alternância entre visualização em **Lista** e **Kanban**, filtros por disciplina/status/prazo e checklist de subtarefas.
- **Agenda & Grade Horária:** Grade semanal de segunda a sábado e calendário mensal com provas, entregas e faltas registradas.
- **Análises de Desempenho:** Gráficos interativos comparando médias por disciplina, frequência e histórico entre semestres.
- **Backup & Semestres:** Seletor de semestre ativo e exportação/importação completa em JSON.

## Stack

- **Frontend:** Next.js (App Router) + React + TypeScript + Tailwind CSS
- **UI & Visualização:** Lucide React + Recharts
- **Banco de Dados:** Neon (PostgreSQL Serverless) + Drizzle ORM
- **Hospedagem:** Vercel

## Como executar localmente

1. Instale as dependências:
   ```bash
   npm install
   ```
2. Copie `.env.example` para `.env.local` e preencha `DATABASE_URL`, `AUTH_SECRET` e `APP_PASSCODE`.
3. Aplique o schema no Neon e popule o banco com o seed inicial:
   ```bash
   npm run db:push
   npm run db:seed
   ```
4. Inicie o servidor de desenvolvimento:
   ```bash
   npm run dev
   ```
