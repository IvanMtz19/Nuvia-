import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  GoalHorizon,
  RecurringFrequency,
  TransactionType,
} from "./types";
import type { FinanceWorkspaceData } from "@/lib/data/finance-service";
import {
  createRecurringRule,
  createSavingsGoal,
  createTransaction,
  upsertBudget,
} from "@/lib/data/finance-service";
import { suggestCategoryForDescription } from "./automation";
import { calculateDashboardSummary } from "./finance";
import { analyzeSavingsGoal } from "./goals";
import { formatCurrency } from "@/lib/utils/format";

function getTodayIso(now: Date = new Date()): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
    now.getDate()
  ).padStart(2, "0")}`;
}

function resolveNextDateForDayOfMonth(day: number, now: Date = new Date()): string {
  const clampedToday = Math.min(day, 28);
  const candidate = new Date(now.getFullYear(), now.getMonth(), clampedToday);
  if (candidate < new Date(now.getFullYear(), now.getMonth(), now.getDate())) {
    candidate.setMonth(candidate.getMonth() + 1);
  }
  const maxDay = new Date(
    candidate.getFullYear(),
    candidate.getMonth() + 1,
    0
  ).getDate();
  const finalDay = Math.min(day, maxDay);
  return `${candidate.getFullYear()}-${String(
    candidate.getMonth() + 1
  ).padStart(2, "0")}-${String(finalDay).padStart(2, "0")}`;
}

function findAccountId(
  workspace: FinanceWorkspaceData,
  accountName?: string
): string | null {
  const active = workspace.accounts.filter((a) => !a.isArchived);
  if (active.length === 0) return null;
  if (!accountName) return active[0].id;
  const q = accountName.toLowerCase();
  const matched = active.find((a) => a.name.toLowerCase().includes(q));
  return matched?.id ?? active[0].id;
}

function findCategoryId(
  workspace: FinanceWorkspaceData,
  type: TransactionType,
  description: string,
  categoryName?: string
): string | null {
  const ofType = workspace.categories.filter((c) => c.type === type);
  if (categoryName) {
    const q = categoryName.toLowerCase();
    const matched = ofType.find((c) => c.name.toLowerCase().includes(q));
    if (matched) return matched.id;
  }
  const suggested = suggestCategoryForDescription(
    description,
    type,
    workspace.categories,
    workspace.transactions
  );
  return suggested?.id ?? ofType[0]?.id ?? null;
}

export const NUVIA_AI_TOOL_DECLARATIONS = [
  {
    name: "create_recurring_rule",
    description:
      "Crea una regla de ingreso o gasto periódico programado en Supabase (ej. sueldo quincenal, gym el día 21, pago de moto cada quincena).",
    parameters: {
      type: "object",
      properties: {
        type: {
          type: "string",
          enum: ["income", "expense"],
          description: "Tipo de movimiento: income (ingreso) o expense (gasto).",
        },
        description: {
          type: "string",
          description: "Nombre o concepto (ej. Sueldo, Gym, Moto).",
        },
        amount: {
          type: "number",
          description: "Importe positivo del movimiento.",
        },
        frequency: {
          type: "string",
          enum: ["weekly", "biweekly", "monthly"],
          description: "Frecuencia: weekly (semanal), biweekly (quincenal), monthly (mensual).",
        },
        dayOfMonth: {
          type: "integer",
          description: "Día del mes (1-31) cuando frequency es monthly.",
        },
        nextDueDate: {
          type: "string",
          description: "Próxima fecha en formato YYYY-MM-DD (opcional).",
        },
        accountName: {
          type: "string",
          description: "Nombre de la cuenta asociada (opcional).",
        },
        categoryName: {
          type: "string",
          description: "Nombre de la categoría (opcional).",
        },
      },
      required: ["type", "description", "amount", "frequency"],
    },
  },
  {
    name: "create_transaction",
    description:
      "Registra un ingreso o gasto único inmediato en el historial del usuario.",
    parameters: {
      type: "object",
      properties: {
        type: { type: "string", enum: ["income", "expense"] },
        description: { type: "string" },
        amount: { type: "number" },
        occurredOn: {
          type: "string",
          description: "Fecha YYYY-MM-DD (opcional, por defecto hoy).",
        },
        accountName: { type: "string" },
        categoryName: { type: "string" },
      },
      required: ["type", "description", "amount"],
    },
  },
  {
    name: "create_savings_goal",
    description:
      "Crea una nueva meta de ahorro en Supabase y calcula automáticamente el plan de ahorro mensual/semanal y tiempo estimado.",
    parameters: {
      type: "object",
      properties: {
        name: { type: "string", description: "Nombre de la meta." },
        targetAmount: { type: "number", description: "Monto objetivo." },
        currentAmount: {
          type: "number",
          description: "Monto ya ahorrado (por defecto 0).",
        },
        horizon: {
          type: "string",
          enum: ["short", "medium", "long"],
          description: "Plazo: short (corto), medium (mediano), long (largo).",
        },
        deadline: {
          type: "string",
          description: "Fecha límite YYYY-MM-DD (opcional).",
        },
        description: { type: "string" },
      },
      required: ["name", "targetAmount"],
    },
  },
  {
    name: "create_budget",
    description:
      "Crea o actualiza un presupuesto mensual para una categoría de gasto.",
    parameters: {
      type: "object",
      properties: {
        categoryName: { type: "string" },
        limitAmount: { type: "number" },
        month: {
          type: "string",
          description: "Mes YYYY-MM (opcional, por defecto mes actual).",
        },
      },
      required: ["categoryName", "limitAmount"],
    },
  },
] as const;

export interface ExecutedAiAction {
  tool: string;
  ok: boolean;
  label: string;
  data: Record<string, unknown>;
}

export async function executeNuviaAiToolCall(params: {
  supabase: SupabaseClient;
  workspace: FinanceWorkspaceData;
  name: string;
  args: Record<string, unknown>;
}): Promise<ExecutedAiAction> {
  const { supabase, workspace, name, args } = params;
  const currency = workspace.profile?.currency ?? "MXN";
  const locale = workspace.profile?.locale ?? "es-MX";

  try {
    if (name === "create_recurring_rule") {
      const type = (args.type as TransactionType) ?? "expense";
      const description = String(args.description ?? "").trim();
      const amount = Number(args.amount ?? 0);
      const frequency = (args.frequency as RecurringFrequency) ?? "monthly";
      const dayOfMonth =
        args.dayOfMonth !== undefined && args.dayOfMonth !== null
          ? Math.min(31, Math.max(1, Number(args.dayOfMonth)))
          : null;

      const accountId = findAccountId(
        workspace,
        args.accountName ? String(args.accountName) : undefined
      );
      if (!accountId) {
        return {
          tool: name,
          ok: false,
          label: "Sin cuenta activa",
          data: {
            error:
              "Necesitas crear al menos una cuenta activa en la sección Cuentas antes de programar movimientos periódicos.",
          },
        };
      }

      const categoryId = findCategoryId(
        workspace,
        type,
        description,
        args.categoryName ? String(args.categoryName) : undefined
      );

      const nextDueDate = args.nextDueDate
        ? String(args.nextDueDate)
        : frequency === "monthly" && dayOfMonth
          ? resolveNextDateForDayOfMonth(dayOfMonth)
          : getTodayIso();

      const created = await createRecurringRule(supabase, workspace.userId, {
        accountId,
        categoryId,
        type,
        amount,
        description,
        frequency,
        dayOfMonth,
        nextDueDate,
      });

      return {
        tool: name,
        ok: true,
        label: `Regla periódica creada: ${created.description} (${formatCurrency(created.amount, currency, locale)})`,
        data: { rule: created },
      };
    }

    if (name === "create_transaction") {
      const type = (args.type as TransactionType) ?? "expense";
      const description = String(args.description ?? "").trim();
      const amount = Number(args.amount ?? 0);
      const occurredOn = args.occurredOn
        ? String(args.occurredOn)
        : getTodayIso();

      const accountId = findAccountId(
        workspace,
        args.accountName ? String(args.accountName) : undefined
      );
      if (!accountId) {
        return {
          tool: name,
          ok: false,
          label: "Sin cuenta activa",
          data: {
            error:
              "Necesitas crear al menos una cuenta activa en Cuentas antes de registrar movimientos.",
          },
        };
      }

      const categoryId = findCategoryId(
        workspace,
        type,
        description,
        args.categoryName ? String(args.categoryName) : undefined
      );

      const created = await createTransaction(supabase, workspace.userId, {
        accountId,
        categoryId,
        type,
        amount,
        description,
        occurredOn,
      });

      return {
        tool: name,
        ok: true,
        label: `Movimiento registrado: ${created.description} (${formatCurrency(created.amount, currency, locale)})`,
        data: { transaction: created },
      };
    }

    if (name === "create_savings_goal") {
      const goalName = String(args.name ?? "").trim();
      const targetAmount = Number(args.targetAmount ?? 0);
      const currentAmount = Number(args.currentAmount ?? 0);
      const horizon = (args.horizon as GoalHorizon) ?? "medium";
      const deadline = args.deadline ? String(args.deadline) : null;
      const description = args.description ? String(args.description) : null;

      const created = await createSavingsGoal(supabase, workspace.userId, {
        name: goalName,
        targetAmount,
        currentAmount,
        horizon,
        deadline,
        description,
      });

      const summary = calculateDashboardSummary(
        workspace.accounts,
        workspace.transactions,
        workspace.savingsGoals,
        new Date(),
        workspace.transfers
      );
      const plan = analyzeSavingsGoal(created, summary.monthlyBalance);

      return {
        tool: name,
        ok: true,
        label: `Meta creada: ${created.name} (${formatCurrency(created.targetAmount, currency, locale)})`,
        data: { goal: created, plan },
      };
    }

    if (name === "create_budget") {
      const catQuery = String(args.categoryName ?? "").toLowerCase();
      const expenseCats = workspace.categories.filter(
        (c) => c.type === "expense"
      );
      const matchedCat = expenseCats.find((c) =>
        c.name.toLowerCase().includes(catQuery)
      );
      if (!matchedCat) {
        return {
          tool: name,
          ok: false,
          label: "Categoría no encontrada",
          data: {
            error: `No encontré una categoría de gasto similar a "${args.categoryName}".`,
          },
        };
      }

      const now = new Date();
      const monthStr = args.month
        ? `${String(args.month).slice(0, 7)}-01`
        : `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`;

      const created = await upsertBudget(supabase, workspace.userId, {
        categoryId: matchedCat.id,
        month: monthStr,
        limitAmount: Number(args.limitAmount ?? 0),
      });

      return {
        tool: name,
        ok: true,
        label: `Presupuesto guardado: ${matchedCat.name} (${formatCurrency(created.limitAmount, currency, locale)})`,
        data: { budget: created, categoryName: matchedCat.name },
      };
    }

    return {
      tool: name,
      ok: false,
      label: "Acción no soportada",
      data: { error: `Herramienta desconocida: ${name}` },
    };
  } catch (err) {
    return {
      tool: name,
      ok: false,
      label: "Error al ejecutar acción",
      data: {
        error: err instanceof Error ? err.message : "Error inesperado.",
      },
    };
  }
}
