import type { GoalHorizon, SavingsGoal } from "./types";
import { fromCents, parseLocalDateParts, toCents } from "./finance";

export interface GoalPlanAnalysis {
  percentage: number;
  remainingAmount: number;
  monthsUntilDeadline: number | null;
  requiredMonthlySaving: number | null;
  requiredWeeklySaving: number | null;
  estimatedMonthsAtCurrentPace: number | null;
  paceStatus: "completed" | "on_track" | "needs_adjustment" | "no_pace";
}

export function getHorizonLabel(horizon: GoalHorizon): string {
  switch (horizon) {
    case "short":
      return "Corto plazo";
    case "medium":
      return "Mediano plazo";
    case "long":
      return "Largo plazo";
  }
}

export function analyzeSavingsGoal(
  goal: SavingsGoal,
  monthlyNetSavings: number,
  referenceDate: Date = new Date()
): GoalPlanAnalysis {
  const targetCents = toCents(goal.targetAmount);
  const currentCents = toCents(goal.currentAmount);
  const remainingCents = Math.max(0, targetCents - currentCents);
  const remainingAmount = fromCents(remainingCents);
  const percentage =
    targetCents > 0
      ? Math.min(100, Math.round((currentCents / targetCents) * 100))
      : 0;

  if (goal.isCompleted || remainingCents === 0) {
    return {
      percentage: 100,
      remainingAmount: 0,
      monthsUntilDeadline: 0,
      requiredMonthlySaving: 0,
      requiredWeeklySaving: 0,
      estimatedMonthsAtCurrentPace: 0,
      paceStatus: "completed",
    };
  }

  let monthsUntilDeadline: number | null = null;
  let requiredMonthlySaving: number | null = null;
  let requiredWeeklySaving: number | null = null;

  if (goal.deadline) {
    const parts = parseLocalDateParts(goal.deadline);
    if (parts) {
      const deadlineDate = new Date(parts.year, parts.month, parts.day);
      const diffDays = Math.max(
        1,
        Math.ceil(
          (deadlineDate.getTime() - referenceDate.getTime()) /
            (1000 * 60 * 60 * 24)
        )
      );
      monthsUntilDeadline = Math.max(1, Math.round((diffDays / 30.44) * 10) / 10);
      const weeks = Math.max(1, diffDays / 7);
      requiredMonthlySaving =
        Math.round((remainingAmount / monthsUntilDeadline) * 100) / 100;
      requiredWeeklySaving = Math.round((remainingAmount / weeks) * 100) / 100;
    }
  }

  const estimatedMonthsAtCurrentPace =
    monthlyNetSavings > 0
      ? Math.round((remainingAmount / monthlyNetSavings) * 10) / 10
      : null;

  let paceStatus: GoalPlanAnalysis["paceStatus"] = "no_pace";
  if (estimatedMonthsAtCurrentPace !== null) {
    if (
      monthsUntilDeadline === null ||
      estimatedMonthsAtCurrentPace <= monthsUntilDeadline
    ) {
      paceStatus = "on_track";
    } else {
      paceStatus = "needs_adjustment";
    }
  }

  return {
    percentage,
    remainingAmount,
    monthsUntilDeadline,
    requiredMonthlySaving,
    requiredWeeklySaving,
    estimatedMonthsAtCurrentPace,
    paceStatus,
  };
}
