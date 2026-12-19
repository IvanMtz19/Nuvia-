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
  createTransfer,
  deleteRecurringRule,
  deleteSavingsGoal,
  deleteTransaction,
  deleteTransfer,
  updateTransaction,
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

function findAccount(
  workspace: FinanceWorkspaceData,
  accountName?: string
) {
  const active = workspace.accounts.filter((a) => !a.isArchived);
  if (active.length === 0) return null;
  if (!accountName) return active[0];
  const q = accountName
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();

  return (
    active.find((a) =>
      a.name
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .includes(q)
    ) ??
    active.find((a) => {
      if (q.includes("efectivo") || q.includes("cash")) return a.type === "cash";
      if (q.includes("ahorro") || q.includes("savings")) return a.type === "savings";
      if (q.includes("banco") || q.includes("debito")) return a.type === "bank";
      return false;
    }) ??
    null
  );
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
    name: "create_transfer",
    description:
      "Transfiere dinero entre dos cuentas propias del usuario (ej. de Efectivo a Ahorro). NO crea un gasto ni ingreso y NO altera el patrimonio total.",
    parameters: {
      type: "object",
      properties: {
        fromAccountName: {
          type: "string",
          description: "Nombre o tipo de la cuenta origen (ej. Efectivo).",
        },
        toAccountName: {
          type: "string",
          description: "Nombre o tipo de la cuenta destino (ej. Ahorro).",
        },
        amount: {
          type: "number",
          description: "Importe positivo a transferir.",
        },
        description: {
          type: "string",
          description: "Concepto opcional (ej. Traspaso a ahorro).",
        },
        transferredOn: {
          type: "string",
          description: "Fecha YYYY-MM-DD (opcional, por defecto hoy).",
        },
      },
      required: ["fromAccountName", "toAccountName", "amount"],
    },
  },
  {
    name: "delete_transfer",
    description: "Elimina una transferencia por su ID para deshacerla.",
    parameters: {
      type: "object",
      properties: {
        transferId: { type: "string" },
      },
      required: ["transferId"],
    },
  },
  {
    name: "create_transaction",
    description:
      "Registra un ingreso o gasto único real (NO usar para mover dinero entre cuentas propias; para eso usa create_transfer).",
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
    name: "update_transaction",
    description: "Edita un movimiento existente por su ID.",
    parameters: {
      type: "object",
      properties: {
        transactionId: { type: "string" },
        type: { type: "string", enum: ["income", "expense"] },
        description: { type: "string" },
        amount: { type: "number" },
        occurredOn: { type: "string" },
        accountName: { type: "string" },
        categoryName: { type: "string" },
      },
      required: ["transactionId"],
    },
  },
  {
    name: "delete_transaction",
    description:
      "Elimina un movimiento del historial (por ID exacto, o por descripción/monto si es reciente) para corregir o deshacer errores.",
    parameters: {
      type: "object",
      properties: {
        transactionId: {
          type: "string",
          description: "ID exacto del movimiento en recentTransactions.",
        },
        descriptionMatch: {
          type: "string",
          description: "Texto de descripción si no tienes el ID.",
        },
        amountMatch: {
          type: "number",
          description: "Importe del movimiento si no tienes el ID.",
        },
      },
    },
  },
  {
    name: "create_recurring_rule",
    description:
      "Crea una regla de ingreso o gasto periódico programado (ej. sueldo quincenal, gym el día 21, pago de moto cada quincena).",
    parameters: {
      type: "object",
      properties: {
        type: { type: "string", enum: ["income", "expense"] },
        description: { type: "string" },
        amount: { type: "number" },
        frequency: { type: "string", enum: ["weekly", "biweekly", "monthly"] },
        dayOfMonth: { type: "integer" },
        nextDueDate: { type: "string" },
        accountName: { type: "string" },
        categoryName: { type: "string" },
      },
      required: ["type", "description", "amount", "frequency"],
    },
  },
  {
    name: "delete_recurring_rule",
    description: "Elimina una regla periódica programada por su ID.",
    parameters: {
      type: "object",
      properties: {
        ruleId: { type: "string" },
      },
      required: ["ruleId"],
    },
  },
  {
    name: "create_savings_goal",
    description:
      "Crea una meta de ahorro (SOLO cuando el usuario quiera ahorrar para un objetivo, NUNCA para presupuestos de gasto).",
    parameters: {
      type: "object",
      properties: {
        name: { type: "string" },
        targetAmount: { type: "number" },
        currentAmount: { type: "number" },
        horizon: { type: "string", enum: ["short", "medium", "long"] },
        deadline: { type: "string" },
        description: { type: "string" },
      },
      required: ["name", "targetAmount"],
    },
  },
  {
    name: "delete_savings_goal",
    description: "Elimina una meta de ahorro por su ID.",
    parameters: {
      type: "object",
      properties: {
        goalId: { type: "string" },
      },
      required: ["goalId"],
    },
  },
  {
    name: "create_budget",
    description:
      "Crea o actualiza un presupuesto mensual para una categoría de gasto (ej. Compras, Alimentación).",
    parameters: {
      type: "object",
      properties: {
        categoryName: { type: "string" },
        limitAmount: { type: "number" },
        month: { type: "string" },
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
    if (name === "create_transfer") {
      const fromAcc = findAccount(
        workspace,
        String(args.fromAccountName ?? "")
      );
      const toAcc = findAccount(workspace, String(args.toAccountName ?? ""));
      const amount = Number(args.amount ?? 0);

      if (!fromAcc || !toAcc) {
        const availableNames = workspace.accounts
          .filter((a) => !a.isArchived)
          .map((a) => a.name)
          .join(", ");
        return {
          tool: name,
          ok: false,
          label: "Cuenta no encontrada",
          data: {
            error: `No pude identificar ambas cuentas. Tus cuentas activas son: ${availableNames || "ninguna"}.`,
          },
        };
      }

      if (fromAcc.id === toAcc.id) {
        return {
          tool: name,
          ok: false,
          label: "Cuentas iguales",
          data: {
            error: "La cuenta origen y destino deben ser distintas.",
          },
        };
      }

      const created = await createTransfer(supabase, workspace.userId, {
        fromAccountId: fromAcc.id,
        toAccountId: toAcc.id,
        amount,
        description: args.description
          ? String(args.description)
          : `Transferencia de ${fromAcc.name} a ${toAcc.name}`,
        transferredOn: args.transferredOn
          ? String(args.transferredOn)
          : getTodayIso(),
      });

      return {
        tool: name,
        ok: true,
        label: `Transferencia realizada: ${formatCurrency(created.amount, currency, locale)} de ${fromAcc.name} → ${toAcc.name}`,
        data: { transfer: created },
      };
    }

    if (name === "delete_transfer") {
      const transferId = String(args.transferId ?? "");
      await deleteTransfer(supabase, workspace.userId, transferId);
      return {
        tool: name,
        ok: true,
        label: "Transferencia eliminada",
        data: { deletedTransferId: transferId },
      };
    }

    if (name === "create_transaction") {
      const type = (args.type as TransactionType) ?? "expense";
      const description = String(args.description ?? "").trim();
      const amount = Number(args.amount ?? 0);
      const occurredOn = args.occurredOn
        ? String(args.occurredOn)
        : getTodayIso();

      const account = findAccount(
        workspace,
        args.accountName ? String(args.accountName) : undefined
      );
      if (!account) {
        return {
          tool: name,
          ok: false,
          label: "Cuenta no encontrada",
          data: {
            error:
              "Necesitas al menos una cuenta activa (o especifica un nombre de cuenta válido).",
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
        accountId: account.id,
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

    if (name === "update_transaction") {
      const txId = String(args.transactionId ?? "");
      const existing = workspace.transactions.find((t) => t.id === txId);
      if (!existing) {
        return {
          tool: name,
          ok: false,
          label: "Movimiento no encontrado",
          data: { error: "No se encontró el movimiento con ese ID." },
        };
      }

      const nextType = (args.type as TransactionType | undefined) ?? existing.type;
      const nextDesc = args.description
        ? String(args.description)
        : existing.description;
      const nextAmount =
        args.amount !== undefined ? Number(args.amount) : existing.amount;
      const nextDate = args.occurredOn
        ? String(args.occurredOn)
        : existing.occurredOn;
      const account = args.accountName
        ? findAccount(workspace, String(args.accountName))
        : null;
      const nextCategoryId = args.categoryName
        ? findCategoryId(
            workspace,
            nextType,
            nextDesc,
            String(args.categoryName)
          )
        : existing.categoryId;

      const updated = await updateTransaction(
        supabase,
        workspace.userId,
        existing.id,
        {
          accountId: account?.id ?? existing.accountId,
          categoryId: nextCategoryId,
          type: nextType,
          amount: nextAmount,
          description: nextDesc,
          occurredOn: nextDate,
        }
      );

      return {
        tool: name,
        ok: true,
        label: `Movimiento actualizado: ${updated.description} (${formatCurrency(updated.amount, currency, locale)})`,
        data: { transaction: updated },
      };
    }

    if (name === "delete_transaction") {
      let target = args.transactionId
        ? workspace.transactions.find((t) => t.id === String(args.transactionId))
        : undefined;

      if (!target) {
        const descMatch = args.descriptionMatch
          ? String(args.descriptionMatch).toLowerCase()
          : null;
        const amtMatch =
          args.amountMatch !== undefined ? Number(args.amountMatch) : null;

        target = workspace.transactions.find((t) => {
          const okDesc = descMatch
            ? t.description.toLowerCase().includes(descMatch)
            : true;
          const okAmt = amtMatch !== null ? t.amount === amtMatch : true;
          return okDesc && okAmt;
        });
      }

      if (!target) {
        return {
          tool: name,
          ok: false,
          label: "Movimiento no encontrado",
          data: {
            error: "No encontré ese movimiento para eliminarlo.",
          },
        };
      }

      await deleteTransaction(supabase, workspace.userId, target.id);
      return {
        tool: name,
        ok: true,
        label: `Movimiento eliminado: ${target.description} (${formatCurrency(target.amount, currency, locale)})`,
        data: { deletedTransaction: target },
      };
    }

    if (name === "create_recurring_rule") {
      const type = (args.type as TransactionType) ?? "expense";
      const description = String(args.description ?? "").trim();
      const amount = Number(args.amount ?? 0);
      const frequency = (args.frequency as RecurringFrequency) ?? "monthly";
      const dayOfMonth =
        args.dayOfMonth !== undefined && args.dayOfMonth !== null
          ? Math.min(31, Math.max(1, Number(args.dayOfMonth)))
          : null;

      const account = findAccount(
        workspace,
        args.accountName ? String(args.accountName) : undefined
      );
      if (!account) {
        return {
          tool: name,
          ok: false,
          label: "Sin cuenta activa",
          data: {
            error:
              "Necesitas crear al menos una cuenta activa en Cuentas antes de programar movimientos periódicos.",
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
        accountId: account.id,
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

    if (name === "delete_recurring_rule") {
      const ruleId = String(args.ruleId ?? "");
      await deleteRecurringRule(supabase, workspace.userId, ruleId);
      return {
        tool: name,
        ok: true,
        label: "Regla periódica eliminada",
        data: { deletedRuleId: ruleId },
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

    if (name === "delete_savings_goal") {
      const goalId = String(args.goalId ?? "");
      await deleteSavingsGoal(supabase, workspace.userId, goalId);
      return {
        tool: name,
        ok: true,
        label: "Meta de ahorro eliminada",
        data: { deletedGoalId: goalId },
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
            error: `No encontré una categoría de gasto similar a "${args.categoryName}". Categorías disponibles: ${expenseCats.map((c) => c.name).join(", ")}.`,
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
