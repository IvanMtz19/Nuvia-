"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Pencil,
  Plus,
  Repeat,
  Search,
  Sparkles,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import type {
  RecurringSuggestion,
  Transaction,
  TransactionType,
} from "@/lib/domain/types";
import {
  buildPendingRecurringSuggestions,
  suggestCategoryForDescription,
} from "@/lib/domain/automation";
import { createSupabaseBrowserClient } from "@/lib/data/supabase/client";
import {
  createCategory,
  createTransaction,
  deleteCategory,
  deleteTransaction,
  updateCategory,
  updateTransaction,
} from "@/lib/data/finance-service";
import { useFinanceWorkspace } from "@/lib/data/useFinanceWorkspace";
import { formatCurrency, formatShortDate } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { ConfirmDialog, ModalDialog } from "@/components/ui/ModalDialog";
import { RecurringRulesSection } from "@/components/movimientos/RecurringRulesSection";

const CATEGORY_COLORS = [
  "#174C3C",
  "#72A88A",
  "#4F9D8F",
  "#D96B6B",
  "#C97B63",
  "#B5895A",
  "#7D7ABC",
  "#89918C",
];

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function TransactionsView() {
  const { data, loading, error, reload } = useFinanceWorkspace();
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialTab =
    searchParams.get("tab") === "programados" ? "scheduled" : "history";
  const nuevoParam = searchParams.get("nuevo");

  const [tabOverride, setTabOverride] = useState<"history" | "scheduled" | null>(
    null
  );
  const [autoOpenRuleSignal, setAutoOpenRuleSignal] = useState(0);
  const handledNuevoRef = useRef<string | null>(null);
  const activeTab = tabOverride ?? initialTab;

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState<"all" | TransactionType>("all");
  const [filterAccountId, setFilterAccountId] = useState("all");
  const [filterCategoryId, setFilterCategoryId] = useState("all");
  const [filterDateFrom, setFilterDateFrom] = useState("");
  const [filterDateTo, setFilterDateTo] = useState("");

  // Transaction modal state
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [txType, setTxType] = useState<TransactionType>("expense");
  const [txDescription, setTxDescription] = useState("");
  const [txAmount, setTxAmount] = useState("");
  const [txAccountId, setTxAccountId] = useState("");
  const [txCategoryId, setTxCategoryId] = useState("");
  const [txDate, setTxDate] = useState(getTodayIso);
  const [txNotes, setTxNotes] = useState("");

  // Category modal state
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [catName, setCatName] = useState("");
  const [catType, setCatType] = useState<TransactionType>("expense");
  const [catColor, setCatColor] = useState(CATEGORY_COLORS[0]);
  const [deleteCatTarget, setDeleteCatTarget] = useState<{
    id: string;
    name: string;
  } | null>(null);

  const currency = data?.profile?.currency ?? "MXN";
  const locale = data?.profile?.locale ?? "es-MX";
  const allowAutomation = data?.preferences?.allowSmartPersonalization ?? true;

  // Delete confirm
  const [deleteTarget, setDeleteTarget] = useState<Transaction | null>(null);

  // Feedback
  const [formError, setFormError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const accounts = useMemo(() => data?.accounts ?? [], [data?.accounts]);
  const activeAccounts = useMemo(
    () => accounts.filter((a) => !a.isArchived),
    [accounts]
  );
  const categories = useMemo(() => data?.categories ?? [], [data?.categories]);
  const transactions = useMemo(
    () => data?.transactions ?? [],
    [data?.transactions]
  );

  const pendingRecurring = useMemo(() => {
    if (!allowAutomation) return [];
    return buildPendingRecurringSuggestions(transactions, categories);
  }, [allowAutomation, transactions, categories]);

  useEffect(() => {
    if (loading || !data) return;

    const triggerAction = (action: "movimiento" | "periodico") => {
      if (activeAccounts.length === 0) return;
      if (action === "movimiento") {
        setTabOverride("history");
        setEditingTx(null);
        setTxType("expense");
        setTxDescription("");
        setTxAmount("");
        setTxAccountId(activeAccounts[0]?.id ?? "");
        const firstCat = categories.find((c) => c.type === "expense");
        setTxCategoryId(firstCat?.id ?? "");
        setTxDate(getTodayIso());
        setTxNotes("");
        setFormError(null);
        setTxModalOpen(true);
      } else {
        setTabOverride("scheduled");
        setAutoOpenRuleSignal((prev) => prev + 1);
      }
    };

    const onQuickAction = (event: Event) => {
      const detail = (event as CustomEvent<string>).detail;
      if (detail === "movimiento" || detail === "periodico") {
        triggerAction(detail);
      }
    };

    window.addEventListener("nuvia:quick-action", onQuickAction);
    return () => {
      window.removeEventListener("nuvia:quick-action", onQuickAction);
    };
  }, [loading, data, activeAccounts, categories]);

  useEffect(() => {
    if (loading || !data || !nuevoParam) return;
    if (handledNuevoRef.current === nuevoParam) return;
    if (nuevoParam !== "movimiento" && nuevoParam !== "periodico") return;

    handledNuevoRef.current = nuevoParam;
    const frame = requestAnimationFrame(() => {
      if (activeAccounts.length > 0) {
        if (nuevoParam === "movimiento") {
          setTabOverride("history");
          setEditingTx(null);
          setTxType("expense");
          setTxDescription("");
          setTxAmount("");
          setTxAccountId(activeAccounts[0]?.id ?? "");
          const firstCat = categories.find((c) => c.type === "expense");
          setTxCategoryId(firstCat?.id ?? "");
          setTxDate(getTodayIso());
          setTxNotes("");
          setFormError(null);
          setTxModalOpen(true);
        } else {
          setTabOverride("scheduled");
          setAutoOpenRuleSignal((prev) => prev + 1);
        }
      }
      const nextUrl =
        nuevoParam === "periodico"
          ? "/movimientos?tab=programados"
          : "/movimientos";
      router.replace(nextUrl, { scroll: false });
    });

    return () => cancelAnimationFrame(frame);
  }, [loading, data, nuevoParam, activeAccounts, categories, router]);

  const suggestedCategory = useMemo(() => {
    if (!allowAutomation || !txModalOpen || editingTx) return null;
    return suggestCategoryForDescription(
      txDescription,
      txType,
      categories,
      transactions
    );
  }, [
    allowAutomation,
    txModalOpen,
    editingTx,
    txDescription,
    txType,
    categories,
    transactions,
  ]);

  const accountMap = useMemo(
    () => new Map(accounts.map((a) => [a.id, a])),
    [accounts]
  );
  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories]
  );

  const modalCategories = useMemo(
    () => categories.filter((c) => c.type === txType),
    [categories, txType]
  );

  const filteredTransactions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (filterType !== "all" && tx.type !== filterType) return false;
      if (filterAccountId !== "all" && tx.accountId !== filterAccountId)
        return false;
      if (filterCategoryId !== "all" && tx.categoryId !== filterCategoryId)
        return false;
      if (filterDateFrom && tx.occurredOn < filterDateFrom) return false;
      if (filterDateTo && tx.occurredOn > filterDateTo) return false;
      if (q) {
        const matchDesc = tx.description.toLowerCase().includes(q);
        const matchNotes = tx.notes?.toLowerCase().includes(q) ?? false;
        if (!matchDesc && !matchNotes) return false;
      }
      return true;
    });
  }, [
    transactions,
    searchQuery,
    filterType,
    filterAccountId,
    filterCategoryId,
    filterDateFrom,
    filterDateTo,
  ]);

  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    filterType !== "all" ||
    filterAccountId !== "all" ||
    filterCategoryId !== "all" ||
    filterDateFrom !== "" ||
    filterDateTo !== "";

  function resetFilters() {
    setSearchQuery("");
    setFilterType("all");
    setFilterAccountId("all");
    setFilterCategoryId("all");
    setFilterDateFrom("");
    setFilterDateTo("");
  }

  function openCreateModal(defaultType: TransactionType = "expense") {
    setEditingTx(null);
    setTxType(defaultType);
    setTxDescription("");
    setTxAmount("");
    setTxAccountId(activeAccounts[0]?.id ?? "");
    const firstCat = categories.find((c) => c.type === defaultType);
    setTxCategoryId(firstCat?.id ?? "");
    setTxDate(getTodayIso());
    setTxNotes("");
    setFormError(null);
    setTxModalOpen(true);
  }

  function openEditModal(tx: Transaction) {
    setEditingTx(tx);
    setTxType(tx.type);
    setTxDescription(tx.description);
    setTxAmount(String(tx.amount));
    setTxAccountId(tx.accountId);
    setTxCategoryId(tx.categoryId ?? "");
    setTxDate(tx.occurredOn);
    setTxNotes(tx.notes ?? "");
    setFormError(null);
    setTxModalOpen(true);
  }

  function handleTypeChange(nextType: TransactionType) {
    setTxType(nextType);
    const matching = categories.filter((c) => c.type === nextType);
    setTxCategoryId(matching[0]?.id ?? "");
  }

  async function handleSaveTransaction(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);
    setStatusMessage(null);

    const parsedAmount = Number(txAmount);
    if (!txDescription.trim()) {
      setFormError("Ingresa una descripción para el movimiento.");
      return;
    }
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setFormError("El importe debe ser mayor a cero.");
      return;
    }
    if (!txAccountId) {
      setFormError("Selecciona una cuenta válida.");
      return;
    }
    if (!txDate) {
      setFormError("Selecciona una fecha válida.");
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase || !data) return;

    setSubmitting(true);
    try {
      if (editingTx) {
        await updateTransaction(supabase, data.userId, editingTx.id, {
          accountId: txAccountId,
          categoryId: txCategoryId || null,
          type: txType,
          amount: parsedAmount,
          description: txDescription,
          notes: txNotes,
          occurredOn: txDate,
        });
        setStatusMessage("Movimiento actualizado y saldos recalculados.");
      } else {
        await createTransaction(supabase, data.userId, {
          accountId: txAccountId,
          categoryId: txCategoryId || null,
          type: txType,
          amount: parsedAmount,
          description: txDescription,
          notes: txNotes,
          occurredOn: txDate,
        });
        setStatusMessage("Movimiento registrado y saldo actualizado.");
      }
      setTxModalOpen(false);
      await reload();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "No se pudo guardar el movimiento."
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleQuickRecordRecurring(item: RecurringSuggestion) {
    const supabase = createSupabaseBrowserClient();
    if (!supabase || !data) return;

    setSubmitting(true);
    setStatusMessage(null);
    try {
      await createTransaction(supabase, data.userId, {
        accountId: item.accountId,
        categoryId: item.categoryId,
        type: "expense",
        amount: item.suggestedAmount,
        description: item.description,
        notes: "Registrado desde recordatorio automático de gasto recurrente",
        occurredOn: getTodayIso(),
      });
      setStatusMessage(
        `Gasto recurrente "${item.description}" registrado para este mes.`
      );
      await reload();
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : "No se pudo registrar el movimiento recurrente."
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
      await deleteTransaction(supabase, data.userId, deleteTarget.id);
      setStatusMessage("Movimiento eliminado y efecto revertido en la cuenta.");
      setDeleteTarget(null);
      await reload();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "No se pudo eliminar el movimiento."
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSaveCategory(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);
    if (!catName.trim()) {
      setFormError("Ingresa un nombre para la categoría.");
      return;
    }
    const supabase = createSupabaseBrowserClient();
    if (!supabase || !data) return;

    setSubmitting(true);
    try {
      if (editingCatId) {
        const updated = await updateCategory(supabase, data.userId, editingCatId, {
          name: catName,
          color: catColor,
        });
        setStatusMessage(`Categoría "${updated.name}" actualizada.`);
      } else {
        const created = await createCategory(supabase, data.userId, {
          name: catName,
          type: catType,
          color: catColor,
          icon: "tag",
        });
        setStatusMessage(`Categoría "${created.name}" creada.`);
      }
      setEditingCatId(null);
      setCatName("");
      await reload();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "No se pudo guardar la categoría."
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleConfirmDeleteCategory() {
    if (!deleteCatTarget || !data) return;
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    setSubmitting(true);
    try {
      await deleteCategory(supabase, data.userId, deleteCatTarget.id);
      setStatusMessage(`Categoría "${deleteCatTarget.name}" eliminada.`);
      setDeleteCatTarget(null);
      if (editingCatId === deleteCatTarget.id) {
        setEditingCatId(null);
        setCatName("");
      }
      await reload();
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : "No se pudo eliminar la categoría."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Movimientos"
        subtitle="Registra, busca y filtra tus ingresos y gastos manuales"
        action={
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setFormError(null);
                setEditingCatId(null);
                setCatName("");
                setCatModalOpen(true);
              }}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border bg-surface px-3.5 py-2 text-sm font-medium text-ink transition-colors hover:bg-background lg:min-h-10"
            >
              <Tag className="size-4" aria-hidden="true" />
              <span>Categorías</span>
            </button>
            <button
              type="button"
              disabled={activeAccounts.length === 0}
              onClick={() => openCreateModal("expense")}
              className="hidden min-h-10 items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50 lg:inline-flex"
            >
              <Plus className="size-4" aria-hidden="true" />
              <span>Registrar movimiento</span>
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

      {!loading && activeAccounts.length === 0 ? (
        <Card>
          <EmptyState
            icon={ArrowLeftRight}
            title="Primero crea una cuenta"
            description="Para registrar ingresos o gastos, necesitas al menos una cuenta activa donde reflejar el saldo."
            actionLabel="Ir a Cuentas"
            actionHref="/cuentas"
          />
        </Card>
      ) : (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setTabOverride("history")}
              className={cn(
                "min-h-9 rounded-xl px-3.5 py-1.5 text-sm font-medium transition-colors",
                activeTab === "history"
                  ? "bg-soft text-primary"
                  : "text-muted hover:bg-surface hover:text-ink"
              )}
            >
              Historial de movimientos ({transactions.length})
            </button>
            <button
              type="button"
              onClick={() => setTabOverride("scheduled")}
              className={cn(
                "min-h-9 rounded-xl px-3.5 py-1.5 text-sm font-medium transition-colors",
                activeTab === "scheduled"
                  ? "bg-soft text-primary"
                  : "text-muted hover:bg-surface hover:text-ink"
              )}
            >
              Ingresos y gastos periódicos ({data?.recurringRules.length ?? 0})
            </button>
          </div>

          {activeTab === "scheduled" && data ? (
            <RecurringRulesSection
              userId={data.userId}
              rules={data.recurringRules}
              accounts={accounts}
              categories={categories}
              currency={currency}
              locale={locale}
              pendingMigration0004={data.pendingMigration0004}
              openCreateSignal={autoOpenRuleSignal}
              onChanged={reload}
              onStatus={(msg) => setStatusMessage(msg)}
            />
          ) : null}

          {activeTab === "history" ? (
            <>
          {/* Sugerencias automáticas de gastos recurrentes */}
          {pendingRecurring.length > 0 ? (
            <Card className="border-secondary/40 bg-soft/40 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Repeat
                    className="size-4 text-primary"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-sm font-semibold text-ink">
                      Pagos recurrentes pendientes este mes
                    </p>
                    <p className="text-xs text-muted">
                      Regístralos con un clic usando su importe habitual
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {pendingRecurring.slice(0, 4).map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      disabled={submitting}
                      onClick={() => void handleQuickRecordRecurring(item)}
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-primary/20 bg-surface px-3 py-1.5 text-xs font-medium text-primary transition-colors hover:bg-soft disabled:opacity-60"
                    >
                      <Plus className="size-3.5" aria-hidden="true" />
                      <span>
                        {item.description} (
                        {formatCurrency(
                          item.suggestedAmount,
                          currency,
                          locale
                        )}
                        )
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </Card>
          ) : null}

          {/* Filtros y búsqueda */}
          <Card className="p-5">
            <search>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-6">
                <div className="lg:col-span-2">
                  <label
                    htmlFor="tx-search"
                    className="mb-1 block text-xs font-medium text-muted"
                  >
                    Buscar
                  </label>
                  <div className="relative">
                    <Search
                      className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted"
                      aria-hidden="true"
                    />
                    <input
                      id="tx-search"
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Descripción o notas..."
                      className="min-h-10 w-full rounded-xl border border-border bg-background pe-3 ps-9 text-sm text-ink"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="tx-filter-type"
                    className="mb-1 block text-xs font-medium text-muted"
                  >
                    Tipo
                  </label>
                  <select
                    id="tx-filter-type"
                    value={filterType}
                    onChange={(e) =>
                      setFilterType(e.target.value as "all" | TransactionType)
                    }
                    className="min-h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-ink"
                  >
                    <option value="all">Todos</option>
                    <option value="income">Ingresos</option>
                    <option value="expense">Gastos</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="tx-filter-account"
                    className="mb-1 block text-xs font-medium text-muted"
                  >
                    Cuenta
                  </label>
                  <select
                    id="tx-filter-account"
                    value={filterAccountId}
                    onChange={(e) => setFilterAccountId(e.target.value)}
                    className="min-h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-ink"
                  >
                    <option value="all">Todas</option>
                    {accounts.map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        {acc.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="tx-filter-category"
                    className="mb-1 block text-xs font-medium text-muted"
                  >
                    Categoría
                  </label>
                  <select
                    id="tx-filter-category"
                    value={filterCategoryId}
                    onChange={(e) => setFilterCategoryId(e.target.value)}
                    className="min-h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-ink"
                  >
                    <option value="all">Todas</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-end gap-2">
                  <div className="flex-1">
                    <label
                      htmlFor="tx-filter-from"
                      className="mb-1 block text-xs font-medium text-muted"
                    >
                      Desde
                    </label>
                    <input
                      id="tx-filter-from"
                      type="date"
                      value={filterDateFrom}
                      onChange={(e) => setFilterDateFrom(e.target.value)}
                      className="min-h-10 w-full rounded-xl border border-border bg-background px-2.5 text-xs text-ink"
                    />
                  </div>
                  <div className="flex-1">
                    <label
                      htmlFor="tx-filter-to"
                      className="mb-1 block text-xs font-medium text-muted"
                    >
                      Hasta
                    </label>
                    <input
                      id="tx-filter-to"
                      type="date"
                      value={filterDateTo}
                      onChange={(e) => setFilterDateTo(e.target.value)}
                      className="min-h-10 w-full rounded-xl border border-border bg-background px-2.5 text-xs text-ink"
                    />
                  </div>
                </div>
              </div>

              {hasActiveFilters ? (
                <div className="mt-3 flex items-center justify-between border-t border-border/60 pt-3 text-xs text-muted">
                  <span>
                    Mostrando {filteredTransactions.length} de{" "}
                    {transactions.length} movimientos
                  </span>
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                  >
                    <X className="size-3.5" aria-hidden="true" />
                    Limpiar filtros
                  </button>
                </div>
              ) : null}
            </search>
          </Card>

          {/* Historial */}
          <Card className="overflow-hidden p-0">
            {loading ? (
              <div className="space-y-3 p-6">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-12 animate-pulse rounded-xl bg-background"
                  />
                ))}
              </div>
            ) : filteredTransactions.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  icon={ArrowLeftRight}
                  title={
                    hasActiveFilters
                      ? "Ningún movimiento coincide con los filtros"
                      : "Sin movimientos registrados"
                  }
                  description={
                    hasActiveFilters
                      ? "Prueba ajustando o limpiando los filtros de búsqueda."
                      : "Registra tu primer ingreso o gasto para comenzar a llevar tu historial."
                  }
                />
              </div>
            ) : (
              <>
                {/* Vista móvil tipo app (tarjetas sin scroll horizontal) */}
                <ul className="divide-y divide-border/70 md:hidden">
                  {filteredTransactions.map((tx) => {
                    const isIncome = tx.type === "income";
                    const account = accountMap.get(tx.accountId);
                    const category = tx.categoryId
                      ? categoryMap.get(tx.categoryId)
                      : null;

                    return (
                      <li key={tx.id} className="p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex min-w-0 items-center gap-3">
                            <span
                              className={cn(
                                "flex size-9 shrink-0 items-center justify-center rounded-xl",
                                isIncome
                                  ? "bg-soft text-primary"
                                  : "bg-expense/10 text-expense"
                              )}
                            >
                              {isIncome ? (
                                <ArrowDownLeft
                                  className="size-4"
                                  aria-hidden="true"
                                />
                              ) : (
                                <ArrowUpRight
                                  className="size-4"
                                  aria-hidden="true"
                                />
                              )}
                            </span>
                            <div className="min-w-0">
                              <p className="truncate font-medium text-ink">
                                {tx.description}
                              </p>
                              <p className="truncate text-xs text-muted">
                                {category?.name ?? "Sin categoría"} ·{" "}
                                {account?.name ?? "Cuenta"} ·{" "}
                                {formatShortDate(tx.occurredOn, locale)}
                              </p>
                            </div>
                          </div>

                          <span
                            className={cn(
                              "shrink-0 text-sm font-semibold tabular-nums",
                              isIncome ? "text-primary" : "text-expense"
                            )}
                          >
                            {isIncome ? "+" : "-"}
                            {formatCurrency(tx.amount, currency, locale)}
                          </span>
                        </div>

                        <div className="mt-2.5 flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => openEditModal(tx)}
                            className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-border px-2.5 text-xs font-medium text-ink"
                          >
                            <Pencil className="size-3.5" aria-hidden="true" />
                            <span>Editar</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(tx)}
                            className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-border px-2.5 text-xs font-medium text-expense"
                          >
                            <Trash2 className="size-3.5" aria-hidden="true" />
                            <span>Eliminar</span>
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>

                {/* Vista escritorio (tabla) */}
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full border-collapse text-left text-sm">
                  <caption className="sr-only">
                    Historial de movimientos financieros
                  </caption>
                  <thead>
                    <tr className="border-b border-border bg-background/70 text-xs font-medium text-muted">
                      <th scope="col" className="px-6 py-3.5">
                        Descripción
                      </th>
                      <th scope="col" className="px-4 py-3.5">
                        Categoría
                      </th>
                      <th scope="col" className="px-4 py-3.5">
                        Cuenta
                      </th>
                      <th scope="col" className="px-4 py-3.5">
                        Fecha
                      </th>
                      <th scope="col" className="px-4 py-3.5 text-right">
                        Importe
                      </th>
                      <th scope="col" className="px-6 py-3.5 text-right">
                        Acciones
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/70">
                    {filteredTransactions.map((tx) => {
                      const isIncome = tx.type === "income";
                      const account = accountMap.get(tx.accountId);
                      const category = tx.categoryId
                        ? categoryMap.get(tx.categoryId)
                        : null;

                      return (
                        <tr
                          key={tx.id}
                          className="transition-colors hover:bg-background/50"
                        >
                          <td className="px-6 py-3.5">
                            <div className="flex items-center gap-3">
                              <span
                                className={cn(
                                  "flex size-8 shrink-0 items-center justify-center rounded-lg",
                                  isIncome
                                    ? "bg-soft text-primary"
                                    : "bg-expense/10 text-expense"
                                )}
                              >
                                {isIncome ? (
                                  <ArrowDownLeft
                                    className="size-4"
                                    aria-hidden="true"
                                  />
                                ) : (
                                  <ArrowUpRight
                                    className="size-4"
                                    aria-hidden="true"
                                  />
                                )}
                              </span>
                              <div className="min-w-0">
                                <p className="font-medium text-ink">
                                  {tx.description}
                                </p>
                                {tx.notes ? (
                                  <p className="truncate text-xs text-muted">
                                    {tx.notes}
                                  </p>
                                ) : null}
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3.5">
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-background px-2.5 py-1 text-xs font-medium text-ink">
                              <span
                                className="size-2 rounded-full"
                                style={{
                                  backgroundColor:
                                    category?.color ?? "#89918C",
                                }}
                              />
                              {category?.name ?? "Sin categoría"}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-muted">
                            {account?.name ?? (
                              <Link href="/cuentas" className="underline">
                                Cuenta
                              </Link>
                            )}
                          </td>
                          <td className="px-4 py-3.5 tabular-nums text-muted">
                            {formatShortDate(tx.occurredOn, locale)}
                          </td>
                          <td
                            className={cn(
                              "px-4 py-3.5 text-right font-semibold tabular-nums",
                              isIncome ? "text-primary" : "text-expense"
                            )}
                          >
                            {isIncome ? "+" : "-"}
                            {formatCurrency(tx.amount, currency, locale)}
                          </td>
                          <td className="px-6 py-3.5 text-right">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => openEditModal(tx)}
                                aria-label={`Editar movimiento ${tx.description}`}
                                className="flex size-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-background hover:text-ink"
                              >
                                <Pencil className="size-4" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(tx)}
                                aria-label={`Eliminar movimiento ${tx.description}`}
                                className="flex size-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-expense/10 hover:text-expense"
                              >
                                <Trash2 className="size-4" aria-hidden="true" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              </>
            )}
          </Card>
            </>
          ) : null}
        </div>
      )}

      {/* Modal: Crear / Editar Movimiento */}
      <ModalDialog
        open={txModalOpen}
        onClose={() => setTxModalOpen(false)}
        title={editingTx ? "Editar movimiento" : "Registrar movimiento"}
        description="Los saldos de tu cuenta se actualizarán automáticamente."
      >
        <form onSubmit={handleSaveTransaction} className="space-y-4">
          {formError ? (
            <div
              role="alert"
              className="rounded-xl border border-expense/30 bg-expense/10 px-3.5 py-2.5 text-sm text-expense"
            >
              {formError}
            </div>
          ) : null}

          <fieldset>
            <legend className="mb-1.5 text-sm font-medium text-ink">
              Tipo de movimiento
            </legend>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                aria-pressed={txType === "expense"}
                onClick={() => handleTypeChange("expense")}
                className={cn(
                  "min-h-10 rounded-xl border px-3 text-sm font-medium transition-colors",
                  txType === "expense"
                    ? "border-expense bg-expense/10 text-expense"
                    : "border-border bg-background text-muted hover:text-ink"
                )}
              >
                Gasto
              </button>
              <button
                type="button"
                aria-pressed={txType === "income"}
                onClick={() => handleTypeChange("income")}
                className={cn(
                  "min-h-10 rounded-xl border px-3 text-sm font-medium transition-colors",
                  txType === "income"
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
              htmlFor="tx-desc"
              className="mb-1.5 block text-sm font-medium text-ink"
            >
              Descripción
            </label>
            <input
              id="tx-desc"
              type="text"
              required
              autoFocus
              value={txDescription}
              onChange={(e) => setTxDescription(e.target.value)}
              placeholder="Ej. Supermercado, Nómina, Renta..."
              className="min-h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm text-ink"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="tx-amount"
                className="mb-1.5 block text-sm font-medium text-ink"
              >
                Importe
              </label>
              <input
                id="tx-amount"
                type="number"
                step="0.01"
                min="0.01"
                inputMode="decimal"
                required
                value={txAmount}
                onChange={(e) => setTxAmount(e.target.value)}
                placeholder="0.00"
                className="min-h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm tabular-nums text-ink"
              />
            </div>

            <div>
              <label
                htmlFor="tx-date"
                className="mb-1.5 block text-sm font-medium text-ink"
              >
                Fecha
              </label>
              <input
                id="tx-date"
                type="date"
                required
                value={txDate}
                onChange={(e) => setTxDate(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm text-ink"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="tx-account"
                className="mb-1.5 block text-sm font-medium text-ink"
              >
                Cuenta asociada
              </label>
              <select
                id="tx-account"
                required
                value={txAccountId}
                onChange={(e) => setTxAccountId(e.target.value)}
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
                htmlFor="tx-category"
                className="mb-1.5 block text-sm font-medium text-ink"
              >
                Categoría
              </label>
              <select
                id="tx-category"
                value={txCategoryId}
                onChange={(e) => setTxCategoryId(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-ink"
              >
                <option value="">Sin categoría</option>
                {modalCategories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
              {suggestedCategory && suggestedCategory.id !== txCategoryId ? (
                <button
                  type="button"
                  onClick={() => setTxCategoryId(suggestedCategory.id)}
                  className="mt-1.5 inline-flex items-center gap-1 rounded-lg bg-soft px-2 py-1 text-xs font-medium text-primary hover:bg-soft/80"
                >
                  <Sparkles className="size-3" aria-hidden="true" />
                  <span>Sugerencia: {suggestedCategory.name}</span>
                </button>
              ) : null}
            </div>
          </div>

          <div>
            <label
              htmlFor="tx-notes"
              className="mb-1.5 block text-sm font-medium text-ink"
            >
              Notas opcionales
            </label>
            <textarea
              id="tx-notes"
              rows={2}
              value={txNotes}
              onChange={(e) => setTxNotes(e.target.value)}
              placeholder="Detalles adicionales..."
              className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-ink"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setTxModalOpen(false)}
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
                : editingTx
                  ? "Guardar cambios"
                  : "Registrar"}
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Modal: Gestionar Categorías */}
      <ModalDialog
        open={catModalOpen}
        onClose={() => {
          setCatModalOpen(false);
          setEditingCatId(null);
          setCatName("");
        }}
        title="Gestionar categorías"
        description="Crea, edita o elimina tus categorías de ingresos y gastos."
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleSaveCategory} className="space-y-4">
          {formError ? (
            <div
              role="alert"
              className="rounded-xl border border-expense/30 bg-expense/10 px-3.5 py-2.5 text-sm text-expense"
            >
              {formError}
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="cat-name"
                className="mb-1.5 block text-sm font-medium text-ink"
              >
                {editingCatId ? "Editar nombre" : "Nueva categoría"}
              </label>
              <input
                id="cat-name"
                type="text"
                required
                autoFocus
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                placeholder="Ej. Mascotas, Inversiones..."
                className="min-h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-ink"
              />
            </div>

            <div>
              <label
                htmlFor="cat-type"
                className="mb-1.5 block text-sm font-medium text-ink"
              >
                Tipo
              </label>
              <select
                id="cat-type"
                disabled={Boolean(editingCatId)}
                value={catType}
                onChange={(e) => setCatType(e.target.value as TransactionType)}
                className="min-h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-ink disabled:opacity-60"
              >
                <option value="expense">Gasto</option>
                <option value="income">Ingreso</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {CATEGORY_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={`Color ${c}`}
                  aria-pressed={catColor === c}
                  onClick={() => setCatColor(c)}
                  className={cn(
                    "size-6 rounded-full transition-transform",
                    catColor === c
                      ? "scale-105 ring-2 ring-primary ring-offset-2"
                      : "opacity-80 hover:opacity-100"
                  )}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>

            <div className="flex items-center gap-2">
              {editingCatId ? (
                <button
                  type="button"
                  onClick={() => {
                    setEditingCatId(null);
                    setCatName("");
                  }}
                  className="min-h-9 rounded-xl border border-border bg-surface px-3 text-xs font-medium text-ink hover:bg-background"
                >
                  Cancelar edición
                </button>
              ) : null}
              <button
                type="submit"
                disabled={submitting}
                className="min-h-9 rounded-xl bg-primary px-3.5 text-xs font-medium text-white hover:bg-primary/90 disabled:opacity-60"
              >
                {submitting
                  ? "Guardando..."
                  : editingCatId
                    ? "Guardar"
                    : "Agregar"}
              </button>
            </div>
          </div>
        </form>

        <div className="mt-5 max-h-60 overflow-y-auto border-t border-border/70 pt-4">
          <p className="mb-2 text-xs font-medium text-muted">
            Categorías registradas ({categories.length})
          </p>
          <ul className="divide-y divide-border/60">
            {categories.map((cat) => (
              <li
                key={cat.id}
                className="flex items-center justify-between gap-3 py-2 text-sm"
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className="size-2.5 rounded-full"
                    style={{ backgroundColor: cat.color }}
                  />
                  <span className="font-medium text-ink">{cat.name}</span>
                  <span className="text-xs text-muted">
                    ({cat.type === "income" ? "Ingreso" : "Gasto"})
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label={`Editar categoría ${cat.name}`}
                    onClick={() => {
                      setEditingCatId(cat.id);
                      setCatName(cat.name);
                      setCatType(cat.type);
                      setCatColor(cat.color);
                    }}
                    className="flex size-7 items-center justify-center rounded-lg text-muted hover:bg-background hover:text-ink"
                  >
                    <Pencil className="size-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Eliminar categoría ${cat.name}`}
                    onClick={() =>
                      setDeleteCatTarget({ id: cat.id, name: cat.name })
                    }
                    className="flex size-7 items-center justify-center rounded-lg text-muted hover:bg-expense/10 hover:text-expense"
                  >
                    <Trash2 className="size-3.5" aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </ModalDialog>

      <ConfirmDialog
        open={Boolean(deleteCatTarget)}
        onClose={() => setDeleteCatTarget(null)}
        onConfirm={handleConfirmDeleteCategory}
        loading={submitting}
        title="Eliminar categoría"
        message={`¿Seguro que deseas eliminar la categoría "${deleteCatTarget?.name}"? Los movimientos existentes conservarán su importe y pasarán a "Sin categoría".`}
        confirmLabel="Eliminar"
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        loading={submitting}
        title="Eliminar movimiento"
        message={`¿Seguro que deseas eliminar "${deleteTarget?.description}"? El saldo de la cuenta asociada se recalculará automáticamente.`}
        confirmLabel="Eliminar"
      />
    </>
  );
}
