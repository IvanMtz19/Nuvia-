import type {
  Account,
  AntExpenseSummary,
  Budget,
  Category,
  FinancialAnalysisReport,
  FinancialInsight,
  RecurringExpenseItem,
  SavingsGoal,
  Transaction,
  Transfer,
} from "./types";
import {
  buildCategoryExpenseBreakdown,
  calculateBudgetStatus,
  calculateDashboardSummary,
  fromCents,
  parseLocalDateParts,
  toCents,
} from "./finance";
import { formatCurrency } from "@/lib/utils/format";

function normalizeDescription(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function detectRecurringExpenses(
  transactions: Transaction[],
  categories: Category[]
): RecurringExpenseItem[] {
  const categoryMap = new Map(categories.map((c) => [c.id, c.name]));
  const groups = new Map<string, Transaction[]>();

  for (const tx of transactions) {
    if (tx.type !== "expense") continue;
    const key = normalizeDescription(tx.description);
    if (!key) continue;
    const list = groups.get(key) ?? [];
    list.push(tx);
    groups.set(key, list);
  }

  const recurring: RecurringExpenseItem[] = [];

  for (const [key, txs] of groups.entries()) {
    if (txs.length < 2) continue;

    const sorted = [...txs].sort((a, b) =>
      a.occurredOn.localeCompare(b.occurredOn)
    );
    const totalCents = sorted.reduce((sum, t) => sum + toCents(t.amount), 0);
    const avgCents = Math.round(totalCents / sorted.length);

    // Check amount consistency (within +-20% of average)
    const isConsistentAmount = sorted.every(
      (t) => Math.abs(toCents(t.amount) - avgCents) <= avgCents * 0.2
    );
    if (!isConsistentAmount) continue;

    // Compute average cadence in days between consecutive occurrences
    let cadenceSum = 0;
    let intervals = 0;
    for (let i = 1; i < sorted.length; i++) {
      const prev = new Date(sorted[i - 1].occurredOn).getTime();
      const curr = new Date(sorted[i].occurredOn).getTime();
      const diffDays = Math.round((curr - prev) / (1000 * 60 * 60 * 24));
      if (diffDays > 0) {
        cadenceSum += diffDays;
        intervals++;
      }
    }

    const avgCadence = intervals > 0 ? Math.round(cadenceSum / intervals) : null;
    if (avgCadence !== null && avgCadence < 5) continue;

    const latest = sorted[sorted.length - 1];
    recurring.push({
      key,
      description: latest.description,
      categoryName: latest.categoryId
        ? categoryMap.get(latest.categoryId) ?? "Sin categoría"
        : "Sin categoría",
      averageAmount: fromCents(avgCents),
      occurrences: sorted.length,
      lastDate: latest.occurredOn,
      estimatedCadenceDays: avgCadence,
    });
  }

  return recurring.sort((a, b) => b.averageAmount - a.averageAmount);
}

export function detectAntExpenses(
  transactions: Transaction[],
  monthlyIncome: number,
  monthlyExpenses: number,
  referenceDate: Date = new Date()
): AntExpenseSummary {
  const year = referenceDate.getFullYear();
  const month = referenceDate.getMonth();

  // Threshold: 150 units or 1.5% of monthly income (whichever is greater, capped reasonably)
  const threshold =
    monthlyIncome > 0
      ? Math.max(150, Math.min(500, Math.round(monthlyIncome * 0.015)))
      : 150;
  const thresholdCents = toCents(threshold);

  const monthSmallExpenses: Transaction[] = [];
  for (const tx of transactions) {
    if (tx.type !== "expense") continue;
    const parts = parseLocalDateParts(tx.occurredOn);
    if (!parts || parts.year !== year || parts.month !== month) continue;
    if (toCents(tx.amount) <= thresholdCents) {
      monthSmallExpenses.push(tx);
    }
  }

  const grouped = new Map<
    string,
    { description: string; occurrences: number; totalCents: number }
  >();

  let totalCents = 0;
  for (const tx of monthSmallExpenses) {
    const key = normalizeDescription(tx.description) || tx.id;
    const prev = grouped.get(key) ?? {
      description: tx.description,
      occurrences: 0,
      totalCents: 0,
    };
    prev.occurrences += 1;
    prev.totalCents += toCents(tx.amount);
    grouped.set(key, prev);
    totalCents += toCents(tx.amount);
  }

  const totalAmount = fromCents(totalCents);
  const shareOfMonthlyExpensesPct =
    monthlyExpenses > 0
      ? Math.round((totalAmount / monthlyExpenses) * 100)
      : 0;

  const topItems = Array.from(grouped.values())
    .sort((a, b) => b.totalCents - a.totalCents)
    .slice(0, 5)
    .map((item) => ({
      description: item.description,
      occurrences: item.occurrences,
      totalAmount: fromCents(item.totalCents),
    }));

  return {
    totalAmount,
    count: monthSmallExpenses.length,
    thresholdAmount: threshold,
    shareOfMonthlyExpensesPct,
    topItems,
  };
}

export function buildFinancialAnalysisReport(params: {
  accounts: Account[];
  categories: Category[];
  transactions: Transaction[];
  budgets: Budget[];
  savingsGoals: SavingsGoal[];
  transfers: Transfer[];
  referenceDate?: Date;
  currency?: string;
  locale?: string;
}): FinancialAnalysisReport {
  const referenceDate = params.referenceDate ?? new Date();
  const currency = params.currency ?? "MXN";
  const locale = params.locale ?? "es-MX";

  const summary = calculateDashboardSummary(
    params.accounts,
    params.transactions,
    params.savingsGoals,
    referenceDate,
    params.transfers
  );

  const savingsRatePct =
    summary.monthlyIncome > 0
      ? Math.round(
          ((summary.monthlyIncome - summary.monthlyExpenses) /
            summary.monthlyIncome) *
            100
        )
      : null;

  // End-of-month projection based on current month daily pace
  const currentDay = referenceDate.getDate();
  const daysInMonth = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth() + 1,
    0
  ).getDate();

  const projectedMonthExpenses =
    summary.monthlyExpenses > 0 && currentDay > 0
      ? Math.round((summary.monthlyExpenses / currentDay) * daysInMonth * 100) /
        100
      : null;

  const projectedMonthBalance =
    projectedMonthExpenses !== null && summary.monthlyIncome > 0
      ? Math.round((summary.monthlyIncome - projectedMonthExpenses) * 100) / 100
      : null;

  const recurringExpenses = detectRecurringExpenses(
    params.transactions,
    params.categories
  );

  const monthlyRecurringTotal = fromCents(
    recurringExpenses.reduce((sum, item) => sum + toCents(item.averageAmount), 0)
  );

  const antExpenses = detectAntExpenses(
    params.transactions,
    summary.monthlyIncome,
    summary.monthlyExpenses,
    referenceDate
  );

  const insights: FinancialInsight[] = [];

  if (savingsRatePct !== null) {
    if (savingsRatePct >= 20) {
      insights.push({
        id: "savings-rate-strong",
        tone: "positive",
        title: `Tasa de ahorro saludable (${savingsRatePct}%)`,
        detail: `Estás reteniendo ${formatCurrency(summary.monthlyBalance, currency, locale)} de tus ingresos este mes.`,
      });
    } else if (savingsRatePct >= 0) {
      insights.push({
        id: "savings-rate-moderate",
        tone: "neutral",
        title: `Tasa de ahorro ajustada (${savingsRatePct}%)`,
        detail:
          "Tu margen de ahorro este mes está por debajo del 20% recomendado. Revisa tus categorías variables.",
      });
    } else {
      insights.push({
        id: "savings-rate-negative",
        tone: "warning",
        title: "Gastos superiores a tus ingresos del mes",
        detail: `Tus gastos superan a tus ingresos actuales por ${formatCurrency(Math.abs(summary.monthlyBalance), currency, locale)}.`,
      });
    }
  }

  const breakdown = buildCategoryExpenseBreakdown(
    params.transactions,
    params.categories,
    referenceDate
  );
  if (breakdown.length > 0) {
    const top = breakdown[0];
    insights.push({
      id: "top-expense-category",
      tone: top.percentage >= 45 ? "warning" : "neutral",
      title: `Mayor categoría de gasto: ${top.categoryName} (${top.percentage}%)`,
      detail: `Representa ${formatCurrency(top.amount, currency, locale)} de tus gastos del mes.`,
    });
  }

  if (antExpenses.count >= 3 && antExpenses.shareOfMonthlyExpensesPct >= 10) {
    insights.push({
      id: "ant-expenses-alert",
      tone: "warning",
      title: `Gastos hormiga detectados (${antExpenses.shareOfMonthlyExpensesPct}% del gasto)`,
      detail: `Acumulas ${antExpenses.count} compras pequeñas por ${formatCurrency(antExpenses.totalAmount, currency, locale)} este mes.`,
    });
  }

  const currentMonthPrefix = `${referenceDate.getFullYear()}-${String(
    referenceDate.getMonth() + 1
  ).padStart(2, "0")}`;
  const categoryMap = new Map(params.categories.map((c) => [c.id, c]));

  for (const b of params.budgets) {
    if (!b.month.startsWith(currentMonthPrefix)) continue;
    const status = calculateBudgetStatus(
      b,
      params.transactions,
      categoryMap.get(b.categoryId) ?? null
    );
    if (status.isExceeded) {
      insights.push({
        id: `budget-exceeded-${b.id}`,
        tone: "warning",
        title: `Presupuesto excedido en ${status.category?.name ?? "categoría"}`,
        detail: `Has gastado ${formatCurrency(status.spent, currency, locale)} de un límite de ${formatCurrency(b.limitAmount, currency, locale)}.`,
      });
    }
  }

  return {
    savingsRatePct,
    projectedMonthExpenses,
    projectedMonthBalance,
    recurringExpenses,
    monthlyRecurringTotal,
    antExpenses,
    insights,
  };
}
