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

export interface Transfer {
  id: string;
  userId: string;
  fromAccountId: string;
  toAccountId: string;
  amount: number;
  description: string;
  notes?: string | null;
  transferredOn: string;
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

export interface BudgetStatus {
  budget: Budget;
  category: Category | null;
  spent: number;
  remaining: number;
  percentage: number;
  isNearLimit: boolean;
  isExceeded: boolean;
}

export type GoalHorizon = "short" | "medium" | "long";

export type DashboardFocus = "balanced" | "saving" | "control";

export interface UserPreferences {
  userId: string;
  dashboardFocus: DashboardFocus;
  showProjectionsOnDashboard: boolean;
  showSmartAlertsOnDashboard: boolean;
  notifyBudgets: boolean;
  notifyRecurring: boolean;
  notifyGoals: boolean;
  notifyUnusualExpenses: boolean;
  notifyLiquidity: boolean;
  allowAiDataAccess: boolean;
  allowSmartPersonalization: boolean;
}

export interface SavingsGoal {
  id: string;
  userId: string;
  name: string;
  description?: string | null;
  targetAmount: number;
  currentAmount: number;
  deadline?: string | null;
  horizon: GoalHorizon;
  isCompleted: boolean;
  createdAt: string;
}

export type NotificationCategory =
  | "budget"
  | "recurring"
  | "goal"
  | "unusual"
  | "liquidity";

export type NotificationSeverity = "info" | "warning" | "critical";

export type NotificationStatus = "unread" | "read" | "archived";

export interface SmartNotification {
  key: string;
  category: NotificationCategory;
  severity: NotificationSeverity;
  title: string;
  message: string;
  actionHref: string;
  actionLabel: string;
  status: NotificationStatus;
}

export interface FinancialProjectionPoint {
  monthKey: string;
  label: string;
  projectedIncome: number;
  projectedExpenses: number;
  projectedNet: number;
  projectedNetWorth: number;
}

export interface FinancialProjectionReport {
  hasEnoughData: boolean;
  monthsAnalyzed: number;
  averageMonthlyIncome: number;
  averageMonthlyExpenses: number;
  averageMonthlyNet: number;
  points: FinancialProjectionPoint[];
}

export interface RecurringSuggestion {
  key: string;
  description: string;
  suggestedAmount: number;
  categoryId: string | null;
  categoryName: string;
  accountId: string;
  lastDate: string;
  estimatedCadenceDays: number | null;
}

export type RecurringFrequency = "weekly" | "biweekly" | "monthly";

export interface RecurringRule {
  id: string;
  userId: string;
  accountId: string;
  categoryId: string | null;
  type: TransactionType;
  amount: number;
  description: string;
  frequency: RecurringFrequency;
  dayOfMonth: number | null;
  nextDueDate: string;
  isActive: boolean;
  createdAt: string;
}

export interface DashboardSummary {
  totalNetWorth: number;
  availableBalance: number;
  savedBalance: number;
  goalsAllocatedTotal: number;
  monthlyIncome: number;
  monthlyExpenses: number;
  monthlyBalance: number;
  previousMonthIncome: number | null;
  previousMonthExpenses: number | null;
  incomeChangePct: number | null;
  expenseChangePct: number | null;
  hasData: boolean;
}

export interface MonthlyCashflowPoint {
  monthKey: string;
  label: string;
  income: number;
  expenses: number;
  net: number;
}

export interface CategoryExpenseSlice {
  categoryId: string;
  categoryName: string;
  color: string;
  amount: number;
  percentage: number;
}

export interface RecurringExpenseItem {
  key: string;
  description: string;
  categoryName: string;
  averageAmount: number;
  occurrences: number;
  lastDate: string;
  estimatedCadenceDays: number | null;
}

export interface AntExpenseSummary {
  totalAmount: number;
  count: number;
  thresholdAmount: number;
  shareOfMonthlyExpensesPct: number;
  topItems: Array<{
    description: string;
    occurrences: number;
    totalAmount: number;
  }>;
}

export interface FinancialInsight {
  id: string;
  tone: "positive" | "warning" | "neutral";
  title: string;
  detail: string;
}

export interface FinancialAnalysisReport {
  savingsRatePct: number | null;
  projectedMonthExpenses: number | null;
  projectedMonthBalance: number | null;
  recurringExpenses: RecurringExpenseItem[];
  monthlyRecurringTotal: number;
  antExpenses: AntExpenseSummary;
  insights: FinancialInsight[];
}

export type PurchaseVerdict = "viable" | "caution" | "not_recommended";

export interface PurchaseEvaluationInput {
  itemName: string;
  amount: number;
  categoryId: string | null;
  isEssential: boolean;
}

export interface PurchaseEvaluationResult {
  verdict: PurchaseVerdict;
  headline: string;
  summary: string;
  availableBefore: number;
  availableAfter: number;
  liquidityImpactPct: number;
  budgetImpact: {
    categoryName: string;
    limitAmount: number;
    spentBefore: number;
    spentAfter: number;
    wouldExceed: boolean;
  } | null;
  goalsDelayMonths: number | null;
  recommendations: string[];
}

export interface SavedPurchaseEvaluation {
  id: string;
  itemName: string;
  amount: number;
  categoryId: string | null;
  verdict: PurchaseVerdict;
  summary: string;
  createdAt: string;
}

export interface AiConversation {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
}

export interface AiMessage {
  id: string;
  conversationId: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
}
