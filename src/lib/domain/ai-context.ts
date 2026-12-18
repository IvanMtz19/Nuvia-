import type {
  Account,
  Budget,
  Category,
  DashboardSummary,
  SavingsGoal,
  Transaction,
} from "./types";
import { calculateDashboardSummary } from "./finance";

/**
 * Structured snapshot designed for a future AI financial assistant.
 * Allows querying movements, analyzing income/expenses, identifying recurring
 * expenses, evaluating purchases, and reviewing savings goals without coupling
 * the AI layer to UI components or raw database queries.
 */
export interface FinancialContextSnapshot {
  generatedAt: string;
  summary: DashboardSummary;
  accountsCount: number;
  categoriesCount: number;
  transactionsCount: number;
  budgetsCount: number;
  activeGoalsCount: number;
  recentTransactions: Array<{
    description: string;
    type: Transaction["type"];
    amount: number;
    occurredOn: string;
  }>;
  goals: Array<{
    name: string;
    targetAmount: number;
    currentAmount: number;
    deadline: string | null;
  }>;
}

export interface FinancialAssistantPort {
  readonly isConfigured: boolean;
  ask(
    question: string,
    context: FinancialContextSnapshot
  ): Promise<{ answer: string }>;
}

export function buildFinancialContextSnapshot(params: {
  accounts: Account[];
  categories: Category[];
  transactions: Transaction[];
  budgets: Budget[];
  savingsGoals: SavingsGoal[];
}): FinancialContextSnapshot {
  const summary = calculateDashboardSummary(
    params.accounts,
    params.transactions,
    params.savingsGoals
  );

  const recentTransactions = [...params.transactions]
    .sort((a, b) => b.occurredOn.localeCompare(a.occurredOn))
    .slice(0, 20)
    .map((tx) => ({
      description: tx.description,
      type: tx.type,
      amount: tx.amount,
      occurredOn: tx.occurredOn,
    }));

  const activeGoals = params.savingsGoals.filter((g) => !g.isCompleted);

  return {
    generatedAt: new Date().toISOString(),
    summary,
    accountsCount: params.accounts.length,
    categoriesCount: params.categories.length,
    transactionsCount: params.transactions.length,
    budgetsCount: params.budgets.length,
    activeGoalsCount: activeGoals.length,
    recentTransactions,
    goals: activeGoals.map((g) => ({
      name: g.name,
      targetAmount: g.targetAmount,
      currentAmount: g.currentAmount,
      deadline: g.deadline ?? null,
    })),
  };
}
