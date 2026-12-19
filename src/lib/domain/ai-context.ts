import type {
  Account,
  Budget,
  Category,
  DashboardFocus,
  DashboardSummary,
  FinancialAnalysisReport,
  FinancialProjectionReport,
  NotificationStatus,
  RecurringRule,
  SavingsGoal,
  SmartNotification,
  Transaction,
  Transfer,
  UserPreferences,
} from "./types";
import {
  calculateAccountBalance,
  calculateBudgetStatus,
  calculateDashboardSummary,
} from "./finance";
import { buildFinancialAnalysisReport } from "./insights";
import { buildFinancialProjections } from "./projections";
import {
  buildSmartNotifications,
  defaultUserPreferences,
} from "./notifications";
import { evaluatePurchase } from "./purchase-evaluator";
import { formatCurrency } from "@/lib/utils/format";

export interface FinancialContextSnapshot {
  generatedAt: string;
  currency: string;
  locale: string;
  dashboardFocus: DashboardFocus;
  summary: DashboardSummary;
  projections: FinancialProjectionReport;
  activeAlerts: SmartNotification[];
  accounts: Array<{
    id: string;
    name: string;
    type: Account["type"];
    currentBalance: number;
  }>;
  expenseCategories: string[];
  incomeCategories: string[];
  budgets: Array<{
    id: string;
    categoryName: string;
    limitAmount: number;
    spent: number;
    remaining: number;
    percentage: number;
    isExceeded: boolean;
  }>;
  recentTransactions: Array<{
    id: string;
    description: string;
    type: Transaction["type"];
    amount: number;
    occurredOn: string;
  }>;
  recentTransfers: Array<{
    id: string;
    fromAccount: string;
    toAccount: string;
    amount: number;
    transferredOn: string;
  }>;
  goals: Array<{
    id: string;
    name: string;
    targetAmount: number;
    currentAmount: number;
    deadline: string | null;
  }>;
  recurringRules: Array<{
    id: string;
    description: string;
    type: Transaction["type"];
    amount: number;
    frequency: RecurringRule["frequency"];
    nextDueDate: string;
  }>;
  analysis: FinancialAnalysisReport;
}

export function buildFinancialContextSnapshot(params: {
  accounts: Account[];
  categories: Category[];
  transactions: Transaction[];
  budgets: Budget[];
  savingsGoals: SavingsGoal[];
  transfers?: Transfer[];
  recurringRules?: RecurringRule[];
  preferences?: UserPreferences;
  currency?: string;
  locale?: string;
  referenceDate?: Date;
}): FinancialContextSnapshot {
  const referenceDate = params.referenceDate ?? new Date();
  const currency = params.currency ?? "MXN";
  const locale = params.locale ?? "es-MX";
  const transfers = params.transfers ?? [];

  const summary = calculateDashboardSummary(
    params.accounts,
    params.transactions,
    params.savingsGoals,
    referenceDate,
    transfers
  );

  const activeAccounts = params.accounts
    .filter((a) => !a.isArchived)
    .map((a) => ({
      id: a.id,
      name: a.name,
      type: a.type,
      currentBalance: calculateAccountBalance(a, params.transactions, transfers),
    }));

  const accountNameMap = new Map(params.accounts.map((a) => [a.id, a.name]));

  const monthPrefix = `${referenceDate.getFullYear()}-${String(
    referenceDate.getMonth() + 1
  ).padStart(2, "0")}`;
  const categoryMap = new Map(params.categories.map((c) => [c.id, c]));

  const currentBudgets = params.budgets
    .filter((b) => b.month.startsWith(monthPrefix))
    .map((b) => {
      const st = calculateBudgetStatus(
        b,
        params.transactions,
        categoryMap.get(b.categoryId) ?? null
      );
      return {
        id: b.id,
        categoryName: st.category?.name ?? "Categoría",
        limitAmount: b.limitAmount,
        spent: st.spent,
        remaining: st.remaining,
        percentage: st.percentage,
        isExceeded: st.isExceeded,
      };
    });

  const recentTransactions = [...params.transactions]
    .sort((a, b) => b.occurredOn.localeCompare(a.occurredOn))
    .slice(0, 20)
    .map((tx) => ({
      id: tx.id,
      description: tx.description,
      type: tx.type,
      amount: tx.amount,
      occurredOn: tx.occurredOn,
    }));

  const recentTransfers = [...transfers]
    .sort((a, b) => b.transferredOn.localeCompare(a.transferredOn))
    .slice(0, 10)
    .map((tr) => ({
      id: tr.id,
      fromAccount: accountNameMap.get(tr.fromAccountId) ?? "Origen",
      toAccount: accountNameMap.get(tr.toAccountId) ?? "Destino",
      amount: tr.amount,
      transferredOn: tr.transferredOn,
    }));

  const activeGoals = params.savingsGoals.filter((g) => !g.isCompleted);

  const analysis = buildFinancialAnalysisReport({
    accounts: params.accounts,
    categories: params.categories,
    transactions: params.transactions,
    budgets: params.budgets,
    savingsGoals: params.savingsGoals,
    transfers,
    referenceDate,
    currency,
    locale,
  });

  const projections = buildFinancialProjections({
    accounts: params.accounts,
    transactions: params.transactions,
    savingsGoals: params.savingsGoals,
    transfers,
    referenceDate,
    locale,
  });

  const prefs = params.preferences ?? defaultUserPreferences("user");
  const activeAlerts = buildSmartNotifications({
    accounts: params.accounts,
    categories: params.categories,
    transactions: params.transactions,
    budgets: params.budgets,
    savingsGoals: params.savingsGoals,
    transfers,
    preferences: prefs,
    stateMap: new Map<string, NotificationStatus>(),
    referenceDate,
    currency,
    locale,
  });

  return {
    generatedAt: new Date().toISOString(),
    currency,
    locale,
    dashboardFocus: prefs.dashboardFocus,
    summary,
    projections,
    activeAlerts,
    accounts: activeAccounts,
    expenseCategories: params.categories
      .filter((c) => c.type === "expense")
      .map((c) => c.name),
    incomeCategories: params.categories
      .filter((c) => c.type === "income")
      .map((c) => c.name),
    budgets: currentBudgets,
    recentTransactions,
    recentTransfers,
    goals: activeGoals.map((g) => ({
      id: g.id,
      name: g.name,
      targetAmount: g.targetAmount,
      currentAmount: g.currentAmount,
      deadline: g.deadline ?? null,
    })),
    recurringRules: (params.recurringRules ?? [])
      .filter((r) => r.isActive)
      .map((r) => ({
        id: r.id,
        description: r.description,
        type: r.type,
        amount: r.amount,
        frequency: r.frequency,
        nextDueDate: r.nextDueDate,
      })),
    analysis,
  };
}

/**
 * Extracts a monetary amount from natural language (e.g. "$3,000", "3000.50", "1500").
 */
export function extractPurchaseAmountFromQuestion(question: string): number | null {
  const match = /(?:\$\s*)?(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d{1,2}))?/.exec(
    question
  );
  if (!match) return null;
  const integerPart = match[1].replace(/,/g, "");
  const decimalPart = match[2] ? `.${match[2]}` : "";
  const value = Number(`${integerPart}${decimalPart}`);
  return Number.isFinite(value) && value > 0 ? value : null;
}

/**
 * Deterministic financial query responder used when no external LLM key is configured.
 * Never fabricates numbers: every figure comes directly from the user's snapshot.
 */
export function answerFinancialQueryDeterministically(
  question: string,
  snapshot: FinancialContextSnapshot,
  rawData?: {
    budgets: Budget[];
    categories: Category[];
    transactions: Transaction[];
    savingsGoals: SavingsGoal[];
  }
): string {
  const q = question
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  const fmt = (n: number) =>
    formatCurrency(n, snapshot.currency, snapshot.locale);

  if (
    /^(hola|buenos dias|buenas tardes|buenas noches|hey|que tal)\b/.test(q) ||
    q.includes("como estas")
  ) {
    return snapshot.summary.hasData
      ? `¡Hola! Todo en orden por aquí. Tu patrimonio actual es de ${fmt(snapshot.summary.totalNetWorth)} y tu balance de este mes va en ${fmt(snapshot.summary.monthlyBalance)}. ¿En qué te ayudo hoy?`
      : "¡Hola! Estoy listo para ayudarte a organizar tus finanzas en Nuvia. Cuando registres tu primera cuenta y movimientos, podré analizar tus saldos, presupuestos y proyecciones.";
  }

  if (!snapshot.summary.hasData) {
    return "Aún no tienes cuentas ni movimientos registrados en Nuvia. Crea una cuenta en la sección Cuentas y registra tus primeros ingresos o gastos para poder analizar tu situación financiera real.";
  }

  if (q.includes("saldo") || q.includes("patrimonio") || q.includes("cuanto tengo") || q.includes("cuenta")) {
    const accountsList =
      snapshot.accounts.length > 0
        ? snapshot.accounts
            .map((a) => `• ${a.name}: ${fmt(a.currentBalance)}`)
            .join("\n")
        : "Sin cuentas activas.";
    return `Tu patrimonio total actual es de ${fmt(snapshot.summary.totalNetWorth)} (Disponible: ${fmt(snapshot.summary.availableBalance)} | Ahorrado en cuentas de ahorro: ${fmt(snapshot.summary.savedBalance)}).\n\nDesglose por cuenta:\n${accountsList}`;
  }

  if (q.includes("presupuesto") || q.includes("limite") || q.includes("exced")) {
    if (snapshot.budgets.length === 0) {
      return "No tienes presupuestos configurados para el mes actual. Puedes crear uno por categoría en la sección Presupuestos.";
    }
    const lines = snapshot.budgets.map(
      (b) =>
        `• ${b.categoryName}: ${fmt(b.spent)} de ${fmt(b.limitAmount)} (${b.percentage}%)${b.isExceeded ? " — Excedido" : ""}`
    );
    return `Estado de tus presupuestos del mes actual:\n${lines.join("\n")}`;
  }

  if (q.includes("meta") || q.includes("objetivo") || q.includes("ahorr")) {
    const rate =
      snapshot.analysis.savingsRatePct !== null
        ? `${snapshot.analysis.savingsRatePct}%`
        : "sin ingresos registrados este mes";
    const goalsText =
      snapshot.goals.length > 0
        ? snapshot.goals
            .map(
              (g) =>
                `• ${g.name}: ${fmt(g.currentAmount)} de ${fmt(g.targetAmount)}`
            )
            .join("\n")
        : "No tienes metas activas registradas.";
    return `Tu tasa de ahorro del mes es ${rate} (balance mensual: ${fmt(snapshot.summary.monthlyBalance)}).\n\nMetas activas:\n${goalsText}`;
  }

  if (q.includes("recurrente") || q.includes("suscrip") || q.includes("hormiga")) {
    const rec = snapshot.analysis.recurringExpenses;
    const ant = snapshot.analysis.antExpenses;
    const recText =
      rec.length > 0
        ? rec
            .slice(0, 5)
            .map((r) => `• ${r.description}: ~${fmt(r.averageAmount)} (${r.occurrences} veces)`)
            .join("\n")
        : "No se detectaron gastos recurrentes todavía.";
    return `Gastos recurrentes detectados (${fmt(snapshot.analysis.monthlyRecurringTotal)} estimados):\n${recText}\n\nGastos hormiga este mes: ${ant.count} movimientos por ${fmt(ant.totalAmount)} (${ant.shareOfMonthlyExpensesPct}% del gasto mensual).`;
  }

  if (q.includes("proyeccion") || q.includes("futuro") || q.includes("proximo mes") || q.includes("estim")) {
    if (!snapshot.projections.hasEnoughData) {
      return "Todavía no hay suficiente historial mensual para calcular proyecciones reales.";
    }
    const lines = snapshot.projections.points.map(
      (p) =>
        `• ${p.label}: ingresos ~${fmt(p.projectedIncome)}, gastos ~${fmt(p.projectedExpenses)}, patrimonio proyectado ${fmt(p.projectedNetWorth)}`
    );
    return `Proyección basada en tus últimos ${snapshot.projections.monthsAnalyzed} mes(es) reales (balance mensual promedio: ${fmt(snapshot.projections.averageMonthlyNet)}):\n${lines.join("\n")}`;
  }

  if (q.includes("alerta") || q.includes("notificacion") || q.includes("riesgo") || q.includes("aviso")) {
    if (snapshot.activeAlerts.length === 0) {
      return "No tienes alertas activas en este momento. Tus presupuestos, liquidez y pagos recurrentes están en orden.";
    }
    return `Alertas inteligentes activas (${snapshot.activeAlerts.length}):\n${snapshot.activeAlerts
      .slice(0, 5)
      .map((a) => `• ${a.title}: ${a.message}`)
      .join("\n")}`;
  }

  if (
    q.includes("comprar") ||
    q.includes("compra") ||
    q.includes("permitirme") ||
    q.includes("puedo gastar")
  ) {
    const amount = extractPurchaseAmountFromQuestion(question);
    if (amount !== null && rawData) {
      const evalResult = evaluatePurchase({
        input: {
          itemName: "Compra consultada",
          amount,
          categoryId: null,
          isEssential: false,
        },
        summary: snapshot.summary,
        budgets: rawData.budgets,
        categories: rawData.categories,
        transactions: rawData.transactions,
        savingsGoals: rawData.savingsGoals,
        monthlyRecurringTotal: snapshot.analysis.monthlyRecurringTotal,
        currency: snapshot.currency,
        locale: snapshot.locale,
      });

      return `${evalResult.headline} (para ${fmt(amount)})\n\n• Liquidez actual: ${fmt(evalResult.availableBefore)}\n• Liquidez después: ${fmt(evalResult.availableAfter)} (impacto del ${evalResult.liquidityImpactPct}%)\n\nAnálisis:\n${evalResult.recommendations.map((r) => `• ${r}`).join("\n")}`;
    }

    return `Tu dinero disponible actual es ${fmt(snapshot.summary.availableBalance)} y tu balance del mes va en ${fmt(snapshot.summary.monthlyBalance)}. Indícame el monto (por ejemplo "$3,000") o usa el Evaluador de compras para analizar una compra específica.`;
  }

  if (q.includes("gastado") || q.includes("gaste") || q.includes("en que gasto") || q.includes("categoria")) {
    const topInsight = snapshot.analysis.insights.find((i) =>
      i.id.startsWith("top-expense")
    );
    return `Este mes has gastado ${fmt(snapshot.summary.monthlyExpenses)} (tus ingresos del mes son ${fmt(snapshot.summary.monthlyIncome)}).${topInsight ? `\n\n• ${topInsight.title}: ${topInsight.detail}` : ""}`;
  }

  if (q.includes("mejorar") || q.includes("consejo") || q.includes("recomend")) {
    const tips =
      snapshot.analysis.insights.length > 0
        ? snapshot.analysis.insights
            .map((i) => `• ${i.title}: ${i.detail}`)
            .join("\n")
        : "• Registra tus cuentas, presupuestos y movimientos de forma constante para detectar oportunidades de ahorro.";
    return `Recomendaciones basadas en tu situación actual (tasa de ahorro: ${snapshot.analysis.savingsRatePct ?? 0}%):\n${tips}`;
  }

  // Resumen general por defecto
  const insightsText =
    snapshot.analysis.insights.length > 0
      ? `\n\nInsights clave:\n${snapshot.analysis.insights
          .slice(0, 3)
          .map((i) => `• ${i.title}: ${i.detail}`)
          .join("\n")}`
      : "";

  return `Resumen real del mes:\n• Ingresos: ${fmt(snapshot.summary.monthlyIncome)}\n• Gastos: ${fmt(snapshot.summary.monthlyExpenses)}\n• Balance mensual: ${fmt(snapshot.summary.monthlyBalance)}\n• Patrimonio total: ${fmt(snapshot.summary.totalNetWorth)}${insightsText}`;
}
