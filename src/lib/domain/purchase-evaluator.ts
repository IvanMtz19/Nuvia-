import type {
  Budget,
  Category,
  DashboardSummary,
  PurchaseEvaluationInput,
  PurchaseEvaluationResult,
  PurchaseVerdict,
  SavingsGoal,
  Transaction,
} from "./types";
import {
  calculateBudgetStatus,
  fromCents,
  toCents,
} from "./finance";
import { formatCurrency } from "@/lib/utils/format";

export function evaluatePurchase(params: {
  input: PurchaseEvaluationInput;
  summary: DashboardSummary;
  budgets: Budget[];
  categories: Category[];
  transactions: Transaction[];
  savingsGoals: SavingsGoal[];
  monthlyRecurringTotal: number;
  referenceDate?: Date;
  currency?: string;
  locale?: string;
}): PurchaseEvaluationResult {
  const {
    input,
    summary,
    budgets,
    categories,
    transactions,
    savingsGoals,
    monthlyRecurringTotal,
  } = params;
  const referenceDate = params.referenceDate ?? new Date();
  const currency = params.currency ?? "MXN";
  const locale = params.locale ?? "es-MX";

  const amountCents = toCents(input.amount);
  const availableBeforeCents = toCents(summary.availableBalance);
  const availableAfterCents = availableBeforeCents - amountCents;

  const availableBefore = fromCents(availableBeforeCents);
  const availableAfter = fromCents(availableAfterCents);

  const liquidityImpactPct =
    availableBeforeCents > 0
      ? Math.round((amountCents / availableBeforeCents) * 100)
      : 100;

  // Check budget impact for the selected category in the current month
  const monthPrefix = `${referenceDate.getFullYear()}-${String(
    referenceDate.getMonth() + 1
  ).padStart(2, "0")}`;
  const categoryMap = new Map(categories.map((c) => [c.id, c]));

  let budgetImpact: PurchaseEvaluationResult["budgetImpact"] = null;
  if (input.categoryId) {
    const matchingBudget = budgets.find(
      (b) =>
        b.categoryId === input.categoryId && b.month.startsWith(monthPrefix)
    );
    if (matchingBudget) {
      const cat = categoryMap.get(input.categoryId) ?? null;
      const status = calculateBudgetStatus(matchingBudget, transactions, cat);
      const spentAfter = fromCents(toCents(status.spent) + amountCents);
      budgetImpact = {
        categoryName: cat?.name ?? "Categoría",
        limitAmount: matchingBudget.limitAmount,
        spentBefore: status.spent,
        spentAfter,
        wouldExceed: spentAfter > matchingBudget.limitAmount,
      };
    }
  }

  // Estimate delay in active savings goals if monthly balance > 0
  const activeGoals = savingsGoals.filter((g) => !g.isCompleted);
  const goalsDelayMonths =
    activeGoals.length > 0 && summary.monthlyBalance > 0
      ? Math.round((input.amount / summary.monthlyBalance) * 10) / 10
      : null;

  const recurringBufferCents = toCents(monthlyRecurringTotal);
  const remainingAfterRecurringCents = availableAfterCents - recurringBufferCents;

  const recommendations: string[] = [];
  let verdict: PurchaseVerdict = "viable";
  let headline = "Compra viable";

  if (availableBeforeCents <= 0 || availableAfterCents < 0) {
    verdict = "not_recommended";
    headline = "No recomendable ahora";
    recommendations.push(
      `No cuentas con liquidez disponible suficiente (${formatCurrency(availableBefore, currency, locale)}).`
    );
  } else if (
    remainingAfterRecurringCents < 0 &&
    monthlyRecurringTotal > 0
  ) {
    verdict = input.isEssential ? "caution" : "not_recommended";
    headline = input.isEssential
      ? "Viable con precaución"
      : "No recomendable ahora";
    recommendations.push(
      `Tu saldo restante (${formatCurrency(availableAfter, currency, locale)}) quedaría por debajo de tus gastos recurrentes estimados (${formatCurrency(monthlyRecurringTotal, currency, locale)}).`
    );
  } else if (
    liquidityImpactPct > 50 ||
    budgetImpact?.wouldExceed ||
    (!input.isEssential && summary.monthlyBalance < 0)
  ) {
    verdict = "caution";
    headline = "Viable con precaución";
  }

  if (budgetImpact?.wouldExceed) {
    recommendations.push(
      `Esta compra excedería tu presupuesto mensual de ${budgetImpact.categoryName} (${formatCurrency(budgetImpact.spentAfter, currency, locale)} / ${formatCurrency(budgetImpact.limitAmount, currency, locale)}).`
    );
  } else if (budgetImpact) {
    recommendations.push(
      `Tu presupuesto de ${budgetImpact.categoryName} seguiría dentro del límite (${formatCurrency(budgetImpact.spentAfter, currency, locale)} de ${formatCurrency(budgetImpact.limitAmount, currency, locale)}).`
    );
  }

  if (liquidityImpactPct >= 30 && availableAfterCents >= 0) {
    recommendations.push(
      `Consume el ${liquidityImpactPct}% de tu dinero disponible actual.`
    );
  }

  if (goalsDelayMonths !== null && goalsDelayMonths >= 0.5) {
    recommendations.push(
      `Equivale aproximadamente a ${goalsDelayMonths} meses de tu ritmo de ahorro neto actual.`
    );
  }

  if (recommendations.length === 0) {
    recommendations.push(
      `Tu liquidez restante sería de ${formatCurrency(availableAfter, currency, locale)} sin comprometer presupuestos registrados.`
    );
  }

  const summaryText = `${headline}: impacto del ${liquidityImpactPct}% sobre tu liquidez disponible (${formatCurrency(availableAfter, currency, locale)} restantes).`;

  return {
    verdict,
    headline,
    summary: summaryText,
    availableBefore,
    availableAfter,
    liquidityImpactPct,
    budgetImpact,
    goalsDelayMonths,
    recommendations,
  };
}
