import type {
  FormulaType,
  GradeCalculationResult,
  GradeComponent,
  GradeStatus,
  Subject,
} from "@/lib/types/academic";

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function normalizeScore(component: GradeComponent): number | null {
  if (component.score === null || component.score === undefined) return null;
  const max = component.maxScore > 0 ? component.maxScore : 10;
  return (component.score / max) * 10;
}

export function getGradeStatus(
  average: number | null,
  passingGrade = 6.0
): GradeStatus {
  if (average === null) return "pending";
  if (average >= passingGrade) return "approved";
  if (average >= 4.5) return "at_risk";
  return "critical";
}

export function calculateSubjectGrades(
  subject: Pick<Subject, "formulaType" | "hasP3" | "passingGrade">,
  components: GradeComponent[]
): GradeCalculationResult {
  const ordered = [...components].sort((a, b) => a.orderIndex - b.orderIndex);
  const passing = subject.passingGrade || 6.0;
  const p3Comp = ordered.find((c) => c.role === "p3");
  const regularComps = ordered.filter((c) => c.role !== "p3");

  if (regularComps.length === 0) {
    return {
      currentAverage: null,
      projectedAverage: 0,
      status: "pending",
      hasAnyScore: false,
      p3Applied: false,
      p3ReplacedName: null,
      nextPendingComponent: null,
      neededForSix: null,
      simulatorMessage: "Adicione componentes avaliativos para calcular a média.",
      simulatorFeasible: true,
    };
  }

  const effectiveWeights = resolveEffectiveWeights(
    regularComps,
    subject.formulaType
  );

  // Clone scores so P3 substitution can adjust P1 or P2
  const effectiveScores = regularComps.map((c) => normalizeScore(c));
  const hasAnyRegularScore = effectiveScores.some((s) => s !== null);
  const p3Score = p3Comp ? normalizeScore(p3Comp) : null;

  let p3Applied = false;
  let p3ReplacedName: string | null = null;

  if (subject.hasP3 && p3Score !== null) {
    const p1Idx = regularComps.findIndex((c) => c.role === "p1");
    const p2Idx = regularComps.findIndex((c) => c.role === "p2");

    const candidateIndices = [p1Idx, p2Idx].filter((idx) => idx !== -1);
    if (candidateIndices.length > 0) {
      let targetIdx = candidateIndices[0];
      let lowestVal = effectiveScores[targetIdx] ?? -1;

      for (const idx of candidateIndices) {
        const val = effectiveScores[idx];
        if (val === null) {
          targetIdx = idx;
          lowestVal = -1;
          break;
        }
        if (lowestVal === -1 || val < lowestVal) {
          lowestVal = val;
          targetIdx = idx;
        }
      }

      if (lowestVal === -1 || p3Score > lowestVal) {
        effectiveScores[targetIdx] = p3Score;
        p3Applied = true;
        p3ReplacedName = regularComps[targetIdx].name;
      }
    }
  }

  const totalWeight = effectiveWeights.reduce((acc, w) => acc + w, 0);
  let weightedSum = 0;
  let gradedWeight = 0;

  regularComps.forEach((_, idx) => {
    const score = effectiveScores[idx];
    const weight = effectiveWeights[idx];
    if (score !== null) {
      weightedSum += score * weight;
      gradedWeight += weight;
    }
  });

  const currentAverage =
    gradedWeight > 0 ? round2(weightedSum / gradedWeight) : null;
  const projectedAverage =
    totalWeight > 0 ? round2(weightedSum / totalWeight) : 0;

  const pendingIndices = regularComps
    .map((_, idx) => idx)
    .filter((idx) => effectiveScores[idx] === null);

  const status =
    pendingIndices.length === 0
      ? getGradeStatus(projectedAverage, passing)
      : getGradeStatus(currentAverage, passing);

  // Simulator calculation
  let nextPendingComponent: GradeComponent | null = null;
  let neededForSix: number | null = null;
  let simulatorMessage = "";
  let simulatorFeasible = true;

  if (pendingIndices.length > 0 && totalWeight > 0) {
    const nextIdx = pendingIndices[0];
    nextPendingComponent = regularComps[nextIdx];
    const remainingWeight = pendingIndices.reduce(
      (sum, idx) => sum + effectiveWeights[idx],
      0
    );

    const requiredTotal = passing * totalWeight;
    const missingPoints = requiredTotal - weightedSum;
    const rawNeeded = missingPoints / remainingWeight;
    neededForSix = round2(Math.max(0, rawNeeded));

    const maxNext = nextPendingComponent.maxScore || 10;
    const scaledNeeded = round2((neededForSix / 10) * maxNext);

    if (rawNeeded <= 0) {
      neededForSix = 0;
      simulatorMessage = `Média ${passing.toFixed(1).replace(".", ",")} já garantida pelas notas lançadas!`;
      simulatorFeasible = true;
    } else if (scaledNeeded > maxNext) {
      simulatorFeasible = false;
      simulatorMessage =
        pendingIndices.length === 1
          ? `Precisaria de ${scaledNeeded.toFixed(1).replace(".", ",")} em ${nextPendingComponent.name} (acima de ${maxNext})${subject.hasP3 ? " — P3 pode recuperar!" : "."}`
          : `Média necessária de ${scaledNeeded.toFixed(1).replace(".", ",")} nas ${pendingIndices.length} avaliações restantes${subject.hasP3 ? " (P3 disponível)." : "."}`;
    } else {
      simulatorFeasible = true;
      simulatorMessage =
        pendingIndices.length === 1
          ? `Precisa de ${scaledNeeded.toFixed(1).replace(".", ",")} em ${nextPendingComponent.name} para fechar com ${passing.toFixed(1).replace(".", ",")}.`
          : `Precisa manter média ${scaledNeeded.toFixed(1).replace(".", ",")} nas ${pendingIndices.length} avaliações restantes para fechar com ${passing.toFixed(1).replace(".", ",")}.`;
    }
  } else if (totalWeight > 0) {
    if (projectedAverage >= passing) {
      neededForSix = 0;
      simulatorFeasible = true;
      simulatorMessage = `Fechou com média ${projectedAverage.toFixed(2).replace(".", ",")} — Aprovado!`;
    } else if (subject.hasP3 && p3Score === null && p3Comp) {
      // Simulate how much is needed in P3 by testing replacing lowest between P1/P2
      const p1Idx = regularComps.findIndex((c) => c.role === "p1");
      const p2Idx = regularComps.findIndex((c) => c.role === "p2");
      const candidates = [p1Idx, p2Idx].filter((i) => i !== -1);

      if (candidates.length > 0) {
        let lowestIdx = candidates[0];
        for (const i of candidates) {
          if ((effectiveScores[i] ?? 0) < (effectiveScores[lowestIdx] ?? 0)) {
            lowestIdx = i;
          }
        }
        const lowestScore = effectiveScores[lowestIdx] ?? 0;
        const lowestWeight = effectiveWeights[lowestIdx];
        const sumWithoutLowest = weightedSum - lowestScore * lowestWeight;
        const neededOnP3 = round2(
          (passing * totalWeight - sumWithoutLowest) / lowestWeight
        );

        nextPendingComponent = p3Comp;
        neededForSix = Math.max(0, neededOnP3);
        if (neededOnP3 <= 10) {
          simulatorFeasible = true;
          simulatorMessage = `Precisa de ${neededOnP3.toFixed(1).replace(".", ",")} na P3 (substitui ${regularComps[lowestIdx].name}) para fechar com ${passing.toFixed(1).replace(".", ",")}.`;
        } else {
          simulatorFeasible = false;
          simulatorMessage = `Mesmo com 10,0 na P3 substituindo ${regularComps[lowestIdx].name}, a média ficaria abaixo de ${passing.toFixed(1).replace(".", ",")}.`;
        }
      } else {
        simulatorFeasible = false;
        simulatorMessage = `Média final ${projectedAverage.toFixed(2).replace(".", ",")} abaixo de ${passing.toFixed(1).replace(".", ",")}.`;
      }
    } else {
      simulatorFeasible = false;
      simulatorMessage = `Média final ${projectedAverage.toFixed(2).replace(".", ",")} — abaixo da aprovação (${passing.toFixed(1).replace(".", ",")}).`;
    }
  }

  return {
    currentAverage: hasAnyRegularScore || p3Applied ? currentAverage : null,
    projectedAverage,
    status,
    hasAnyScore: hasAnyRegularScore || p3Applied,
    p3Applied,
    p3ReplacedName,
    nextPendingComponent,
    neededForSix,
    simulatorMessage,
    simulatorFeasible,
  };
}

function resolveEffectiveWeights(
  components: GradeComponent[],
  formulaType: FormulaType
): number[] {
  if (formulaType === "arithmetic") {
    return components.map(() => 1);
  }
  const weights = components.map((c) => (c.weight > 0 ? c.weight : 0));
  const sum = weights.reduce((a, b) => a + b, 0);
  if (sum === 0) {
    return components.map(() => 1);
  }
  return weights;
}

export function calculateSemesterPR(
  items: Array<{ subject: Subject; result: GradeCalculationResult }>
): number | null {
  const withGrades = items.filter(
    (item) => item.result.hasAnyScore && item.result.currentAverage !== null
  );
  if (withGrades.length === 0) return null;

  let weightedSum = 0;
  let totalCredits = 0;

  for (const item of withGrades) {
    const credits = item.subject.totalClasses > 0 ? item.subject.totalClasses : 40;
    const avg = item.result.currentAverage ?? 0;
    weightedSum += avg * credits;
    totalCredits += credits;
  }

  return totalCredits > 0 ? round2(weightedSum / totalCredits) : null;
}
