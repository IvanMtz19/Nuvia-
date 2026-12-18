import type {
  Account,
  Budget,
  BudgetStatus,
  Category,
  CategoryExpenseSlice,
  DashboardSummary,
  MonthlyCashflowPoint,
  SavingsGoal,
  Transaction,
  Transfer,
} from "./types";

/**
 * Converts a decimal currency amount into integer cents to avoid floating-point errors.
 */
export function toCents(amount: number): number {
  if (!Number.isFinite(amount)) return 0;
  return Math.round(amount * 100);
}

/**
 * Converts integer cents back to a decimal currency amount.
 */
export function fromCents(cents: number): number {
  return cents / 100;
}

/**
 * Parses a YYYY-MM-DD date string safely in local calendar terms without UTC day-shift bugs.
 */
export function parseLocalDateParts(isoDate: string): {
  year: number;
  month: number; // 0-indexed (0..11)
  day: number;
} | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate);
  if (match) {
    return {
      year: Number(match[1]),
      month: Number(match[2]) - 1,
      day: Number(match[3]),
    };
  }
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return null;
  return {
    year: d.getFullYear(),
    month: d.getMonth(),
    day: d.getDate(),
  };
}

/**
 * Computes the current balance of an account from its initial balance,
 * transactions, and linked transfers between own accounts.
 */
export function calculateAccountBalance(
  account: Account,
  transactions: Transaction[],
  transfers: Transfer[] = []
): number {
  let cents = toCents(account.initialBalance);

  for (const tx of transactions) {
    if (tx.accountId !== account.id) continue;
    const txCents = toCents(tx.amount);
    cents += tx.type === "income" ? txCents : -txCents;
  }

  for (const tr of transfers) {
    const trCents = toCents(tr.amount);
    if (tr.fromAccountId === account.id) cents -= trCents;
    if (tr.toAccountId === account.id) cents += trCents;
  }

  return fromCents(cents);
}

function computeChangePct(current: number, previous: number | null): number | null {
  if (previous === null || previous === 0) return null;
  return Math.round(((current - previous) / previous) * 100);
}

/**
 * Computes the high-level financial summary for a given reference month.
 * Transfers between own accounts never count as income or expense and never alter net worth.
 */
export function calculateDashboardSummary(
  accounts: Account[],
  transactions: Transaction[],
  savingsGoals: SavingsGoal[],
  referenceDate: Date = new Date(),
  transfers: Transfer[] = []
): DashboardSummary {
  const activeAccounts = accounts.filter((acc) => !acc.isArchived);
  const currentYear = referenceDate.getFullYear();
  const currentMonth = referenceDate.getMonth();

  const prevDate = new Date(currentYear, currentMonth - 1, 1);
  const prevYear = prevDate.getFullYear();
  const prevMonth = prevDate.getMonth();

  let availableCents = 0;
  let savingsAccountsCents = 0;

  for (const account of activeAccounts) {
    const balanceCents = toCents(
      calculateAccountBalance(account, transactions, transfers)
    );
    if (account.type === "savings") {
      savingsAccountsCents += balanceCents;
    } else {
      availableCents += balanceCents;
    }
  }

  const goalsAllocatedCents = savingsGoals.reduce(
    (sum, goal) => sum + toCents(goal.currentAmount),
    0
  );

  const totalNetWorthCents = availableCents + savingsAccountsCents;

  let monthlyIncomeCents = 0;
  let monthlyExpensesCents = 0;
  let prevIncomeCents = 0;
  let prevExpensesCents = 0;
  let hasPreviousMonthData = false;

  for (const tx of transactions) {
    const parts = parseLocalDateParts(tx.occurredOn);
    if (!parts) continue;

    const txCents = toCents(tx.amount);

    if (parts.year === currentYear && parts.month === currentMonth) {
      if (tx.type === "income") monthlyIncomeCents += txCents;
      else monthlyExpensesCents += txCents;
    } else if (parts.year === prevYear && parts.month === prevMonth) {
      hasPreviousMonthData = true;
      if (tx.type === "income") prevIncomeCents += txCents;
      else prevExpensesCents += txCents;
    }
  }

  const monthlyIncome = fromCents(monthlyIncomeCents);
  const monthlyExpenses = fromCents(monthlyExpensesCents);
  const previousMonthIncome = hasPreviousMonthData
    ? fromCents(prevIncomeCents)
    : null;
  const previousMonthExpenses = hasPreviousMonthData
    ? fromCents(prevExpensesCents)
    : null;

  return {
    totalNetWorth: fromCents(totalNetWorthCents),
    availableBalance: fromCents(availableCents),
    savedBalance: fromCents(savingsAccountsCents),
    goalsAllocatedTotal: fromCents(goalsAllocatedCents),
    monthlyIncome,
    monthlyExpenses,
    monthlyBalance: fromCents(monthlyIncomeCents - monthlyExpensesCents),
    previousMonthIncome,
    previousMonthExpenses,
    incomeChangePct: computeChangePct(monthlyIncome, previousMonthIncome),
    expenseChangePct: computeChangePct(monthlyExpenses, previousMonthExpenses),
    hasData:
      activeAccounts.length > 0 ||
      transactions.length > 0 ||
      savingsGoals.length > 0 ||
      transfers.length > 0,
  };
}

/**
 * Computes monthly budget consumption strictly for the budget's category and month (YYYY-MM).
 */
export function calculateBudgetStatus(
  budget: Budget,
  transactions: Transaction[],
  category: Category | null
): BudgetStatus {
  const budgetParts = parseLocalDateParts(budget.month);
  let spentCents = 0;

  if (budgetParts) {
    for (const tx of transactions) {
      if (tx.type !== "expense") continue;
      if (tx.categoryId !== budget.categoryId) continue;

      const txParts = parseLocalDateParts(tx.occurredOn);
      if (!txParts) continue;

      if (
        txParts.year === budgetParts.year &&
        txParts.month === budgetParts.month
      ) {
        spentCents += toCents(tx.amount);
      }
    }
  }

  const limitCents = toCents(budget.limitAmount);
  const remainingCents = limitCents - spentCents;
  const percentage =
    limitCents > 0 ? Math.round((spentCents / limitCents) * 100) : 0;

  return {
    budget,
    category,
    spent: fromCents(spentCents),
    remaining: fromCents(remainingCents),
    percentage,
    isNearLimit: percentage >= 80 && percentage <= 100,
    isExceeded: spentCents > limitCents,
  };
}

/**
 * Aggregates income, expenses, and net savings per month for charts.
 */
export function buildMonthlyCashflowSeries(
  transactions: Transaction[],
  locale: string = "es-MX"
): MonthlyCashflowPoint[] {
  if (transactions.length === 0) return [];

  const buckets = new Map<
    string,
    { incomeCents: number; expensesCents: number }
  >();

  for (const tx of transactions) {
    const parts = parseLocalDateParts(tx.occurredOn);
    if (!parts) continue;
    const key = `${parts.year}-${String(parts.month + 1).padStart(2, "0")}`;
    const current = buckets.get(key) ?? { incomeCents: 0, expensesCents: 0 };
    const txCents = toCents(tx.amount);

    if (tx.type === "income") current.incomeCents += txCents;
    else current.expensesCents += txCents;

    buckets.set(key, current);
  }

  return Array.from(buckets.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([monthKey, totals]) => {
      const [year, month] = monthKey.split("-").map(Number);
      const label = new Intl.DateTimeFormat(locale, {
        month: "short",
        year: "2-digit",
      }).format(new Date(year, month - 1, 1));

      return {
        monthKey,
        label,
        income: fromCents(totals.incomeCents),
        expenses: fromCents(totals.expensesCents),
        net: fromCents(totals.incomeCents - totals.expensesCents),
      };
    });
}

/**
 * Aggregates expenses by category for a given month.
 */
export function buildCategoryExpenseBreakdown(
  transactions: Transaction[],
  categories: Category[],
  referenceDate: Date = new Date()
): CategoryExpenseSlice[] {
  const year = referenceDate.getFullYear();
  const month = referenceDate.getMonth();
  const categoryMap = new Map(categories.map((c) => [c.id, c]));
  const totalsCents = new Map<string, number>();

  let totalExpensesCents = 0;

  for (const tx of transactions) {
    if (tx.type !== "expense") continue;
    const parts = parseLocalDateParts(tx.occurredOn);
    if (!parts) continue;
    if (parts.year !== year || parts.month !== month) continue;

    const catKey = tx.categoryId ?? "uncategorized";
    const txCents = toCents(tx.amount);
    totalsCents.set(catKey, (totalsCents.get(catKey) ?? 0) + txCents);
    totalExpensesCents += txCents;
  }

  if (totalExpensesCents === 0) return [];

  return Array.from(totalsCents.entries())
    .map(([catKey, amountCents]) => {
      const category = categoryMap.get(catKey);
      return {
        categoryId: catKey,
        categoryName: category?.name ?? "Sin categoría",
        color: category?.color ?? "#89918C",
        amount: fromCents(amountCents),
        percentage: Math.round((amountCents / totalExpensesCents) * 100),
      };
    })
    .sort((a, b) => b.amount - a.amount);
}
