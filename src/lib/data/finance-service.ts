import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  Account,
  AccountType,
  AiConversation,
  AiMessage,
  Budget,
  Category,
  DashboardFocus,
  GoalHorizon,
  NotificationStatus,
  PurchaseVerdict,
  RecurringFrequency,
  RecurringRule,
  SavedPurchaseEvaluation,
  SavingsGoal,
  Transaction,
  TransactionType,
  Transfer,
  UserPreferences,
  UserProfile,
} from "@/lib/domain/types";
import { defaultUserPreferences } from "@/lib/domain/notifications";
import { computeNextDueDate } from "@/lib/domain/recurring";

function isMissingTableError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return (
    error.code === "PGRST205" ||
    error.code === "42P01" ||
    Boolean(error.message?.includes("Could not find the table"))
  );
}

// ─── Mappers DB -> Domain ────────────────────────────────────────────────────

function mapProfile(row: Record<string, unknown>): UserProfile {
  return {
    id: String(row.id),
    fullName: (row.full_name as string | null) ?? null,
    email: (row.email as string | null) ?? null,
    avatarUrl: (row.avatar_url as string | null) ?? null,
    currency: String(row.currency ?? "MXN"),
    locale: String(row.locale ?? "es-MX"),
  };
}

function mapAccount(row: Record<string, unknown>): Account {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    name: String(row.name),
    type: row.type as AccountType,
    initialBalance: Number(row.initial_balance ?? 0),
    color: String(row.color ?? "#174C3C"),
    icon: String(row.icon ?? "landmark"),
    isArchived: Boolean(row.is_archived),
    createdAt: String(row.created_at),
  };
}

function mapTransfer(row: Record<string, unknown>): Transfer {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    fromAccountId: String(row.from_account_id),
    toAccountId: String(row.to_account_id),
    amount: Number(row.amount ?? 0),
    description: String(row.description ?? "Transferencia entre cuentas"),
    notes: (row.notes as string | null) ?? null,
    transferredOn: String(row.transferred_on),
    createdAt: String(row.created_at),
  };
}

function mapCategory(row: Record<string, unknown>): Category {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    name: String(row.name),
    type: row.type as TransactionType,
    color: String(row.color ?? "#72A88A"),
    icon: String(row.icon ?? "tag"),
  };
}

function mapTransaction(row: Record<string, unknown>): Transaction {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    accountId: String(row.account_id),
    categoryId: (row.category_id as string | null) ?? null,
    type: row.type as TransactionType,
    amount: Number(row.amount ?? 0),
    description: String(row.description),
    notes: (row.notes as string | null) ?? null,
    occurredOn: String(row.occurred_on),
    createdAt: String(row.created_at),
  };
}

function mapBudget(row: Record<string, unknown>): Budget {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    categoryId: String(row.category_id),
    month: String(row.month),
    limitAmount: Number(row.limit_amount ?? 0),
  };
}

function mapSavingsGoal(row: Record<string, unknown>): SavingsGoal {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    name: String(row.name),
    description: (row.description as string | null) ?? null,
    targetAmount: Number(row.target_amount ?? 0),
    currentAmount: Number(row.current_amount ?? 0),
    deadline: (row.deadline as string | null) ?? null,
    horizon: ((row.horizon as GoalHorizon | undefined) ?? "medium"),
    isCompleted: Boolean(row.is_completed),
    createdAt: String(row.created_at),
  };
}

function mapUserPreferences(
  row: Record<string, unknown>,
  userId: string
): UserPreferences {
  return {
    userId,
    dashboardFocus: ((row.dashboard_focus as DashboardFocus) ?? "balanced"),
    showProjectionsOnDashboard: Boolean(
      row.show_projections_on_dashboard ?? true
    ),
    showSmartAlertsOnDashboard: Boolean(
      row.show_smart_alerts_on_dashboard ?? true
    ),
    notifyBudgets: Boolean(row.notify_budgets ?? true),
    notifyRecurring: Boolean(row.notify_recurring ?? true),
    notifyGoals: Boolean(row.notify_goals ?? true),
    notifyUnusualExpenses: Boolean(row.notify_unusual_expenses ?? true),
    notifyLiquidity: Boolean(row.notify_liquidity ?? true),
    allowAiDataAccess: Boolean(row.allow_ai_data_access ?? true),
    allowSmartPersonalization: Boolean(
      row.allow_smart_personalization ?? true
    ),
  };
}

function mapRecurringRule(row: Record<string, unknown>): RecurringRule {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    accountId: String(row.account_id),
    categoryId: (row.category_id as string | null) ?? null,
    type: row.type as TransactionType,
    amount: Number(row.amount ?? 0),
    description: String(row.description),
    frequency: row.frequency as RecurringFrequency,
    dayOfMonth:
      row.day_of_month !== null && row.day_of_month !== undefined
        ? Number(row.day_of_month)
        : null,
    nextDueDate: String(row.next_due_date),
    isActive: Boolean(row.is_active),
    createdAt: String(row.created_at),
  };
}

function mapSavedEvaluation(row: Record<string, unknown>): SavedPurchaseEvaluation {
  return {
    id: String(row.id),
    itemName: String(row.item_name),
    amount: Number(row.amount ?? 0),
    categoryId: (row.category_id as string | null) ?? null,
    verdict: row.verdict as PurchaseVerdict,
    summary: String(row.summary),
    createdAt: String(row.created_at),
  };
}

function mapAiConversation(row: Record<string, unknown>): AiConversation {
  return {
    id: String(row.id),
    title: String(row.title),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function mapAiMessage(row: Record<string, unknown>): AiMessage {
  return {
    id: String(row.id),
    conversationId: String(row.conversation_id),
    role: row.role as "user" | "assistant",
    content: String(row.content),
    createdAt: String(row.created_at),
  };
}

// ─── Queries ─────────────────────────────────────────────────────────────────

export interface FinanceWorkspaceData {
  userId: string;
  profile: UserProfile | null;
  preferences: UserPreferences;
  notificationStates: Record<string, NotificationStatus>;
  accounts: Account[];
  transfers: Transfer[];
  categories: Category[];
  transactions: Transaction[];
  budgets: Budget[];
  savingsGoals: SavingsGoal[];
  recurringRules: RecurringRule[];
  pendingMigration0002: boolean;
  pendingMigration0003: boolean;
  pendingMigration0004: boolean;
}

export async function fetchFinanceWorkspace(
  supabase: SupabaseClient,
  userIdOverride?: string
): Promise<FinanceWorkspaceData> {
  let userId = userIdOverride;
  if (!userId) {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      throw new Error("Sesión no autenticada.");
    }
    userId = user.id;
  }

  const [
    profileRes,
    accountsRes,
    transfersRes,
    categoriesRes,
    transactionsRes,
    budgetsRes,
    goalsRes,
    prefsRes,
    notifStatesRes,
    recurringRulesRes,
  ] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", userId).maybeSingle(),
    supabase
      .from("accounts")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: true }),
    supabase
      .from("transfers")
      .select("*")
      .eq("user_id", userId)
      .order("transferred_on", { ascending: false })
      .order("created_at", { ascending: false }),
    supabase
      .from("categories")
      .select("*")
      .eq("user_id", userId)
      .order("type", { ascending: true })
      .order("name", { ascending: true }),
    supabase
      .from("transactions")
      .select("*")
      .eq("user_id", userId)
      .order("occurred_on", { ascending: false })
      .order("created_at", { ascending: false }),
    supabase
      .from("budgets")
      .select("*")
      .eq("user_id", userId)
      .order("month", { ascending: false }),
    supabase
      .from("savings_goals")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false }),
    supabase
      .from("user_preferences")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle(),
    supabase
      .from("notification_states")
      .select("notification_key, status")
      .eq("user_id", userId),
    supabase
      .from("recurring_rules")
      .select("*")
      .eq("user_id", userId)
      .order("next_due_date", { ascending: true }),
  ]);

  if (accountsRes.error) throw accountsRes.error;
  if (categoriesRes.error) throw categoriesRes.error;
  if (transactionsRes.error) throw transactionsRes.error;
  if (budgetsRes.error) throw budgetsRes.error;
  if (goalsRes.error) throw goalsRes.error;

  let pendingMigration0002 = false;
  if (transfersRes.error) {
    if (isMissingTableError(transfersRes.error)) {
      pendingMigration0002 = true;
    } else {
      throw transfersRes.error;
    }
  }

  let pendingMigration0003 = false;
  if (prefsRes.error && isMissingTableError(prefsRes.error)) {
    pendingMigration0003 = true;
  }
  if (notifStatesRes.error && isMissingTableError(notifStatesRes.error)) {
    pendingMigration0003 = true;
  }

  let pendingMigration0004 = false;
  if (recurringRulesRes.error) {
    if (isMissingTableError(recurringRulesRes.error)) {
      pendingMigration0004 = true;
    } else {
      throw recurringRulesRes.error;
    }
  }

  const notificationStates: Record<string, NotificationStatus> = {};
  if (!notifStatesRes.error && notifStatesRes.data) {
    for (const row of notifStatesRes.data) {
      notificationStates[String(row.notification_key)] =
        row.status as NotificationStatus;
    }
  }

  return {
    userId,
    profile: profileRes.data ? mapProfile(profileRes.data) : null,
    preferences:
      !prefsRes.error && prefsRes.data
        ? mapUserPreferences(prefsRes.data, userId)
        : defaultUserPreferences(userId),
    notificationStates,
    accounts: (accountsRes.data ?? []).map(mapAccount),
    transfers: transfersRes.error ? [] : (transfersRes.data ?? []).map(mapTransfer),
    categories: (categoriesRes.data ?? []).map(mapCategory),
    transactions: (transactionsRes.data ?? []).map(mapTransaction),
    budgets: (budgetsRes.data ?? []).map(mapBudget),
    savingsGoals: (goalsRes.data ?? []).map(mapSavingsGoal),
    recurringRules: recurringRulesRes.error
      ? []
      : (recurringRulesRes.data ?? []).map(mapRecurringRule),
    pendingMigration0002,
    pendingMigration0003,
    pendingMigration0004,
  };
}

// ─── Mutations: Profile ──────────────────────────────────────────────────────

export async function updateProfile(
  supabase: SupabaseClient,
  userId: string,
  input: {
    fullName: string;
    currency: string;
    locale: string;
  }
): Promise<UserProfile> {
  const { data, error } = await supabase
    .from("profiles")
    .update({
      full_name: input.fullName.trim(),
      currency: input.currency,
      locale: input.locale,
    })
    .eq("id", userId)
    .select("*")
    .single();

  if (error) throw error;
  return mapProfile(data);
}

// ─── Mutations: Accounts ─────────────────────────────────────────────────────

export async function createAccount(
  supabase: SupabaseClient,
  userId: string,
  input: {
    name: string;
    type: AccountType;
    initialBalance: number;
    color: string;
    icon: string;
  }
): Promise<Account> {
  if (!input.name.trim()) throw new Error("El nombre de la cuenta es requerido.");
  if (!Number.isFinite(input.initialBalance)) {
    throw new Error("El saldo inicial no es válido.");
  }

  const { data, error } = await supabase
    .from("accounts")
    .insert({
      user_id: userId,
      name: input.name.trim(),
      type: input.type,
      initial_balance: Math.round(input.initialBalance * 100) / 100,
      color: input.color,
      icon: input.icon,
    })
    .select("*")
    .single();

  if (error) throw error;
  return mapAccount(data);
}

export async function updateAccount(
  supabase: SupabaseClient,
  userId: string,
  accountId: string,
  input: {
    name: string;
    type: AccountType;
    initialBalance: number;
    color: string;
    icon: string;
    isArchived?: boolean;
  }
): Promise<Account> {
  if (!input.name.trim()) throw new Error("El nombre de la cuenta es requerido.");

  const { data, error } = await supabase
    .from("accounts")
    .update({
      name: input.name.trim(),
      type: input.type,
      initial_balance: Math.round(input.initialBalance * 100) / 100,
      color: input.color,
      icon: input.icon,
      ...(typeof input.isArchived === "boolean"
        ? { is_archived: input.isArchived }
        : {}),
    })
    .eq("id", accountId)
    .eq("user_id", userId)
    .select("*")
    .single();

  if (error) throw error;
  return mapAccount(data);
}

export async function toggleArchiveAccount(
  supabase: SupabaseClient,
  userId: string,
  accountId: string,
  isArchived: boolean
): Promise<Account> {
  const { data, error } = await supabase
    .from("accounts")
    .update({ is_archived: isArchived })
    .eq("id", accountId)
    .eq("user_id", userId)
    .select("*")
    .single();

  if (error) throw error;
  return mapAccount(data);
}

// ─── Mutations: Transfers ────────────────────────────────────────────────────

export async function createTransfer(
  supabase: SupabaseClient,
  userId: string,
  input: {
    fromAccountId: string;
    toAccountId: string;
    amount: number;
    description?: string;
    notes?: string | null;
    transferredOn: string;
  }
): Promise<Transfer> {
  if (!input.fromAccountId || !input.toAccountId) {
    throw new Error("Selecciona la cuenta de origen y la cuenta de destino.");
  }
  if (input.fromAccountId === input.toAccountId) {
    throw new Error("La cuenta de origen y destino deben ser distintas.");
  }
  if (!Number.isFinite(input.amount) || input.amount <= 0) {
    throw new Error("El importe de la transferencia debe ser mayor a cero.");
  }

  const { data, error } = await supabase
    .from("transfers")
    .insert({
      user_id: userId,
      from_account_id: input.fromAccountId,
      to_account_id: input.toAccountId,
      amount: Math.round(input.amount * 100) / 100,
      description: input.description?.trim() || "Transferencia entre cuentas",
      notes: input.notes?.trim() || null,
      transferred_on: input.transferredOn,
    })
    .select("*")
    .single();

  if (error) throw error;
  return mapTransfer(data);
}

export async function deleteTransfer(
  supabase: SupabaseClient,
  userId: string,
  transferId: string
): Promise<void> {
  const { error } = await supabase
    .from("transfers")
    .delete()
    .eq("id", transferId)
    .eq("user_id", userId);

  if (error) throw error;
}

// ─── Mutations: Categories ───────────────────────────────────────────────────

export async function createCategory(
  supabase: SupabaseClient,
  userId: string,
  input: {
    name: string;
    type: TransactionType;
    color: string;
    icon: string;
  }
): Promise<Category> {
  if (!input.name.trim()) throw new Error("El nombre de la categoría es requerido.");

  const { data, error } = await supabase
    .from("categories")
    .insert({
      user_id: userId,
      name: input.name.trim(),
      type: input.type,
      color: input.color,
      icon: input.icon,
    })
    .select("*")
    .single();

  if (error) throw error;
  return mapCategory(data);
}

export async function updateCategory(
  supabase: SupabaseClient,
  userId: string,
  categoryId: string,
  input: {
    name: string;
    color: string;
  }
): Promise<Category> {
  if (!input.name.trim()) throw new Error("El nombre de la categoría es requerido.");

  const { data, error } = await supabase
    .from("categories")
    .update({
      name: input.name.trim(),
      color: input.color,
    })
    .eq("id", categoryId)
    .eq("user_id", userId)
    .select("*")
    .single();

  if (error) throw error;
  return mapCategory(data);
}

export async function deleteCategory(
  supabase: SupabaseClient,
  userId: string,
  categoryId: string
): Promise<void> {
  const { error } = await supabase
    .from("categories")
    .delete()
    .eq("id", categoryId)
    .eq("user_id", userId);

  if (error) throw error;
}

// ─── Mutations: Transactions ─────────────────────────────────────────────────

export async function createTransaction(
  supabase: SupabaseClient,
  userId: string,
  input: {
    accountId: string;
    categoryId: string | null;
    type: TransactionType;
    amount: number;
    description: string;
    notes?: string | null;
    occurredOn: string;
  }
): Promise<Transaction> {
  if (!input.description.trim()) {
    throw new Error("La descripción del movimiento es requerida.");
  }
  if (!Number.isFinite(input.amount) || input.amount <= 0) {
    throw new Error("El importe debe ser mayor a cero.");
  }
  if (!input.accountId) {
    throw new Error("Debes seleccionar una cuenta.");
  }

  const { data, error } = await supabase
    .from("transactions")
    .insert({
      user_id: userId,
      account_id: input.accountId,
      category_id: input.categoryId || null,
      type: input.type,
      amount: Math.round(input.amount * 100) / 100,
      description: input.description.trim(),
      notes: input.notes?.trim() || null,
      occurred_on: input.occurredOn,
    })
    .select("*")
    .single();

  if (error) throw error;
  return mapTransaction(data);
}

export async function updateTransaction(
  supabase: SupabaseClient,
  userId: string,
  transactionId: string,
  input: {
    accountId: string;
    categoryId: string | null;
    type: TransactionType;
    amount: number;
    description: string;
    notes?: string | null;
    occurredOn: string;
  }
): Promise<Transaction> {
  if (!input.description.trim()) {
    throw new Error("La descripción del movimiento es requerida.");
  }
  if (!Number.isFinite(input.amount) || input.amount <= 0) {
    throw new Error("El importe debe ser mayor a cero.");
  }

  const { data, error } = await supabase
    .from("transactions")
    .update({
      account_id: input.accountId,
      category_id: input.categoryId || null,
      type: input.type,
      amount: Math.round(input.amount * 100) / 100,
      description: input.description.trim(),
      notes: input.notes?.trim() || null,
      occurred_on: input.occurredOn,
    })
    .eq("id", transactionId)
    .eq("user_id", userId)
    .select("*")
    .single();

  if (error) throw error;
  return mapTransaction(data);
}

export async function deleteTransaction(
  supabase: SupabaseClient,
  userId: string,
  transactionId: string
): Promise<void> {
  const { error } = await supabase
    .from("transactions")
    .delete()
    .eq("id", transactionId)
    .eq("user_id", userId);

  if (error) throw error;
}

// ─── Mutations: Budgets ──────────────────────────────────────────────────────

export async function upsertBudget(
  supabase: SupabaseClient,
  userId: string,
  input: {
    categoryId: string;
    month: string; // YYYY-MM-01
    limitAmount: number;
  }
): Promise<Budget> {
  if (!input.categoryId) throw new Error("Selecciona una categoría.");
  if (!Number.isFinite(input.limitAmount) || input.limitAmount <= 0) {
    throw new Error("El límite del presupuesto debe ser mayor a cero.");
  }

  const { data, error } = await supabase
    .from("budgets")
    .upsert(
      {
        user_id: userId,
        category_id: input.categoryId,
        month: input.month,
        limit_amount: Math.round(input.limitAmount * 100) / 100,
      },
      { onConflict: "user_id,category_id,month" }
    )
    .select("*")
    .single();

  if (error) throw error;
  return mapBudget(data);
}

export async function deleteBudget(
  supabase: SupabaseClient,
  userId: string,
  budgetId: string
): Promise<void> {
  const { error } = await supabase
    .from("budgets")
    .delete()
    .eq("id", budgetId)
    .eq("user_id", userId);

  if (error) throw error;
}

// ─── Mutations: Savings Goals ────────────────────────────────────────────────

export async function createSavingsGoal(
  supabase: SupabaseClient,
  userId: string,
  input: {
    name: string;
    description?: string | null;
    targetAmount: number;
    currentAmount: number;
    deadline?: string | null;
    horizon?: GoalHorizon;
  }
): Promise<SavingsGoal> {
  if (!input.name.trim()) throw new Error("El nombre de la meta es requerido.");
  if (!Number.isFinite(input.targetAmount) || input.targetAmount <= 0) {
    throw new Error("La cantidad objetivo debe ser mayor a cero.");
  }
  if (!Number.isFinite(input.currentAmount) || input.currentAmount < 0) {
    throw new Error("La cantidad acumulada no puede ser negativa.");
  }

  const isCompleted = input.currentAmount >= input.targetAmount;

  const { data, error } = await supabase
    .from("savings_goals")
    .insert({
      user_id: userId,
      name: input.name.trim(),
      description: input.description?.trim() || null,
      target_amount: Math.round(input.targetAmount * 100) / 100,
      current_amount: Math.round(input.currentAmount * 100) / 100,
      deadline: input.deadline || null,
      horizon: input.horizon ?? "medium",
      is_completed: isCompleted,
    })
    .select("*")
    .single();

  if (error) throw error;
  return mapSavingsGoal(data);
}

export async function updateSavingsGoal(
  supabase: SupabaseClient,
  userId: string,
  goalId: string,
  input: {
    name: string;
    description?: string | null;
    targetAmount: number;
    currentAmount: number;
    deadline?: string | null;
    horizon?: GoalHorizon;
  }
): Promise<SavingsGoal> {
  if (!input.name.trim()) throw new Error("El nombre de la meta es requerido.");
  if (!Number.isFinite(input.targetAmount) || input.targetAmount <= 0) {
    throw new Error("La cantidad objetivo debe ser mayor a cero.");
  }
  if (!Number.isFinite(input.currentAmount) || input.currentAmount < 0) {
    throw new Error("La cantidad acumulada no puede ser negativa.");
  }

  const isCompleted = input.currentAmount >= input.targetAmount;

  const { data, error } = await supabase
    .from("savings_goals")
    .update({
      name: input.name.trim(),
      description: input.description?.trim() || null,
      target_amount: Math.round(input.targetAmount * 100) / 100,
      current_amount: Math.round(input.currentAmount * 100) / 100,
      deadline: input.deadline || null,
      horizon: input.horizon ?? "medium",
      is_completed: isCompleted,
    })
    .eq("id", goalId)
    .eq("user_id", userId)
    .select("*")
    .single();

  if (error) throw error;
  return mapSavingsGoal(data);
}

export async function deleteSavingsGoal(
  supabase: SupabaseClient,
  userId: string,
  goalId: string
): Promise<void> {
  const { error } = await supabase
    .from("savings_goals")
    .delete()
    .eq("id", goalId)
    .eq("user_id", userId);

  if (error) throw error;
}

// ─── Purchase Evaluations & AI History ───────────────────────────────────────

export async function fetchPurchaseEvaluations(
  supabase: SupabaseClient,
  userId: string
): Promise<SavedPurchaseEvaluation[]> {
  const { data, error } = await supabase
    .from("purchase_evaluations")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(10);

  if (error) {
    if (isMissingTableError(error)) return [];
    throw error;
  }
  return (data ?? []).map(mapSavedEvaluation);
}

export async function savePurchaseEvaluation(
  supabase: SupabaseClient,
  userId: string,
  input: {
    itemName: string;
    amount: number;
    categoryId: string | null;
    verdict: PurchaseVerdict;
    summary: string;
  }
): Promise<SavedPurchaseEvaluation> {
  const { data, error } = await supabase
    .from("purchase_evaluations")
    .insert({
      user_id: userId,
      item_name: input.itemName.trim(),
      amount: Math.round(input.amount * 100) / 100,
      category_id: input.categoryId || null,
      verdict: input.verdict,
      summary: input.summary,
    })
    .select("*")
    .single();

  if (error) throw error;
  return mapSavedEvaluation(data);
}

export async function fetchAiConversations(
  supabase: SupabaseClient,
  userId: string
): Promise<AiConversation[]> {
  const { data, error } = await supabase
    .from("ai_conversations")
    .select("*")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false });

  if (error) {
    if (isMissingTableError(error)) return [];
    throw error;
  }
  return (data ?? []).map(mapAiConversation);
}

export async function fetchAiMessages(
  supabase: SupabaseClient,
  conversationId: string
): Promise<AiMessage[]> {
  const { data, error } = await supabase
    .from("ai_messages")
    .select("*")
    .eq("conversation_id", conversationId)
    .order("created_at", { ascending: true });

  if (error) {
    if (isMissingTableError(error)) return [];
    throw error;
  }
  return (data ?? []).map(mapAiMessage);
}

export async function deleteAiConversation(
  supabase: SupabaseClient,
  userId: string,
  conversationId: string
): Promise<void> {
  const { error } = await supabase
    .from("ai_conversations")
    .delete()
    .eq("id", conversationId)
    .eq("user_id", userId);

  if (error) throw error;
}

// ─── Preferences & Notification States ───────────────────────────────────────

export async function upsertUserPreferences(
  supabase: SupabaseClient,
  prefs: UserPreferences
): Promise<void> {
  const { error } = await supabase.from("user_preferences").upsert(
    {
      user_id: prefs.userId,
      dashboard_focus: prefs.dashboardFocus,
      show_projections_on_dashboard: prefs.showProjectionsOnDashboard,
      show_smart_alerts_on_dashboard: prefs.showSmartAlertsOnDashboard,
      notify_budgets: prefs.notifyBudgets,
      notify_recurring: prefs.notifyRecurring,
      notify_goals: prefs.notifyGoals,
      notify_unusual_expenses: prefs.notifyUnusualExpenses,
      notify_liquidity: prefs.notifyLiquidity,
      allow_ai_data_access: prefs.allowAiDataAccess,
      allow_smart_personalization: prefs.allowSmartPersonalization,
    },
    { onConflict: "user_id" }
  );

  if (error) throw error;
}

export async function upsertNotificationState(
  supabase: SupabaseClient,
  userId: string,
  notificationKey: string,
  status: NotificationStatus
): Promise<void> {
  const { error } = await supabase.from("notification_states").upsert(
    {
      user_id: userId,
      notification_key: notificationKey,
      status,
    },
    { onConflict: "user_id,notification_key" }
  );

  if (error) throw error;
}

export async function markManyNotificationsRead(
  supabase: SupabaseClient,
  userId: string,
  keys: string[]
): Promise<void> {
  if (keys.length === 0) return;
  const rows = keys.map((key) => ({
    user_id: userId,
    notification_key: key,
    status: "read",
  }));

  const { error } = await supabase
    .from("notification_states")
    .upsert(rows, { onConflict: "user_id,notification_key" });

  if (error) throw error;
}

// ─── Mutations: Recurring Rules ──────────────────────────────────────────────

export async function createRecurringRule(
  supabase: SupabaseClient,
  userId: string,
  input: {
    accountId: string;
    categoryId: string | null;
    type: TransactionType;
    amount: number;
    description: string;
    frequency: RecurringFrequency;
    dayOfMonth: number | null;
    nextDueDate: string;
  }
): Promise<RecurringRule> {
  if (!input.description.trim()) {
    throw new Error("La descripción es requerida.");
  }
  if (!Number.isFinite(input.amount) || input.amount <= 0) {
    throw new Error("El importe debe ser mayor a cero.");
  }

  const { data, error } = await supabase
    .from("recurring_rules")
    .insert({
      user_id: userId,
      account_id: input.accountId,
      category_id: input.categoryId || null,
      type: input.type,
      amount: Math.round(input.amount * 100) / 100,
      description: input.description.trim(),
      frequency: input.frequency,
      day_of_month: input.frequency === "monthly" ? input.dayOfMonth : null,
      next_due_date: input.nextDueDate,
    })
    .select("*")
    .single();

  if (error) throw error;
  return mapRecurringRule(data);
}

export async function updateRecurringRule(
  supabase: SupabaseClient,
  userId: string,
  ruleId: string,
  input: {
    accountId: string;
    categoryId: string | null;
    type: TransactionType;
    amount: number;
    description: string;
    frequency: RecurringFrequency;
    dayOfMonth: number | null;
    nextDueDate: string;
  }
): Promise<RecurringRule> {
  if (!input.description.trim()) {
    throw new Error("La descripción es requerida.");
  }
  if (!Number.isFinite(input.amount) || input.amount <= 0) {
    throw new Error("El importe debe ser mayor a cero.");
  }

  const { data, error } = await supabase
    .from("recurring_rules")
    .update({
      account_id: input.accountId,
      category_id: input.categoryId || null,
      type: input.type,
      amount: Math.round(input.amount * 100) / 100,
      description: input.description.trim(),
      frequency: input.frequency,
      day_of_month: input.frequency === "monthly" ? input.dayOfMonth : null,
      next_due_date: input.nextDueDate,
    })
    .eq("id", ruleId)
    .eq("user_id", userId)
    .select("*")
    .single();

  if (error) throw error;
  return mapRecurringRule(data);
}

export async function toggleRecurringRuleActive(
  supabase: SupabaseClient,
  userId: string,
  ruleId: string,
  isActive: boolean
): Promise<void> {
  const { error } = await supabase
    .from("recurring_rules")
    .update({ is_active: isActive })
    .eq("id", ruleId)
    .eq("user_id", userId);

  if (error) throw error;
}

export async function deleteRecurringRule(
  supabase: SupabaseClient,
  userId: string,
  ruleId: string
): Promise<void> {
  const { error } = await supabase
    .from("recurring_rules")
    .delete()
    .eq("id", ruleId)
    .eq("user_id", userId);

  if (error) throw error;
}

export async function applyRecurringRuleNow(
  supabase: SupabaseClient,
  userId: string,
  rule: RecurringRule,
  occurredOn: string
): Promise<void> {
  await createTransaction(supabase, userId, {
    accountId: rule.accountId,
    categoryId: rule.categoryId,
    type: rule.type,
    amount: rule.amount,
    description: rule.description,
    notes: "Aplicado desde regla periódica programada",
    occurredOn,
  });

  const nextDue = computeNextDueDate(
    rule.nextDueDate,
    rule.frequency,
    rule.dayOfMonth
  );

  const { error } = await supabase
    .from("recurring_rules")
    .update({ next_due_date: nextDue })
    .eq("id", rule.id)
    .eq("user_id", userId);

  if (error) throw error;
}
