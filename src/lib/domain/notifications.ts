import type {
  Account,
  Budget,
  Category,
  NotificationStatus,
  RecurringRule,
  SavingsGoal,
  SmartNotification,
  Transaction,
  Transfer,
  UserPreferences,
} from "./types";
import {
  calculateBudgetStatus,
  calculateDashboardSummary,
  parseLocalDateParts,
  toCents,
} from "./finance";
import { detectRecurringExpenses } from "./insights";
import { formatCurrency } from "@/lib/utils/format";

export function defaultUserPreferences(userId: string): UserPreferences {
  return {
    userId,
    dashboardFocus: "balanced",
    showProjectionsOnDashboard: true,
    showSmartAlertsOnDashboard: true,
    notifyBudgets: true,
    notifyRecurring: true,
    notifyGoals: true,
    notifyUnusualExpenses: true,
    notifyLiquidity: true,
    allowAiDataAccess: true,
    allowSmartPersonalization: true,
  };
}

export function buildSmartNotifications(params: {
  accounts: Account[];
  categories: Category[];
  transactions: Transaction[];
  budgets: Budget[];
  savingsGoals: SavingsGoal[];
  transfers: Transfer[];
  recurringRules?: RecurringRule[];
  preferences: UserPreferences;
  stateMap: Map<string, NotificationStatus>;
  referenceDate?: Date;
  currency?: string;
  locale?: string;
}): SmartNotification[] {
  const referenceDate = params.referenceDate ?? new Date();
  const currency = params.currency ?? "MXN";
  const locale = params.locale ?? "es-MX";
  const prefs = params.preferences;

  const list: SmartNotification[] = [];
  const monthPrefix = `${referenceDate.getFullYear()}-${String(
    referenceDate.getMonth() + 1
  ).padStart(2, "0")}`;
  const catMap = new Map(params.categories.map((c) => [c.id, c]));

  const resolveStatus = (key: string): NotificationStatus =>
    params.stateMap.get(key) ?? "unread";

  // 1. Presupuestos próximos a agotarse o excedidos
  if (prefs.notifyBudgets) {
    for (const b of params.budgets) {
      if (!b.month.startsWith(monthPrefix)) continue;
      const st = calculateBudgetStatus(
        b,
        params.transactions,
        catMap.get(b.categoryId) ?? null
      );
      if (st.isExceeded) {
        const key = `budget-exceeded-${b.id}-${monthPrefix}`;
        list.push({
          key,
          category: "budget",
          severity: "critical",
          title: `Presupuesto excedido: ${st.category?.name ?? "Categoría"}`,
          message: `Llevas ${formatCurrency(st.spent, currency, locale)} de ${formatCurrency(b.limitAmount, currency, locale)} (${st.percentage}%).`,
          actionHref: "/presupuestos",
          actionLabel: "Ver presupuestos",
          status: resolveStatus(key),
        });
      } else if (st.isNearLimit) {
        const key = `budget-near-${b.id}-${monthPrefix}`;
        list.push({
          key,
          category: "budget",
          severity: "warning",
          title: `Presupuesto al ${st.percentage}%: ${st.category?.name ?? "Categoría"}`,
          message: `Te quedan ${formatCurrency(st.remaining, currency, locale)} disponibles para este mes.`,
          actionHref: "/presupuestos",
          actionLabel: "Revisar límite",
          status: resolveStatus(key),
        });
      }
    }
  }

  // 2. Pagos recurrentes próximos (en los siguientes 7 días)
  const recurring = detectRecurringExpenses(
    params.transactions,
    params.categories
  );
  if (prefs.notifyRecurring) {
    const todayMs = new Date(
      referenceDate.getFullYear(),
      referenceDate.getMonth(),
      referenceDate.getDate()
    ).getTime();

    for (const item of recurring) {
      const cadence = item.estimatedCadenceDays ?? 30;
      const lastParts = parseLocalDateParts(item.lastDate);
      if (!lastParts) continue;
      const nextDueMs =
        new Date(lastParts.year, lastParts.month, lastParts.day).getTime() +
        cadence * 24 * 60 * 60 * 1000;
      const daysUntil = Math.round((nextDueMs - todayMs) / (1000 * 60 * 60 * 24));

      if (daysUntil >= 0 && daysUntil <= 7) {
        const key = `recurring-due-${item.key}-${monthPrefix}`;
        list.push({
          key,
          category: "recurring",
          severity: "info",
          title: `Pago recurrente próximo: ${item.description}`,
          message:
            daysUntil === 0
              ? `Estimado para hoy por ~${formatCurrency(item.averageAmount, currency, locale)}.`
              : `Estimado en ${daysUntil} día(s) por ~${formatCurrency(item.averageAmount, currency, locale)}.`,
          actionHref: "/movimientos",
          actionLabel: "Ir a Movimientos",
          status: resolveStatus(key),
        });
      }
    }

    for (const rule of params.recurringRules ?? []) {
      if (!rule.isActive) continue;
      const parts = parseLocalDateParts(rule.nextDueDate);
      if (!parts) continue;
      const dueMs = new Date(parts.year, parts.month, parts.day).getTime();
      const daysUntil = Math.round((dueMs - todayMs) / (1000 * 60 * 60 * 24));

      if (daysUntil <= 7) {
        const key = `rule-due-${rule.id}-${rule.nextDueDate}`;
        list.push({
          key,
          category: "recurring",
          severity: daysUntil < 0 ? "warning" : "info",
          title:
            rule.type === "income"
              ? `Ingreso programado próximo: ${rule.description}`
              : `Pago programado próximo: ${rule.description}`,
          message:
            daysUntil < 0
              ? `Venció hace ${Math.abs(daysUntil)} día(s) por ${formatCurrency(rule.amount, currency, locale)}.`
              : daysUntil === 0
                ? `Programado para hoy por ${formatCurrency(rule.amount, currency, locale)}.`
                : `Programado en ${daysUntil} día(s) por ${formatCurrency(rule.amount, currency, locale)}.`,
          actionHref: "/movimientos",
          actionLabel: "Aplicar en Movimientos",
          status: resolveStatus(key),
        });
      }
    }
  }

  // 3. Metas de ahorro (próximas a completarse o con fecha límite cercana)
  if (prefs.notifyGoals) {
    const todayMs = referenceDate.getTime();
    for (const goal of params.savingsGoals) {
      if (goal.isCompleted) continue;
      const pct = Math.round((goal.currentAmount / goal.targetAmount) * 100);
      if (pct >= 85) {
        const key = `goal-almost-${goal.id}`;
        list.push({
          key,
          category: "goal",
          severity: "info",
          title: `Meta casi cumplida: ${goal.name} (${pct}%)`,
          message: `Solo te faltan ${formatCurrency(goal.targetAmount - goal.currentAmount, currency, locale)} para completarla.`,
          actionHref: "/metas",
          actionLabel: "Ver metas",
          status: resolveStatus(key),
        });
      } else if (goal.deadline) {
        const dParts = parseLocalDateParts(goal.deadline);
        if (dParts) {
          const deadlineMs = new Date(
            dParts.year,
            dParts.month,
            dParts.day
          ).getTime();
          const daysLeft = Math.round((deadlineMs - todayMs) / (1000 * 60 * 60 * 24));
          if (daysLeft >= 0 && daysLeft <= 30) {
            const key = `goal-deadline-${goal.id}-${monthPrefix}`;
            list.push({
              key,
              category: "goal",
              severity: "warning",
              title: `Fecha límite cercana en meta: ${goal.name}`,
              message: `Vence en ${daysLeft} días y aún faltan ${formatCurrency(goal.targetAmount - goal.currentAmount, currency, locale)}.`,
              actionHref: "/metas",
              actionLabel: "Ajustar meta",
              status: resolveStatus(key),
            });
          }
        }
      }
    }
  }

  // 4. Gastos inusuales (gasto del mes >= 1.8x promedio histórico de esa categoría)
  if (prefs.notifyUnusualExpenses && params.transactions.length >= 4) {
    const expenses = params.transactions.filter((t) => t.type === "expense");
    const avgExpenseCents =
      expenses.length > 0
        ? expenses.reduce((s, t) => s + toCents(t.amount), 0) / expenses.length
        : 0;

    for (const tx of expenses) {
      const parts = parseLocalDateParts(tx.occurredOn);
      if (
        !parts ||
        parts.year !== referenceDate.getFullYear() ||
        parts.month !== referenceDate.getMonth()
      ) {
        continue;
      }
      if (
        avgExpenseCents > 0 &&
        toCents(tx.amount) >= avgExpenseCents * 2.2 &&
        tx.amount > 300
      ) {
        const key = `unusual-tx-${tx.id}`;
        list.push({
          key,
          category: "unusual",
          severity: "warning",
          title: `Gasto inusual detectado: ${tx.description}`,
          message: `Importe de ${formatCurrency(tx.amount, currency, locale)}, significativamente mayor a tu gasto promedio.`,
          actionHref: "/analisis",
          actionLabel: "Ver análisis",
          status: resolveStatus(key),
        });
      }
    }
  }

  // 5. Posibles problemas de liquidez
  if (prefs.notifyLiquidity) {
    const summary = calculateDashboardSummary(
      params.accounts,
      params.transactions,
      params.savingsGoals,
      referenceDate,
      params.transfers
    );
    const recurringTotal = recurring.reduce(
      (sum, r) => sum + r.averageAmount,
      0
    );

    if (summary.hasData && summary.availableBalance < 0) {
      const key = `liquidity-negative-${monthPrefix}`;
      list.push({
        key,
        category: "liquidity",
        severity: "critical",
        title: "Liquidez disponible negativa",
        message: `Tu saldo disponible actual es de ${formatCurrency(summary.availableBalance, currency, locale)}.`,
        actionHref: "/cuentas",
        actionLabel: "Revisar cuentas",
        status: resolveStatus(key),
      });
    } else if (
      summary.hasData &&
      recurringTotal > 0 &&
      summary.availableBalance < recurringTotal
    ) {
      const key = `liquidity-tight-${monthPrefix}`;
      list.push({
        key,
        category: "liquidity",
        severity: "warning",
        title: "Liquidez ajustada frente a pagos recurrentes",
        message: `Tu saldo disponible (${formatCurrency(summary.availableBalance, currency, locale)}) es menor a tus gastos recurrentes estimados (${formatCurrency(recurringTotal, currency, locale)}).`,
        actionHref: "/analisis",
        actionLabel: "Revisar recurrentes",
        status: resolveStatus(key),
      });
    }
  }

  const severityOrder = { critical: 0, warning: 1, info: 2 };
  return list.sort(
    (a, b) => severityOrder[a.severity] - severityOrder[b.severity]
  );
}
