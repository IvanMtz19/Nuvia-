import type {
  Account,
  Category,
  CategoryExpenseSlice,
  DashboardSummary,
  MonthlyCashflowPoint,
  SavingsGoal,
  Transaction,
} from "./types";

/**
 * Computes the current balance of an account from its initial balance and transactions.
 */
export function calculateAccountBalance(
  account: Account,
  transactions: Transaction[]
): number {
  const delta = transactions
    .filter((tx) => tx.accountId === account.id)
    .reduce((sum, tx) => {
      return tx.type === "income" ? sum + tx.amount : sum - tx.amount;
    }, 0);

  return account.initialBalance + delta;
}

/**
 * Computes the high-level financial summary for a given reference month.
 * Never fabricates numbers: returns 0 when no accounts/transactions exist.
 */
export function calculateDashboardSummary(
  accounts: Account[],
  transactions: Transaction[],
  savingsGoals: SavingsGoal[],
  referenceDate: Date = new Date()
): DashboardSummary {
  const activeAccounts = accounts.filter((acc) => !acc.isArchived);
  const currentYear = referenceDate.getFullYear();
  const currentMonth = referenceDate.getMonth();

  const prevDate = new Date(currentYear, currentMonth - 1, 1);
  const prevYear = prevDate.getFullYear();
  const prevMonth = prevDate.getMonth();

  let availableBalance = 0;
  let savingsAccountsBalance = 0;

  for (const account of activeAccounts) {
    const balance = calculateAccountBalance(account, transactions);
    if (account.type === "savings") {
      savingsAccountsBalance += balance;
    } else {
      availableBalance += balance;
    }
  }

  const goalsSaved = savingsGoals.reduce(
    (sum, goal) => sum + goal.currentAmount,
    0
  );
  const savedBalance = savingsAccountsBalance + goalsSaved;
  const totalNetWorth = availableBalance + savingsAccountsBalance;

  let monthlyIncome = 0;
  let monthlyExpenses = 0;
  let prevIncome = 0;
  let prevExpenses = 0;
  let hasPreviousMonthData = false;

  for (const tx of transactions) {
    const txDate = new Date(tx.occurredOn);
    if (Number.isNaN(txDate.getTime())) continue;

    const y = txDate.getFullYear();
    const m = txDate.getMonth();

    if (y === currentYear && m === currentMonth) {
      if (tx.type === "income") monthlyIncome += tx.amount;
      else monthlyExpenses += tx.amount;
    } else if (y === prevYear && m === prevMonth) {
      hasPreviousMonthData = true;
      if (tx.type === "income") prevIncome += tx.amount;
      else prevExpenses += tx.amount;
    }
  }

  return {
    totalNetWorth,
    availableBalance,
    savedBalance,
    monthlyIncome,
    monthlyExpenses,
    previousMonthIncome: hasPreviousMonthData ? prevIncome : null,
    previousMonthExpenses: hasPreviousMonthData ? prevExpenses : null,
    hasData:
      activeAccounts.length > 0 ||
      transactions.length > 0 ||
      savingsGoals.length > 0,
  };
}

/**
 * Aggregates income and expenses per month for cashflow charts.
 */
export function buildMonthlyCashflowSeries(
  transactions: Transaction[],
  locale: string = "es-MX"
): MonthlyCashflowPoint[] {
  if (transactions.length === 0) return [];

  const buckets = new Map<string, { income: number; expenses: number }>();

  for (const tx of transactions) {
    const d = new Date(tx.occurredOn);
    if (Number.isNaN(d.getTime())) continue;
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const current = buckets.get(key) ?? { income: 0, expenses: 0 };
    if (tx.type === "income") current.income += tx.amount;
    else current.expenses += tx.amount;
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
        income: totals.income,
        expenses: totals.expenses,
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
  const totals = new Map<string, number>();

  let totalExpenses = 0;

  for (const tx of transactions) {
    if (tx.type !== "expense") continue;
    const d = new Date(tx.occurredOn);
    if (Number.isNaN(d.getTime())) continue;
    if (d.getFullYear() !== year || d.getMonth() !== month) continue;

    const catKey = tx.categoryId ?? "uncategorized";
    totals.set(catKey, (totals.get(catKey) ?? 0) + tx.amount);
    totalExpenses += tx.amount;
  }

  if (totalExpenses === 0) return [];

  return Array.from(totals.entries())
    .map(([catKey, amount]) => {
      const category = categoryMap.get(catKey);
      return {
        categoryId: catKey,
        categoryName: category?.name ?? "Sin categoría",
        color: category?.color ?? "#89918C",
        amount,
        percentage: Math.round((amount / totalExpenses) * 100),
      };
    })
    .sort((a, b) => b.amount - a.amount);
}
