import type {
  Account,
  FinancialProjectionPoint,
  FinancialProjectionReport,
  SavingsGoal,
  Transaction,
  Transfer,
} from "./types";
import {
  buildMonthlyCashflowSeries,
  calculateDashboardSummary,
  fromCents,
  toCents,
} from "./finance";

/**
 * Generates deterministic 3-month financial projections based strictly on the user's
 * real historical monthly cashflow and current net worth.
 */
export function buildFinancialProjections(params: {
  accounts: Account[];
  transactions: Transaction[];
  savingsGoals: SavingsGoal[];
  transfers?: Transfer[];
  monthsAhead?: number;
  referenceDate?: Date;
  locale?: string;
}): FinancialProjectionReport {
  const referenceDate = params.referenceDate ?? new Date();
  const locale = params.locale ?? "es-MX";
  const monthsAhead = params.monthsAhead ?? 3;
  const transfers = params.transfers ?? [];

  const series = buildMonthlyCashflowSeries(params.transactions, locale);

  if (series.length === 0) {
    return {
      hasEnoughData: false,
      monthsAnalyzed: 0,
      averageMonthlyIncome: 0,
      averageMonthlyExpenses: 0,
      averageMonthlyNet: 0,
      points: [],
    };
  }

  // Use up to the last 6 months of real history for a stable baseline
  const recentMonths = series.slice(-6);
  const count = recentMonths.length;

  const avgIncomeCents = Math.round(
    recentMonths.reduce((sum, m) => sum + toCents(m.income), 0) / count
  );
  const avgExpensesCents = Math.round(
    recentMonths.reduce((sum, m) => sum + toCents(m.expenses), 0) / count
  );
  const avgNetCents = avgIncomeCents - avgExpensesCents;

  const summary = calculateDashboardSummary(
    params.accounts,
    params.transactions,
    params.savingsGoals,
    referenceDate,
    transfers
  );

  let runningNetWorthCents = toCents(summary.totalNetWorth);
  const points: FinancialProjectionPoint[] = [];

  for (let i = 1; i <= monthsAhead; i++) {
    const targetDate = new Date(
      referenceDate.getFullYear(),
      referenceDate.getMonth() + i,
      1
    );
    const monthKey = `${targetDate.getFullYear()}-${String(
      targetDate.getMonth() + 1
    ).padStart(2, "0")}`;
    const label = new Intl.DateTimeFormat(locale, {
      month: "short",
      year: "2-digit",
    }).format(targetDate);

    runningNetWorthCents += avgNetCents;

    points.push({
      monthKey,
      label,
      projectedIncome: fromCents(avgIncomeCents),
      projectedExpenses: fromCents(avgExpensesCents),
      projectedNet: fromCents(avgNetCents),
      projectedNetWorth: fromCents(runningNetWorthCents),
    });
  }

  return {
    hasEnoughData: true,
    monthsAnalyzed: count,
    averageMonthlyIncome: fromCents(avgIncomeCents),
    averageMonthlyExpenses: fromCents(avgExpensesCents),
    averageMonthlyNet: fromCents(avgNetCents),
    points,
  };
}
