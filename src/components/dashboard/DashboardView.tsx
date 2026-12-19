"use client";

import { useMemo } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Bell,
  CalendarClock,
  CheckCircle2,
  Plus,
  TrendingUp,
  Wallet,
} from "lucide-react";
import {
  buildCategoryExpenseBreakdown,
  buildMonthlyCashflowSeries,
  calculateAccountBalance,
  calculateBudgetStatus,
  calculateDashboardSummary,
} from "@/lib/domain/finance";
import { buildFinancialProjections } from "@/lib/domain/projections";
import { buildSmartNotifications } from "@/lib/domain/notifications";
import type { NotificationStatus } from "@/lib/domain/types";
import { useFinanceWorkspace } from "@/lib/data/useFinanceWorkspace";
import { formatCurrency, formatFullDate } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { SummaryMetricsGrid } from "@/components/dashboard/SummaryMetricsGrid";
import { CashflowChartCard } from "@/components/dashboard/CashflowChartCard";
import { ExpenseBreakdownCard } from "@/components/dashboard/ExpenseBreakdownCard";
import { RecentTransactionsCard } from "@/components/dashboard/RecentTransactionsCard";
import { ActiveGoalsCard } from "@/components/dashboard/ActiveGoalsCard";
import { FadeIn } from "@/components/ui/MotionPrimitives";

export function DashboardView() {
  const { data, loading, error } = useFinanceWorkspace();

  const currency = data?.profile?.currency ?? "MXN";
  const locale = data?.profile?.locale ?? "es-MX";

  const accounts = useMemo(() => data?.accounts ?? [], [data?.accounts]);
  const transfers = useMemo(() => data?.transfers ?? [], [data?.transfers]);
  const categories = useMemo(() => data?.categories ?? [], [data?.categories]);
  const transactions = useMemo(
    () => data?.transactions ?? [],
    [data?.transactions]
  );
  const budgets = useMemo(() => data?.budgets ?? [], [data?.budgets]);
  const savingsGoals = useMemo(
    () => data?.savingsGoals ?? [],
    [data?.savingsGoals]
  );

  const referenceDate = useMemo(() => new Date(), []);

  const summary = useMemo(
    () =>
      calculateDashboardSummary(
        accounts,
        transactions,
        savingsGoals,
        referenceDate,
        transfers
      ),
    [accounts, transactions, savingsGoals, referenceDate, transfers]
  );

  const cashflowSeries = useMemo(
    () => buildMonthlyCashflowSeries(transactions, locale),
    [transactions, locale]
  );

  const expenseBreakdown = useMemo(
    () => buildCategoryExpenseBreakdown(transactions, categories, referenceDate),
    [transactions, categories, referenceDate]
  );

  const activeAccountsWithBalance = useMemo(
    () =>
      accounts
        .filter((a) => !a.isArchived)
        .map((a) => ({
          account: a,
          balance: calculateAccountBalance(a, transactions, transfers),
        })),
    [accounts, transactions, transfers]
  );

  const currentMonthAlerts = useMemo(() => {
    const monthPrefix = `${referenceDate.getFullYear()}-${String(
      referenceDate.getMonth() + 1
    ).padStart(2, "0")}`;
    const catMap = new Map(categories.map((c) => [c.id, c]));

    return budgets
      .filter((b) => b.month.startsWith(monthPrefix))
      .map((b) =>
        calculateBudgetStatus(b, transactions, catMap.get(b.categoryId) ?? null)
      )
      .filter((st) => st.isNearLimit || st.isExceeded)
      .sort((a, b) => b.percentage - a.percentage);
  }, [budgets, categories, referenceDate, transactions]);

  const projections = useMemo(
    () =>
      buildFinancialProjections({
        accounts,
        transactions,
        savingsGoals,
        transfers,
        monthsAhead: 3,
        referenceDate,
        locale,
      }),
    [accounts, transactions, savingsGoals, transfers, referenceDate, locale]
  );

  const smartAlerts = useMemo(() => {
    if (!data) return [];
    const stateMap = new Map<string, NotificationStatus>(
      Object.entries(data.notificationStates)
    );
    return buildSmartNotifications({
      accounts,
      categories,
      transactions,
      budgets,
      savingsGoals,
      transfers,
      recurringRules: data.recurringRules,
      preferences: data.preferences,
      stateMap,
      referenceDate,
      currency,
      locale,
    }).filter((n) => n.status === "unread");
  }, [
    data,
    accounts,
    categories,
    transactions,
    budgets,
    savingsGoals,
    transfers,
    referenceDate,
    currency,
    locale,
  ]);

  const prefs = data?.preferences;
  const greetingName =
    data?.profile?.fullName?.trim() ||
    data?.profile?.email?.split("@")[0] ||
    null;
  const headerSubtitle = formatFullDate(referenceDate, locale);
  const hasGoals = savingsGoals.length > 0;

  return (
    <>
      <PageHeader
        title={greetingName ? `Hola, ${greetingName}` : "Inicio"}
        subtitle={headerSubtitle}
        action={
          <div className="hidden items-center gap-2.5 lg:flex">
            <Link
              href="/movimientos?tab=programados"
              className="inline-flex min-h-10 items-center gap-2 rounded-[var(--radius-control)] border border-border-strong bg-surface px-3.5 py-2 text-sm font-medium text-ink shadow-[var(--shadow-card-flat)] transition-colors hover:bg-elevated"
            >
              <CalendarClock className="size-4 text-primary" aria-hidden="true" />
              <span>Programar periódico</span>
            </Link>
            <Link
              href="/movimientos"
              className="inline-flex min-h-10 items-center gap-2 rounded-[var(--radius-control)] bg-primary px-4 py-2 text-sm font-semibold text-white shadow-[var(--shadow-card-soft)] transition-colors hover:bg-forest"
            >
              <Plus className="size-4" aria-hidden="true" />
              <span>Registrar movimiento</span>
            </Link>
          </div>
        }
      />

      {error ? (
        <div
          role="alert"
          className="mb-6 rounded-[var(--radius-control)] border border-expense/30 bg-expense-soft px-4 py-3 text-sm font-medium text-expense"
        >
          {error}
        </div>
      ) : null}

      {loading ? (
        <div className="animate-pulse space-y-6" aria-busy="true" aria-label="Cargando resumen">
          <div className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-12">
            <div className="h-64 rounded-[var(--radius-card)] bg-forest/20 lg:col-span-5" />
            <div className="flex flex-col gap-4 lg:col-span-7">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
                <div className="h-32 rounded-[var(--radius-card)] border border-border-subtle bg-soft/60 sm:col-span-7" />
                <div className="h-32 rounded-[var(--radius-card)] border border-border-subtle bg-warm-soft/60 sm:col-span-5" />
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="h-28 rounded-[var(--radius-card)] border border-border-subtle bg-surface" />
                <div className="h-28 rounded-[var(--radius-card)] border border-border-subtle bg-surface" />
              </div>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="h-72 rounded-[var(--radius-card)] border border-border-subtle bg-surface lg:col-span-7" />
            <div className="h-72 rounded-[var(--radius-card)] border border-border-subtle bg-soft/50 lg:col-span-5" />
          </div>
        </div>
      ) : (
        <div className="space-y-4 sm:space-y-5">
          <SummaryMetricsGrid
            summary={summary}
            hasGoals={hasGoals}
            currency={currency}
            locale={locale}
          />

          {transactions.length === 0 ? (
            <div className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-12">
              <FadeIn delay={0.08} className="lg:col-span-5">
                <Card elevation="tinted" className="flex h-full flex-col">
                  <CardHeader
                    title="Tus cuentas"
                    description="Saldo actual disponible por cuenta"
                    action={
                      <Link
                        href="/cuentas"
                        className="inline-flex min-h-8 items-center rounded-full bg-surface px-3 py-1 text-xs font-semibold text-primary shadow-[var(--shadow-card-flat)] transition-colors hover:bg-primary hover:text-white"
                      >
                        Administrar
                      </Link>
                    }
                  />
                  {activeAccountsWithBalance.length === 0 ? (
                    <EmptyState
                      icon={Wallet}
                      title="Sin cuentas registradas"
                      description="Crea tu primera cuenta para empezar a registrar movimientos."
                      actionLabel="Ir a Cuentas"
                      actionHref="/cuentas"
                      compact
                      className="flex-1"
                    />
                  ) : (
                    <ul className="space-y-2.5">
                      {activeAccountsWithBalance.map(({ account, balance }) => (
                        <li
                          key={account.id}
                          className="flex items-center justify-between rounded-xl bg-surface/85 px-3.5 py-3 text-sm shadow-[var(--shadow-card-flat)]"
                        >
                          <span className="flex items-center gap-2.5 font-semibold text-ink">
                            <span
                              className="size-2.5 rounded-full ring-2 ring-white"
                              style={{ backgroundColor: account.color }}
                            />
                            {account.name}
                          </span>
                          <span
                            className={cn(
                              "font-display font-bold tracking-normal tabular-nums",
                              balance < 0 ? "text-expense" : "text-ink"
                            )}
                          >
                            {formatCurrency(balance, currency, locale)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </Card>
              </FadeIn>

              <FadeIn delay={0.12} className="lg:col-span-7">
                <ActiveGoalsCard
                  goals={savingsGoals}
                  savedBalance={summary.savedBalance}
                  currency={currency}
                  locale={locale}
                />
              </FadeIn>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-12">
                <FadeIn delay={0.08} className="lg:col-span-7">
                  <CashflowChartCard
                    data={cashflowSeries}
                    currency={currency}
                    locale={locale}
                  />
                </FadeIn>
                <FadeIn delay={0.12} className="lg:col-span-5">
                  <ExpenseBreakdownCard
                    data={expenseBreakdown}
                    currency={currency}
                    locale={locale}
                  />
                </FadeIn>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-12">
                <FadeIn delay={0.16} className="lg:col-span-7">
                  <RecentTransactionsCard
                    transactions={transactions}
                    accounts={accounts}
                    categories={categories}
                    currency={currency}
                    locale={locale}
                  />
                </FadeIn>
                <FadeIn delay={0.2} className="lg:col-span-5">
                  <ActiveGoalsCard
                    goals={savingsGoals}
                    savedBalance={summary.savedBalance}
                    currency={currency}
                    locale={locale}
                  />
                </FadeIn>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-12">
                <FadeIn delay={0.24} className="lg:col-span-5">
                  <Card elevation="subtle" className="flex h-full flex-col">
                    <CardHeader
                      title="Saldos de cuentas"
                      description="Disponibilidad actual por cuenta activa"
                      action={
                        <Link
                          href="/cuentas"
                          className="inline-flex min-h-8 items-center rounded-full bg-surface px-3 py-1 text-xs font-semibold text-primary shadow-[var(--shadow-card-flat)] transition-colors hover:bg-primary hover:text-white"
                        >
                          Administrar
                        </Link>
                      }
                    />
                    <ul className="space-y-2.5">
                      {activeAccountsWithBalance.map(({ account, balance }) => (
                        <li
                          key={account.id}
                          className="flex items-center justify-between rounded-xl border border-border-subtle bg-surface px-3.5 py-2.5 text-sm shadow-[var(--shadow-card-flat)]"
                        >
                          <span className="flex items-center gap-2.5 font-semibold text-ink">
                            <span
                              className="size-2.5 rounded-full"
                              style={{ backgroundColor: account.color }}
                            />
                            {account.name}
                          </span>
                          <span
                            className={cn(
                              "font-display font-bold tracking-normal tabular-nums",
                              balance < 0 ? "text-expense" : "text-ink"
                            )}
                          >
                            {formatCurrency(balance, currency, locale)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </Card>
                </FadeIn>

                <FadeIn delay={0.28} className="lg:col-span-7">
                  <Card elevation="base" className="flex h-full flex-col">
                    <CardHeader
                      title="Alertas de presupuestos"
                      description="Categorías cercanas al límite o excedidas este mes"
                      action={
                        <Link
                          href="/presupuestos"
                          className="inline-flex min-h-8 items-center rounded-full bg-soft px-3 py-1 text-xs font-semibold text-primary transition-colors hover:bg-primary hover:text-white"
                        >
                          Ver presupuestos
                        </Link>
                      }
                    />
                    {currentMonthAlerts.length === 0 ? (
                      <div className="flex flex-1 flex-col items-center justify-center gap-2 rounded-[var(--radius-card-sm)] border border-dashed border-secondary/35 bg-soft/45 px-5 py-8 text-center">
                        <CheckCircle2
                          className="size-6 text-primary"
                          aria-hidden="true"
                        />
                        <p className="text-sm font-medium text-forest">
                          {budgets.length === 0
                            ? "Aún no tienes presupuestos configurados este mes."
                            : "Todos tus presupuestos del mes están bajo control."}
                        </p>
                      </div>
                    ) : (
                      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        {currentMonthAlerts.map((alert) => (
                          <li
                            key={alert.budget.id}
                            className={cn(
                              "rounded-[var(--radius-card-sm)] border p-3.5",
                              alert.isExceeded
                                ? "border-expense/25 bg-expense-soft/60"
                                : "border-warm/30 bg-warm-soft/70"
                            )}
                          >
                            <div className="flex items-center justify-between gap-2 text-sm">
                              <span className="flex min-w-0 items-center gap-2 font-semibold text-ink">
                                <AlertTriangle
                                  className={cn(
                                    "size-4 shrink-0",
                                    alert.isExceeded
                                      ? "text-expense"
                                      : "text-warm-ink"
                                  )}
                                  aria-hidden="true"
                                />
                                <span className="truncate">
                                  {alert.category?.name ?? "Categoría"}
                                </span>
                              </span>
                              <span
                                className={cn(
                                  "font-display shrink-0 font-bold tabular-nums",
                                  alert.isExceeded
                                    ? "text-expense"
                                    : "text-warm-ink"
                                )}
                              >
                                {alert.percentage}%
                              </span>
                            </div>
                            <p className="mt-1.5 text-xs tabular-nums text-muted">
                              {formatCurrency(alert.spent, currency, locale)} de{" "}
                              {formatCurrency(
                                alert.budget.limitAmount,
                                currency,
                                locale
                              )}
                            </p>
                          </li>
                        ))}
                      </ul>
                    )}
                  </Card>
                </FadeIn>
              </div>
            </>
          )}

          {(prefs?.showProjectionsOnDashboard && projections.hasEnoughData) ||
          (prefs?.showSmartAlertsOnDashboard && smartAlerts.length > 0) ? (
            <div className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-12">
              {prefs?.showProjectionsOnDashboard &&
              projections.hasEnoughData ? (
                <FadeIn delay={0.32} className="lg:col-span-6">
                  <Card elevation="tinted" className="flex h-full flex-col">
                    <CardHeader
                      title="Proyección a 3 meses"
                      description={`Ritmo neto promedio: ${formatCurrency(projections.averageMonthlyNet, currency, locale)}/mes`}
                      action={
                        <Link
                          href="/analisis"
                          className="inline-flex min-h-8 items-center rounded-full bg-surface px-3 py-1 text-xs font-semibold text-primary shadow-[var(--shadow-card-flat)] transition-colors hover:bg-primary hover:text-white"
                        >
                          Ver análisis
                        </Link>
                      }
                    />
                    <ul className="space-y-2.5">
                      {projections.points.map((pt) => (
                        <li
                          key={pt.monthKey}
                          className="flex items-center justify-between rounded-xl bg-surface/85 px-3.5 py-2.5 text-sm shadow-[var(--shadow-card-flat)]"
                        >
                          <span className="flex items-center gap-2 font-semibold capitalize text-ink">
                            <TrendingUp
                              className="size-4 text-primary"
                              aria-hidden="true"
                            />
                            {pt.label}
                          </span>
                          <span className="font-display font-bold tracking-normal tabular-nums text-primary">
                            {formatCurrency(
                              pt.projectedNetWorth,
                              currency,
                              locale
                            )}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </Card>
                </FadeIn>
              ) : null}

              {prefs?.showSmartAlertsOnDashboard && smartAlerts.length > 0 ? (
                <FadeIn
                  delay={0.36}
                  className={
                    prefs?.showProjectionsOnDashboard &&
                    projections.hasEnoughData
                      ? "lg:col-span-6"
                      : "lg:col-span-12"
                  }
                >
                  <Card elevation="raised" className="flex h-full flex-col">
                    <CardHeader
                      title="Notificaciones inteligentes"
                      description="Alertas activas que requieren tu atención"
                      action={
                        <Link
                          href="/notificaciones"
                          className="inline-flex min-h-8 items-center rounded-full bg-soft px-3 py-1 text-xs font-semibold text-primary transition-colors hover:bg-primary hover:text-white"
                        >
                          Ver todas ({smartAlerts.length})
                        </Link>
                      }
                    />
                    <ul className="space-y-2.5">
                      {smartAlerts.slice(0, 3).map((alert) => (
                        <li
                          key={alert.key}
                          className="flex items-start gap-3 rounded-[var(--radius-card-sm)] border border-border-subtle bg-elevated p-3.5 text-sm"
                        >
                          <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-soft text-primary">
                            <Bell className="size-4" aria-hidden="true" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="font-semibold text-ink">
                              {alert.title}
                            </p>
                            <p className="mt-0.5 text-xs leading-relaxed text-muted">
                              {alert.message}
                            </p>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </Card>
                </FadeIn>
              ) : null}
            </div>
          ) : null}
        </div>
      )}
    </>
  );
}
