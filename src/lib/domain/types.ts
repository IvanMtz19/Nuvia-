export type AccountType = "bank" | "cash" | "savings" | "other";

export type TransactionType = "income" | "expense";

export interface UserProfile {
  id: string;
  fullName: string | null;
  email: string | null;
  avatarUrl: string | null;
  currency: string;
  locale: string;
}

export interface Account {
  id: string;
  userId: string;
  name: string;
  type: AccountType;
  initialBalance: number;
  color: string;
  icon: string;
  isArchived: boolean;
  createdAt: string;
}

export interface Category {
  id: string;
  userId: string;
  name: string;
  type: TransactionType;
  color: string;
  icon: string;
}

export interface Transaction {
  id: string;
  userId: string;
  accountId: string;
  categoryId: string | null;
  type: TransactionType;
  amount: number;
  description: string;
  notes?: string | null;
  occurredOn: string;
  createdAt: string;
}

export interface Budget {
  id: string;
  userId: string;
  categoryId: string;
  month: string; // YYYY-MM-01
  limitAmount: number;
}

export interface SavingsGoal {
  id: string;
  userId: string;
  name: string;
  description?: string | null;
  targetAmount: number;
  currentAmount: number;
  deadline?: string | null;
  isCompleted: boolean;
  createdAt: string;
}

export interface DashboardSummary {
  totalNetWorth: number;
  availableBalance: number;
  savedBalance: number;
  monthlyIncome: number;
  monthlyExpenses: number;
  previousMonthIncome: number | null;
  previousMonthExpenses: number | null;
  hasData: boolean;
}

export interface MonthlyCashflowPoint {
  monthKey: string;
  label: string;
  income: number;
  expenses: number;
}

export interface CategoryExpenseSlice {
  categoryId: string;
  categoryName: string;
  color: string;
  amount: number;
  percentage: number;
}
