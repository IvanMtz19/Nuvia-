"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import {
  CalendarClock,
  Pause,
  Pencil,
  Play,
  Plus,
  Repeat,
  Trash2,
} from "lucide-react";
import type {
  Account,
  Category,
  RecurringFrequency,
  RecurringRule,
  TransactionType,
} from "@/lib/domain/types";
import { getFrequencyLabel } from "@/lib/domain/recurring";
import { createSupabaseBrowserClient } from "@/lib/data/supabase/client";
import {
  applyRecurringRuleNow,
  createRecurringRule,
  deleteRecurringRule,
  toggleRecurringRuleActive,
  updateRecurringRule,
} from "@/lib/data/finance-service";
import { formatCurrency, formatShortDate } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { ConfirmDialog, ModalDialog } from "@/components/ui/ModalDialog";

interface RecurringRulesSectionProps {
  userId: string;
  rules: RecurringRule[];
  accounts: Account[];
  categories: Category[];
  currency: string;
  locale: string;
  pendingMigration0004: boolean;
  openCreateSignal?: number;
  onChanged: () => Promise<void>;
  onStatus: (msg: string) => void;
}

function getTodayIso(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
    now.getDate()
  ).padStart(2, "0")}`;
}

export function RecurringRulesSection({
  userId,
  rules,
  accounts,
  categories,
  currency,
  locale,
  pendingMigration0004,
  openCreateSignal = 0,
  onChanged,
  onStatus,
}: RecurringRulesSectionProps) {
  const activeAccounts = useMemo(
    () => accounts.filter((a) => !a.isArchived),
    [accounts]
  );
  const accountMap = useMemo(
    () => new Map(accounts.map((a) => [a.id, a])),
    [accounts]
  );
  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories]
  );

  const [modalOpen, setModalOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<RecurringRule | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<RecurringRule | null>(null);

  const [type, setType] = useState<TransactionType>("expense");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [frequency, setFrequency] = useState<RecurringFrequency>("biweekly");
  const [dayOfMonth, setDayOfMonth] = useState("21");
  const [nextDueDate, setNextDueDate] = useState(getTodayIso);
  const [accountId, setAccountId] = useState("");
  const [categoryId, setCategoryId] = useState("");

  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const modalCategories = useMemo(
    () => categories.filter((c) => c.type === type),
    [categories, type]
  );

  const lastSignalRef = useRef(0);
  useEffect(() => {
    if (
      openCreateSignal > 0 &&
      openCreateSignal !== lastSignalRef.current &&
      !pendingMigration0004 &&
      activeAccounts.length > 0
    ) {
      lastSignalRef.current = openCreateSignal;
      const frame = requestAnimationFrame(() => {
        setEditingRule(null);
        setType("expense");
        setDescription("");
        setAmount("");
        setFrequency("biweekly");
        setDayOfMonth("21");
        setNextDueDate(getTodayIso());
        setAccountId(activeAccounts[0]?.id ?? "");
        const firstCat = categories.find((c) => c.type === "expense");
        setCategoryId(firstCat?.id ?? "");
        setFormError(null);
        setModalOpen(true);
      });
      return () => cancelAnimationFrame(frame);
    }
  }, [openCreateSignal, pendingMigration0004, activeAccounts, categories]);

  function openCreateModal() {
    setEditingRule(null);
    setType("expense");
    setDescription("");
    setAmount("");
    setFrequency("biweekly");
    setDayOfMonth("21");
    setNextDueDate(getTodayIso());
    setAccountId(activeAccounts[0]?.id ?? "");
    const firstCat = categories.find((c) => c.type === "expense");
    setCategoryId(firstCat?.id ?? "");
    setFormError(null);
    setModalOpen(true);
  }

  function openEditModal(rule: RecurringRule) {
    setEditingRule(rule);
    setType(rule.type);
    setDescription(rule.description);
    setAmount(String(rule.amount));
    setFrequency(rule.frequency);
    setDayOfMonth(rule.dayOfMonth ? String(rule.dayOfMonth) : "21");
    setNextDueDate(rule.nextDueDate);
    setAccountId(rule.accountId);
    setCategoryId(rule.categoryId ?? "");
    setFormError(null);
    setModalOpen(true);
  }

  function handleTypeChange(nextType: TransactionType) {
    setType(nextType);
    const match = categories.find((c) => c.type === nextType);
    setCategoryId(match?.id ?? "");
  }

  async function handleSave(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);

    const parsedAmount = Number(amount);
    if (!description.trim()) {
      setFormError("Ingresa una descripción (ej. Sueldo, Gym, Moto).");
      return;
    }
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setFormError("El importe debe ser mayor a cero.");
      return;
    }
    if (!accountId) {
      setFormError("Selecciona una cuenta.");
      return;
    }

    const parsedDay =
      frequency === "monthly"
        ? Math.min(31, Math.max(1, Number(dayOfMonth || 1)))
        : null;

    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    setBusy(true);
    try {
      if (editingRule) {
        await updateRecurringRule(supabase, userId, editingRule.id, {
          accountId,
          categoryId: categoryId || null,
          type,
          amount: parsedAmount,
          description,
          frequency,
          dayOfMonth: parsedDay,
          nextDueDate,
        });
        onStatus("Movimiento periódico actualizado.");
      } else {
        await createRecurringRule(supabase, userId, {
          accountId,
          categoryId: categoryId || null,
          type,
          amount: parsedAmount,
          description,
          frequency,
          dayOfMonth: parsedDay,
          nextDueDate,
        });
        onStatus("Movimiento periódico programado correctamente.");
      }
      setModalOpen(false);
      await onChanged();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "No se pudo guardar la regla."
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleApplyNow(rule: RecurringRule) {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    setBusy(true);
    try {
      await applyRecurringRuleNow(supabase, userId, rule, getTodayIso());
      onStatus(
        `"${rule.description}" registrado en tu cuenta y programado para su siguiente fecha.`
      );
      await onChanged();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "No se pudo aplicar el movimiento."
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleToggleActive(rule: RecurringRule) {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    setBusy(true);
    try {
      await toggleRecurringRuleActive(
        supabase,
        userId,
        rule.id,
        !rule.isActive
      );
      onStatus(
        rule.isActive
          ? `"${rule.description}" pausado.`
          : `"${rule.description}" reactivado.`
      );
      await onChanged();
    } finally {
      setBusy(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    setBusy(true);
    try {
      await deleteRecurringRule(supabase, userId, deleteTarget.id);
      onStatus(`Regla "${deleteTarget.description}" eliminada.`);
      setDeleteTarget(null);
      await onChanged();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      {pendingMigration0004 ? (
        <div
          role="status"
          className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-800"
        >
          Para guardar movimientos periódicos programados en Supabase, ejecuta{" "}
          <code>supabase/migrations/0004_recurring_rules.sql</code> en tu SQL
          Editor.
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">
          Programa ingresos o gastos fijos (ej. sueldo quincenal, gym el día 21,
          pago de moto) y aplícalos con un clic.
        </p>
        <button
          type="button"
          disabled={pendingMigration0004 || activeAccounts.length === 0}
          onClick={openCreateModal}
          className="hidden min-h-10 items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-primary/90 disabled:opacity-50 lg:inline-flex"
        >
          <Plus className="size-4" aria-hidden="true" />
          <span>Programar periódico</span>
        </button>
      </div>

      {rules.length === 0 ? (
        <Card>
          <EmptyState
            icon={CalendarClock}
            title="No tienes movimientos periódicos programados"
            description="Configura aquí tu sueldo quincenal, suscripciones, renta o pagos fijos para recibir recordatorios y registrarlos en segundos."
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {rules.map((rule) => {
            const isIncome = rule.type === "income";
            const account = accountMap.get(rule.accountId);
            const category = rule.categoryId
              ? categoryMap.get(rule.categoryId)
              : null;

            return (
              <Card
                key={rule.id}
                className={cn(
                  "flex flex-col justify-between transition-opacity",
                  !rule.isActive && "opacity-65"
                )}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span
                        className={cn(
                          "flex size-9 shrink-0 items-center justify-center rounded-xl",
                          isIncome
                            ? "bg-soft text-primary"
                            : "bg-expense/10 text-expense"
                        )}
                      >
                        <Repeat className="size-4" aria-hidden="true" />
                      </span>
                      <div>
                        <h3 className="text-base font-semibold text-ink">
                          {rule.description}
                        </h3>
                        <p className="text-xs text-muted">
                          {getFrequencyLabel(rule.frequency, rule.dayOfMonth)} ·{" "}
                          {account?.name ?? "Cuenta"} ·{" "}
                          {category?.name ?? "Sin categoría"}
                        </p>
                      </div>
                    </div>

                    <span
                      className={cn(
                        "text-base font-semibold tabular-nums",
                        isIncome ? "text-primary" : "text-expense"
                      )}
                    >
                      {isIncome ? "+" : "-"}
                      {formatCurrency(rule.amount, currency, locale)}
                    </span>
                  </div>

                  <p className="mt-4 text-xs text-muted">
                    Próxima fecha:{" "}
                    <strong className="text-ink">
                      {formatShortDate(rule.nextDueDate, locale)}
                    </strong>
                    {!rule.isActive ? " · Pausado" : ""}
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3">
                  <button
                    type="button"
                    disabled={busy || !rule.isActive}
                    onClick={() => void handleApplyNow(rule)}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-soft px-3 py-1.5 text-xs font-medium text-primary transition-colors hover:bg-soft/80 disabled:opacity-50"
                  >
                    <Plus className="size-3.5" aria-hidden="true" />
                    <span>Registrar ahora</span>
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleToggleActive(rule)}
                      aria-label={
                        rule.isActive
                          ? `Pausar ${rule.description}`
                          : `Reanudar ${rule.description}`
                      }
                      className="flex size-8 items-center justify-center rounded-lg text-muted hover:bg-background hover:text-ink"
                    >
                      {rule.isActive ? (
                        <Pause className="size-4" aria-hidden="true" />
                      ) : (
                        <Play className="size-4" aria-hidden="true" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(rule)}
                      aria-label={`Editar ${rule.description}`}
                      className="flex size-8 items-center justify-center rounded-lg text-muted hover:bg-background hover:text-ink"
                    >
                      <Pencil className="size-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(rule)}
                      aria-label={`Eliminar ${rule.description}`}
                      className="flex size-8 items-center justify-center rounded-lg text-muted hover:bg-expense/10 hover:text-expense"
                    >
                      <Trash2 className="size-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <ModalDialog
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={
          editingRule
            ? "Editar movimiento periódico"
            : "Programar movimiento periódico"
        }
        description="Define ingresos o gastos recurrentes con su frecuencia y próxima fecha."
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError ? (
            <div
              role="alert"
              className="rounded-xl border border-expense/30 bg-expense/10 px-3.5 py-2.5 text-sm text-expense"
            >
              {formError}
            </div>
          ) : null}

          <fieldset>
            <legend className="mb-1.5 text-sm font-medium text-ink">Tipo</legend>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                aria-pressed={type === "expense"}
                onClick={() => handleTypeChange("expense")}
                className={cn(
                  "min-h-10 rounded-xl border px-3 text-sm font-medium transition-colors",
                  type === "expense"
                    ? "border-expense bg-expense/10 text-expense"
                    : "border-border bg-background text-muted hover:text-ink"
                )}
              >
                Gasto
              </button>
              <button
                type="button"
                aria-pressed={type === "income"}
                onClick={() => handleTypeChange("income")}
                className={cn(
                  "min-h-10 rounded-xl border px-3 text-sm font-medium transition-colors",
                  type === "income"
                    ? "border-primary bg-soft text-primary"
                    : "border-border bg-background text-muted hover:text-ink"
                )}
              >
                Ingreso
              </button>
            </div>
          </fieldset>

          <div>
            <label
              htmlFor="rule-desc"
              className="mb-1.5 block text-sm font-medium text-ink"
            >
              Descripción
            </label>
            <input
              id="rule-desc"
              type="text"
              required
              autoFocus
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ej. Sueldo quincenal, Gym, Pago de moto..."
              className="min-h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm text-ink"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="rule-amount"
                className="mb-1.5 block text-sm font-medium text-ink"
              >
                Importe
              </label>
              <input
                id="rule-amount"
                type="number"
                step="0.01"
                min="0.01"
                inputMode="decimal"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="min-h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm tabular-nums text-ink"
              />
            </div>

            <div>
              <label
                htmlFor="rule-freq"
                className="mb-1.5 block text-sm font-medium text-ink"
              >
                Frecuencia
              </label>
              <select
                id="rule-freq"
                value={frequency}
                onChange={(e) =>
                  setFrequency(e.target.value as RecurringFrequency)
                }
                className="min-h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-ink"
              >
                <option value="weekly">Semanal (cada 7 días)</option>
                <option value="biweekly">Quincenal (cada 15 días)</option>
                <option value="monthly">Mensual (día específico)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {frequency === "monthly" ? (
              <div>
                <label
                  htmlFor="rule-day"
                  className="mb-1.5 block text-sm font-medium text-ink"
                >
                  Día del mes (1 - 31)
                </label>
                <input
                  id="rule-day"
                  type="number"
                  min="1"
                  max="31"
                  required
                  value={dayOfMonth}
                  onChange={(e) => setDayOfMonth(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm tabular-nums text-ink"
                />
              </div>
            ) : null}

            <div className={frequency === "monthly" ? "" : "sm:col-span-2"}>
              <label
                htmlFor="rule-next-date"
                className="mb-1.5 block text-sm font-medium text-ink"
              >
                Próxima fecha
              </label>
              <input
                id="rule-next-date"
                type="date"
                required
                value={nextDueDate}
                onChange={(e) => setNextDueDate(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm text-ink"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="rule-account"
                className="mb-1.5 block text-sm font-medium text-ink"
              >
                Cuenta
              </label>
              <select
                id="rule-account"
                required
                value={accountId}
                onChange={(e) => setAccountId(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-ink"
              >
                {activeAccounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="rule-cat"
                className="mb-1.5 block text-sm font-medium text-ink"
              >
                Categoría
              </label>
              <select
                id="rule-cat"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-ink"
              >
                <option value="">Sin categoría</option>
                {modalCategories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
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
              disabled={busy}
              className="min-h-10 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary/90 disabled:opacity-60"
            >
              {busy
                ? "Guardando..."
                : editingRule
                  ? "Guardar cambios"
                  : "Programar"}
            </button>
          </div>
        </form>
      </ModalDialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        loading={busy}
        title="Eliminar movimiento periódico"
        message={`¿Seguro que deseas eliminar la regla "${deleteTarget?.description}"? Los movimientos que ya hayas registrado en tu historial se conservarán.`}
        confirmLabel="Eliminar"
      />
    </div>
  );
}
