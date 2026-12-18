"use client";

import { useMemo, useState, type FormEvent } from "react";
import {
  Calendar,
  CheckCircle2,
  Clock,
  Pencil,
  Plus,
  Target,
  Trash2,
} from "lucide-react";
import type { GoalHorizon, SavingsGoal } from "@/lib/domain/types";
import { calculateDashboardSummary } from "@/lib/domain/finance";
import { analyzeSavingsGoal, getHorizonLabel } from "@/lib/domain/goals";
import { createSupabaseBrowserClient } from "@/lib/data/supabase/client";
import {
  createSavingsGoal,
  deleteSavingsGoal,
  updateSavingsGoal,
} from "@/lib/data/finance-service";
import { useFinanceWorkspace } from "@/lib/data/useFinanceWorkspace";
import { formatCurrency, formatShortDate } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { ConfirmDialog, ModalDialog } from "@/components/ui/ModalDialog";

export function GoalsView() {
  const { data, loading, error, reload } = useFinanceWorkspace();

  const goals = useMemo(() => data?.savingsGoals ?? [], [data?.savingsGoals]);
  const currency = data?.profile?.currency ?? "MXN";
  const locale = data?.profile?.locale ?? "es-MX";

  const [horizonFilter, setHorizonFilter] = useState<"all" | GoalHorizon>(
    "all"
  );
  const [modalOpen, setModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SavingsGoal | null>(null);

  const [name, setName] = useState("");
  const [targetAmount, setTargetAmount] = useState("");
  const [currentAmount, setCurrentAmount] = useState("0");
  const [deadline, setDeadline] = useState("");
  const [horizon, setHorizon] = useState<GoalHorizon>("medium");
  const [description, setDescription] = useState("");

  const [formError, setFormError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const referenceDate = useMemo(() => new Date(), []);

  const monthlyNetSavings = useMemo(() => {
    if (!data) return 0;
    const summary = calculateDashboardSummary(
      data.accounts,
      data.transactions,
      data.savingsGoals,
      referenceDate,
      data.transfers
    );
    return summary.monthlyBalance;
  }, [data, referenceDate]);

  const filteredGoals = useMemo(() => {
    if (horizonFilter === "all") return goals;
    return goals.filter((g) => g.horizon === horizonFilter);
  }, [goals, horizonFilter]);

  function openCreateModal() {
    setEditingGoal(null);
    setName("");
    setTargetAmount("");
    setCurrentAmount("0");
    setDeadline("");
    setHorizon("medium");
    setDescription("");
    setFormError(null);
    setModalOpen(true);
  }

  function openEditModal(goal: SavingsGoal) {
    setEditingGoal(goal);
    setName(goal.name);
    setTargetAmount(String(goal.targetAmount));
    setCurrentAmount(String(goal.currentAmount));
    setDeadline(goal.deadline ?? "");
    setHorizon(goal.horizon ?? "medium");
    setDescription(goal.description ?? "");
    setFormError(null);
    setModalOpen(true);
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);
    setStatusMessage(null);

    const parsedTarget = Number(targetAmount);
    const parsedCurrent = Number(currentAmount || 0);

    if (!name.trim()) {
      setFormError("Ingresa un nombre para la meta.");
      return;
    }
    if (!Number.isFinite(parsedTarget) || parsedTarget <= 0) {
      setFormError("La cantidad objetivo debe ser mayor a cero.");
      return;
    }
    if (!Number.isFinite(parsedCurrent) || parsedCurrent < 0) {
      setFormError("La cantidad acumulada no puede ser negativa.");
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase || !data) return;

    setSubmitting(true);
    try {
      if (editingGoal) {
        await updateSavingsGoal(supabase, data.userId, editingGoal.id, {
          name,
          description,
          targetAmount: parsedTarget,
          currentAmount: parsedCurrent,
          deadline: deadline || null,
          horizon,
        });
        setStatusMessage("Meta actualizada correctamente.");
      } else {
        await createSavingsGoal(supabase, data.userId, {
          name,
          description,
          targetAmount: parsedTarget,
          currentAmount: parsedCurrent,
          deadline: deadline || null,
          horizon,
        });
        setStatusMessage("Meta de ahorro creada correctamente.");
      }
      setModalOpen(false);
      await reload();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "No se pudo guardar la meta."
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget || !data) return;
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    setSubmitting(true);
    try {
      await deleteSavingsGoal(supabase, data.userId, deleteTarget.id);
      setStatusMessage("Meta eliminada.");
      setDeleteTarget(null);
      await reload();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "No se pudo eliminar la meta."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Metas de ahorro"
        subtitle="Objetivos a corto, mediano y largo plazo con cálculo de ahorro periódico y estimación de cumplimiento"
        action={
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-primary/90"
          >
            <Plus className="size-4" aria-hidden="true" />
            <span>Nueva meta</span>
          </button>
        }
      />

      {statusMessage ? (
        <div
          role="status"
          className="mb-6 rounded-xl border border-secondary/40 bg-soft px-4 py-3 text-sm text-primary"
        >
          {statusMessage}
        </div>
      ) : null}

      {error ? (
        <div
          role="alert"
          className="mb-6 rounded-xl border border-expense/30 bg-expense/10 px-4 py-3 text-sm text-expense"
        >
          {error}
        </div>
      ) : null}

      {goals.length > 0 ? (
        <div className="mb-6 flex flex-wrap items-center gap-2">
          {(
            [
              { id: "all", label: "Todas" },
              { id: "short", label: "Corto plazo" },
              { id: "medium", label: "Mediano plazo" },
              { id: "long", label: "Largo plazo" },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setHorizonFilter(item.id)}
              className={cn(
                "min-h-9 rounded-xl px-3.5 py-1.5 text-sm font-medium transition-colors",
                horizonFilter === item.id
                  ? "bg-soft text-primary"
                  : "text-muted hover:bg-surface hover:text-ink"
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
      ) : null}

      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {Array.from({ length: 2 }).map((_, i) => (
            <div
              key={i}
              className="h-44 animate-pulse rounded-2xl border border-border bg-surface"
            />
          ))}
        </div>
      ) : filteredGoals.length === 0 ? (
        <Card>
          <EmptyState
            icon={Target}
            title={
              goals.length === 0
                ? "Todavía no tienes metas de ahorro"
                : "No hay metas en este horizonte"
            }
            description="Crea objetivos con cantidad meta, plazo y fecha límite opcional para calcular cuánto ahorrar periódicamente."
          />
          {goals.length === 0 ? (
            <div className="mt-4 flex justify-center">
              <button
                type="button"
                onClick={openCreateModal}
                className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary/90"
              >
                <Plus className="size-4" aria-hidden="true" />
                <span>Crear primera meta</span>
              </button>
            </div>
          ) : null}
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredGoals.map((goal) => {
            const plan = analyzeSavingsGoal(
              goal,
              monthlyNetSavings,
              referenceDate
            );

            return (
              <Card key={goal.id} className="flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-semibold text-ink">
                          {goal.name}
                        </h2>
                        <span className="rounded-full bg-background px-2.5 py-0.5 text-xs font-medium text-muted">
                          {getHorizonLabel(goal.horizon)}
                        </span>
                        {goal.isCompleted ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-soft px-2 py-0.5 text-xs font-medium text-primary">
                            <CheckCircle2
                              className="size-3"
                              aria-hidden="true"
                            />
                            Completada
                          </span>
                        ) : null}
                      </div>
                      {goal.description ? (
                        <p className="mt-1 text-sm text-muted">
                          {goal.description}
                        </p>
                      ) : null}
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditModal(goal)}
                        aria-label={`Editar meta ${goal.name}`}
                        className="flex size-8 items-center justify-center rounded-lg text-muted hover:bg-background hover:text-ink"
                      >
                        <Pencil className="size-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(goal)}
                        aria-label={`Eliminar meta ${goal.name}`}
                        className="flex size-8 items-center justify-center rounded-lg text-muted hover:bg-expense/10 hover:text-expense"
                      >
                        <Trash2 className="size-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-5 flex items-baseline justify-between gap-2">
                    <p className="text-xl font-semibold tabular-nums text-ink">
                      {formatCurrency(goal.currentAmount, currency, locale)}{" "}
                      <span className="text-sm font-normal text-muted">
                        de {formatCurrency(goal.targetAmount, currency, locale)}
                      </span>
                    </p>
                    <span className="text-sm font-semibold tabular-nums text-primary">
                      {plan.percentage}%
                    </span>
                  </div>

                  <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-background">
                    <div
                      className={cn(
                        "h-full rounded-full transition-[width] duration-300",
                        goal.isCompleted ? "bg-secondary" : "bg-primary"
                      )}
                      style={{ width: `${plan.percentage}%` }}
                    />
                  </div>

                  {!goal.isCompleted ? (
                    <div className="mt-4 space-y-1 rounded-xl bg-background/70 p-3 text-xs text-muted">
                      {plan.requiredMonthlySaving !== null &&
                      plan.requiredWeeklySaving !== null ? (
                        <p className="tabular-nums">
                          Ahorro sugerido:{" "}
                          <strong className="text-ink">
                            {formatCurrency(
                              plan.requiredMonthlySaving,
                              currency,
                              locale
                            )}
                            /mes
                          </strong>{" "}
                          (
                          {formatCurrency(
                            plan.requiredWeeklySaving,
                            currency,
                            locale
                          )}
                          /sem)
                        </p>
                      ) : null}
                      {plan.estimatedMonthsAtCurrentPace !== null ? (
                        <p className="flex items-center gap-1.5">
                          <Clock className="size-3.5" aria-hidden="true" />
                          <span>
                            Estimación a tu ritmo actual:{" "}
                            <strong className="text-ink">
                              ~{plan.estimatedMonthsAtCurrentPace} meses
                            </strong>
                          </span>
                        </p>
                      ) : (
                        <p>
                          Registra ingresos y saldo neto positivo para estimar
                          tu fecha de cumplimiento.
                        </p>
                      )}
                    </div>
                  ) : null}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-border/70 pt-3 text-xs text-muted">
                  <span className="tabular-nums">
                    {goal.isCompleted
                      ? "Objetivo alcanzado"
                      : `Faltan ${formatCurrency(plan.remainingAmount, currency, locale)}`}
                  </span>
                  {goal.deadline ? (
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="size-3.5" aria-hidden="true" />
                      {formatShortDate(goal.deadline, locale)}
                    </span>
                  ) : (
                    <span>Sin fecha límite</span>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <ModalDialog
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingGoal ? "Editar meta de ahorro" : "Nueva meta de ahorro"}
        description="El seguimiento de metas es informativo y no duplica el saldo total de tus cuentas."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError ? (
            <div
              role="alert"
              className="rounded-xl border border-expense/30 bg-expense/10 px-3.5 py-2.5 text-sm text-expense"
            >
              {formError}
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="goal-name"
                className="mb-1.5 block text-sm font-medium text-ink"
              >
                Nombre de la meta
              </label>
              <input
                id="goal-name"
                type="text"
                required
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej. Fondo de emergencia..."
                className="min-h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm text-ink"
              />
            </div>

            <div>
              <label
                htmlFor="goal-horizon"
                className="mb-1.5 block text-sm font-medium text-ink"
              >
                Horizonte
              </label>
              <select
                id="goal-horizon"
                value={horizon}
                onChange={(e) => setHorizon(e.target.value as GoalHorizon)}
                className="min-h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-ink"
              >
                <option value="short">Corto plazo (≤ 6 meses)</option>
                <option value="medium">Mediano plazo (6 - 24 meses)</option>
                <option value="long">Largo plazo (&gt; 2 años)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="goal-target"
                className="mb-1.5 block text-sm font-medium text-ink"
              >
                Cantidad objetivo
              </label>
              <input
                id="goal-target"
                type="number"
                step="0.01"
                min="0.01"
                inputMode="decimal"
                required
                value={targetAmount}
                onChange={(e) => setTargetAmount(e.target.value)}
                placeholder="0.00"
                className="min-h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm tabular-nums text-ink"
              />
            </div>

            <div>
              <label
                htmlFor="goal-current"
                className="mb-1.5 block text-sm font-medium text-ink"
              >
                Cantidad acumulada
              </label>
              <input
                id="goal-current"
                type="number"
                step="0.01"
                min="0"
                inputMode="decimal"
                required
                value={currentAmount}
                onChange={(e) => setCurrentAmount(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm tabular-nums text-ink"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="goal-deadline"
              className="mb-1.5 block text-sm font-medium text-ink"
            >
              Fecha límite (opcional)
            </label>
            <input
              id="goal-deadline"
              type="date"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm text-ink"
            />
          </div>

          <div>
            <label
              htmlFor="goal-desc"
              className="mb-1.5 block text-sm font-medium text-ink"
            >
              Descripción (opcional)
            </label>
            <textarea
              id="goal-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Para qué estás ahorrando..."
              className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-ink"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="min-h-10 rounded-xl border border-border bg-surface px-4 py-2 text-sm font-medium text-ink hover:bg-background"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="min-h-10 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary/90 disabled:opacity-60"
            >
              {submitting
                ? "Guardando..."
                : editingGoal
                  ? "Guardar cambios"
                  : "Crear meta"}
            </button>
          </div>
        </form>
      </ModalDialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        loading={submitting}
        title="Eliminar meta de ahorro"
        message={`¿Seguro que deseas eliminar la meta "${deleteTarget?.name}"?`}
        confirmLabel="Eliminar"
      />
    </>
  );
}
