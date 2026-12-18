"use client";

import { useMemo, useState, type FormEvent } from "react";
import {
  Archive,
  ArchiveRestore,
  ArrowRight,
  ArrowRightLeft,
  Banknote,
  Landmark,
  Pencil,
  PiggyBank,
  Plus,
  Trash2,
  Wallet,
} from "lucide-react";
import type { Account, AccountType, Transfer } from "@/lib/domain/types";
import { calculateAccountBalance } from "@/lib/domain/finance";
import { createSupabaseBrowserClient } from "@/lib/data/supabase/client";
import {
  createAccount,
  createTransfer,
  deleteTransfer,
  toggleArchiveAccount,
  updateAccount,
} from "@/lib/data/finance-service";
import { useFinanceWorkspace } from "@/lib/data/useFinanceWorkspace";
import { formatCurrency, formatShortDate } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { ConfirmDialog, ModalDialog } from "@/components/ui/ModalDialog";

const ACCOUNT_TYPES: Array<{
  value: AccountType;
  label: string;
  icon: typeof Landmark;
}> = [
  { value: "bank", label: "Cuenta bancaria", icon: Landmark },
  { value: "cash", label: "Efectivo", icon: Banknote },
  { value: "savings", label: "Cuenta de ahorro", icon: PiggyBank },
  { value: "other", label: "Otra cuenta", icon: Wallet },
];

const ACCOUNT_COLORS = [
  "#174C3C",
  "#2E6F56",
  "#72A88A",
  "#4F9D8F",
  "#5B7C99",
  "#89918C",
];

function getAccountTypeMeta(type: AccountType) {
  return ACCOUNT_TYPES.find((t) => t.value === type) ?? ACCOUNT_TYPES[0];
}

function getTodayIso(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
    now.getDate()
  ).padStart(2, "0")}`;
}

export function AccountsView() {
  const { data, loading, error, reload } = useFinanceWorkspace();

  const currency = data?.profile?.currency ?? "MXN";
  const locale = data?.profile?.locale ?? "es-MX";

  const [modalOpen, setModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const [archiveTarget, setArchiveTarget] = useState<Account | null>(null);
  const [showArchived, setShowArchived] = useState(false);

  // Account form
  const [name, setName] = useState("");
  const [type, setType] = useState<AccountType>("bank");
  const [initialBalance, setInitialBalance] = useState("0");
  const [color, setColor] = useState(ACCOUNT_COLORS[0]);

  // Transfer modal
  const [transferModalOpen, setTransferModalOpen] = useState(false);
  const [fromAccountId, setFromAccountId] = useState("");
  const [toAccountId, setToAccountId] = useState("");
  const [transferAmount, setTransferAmount] = useState("");
  const [transferDescription, setTransferDescription] = useState(
    "Transferencia entre cuentas"
  );
  const [transferDate, setTransferDate] = useState(getTodayIso);
  const [deleteTransferTarget, setDeleteTransferTarget] =
    useState<Transfer | null>(null);

  const [formError, setFormError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const accounts = useMemo(() => data?.accounts ?? [], [data?.accounts]);
  const transactions = useMemo(
    () => data?.transactions ?? [],
    [data?.transactions]
  );
  const transfers = useMemo(() => data?.transfers ?? [], [data?.transfers]);

  const activeAccounts = useMemo(
    () => accounts.filter((a) => !a.isArchived),
    [accounts]
  );

  const visibleAccounts = useMemo(
    () => accounts.filter((a) => (showArchived ? true : !a.isArchived)),
    [accounts, showArchived]
  );

  const archivedCount = useMemo(
    () => accounts.filter((a) => a.isArchived).length,
    [accounts]
  );

  const accountMap = useMemo(
    () => new Map(accounts.map((a) => [a.id, a])),
    [accounts]
  );

  function openCreateModal() {
    setEditingAccount(null);
    setName("");
    setType("bank");
    setInitialBalance("0");
    setColor(ACCOUNT_COLORS[0]);
    setFormError(null);
    setModalOpen(true);
  }

  function openEditModal(account: Account) {
    setEditingAccount(account);
    setName(account.name);
    setType(account.type);
    setInitialBalance(String(account.initialBalance));
    setColor(account.color);
    setFormError(null);
    setModalOpen(true);
  }

  function openTransferModal() {
    setFromAccountId(activeAccounts[0]?.id ?? "");
    setToAccountId(activeAccounts[1]?.id ?? "");
    setTransferAmount("");
    setTransferDescription("Transferencia entre cuentas");
    setTransferDate(getTodayIso());
    setFormError(null);
    setTransferModalOpen(true);
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);
    setStatusMessage(null);

    const parsedBalance = Number(initialBalance);
    if (!name.trim()) {
      setFormError("Ingresa un nombre para la cuenta.");
      return;
    }
    if (!Number.isFinite(parsedBalance)) {
      setFormError("El saldo inicial debe ser un número válido.");
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase || !data) return;

    setSubmitting(true);
    try {
      const iconKey =
        type === "cash"
          ? "banknote"
          : type === "savings"
            ? "piggy-bank"
            : type === "other"
              ? "wallet"
              : "landmark";

      if (editingAccount) {
        await updateAccount(supabase, data.userId, editingAccount.id, {
          name,
          type,
          initialBalance: parsedBalance,
          color,
          icon: iconKey,
        });
        setStatusMessage("Cuenta actualizada correctamente.");
      } else {
        await createAccount(supabase, data.userId, {
          name,
          type,
          initialBalance: parsedBalance,
          color,
          icon: iconKey,
        });
        setStatusMessage("Cuenta creada correctamente.");
      }
      setModalOpen(false);
      await reload();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "No se pudo guardar la cuenta."
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleTransferSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);
    setStatusMessage(null);

    const parsedAmount = Number(transferAmount);
    if (!fromAccountId || !toAccountId) {
      setFormError("Selecciona cuenta origen y destino.");
      return;
    }
    if (fromAccountId === toAccountId) {
      setFormError("La cuenta de origen y destino deben ser distintas.");
      return;
    }
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setFormError("El importe debe ser mayor a cero.");
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase || !data) return;

    setSubmitting(true);
    try {
      await createTransfer(supabase, data.userId, {
        fromAccountId,
        toAccountId,
        amount: parsedAmount,
        description: transferDescription,
        transferredOn: transferDate,
      });
      setStatusMessage(
        "Transferencia registrada. Tus saldos se actualizaron sin alterar ingresos ni gastos."
      );
      setTransferModalOpen(false);
      await reload();
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : "No se pudo registrar la transferencia."
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleConfirmArchive() {
    if (!archiveTarget || !data) return;
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    setSubmitting(true);
    try {
      await toggleArchiveAccount(
        supabase,
        data.userId,
        archiveTarget.id,
        !archiveTarget.isArchived
      );
      setStatusMessage(
        archiveTarget.isArchived
          ? "Cuenta restaurada."
          : "Cuenta archivada. Su historial se conserva intacto."
      );
      setArchiveTarget(null);
      await reload();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "No se pudo actualizar la cuenta."
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleConfirmDeleteTransfer() {
    if (!deleteTransferTarget || !data) return;
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    setSubmitting(true);
    try {
      await deleteTransfer(supabase, data.userId, deleteTransferTarget.id);
      setStatusMessage("Transferencia eliminada y saldos recalculados.");
      setDeleteTransferTarget(null);
      await reload();
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : "No se pudo eliminar la transferencia."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Cuentas"
        subtitle="Administra tus cuentas bancarias, efectivo, ahorro y transferencias internas"
        action={
          <div className="flex flex-wrap items-center gap-3">
            {archivedCount > 0 ? (
              <button
                type="button"
                onClick={() => setShowArchived((prev) => !prev)}
                className="min-h-10 rounded-xl border border-border bg-surface px-3.5 py-2 text-sm font-medium text-ink transition-colors hover:bg-background"
              >
                {showArchived
                  ? "Ocultar archivadas"
                  : `Ver archivadas (${archivedCount})`}
              </button>
            ) : null}
            {activeAccounts.length >= 2 ? (
              <button
                type="button"
                onClick={openTransferModal}
                disabled={Boolean(data?.pendingMigration0002)}
                className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-border bg-surface px-3.5 py-2 text-sm font-medium text-ink transition-colors hover:bg-background disabled:opacity-50"
              >
                <ArrowRightLeft className="size-4" aria-hidden="true" />
                <span>Transferir</span>
              </button>
            ) : null}
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-primary/90"
            >
              <Plus className="size-4" aria-hidden="true" />
              <span>Nueva cuenta</span>
            </button>
          </div>
        }
      />

      {data?.pendingMigration0002 ? (
        <div
          role="status"
          className="mb-6 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-800"
        >
          Para habilitar transferencias entre cuentas, ejecuta la migración{" "}
          <code>supabase/migrations/0002_phase2_complete.sql</code> en tu SQL
          Editor de Supabase.
        </div>
      ) : null}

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
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="h-44 animate-pulse rounded-2xl border border-border bg-surface"
            />
          ))}
        </div>
      ) : visibleAccounts.length === 0 ? (
        <Card>
          <EmptyState
            icon={Wallet}
            title="Aún no tienes cuentas registradas"
            description="Crea tu primera cuenta bancaria, de efectivo o de ahorro para comenzar a registrar ingresos y gastos."
          />
          <div className="mt-4 flex justify-center">
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-primary/90"
            >
              <Plus className="size-4" aria-hidden="true" />
              <span>Crear primera cuenta</span>
            </button>
          </div>
        </Card>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {visibleAccounts.map((account) => {
              const meta = getAccountTypeMeta(account.type);
              const TypeIcon = meta.icon;
              const currentBalance = calculateAccountBalance(
                account,
                transactions,
                transfers
              );
              const txCount = transactions.filter(
                (t) => t.accountId === account.id
              ).length;

              return (
                <Card
                  key={account.id}
                  className={cn(
                    "flex flex-col justify-between transition-opacity",
                    account.isArchived && "opacity-70"
                  )}
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span
                          className="flex size-10 shrink-0 items-center justify-center rounded-xl text-white"
                          style={{ backgroundColor: account.color }}
                        >
                          <TypeIcon className="size-5" aria-hidden="true" />
                        </span>
                        <div>
                          <h2 className="text-base font-semibold text-ink">
                            {account.name}
                          </h2>
                          <p className="text-xs text-muted">
                            {meta.label}
                            {account.isArchived ? " · Archivada" : ""}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(account)}
                          aria-label={`Editar cuenta ${account.name}`}
                          className="flex size-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-background hover:text-ink"
                        >
                          <Pencil className="size-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setArchiveTarget(account)}
                          aria-label={
                            account.isArchived
                              ? `Restaurar cuenta ${account.name}`
                              : `Archivar cuenta ${account.name}`
                          }
                          className="flex size-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-background hover:text-ink"
                        >
                          {account.isArchived ? (
                            <ArchiveRestore
                              className="size-4"
                              aria-hidden="true"
                            />
                          ) : (
                            <Archive className="size-4" aria-hidden="true" />
                          )}
                        </button>
                      </div>
                    </div>

                    <p
                      className={cn(
                        "mt-6 text-2xl font-semibold tracking-tight tabular-nums",
                        currentBalance < 0 ? "text-expense" : "text-ink"
                      )}
                    >
                      {formatCurrency(currentBalance, currency, locale)}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-border/70 pt-3 text-xs text-muted">
                    <span className="tabular-nums">
                      Inicial:{" "}
                      {formatCurrency(account.initialBalance, currency, locale)}
                    </span>
                    <span>
                      {txCount} {txCount === 1 ? "movimiento" : "movimientos"} ·{" "}
                      {formatShortDate(account.createdAt, locale)}
                    </span>
                  </div>
                </Card>
              );
            })}
          </div>

          {transfers.length > 0 ? (
            <Card>
              <CardHeader
                title="Transferencias entre cuentas"
                description="Movimientos internos que no alteran tu patrimonio ni cuentan como ingresos o gastos"
              />
              <ul className="divide-y divide-border/70">
                {transfers.map((tr) => {
                  const fromAcc = accountMap.get(tr.fromAccountId);
                  const toAcc = accountMap.get(tr.toAccountId);

                  return (
                    <li
                      key={tr.id}
                      className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0"
                    >
                      <div className="flex items-center gap-3">
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-soft text-primary">
                          <ArrowRightLeft
                            className="size-4"
                            aria-hidden="true"
                          />
                        </span>
                        <div>
                          <p className="flex items-center gap-1.5 text-sm font-medium text-ink">
                            <span>{fromAcc?.name ?? "Origen"}</span>
                            <ArrowRight
                              className="size-3.5 text-muted"
                              aria-hidden="true"
                            />
                            <span>{toAcc?.name ?? "Destino"}</span>
                          </p>
                          <p className="text-xs text-muted">
                            {tr.description} ·{" "}
                            {formatShortDate(tr.transferredOn, locale)}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className="text-sm font-semibold tabular-nums text-ink">
                          {formatCurrency(tr.amount, currency, locale)}
                        </span>
                        <button
                          type="button"
                          onClick={() => setDeleteTransferTarget(tr)}
                          aria-label="Eliminar transferencia"
                          className="flex size-8 items-center justify-center rounded-lg text-muted hover:bg-expense/10 hover:text-expense"
                        >
                          <Trash2 className="size-4" aria-hidden="true" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </Card>
          ) : null}
        </div>
      )}

      {/* Modal: Cuenta */}
      <ModalDialog
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingAccount ? "Editar cuenta" : "Nueva cuenta"}
        description="El saldo actual se calcula automáticamente sumando o restando tus movimientos y transferencias."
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
              htmlFor="account-name"
              className="mb-1.5 block text-sm font-medium text-ink"
            >
              Nombre de la cuenta
            </label>
            <input
              id="account-name"
              type="text"
              required
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej. Cuenta principal, Efectivo, Ahorro..."
              className="min-h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm text-ink"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="account-type"
                className="mb-1.5 block text-sm font-medium text-ink"
              >
                Tipo de cuenta
              </label>
              <select
                id="account-type"
                value={type}
                onChange={(e) => setType(e.target.value as AccountType)}
                className="min-h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-ink"
              >
                {ACCOUNT_TYPES.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="account-balance"
                className="mb-1.5 block text-sm font-medium text-ink"
              >
                Saldo inicial
              </label>
              <input
                id="account-balance"
                type="number"
                step="0.01"
                inputMode="decimal"
                required
                value={initialBalance}
                onChange={(e) => setInitialBalance(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm tabular-nums text-ink"
              />
            </div>
          </div>

          <div>
            <span className="mb-2 block text-sm font-medium text-ink">
              Color identificador
            </span>
            <div className="flex flex-wrap gap-2.5">
              {ACCOUNT_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  aria-label={`Seleccionar color ${c}`}
                  aria-pressed={color === c}
                  className={cn(
                    "size-8 rounded-full transition-transform",
                    color === c
                      ? "scale-105 ring-2 ring-primary ring-offset-2"
                      : "opacity-80 hover:opacity-100"
                  )}
                  style={{ backgroundColor: c }}
                />
              ))}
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
              disabled={submitting}
              className="min-h-10 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary/90 disabled:opacity-60"
            >
              {submitting
                ? "Guardando..."
                : editingAccount
                  ? "Guardar cambios"
                  : "Crear cuenta"}
            </button>
          </div>
        </form>
      </ModalDialog>

      {/* Modal: Transferencia entre cuentas */}
      <ModalDialog
        open={transferModalOpen}
        onClose={() => setTransferModalOpen(false)}
        title="Transferir entre cuentas"
        description="Mueve dinero entre tus cuentas sin contabilizarlo como ingreso o gasto."
      >
        <form onSubmit={handleTransferSubmit} className="space-y-4">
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
                htmlFor="tr-from"
                className="mb-1.5 block text-sm font-medium text-ink"
              >
                Cuenta origen
              </label>
              <select
                id="tr-from"
                required
                value={fromAccountId}
                onChange={(e) => setFromAccountId(e.target.value)}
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
                htmlFor="tr-to"
                className="mb-1.5 block text-sm font-medium text-ink"
              >
                Cuenta destino
              </label>
              <select
                id="tr-to"
                required
                value={toAccountId}
                onChange={(e) => setToAccountId(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-ink"
              >
                {activeAccounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="tr-amount"
                className="mb-1.5 block text-sm font-medium text-ink"
              >
                Importe
              </label>
              <input
                id="tr-amount"
                type="number"
                step="0.01"
                min="0.01"
                inputMode="decimal"
                required
                autoFocus
                value={transferAmount}
                onChange={(e) => setTransferAmount(e.target.value)}
                placeholder="0.00"
                className="min-h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm tabular-nums text-ink"
              />
            </div>

            <div>
              <label
                htmlFor="tr-date"
                className="mb-1.5 block text-sm font-medium text-ink"
              >
                Fecha
              </label>
              <input
                id="tr-date"
                type="date"
                required
                value={transferDate}
                onChange={(e) => setTransferDate(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm text-ink"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="tr-desc"
              className="mb-1.5 block text-sm font-medium text-ink"
            >
              Concepto
            </label>
            <input
              id="tr-desc"
              type="text"
              required
              value={transferDescription}
              onChange={(e) => setTransferDescription(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm text-ink"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setTransferModalOpen(false)}
              className="min-h-10 rounded-xl border border-border bg-surface px-4 py-2 text-sm font-medium text-ink hover:bg-background"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="min-h-10 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary/90 disabled:opacity-60"
            >
              {submitting ? "Transfiriendo..." : "Confirmar transferencia"}
            </button>
          </div>
        </form>
      </ModalDialog>

      <ConfirmDialog
        open={Boolean(archiveTarget)}
        onClose={() => setArchiveTarget(null)}
        onConfirm={handleConfirmArchive}
        loading={submitting}
        destructive={false}
        title={
          archiveTarget?.isArchived ? "Restaurar cuenta" : "Archivar cuenta"
        }
        message={
          archiveTarget?.isArchived
            ? `¿Deseas restaurar la cuenta "${archiveTarget?.name}" para volver a usarla en tus registros?`
            : `La cuenta "${archiveTarget?.name}" se ocultará de los nuevos movimientos, pero su historial se conservará intacto.`
        }
        confirmLabel={archiveTarget?.isArchived ? "Restaurar" : "Archivar"}
      />

      <ConfirmDialog
        open={Boolean(deleteTransferTarget)}
        onClose={() => setDeleteTransferTarget(null)}
        onConfirm={handleConfirmDeleteTransfer}
        loading={submitting}
        title="Eliminar transferencia"
        message="¿Seguro que deseas eliminar esta transferencia? Los saldos de origen y destino se revertirán automáticamente."
        confirmLabel="Eliminar"
      />
    </>
  );
}
