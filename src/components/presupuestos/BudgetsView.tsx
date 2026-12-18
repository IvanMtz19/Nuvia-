"use client";

import { useMemo, useState, type FormEvent } from "react";
import { AlertTriangle, CheckCircle2, Pencil, PiggyBank, Plus, Trash2 } from "lucide-react";
import type { BudgetStatus } from "@/lib/domain/types";
import { calculateBudgetStatus } from "@/lib/domain/finance";
import { createSupabaseBrowserClient } from "@/lib/data/supabase/client";
import { deleteBudget, upsertBudget } from "@/lib/data/finance-service";
import { useFinanceWorkspace } from "@/lib/data/useFinanceWorkspace";
import { formatCurrency } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { ConfirmDialog, ModalDialog } from "@/components/ui/ModalDialog";

function getCurrentMonthValue(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

export function BudgetsView() {
  const { data, loading, error, reload } = useFinanceWorkspace();

  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthValue);
  const [modalOpen, setModalOpen] = useState(false);
  const [categoryId, setCategoryId] = useState("");
  const [limitAmount, setLimitAmount] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<BudgetStatus | null>(null);

  const [formError, setFormError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const categories = useMemo(() => data?.categories ?? [], [data?.categories]);
  const currency = data?.profile?.currency ?? "MXN";
  const locale = data?.profile?.locale ?? "es-MX";
  const expenseCategories = useMemo(
    () => categories.filter((c) => c.type === "expense"),
    [categories]
  );
  const transactions = useMemo(
    () => data?.transactions ?? [],
    [data?.transactions]
  );
  const budgets = useMemo(() => data?.budgets ?? [], [data?.budgets]);

  const monthDateKey = `${selectedMonth}-01`;

  const monthBudgets = useMemo(() => {
    const categoryMap = new Map(categories.map((c) => [c.id, c]));
    return budgets
      .filter((b) => b.month.startsWith(selectedMonth))
      .map((b) =>
        calculateBudgetStatus(b, transactions, categoryMap.get(b.categoryId) ?? null)
      )
      .sort((a, b) => b.percentage - a.percentage);
  }, [budgets, categories, selectedMonth, transactions]);

  function openCreateModal() {
    setCategoryId(expenseCategories[0]?.id ?? "");
    setLimitAmount("");
    setFormError(null);
    setModalOpen(true);
  }

  function openEditModal(status: BudgetStatus) {
    setCategoryId(status.budget.categoryId);
    setLimitAmount(String(status.budget.limitAmount));
    setFormError(null);
    setModalOpen(true);
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);
    setStatusMessage(null);

    const parsedLimit = Number(limitAmount);
    if (!categoryId) {
      setFormError("Selecciona una categoría de gasto.");
      return;
    }
    if (!Number.isFinite(parsedLimit) || parsedLimit <= 0) {
      setFormError("El límite debe ser mayor a cero.");
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase || !data) return;

    setSubmitting(true);
    try {
      await upsertBudget(supabase, data.userId, {
        categoryId,
        month: monthDateKey,
        limitAmount: parsedLimit,
      });
      setStatusMessage("Presupuesto guardado correctamente.");
      setModalOpen(false);
      await reload();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "No se pudo guardar el presupuesto."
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
      await deleteBudget(supabase, data.userId, deleteTarget.budget.id);
      setStatusMessage("Presupuesto eliminado.");
      setDeleteTarget(null);
      await reload();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "No se pudo eliminar el presupuesto."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Presupuestos"
        subtitle="Define límites mensuales por categoría y controla tu consumo"
        action={
          <div className="flex flex-wrap items-center gap-3">
            <div>
              <label htmlFor="budget-month" className="sr-only">
                Mes del presupuesto
              </label>
              <input
                id="budget-month"
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="min-h-10 rounded-xl border border-border bg-surface px-3 text-sm text-ink"
              />
            </div>
            <button
              type="button"
              disabled={expenseCategories.length === 0}
              onClick={openCreateModal}
              className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-primary/90 disabled:opacity-50"
            >
              <Plus className="size-4" aria-hidden="true" />
              <span>Nuevo presupuesto</span>
            </button>
          </div>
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

      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {Array.from({ length: 2 }).map((_, i) => (
            <div
              key={i}
              className="h-44 animate-pulse rounded-2xl border border-border bg-surface"
            />
          ))}
        </div>
      ) : monthBudgets.length === 0 ? (
        <Card>
          <EmptyState
            icon={PiggyBank}
            title="Sin presupuestos para este mes"
            description="Asigna un límite mensual a tus categorías de gasto para ver automáticamente cuánto llevas consumido y cuánto te queda."
          />
          <div className="mt-4 flex justify-center">
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary/90"
            >
              <Plus className="size-4" aria-hidden="true" />
              <span>Crear presupuesto</span>
            </button>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {monthBudgets.map((item) => {
            const clampedPct = Math.min(100, item.percentage);
            return (
              <Card key={item.budget.id}>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="size-3 rounded-full"
                      style={{
                        backgroundColor: item.category?.color ?? "#72A88A",
                      }}
                    />
                    <h2 className="text-base font-semibold text-ink">
                      {item.category?.name ?? "Categoría"}
                    </h2>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditModal(item)}
                      aria-label={`Editar presupuesto de ${item.category?.name ?? "categoría"}`}
                      className="flex size-8 items-center justify-center rounded-lg text-muted hover:bg-background hover:text-ink"
                    >
                      <Pencil className="size-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(item)}
                      aria-label={`Eliminar presupuesto de ${item.category?.name ?? "categoría"}`}
                      className="flex size-8 items-center justify-center rounded-lg text-muted hover:bg-expense/10 hover:text-expense"
                    >
                      <Trash2 className="size-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <div className="mt-4 flex items-baseline justify-between gap-2">
                  <p className="text-xl font-semibold tabular-nums text-ink">
                    {formatCurrency(item.spent, currency, locale)}{" "}
                    <span className="text-sm font-normal text-muted">
                      de {formatCurrency(item.budget.limitAmount, currency, locale)}
                    </span>
                  </p>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums",
                      item.isExceeded
                        ? "bg-expense/15 text-expense"
                        : item.isNearLimit
                          ? "bg-amber-500/15 text-amber-700"
                          : "bg-soft text-primary"
                    )}
                  >
                    {item.isExceeded || item.isNearLimit ? (
                      <AlertTriangle className="size-3" aria-hidden="true" />
                    ) : (
                      <CheckCircle2 className="size-3" aria-hidden="true" />
                    )}
                    {item.percentage}%
                  </span>
                </div>

                <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-background">
                  <div
                    className={cn(
                      "h-full rounded-full transition-[width] duration-300",
                      item.isExceeded
                        ? "bg-expense"
                        : item.isNearLimit
                          ? "bg-amber-500"
                          : "bg-primary"
                    )}
                    style={{ width: `${clampedPct}%` }}
                  />
                </div>

                <div className="mt-3 flex items-center justify-between text-xs">
                  <span
                    className={cn(
                      "font-medium tabular-nums",
                      item.remaining < 0 ? "text-expense" : "text-muted"
                    )}
                  >
                    {item.remaining < 0
                      ? `Excedido por ${formatCurrency(Math.abs(item.remaining), currency, locale)}`
                      : `Disponible: ${formatCurrency(item.remaining, currency, locale)}`}
                  </span>
                  {item.isNearLimit && !item.isExceeded ? (
                    <span className="font-medium text-amber-700">
                      Próximo al límite
                    </span>
                  ) : null}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <ModalDialog
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Presupuesto mensual"
        description={`Límite de gasto para el mes ${selectedMonth}`}
        maxWidthClass="max-w-md"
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

          <div>
            <label
              htmlFor="budget-cat"
              className="mb-1.5 block text-sm font-medium text-ink"
            >
              Categoría de gasto
            </label>
            <select
              id="budget-cat"
              required
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-ink"
            >
              {expenseCategories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="budget-limit"
              className="mb-1.5 block text-sm font-medium text-ink"
            >
              Límite mensual
            </label>
            <input
              id="budget-limit"
              type="number"
              step="0.01"
              min="0.01"
              inputMode="decimal"
              required
              autoFocus
              value={limitAmount}
              onChange={(e) => setLimitAmount(e.target.value)}
              placeholder="0.00"
              className="min-h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm tabular-nums text-ink"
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
              {submitting ? "Guardando..." : "Guardar presupuesto"}
            </button>
          </div>
        </form>
      </ModalDialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        loading={submitting}
        title="Eliminar presupuesto"
        message={`¿Deseas eliminar el presupuesto de "${deleteTarget?.category?.name ?? "esta categoría"}" para ${selectedMonth}?`}
        confirmLabel="Eliminar"
      />
    </>
  );
}
