"use client";

import { useMemo } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Bell,
  CalendarClock,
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
import { formatCurrency } from "@/lib/utils/format";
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

  return (
    <>
      <PageHeader
        title={greetingName ? `Hola, ${greetingName}` : "Inicio"}
        subtitle={
          summary.hasData
            ? `Balance del mes: ${formatCurrency(summary.monthlyBalance, currency, locale)}`
            : "Resumen general de tus finanzas personales"
        }
        action={
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/movimientos?tab=programados"
              className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-border bg-surface px-3.5 py-2 text-sm font-medium text-ink transition-colors hover:bg-background"
            >
              <CalendarClock className="size-4 text-primary" aria-hidden="true" />
              <span>Programar periódico</span>
            </Link>
            <Link
              href="/movimientos"
              className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-primary/90"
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
          className="mb-6 rounded-xl border border-expense/30 bg-expense/10 px-4 py-3 text-sm text-expense"
        >
          {error}
        </div>
      ) : null}

      {loading ? (
        <div className="space-y-6 animate-pulse">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="h-56 rounded-2xl bg-forest/20 lg:col-span-5" />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
              {Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="h-26 rounded-2xl border border-border bg-surface"
                />
              ))}
            </div>
          </div>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="h-72 rounded-2xl border border-border bg-surface lg:col-span-6" />
            <div className="h-72 rounded-2xl border border-border bg-surface lg:col-span-6" />
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <SummaryMetricsGrid
            summary={summary}
            currency={currency}
            locale={locale}
          />

          {transactions.length === 0 ? (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <FadeIn delay={0.08} className="lg:col-span-6">
                <Card className="flex h-full flex-col">
                  <CardHeader
                    title="Tus cuentas"
                    description="Saldo actual disponible por cuenta"
                    action={
                      <Link
                        href="/cuentas"
                        className="text-sm font-medium text-primary hover:underline"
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
                    <ul className="divide-y divide-border/70">
                      {activeAccountsWithBalance.map(({ account, balance }) => (
                        <li
                          key={account.id}
                          className="flex items-center justify-between py-3 first:pt-0 last:pb-0 text-sm"
                        >
                          <span className="flex items-center gap-2.5 font-medium text-ink">
                            <span
                              className="size-2.5 rounded-full"
                              style={{ backgroundColor: account.color }}
                            />
                            {account.name}
                          </span>
                          <span
                            className={cn(
                              "font-semibold tabular-nums",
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

              <FadeIn delay={0.12} className="lg:col-span-6">
                <ActiveGoalsCard
                  goals={savingsGoals}
                  currency={currency}
                  locale={locale}
                />
              </FadeIn>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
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

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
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
                    currency={currency}
                    locale={locale}
                  />
                </FadeIn>
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <FadeIn delay={0.24} className="lg:col-span-6">
                  <Card className="flex h-full flex-col">
                    <CardHeader
                      title="Saldos de cuentas"
                      description="Disponibilidad actual por cuenta activa"
                      action={
                        <Link
                          href="/cuentas"
                          className="text-sm font-medium text-primary hover:underline"
                        >
                          Administrar
                        </Link>
                      }
                    />
                    <ul className="divide-y divide-border/70">
                      {activeAccountsWithBalance.map(({ account, balance }) => (
                        <li
                          key={account.id}
                          className="flex items-center justify-between py-2.5 first:pt-0 last:pb-0 text-sm"
                        >
                          <span className="flex items-center gap-2.5 font-medium text-ink">
                            <span
                              className="size-2.5 rounded-full"
                              style={{ backgroundColor: account.color }}
                            />
                            {account.name}
                          </span>
                          <span
                            className={cn(
                              "font-semibold tabular-nums",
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

                <FadeIn delay={0.28} className="lg:col-span-6">
                  <Card className="flex h-full flex-col">
                    <CardHeader
                      title="Alertas de presupuestos"
                      description="Categorías cercanas al límite o excedidas este mes"
                      action={
                        <Link
                          href="/presupuestos"
                          className="text-sm font-medium text-primary hover:underline"
                        >
                          Ver presupuestos
                        </Link>
                      }
                    />
                    {currentMonthAlerts.length === 0 ? (
                      <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-border bg-background/60 px-5 py-8 text-center">
                        <p className="text-sm text-muted">
                          {budgets.length === 0
                            ? "Aún no tienes presupuestos configurados este mes."
                            : "Todos tus presupuestos del mes están bajo control."}
                        </p>
                      </div>
                    ) : (
                      <ul className="space-y-3">
                        {currentMonthAlerts.map((alert) => (
                          <li
                            key={alert.budget.id}
                            className="rounded-xl border border-border bg-background/70 p-3.5"
                          >
                            <div className="flex items-center justify-between text-sm">
                              <span className="flex items-center gap-2 font-medium text-ink">
                                <AlertTriangle
                                  className={cn(
                                    "size-4",
                                    alert.isExceeded
                                      ? "text-expense"
                                      : "text-amber-600"
                                  )}
                                  aria-hidden="true"
                                />
                                {alert.category?.name ?? "Categoría"}
                              </span>
                              <span
                                className={cn(
                                  "font-semibold tabular-nums",
                                  alert.isExceeded
                                    ? "text-expense"
                                    : "text-amber-700"
                                )}
                              >
                                {alert.percentage}%
                              </span>
                            </div>
                            <p className="mt-1 text-xs tabular-nums text-muted">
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
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {prefs?.showProjectionsOnDashboard &&
              projections.hasEnoughData ? (
                <FadeIn delay={0.32} className="lg:col-span-6">
                  <Card className="flex h-full flex-col">
                    <CardHeader
                      title="Proyección a 3 meses"
                      description={`Ritmo neto promedio: ${formatCurrency(projections.averageMonthlyNet, currency, locale)}/mes`}
                      action={
                        <Link
                          href="/analisis"
                          className="text-sm font-medium text-primary hover:underline"
                        >
                          Ver análisis
                        </Link>
                      }
                    />
                    <ul className="divide-y divide-border/70">
                      {projections.points.map((pt) => (
                        <li
                          key={pt.monthKey}
                          className="flex items-center justify-between py-2.5 first:pt-0 last:pb-0 text-sm"
                        >
                          <span className="flex items-center gap-2 font-medium capitalize text-ink">
                            <TrendingUp
                              className="size-4 text-primary"
                              aria-hidden="true"
                            />
                            {pt.label}
                          </span>
                          <span className="font-semibold tabular-nums text-primary">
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
                  <Card className="flex h-full flex-col">
                    <CardHeader
                      title="Notificaciones inteligentes"
                      description="Alertas activas que requieren tu atención"
                      action={
                        <Link
                          href="/notificaciones"
                          className="text-sm font-medium text-primary hover:underline"
                        >
                          Ver todas ({smartAlerts.length})
                        </Link>
                      }
                    />
                    <ul className="space-y-2.5">
                      {smartAlerts.slice(0, 3).map((alert) => (
                        <li
                          key={alert.key}
                          className="flex items-start gap-3 rounded-xl border border-border bg-background/70 p-3 text-sm"
                        >
                          <Bell
                            className="mt-0.5 size-4 shrink-0 text-primary"
                            aria-hidden="true"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="font-medium text-ink">
                              {alert.title}
                            </p>
                            <p className="text-xs text-muted">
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
