"use client";

import { useMemo } from "react";
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Coffee,
  Info,
  Repeat,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  buildCategoryExpenseBreakdown,
  buildMonthlyCashflowSeries,
  calculateDashboardSummary,
} from "@/lib/domain/finance";
import { buildFinancialAnalysisReport } from "@/lib/domain/insights";
import { buildFinancialProjections } from "@/lib/domain/projections";
import { useFinanceWorkspace } from "@/lib/data/useFinanceWorkspace";
import { formatCurrency, formatShortDate } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { CashflowChartCard } from "@/components/dashboard/CashflowChartCard";
import { ExpenseBreakdownCard } from "@/components/dashboard/ExpenseBreakdownCard";
import { FadeIn } from "@/components/ui/MotionPrimitives";

export function AnalysisView() {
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

  const report = useMemo(
    () =>
      buildFinancialAnalysisReport({
        accounts,
        categories,
        transactions,
        budgets,
        savingsGoals,
        transfers,
        referenceDate,
        currency,
        locale,
      }),
    [
      accounts,
      categories,
      transactions,
      budgets,
      savingsGoals,
      transfers,
      referenceDate,
      currency,
      locale,
    ]
  );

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

  return (
    <>
      <PageHeader
        title="Análisis"
        subtitle="Tasa de ahorro, gastos recurrentes, gastos hormiga, proyecciones e insights automáticos"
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
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-64 animate-pulse rounded-2xl border border-border bg-surface"
            />
          ))}
        </div>
      ) : transactions.length === 0 ? (
        <Card>
          <EmptyState
            icon={BarChart3}
            title="No hay datos suficientes para analizar"
            description="Nuvia solo muestra métricas, proyecciones e insights basados en tus registros reales. Registra tus primeros movimientos para desbloquear este análisis."
            actionLabel="Ir a Movimientos"
            actionHref="/movimientos"
          />
        </Card>
      ) : (
        <div className="space-y-5">
          {/* KPIs de análisis */}
          <FadeIn delay={0.04}>
            <div className="grid grid-cols-2 gap-3.5 sm:gap-4 lg:grid-cols-4">
              <Card elevation="tinted" className="p-4 sm:p-5">
                <p className="text-xs font-medium text-muted">
                  Tasa de ahorro del mes
                </p>
                <p
                  className={cn(
                    "font-display mt-2 text-2xl font-bold tabular-nums",
                    report.savingsRatePct !== null && report.savingsRatePct < 0
                      ? "text-expense"
                      : "text-primary"
                  )}
                >
                  {report.savingsRatePct !== null
                    ? `${report.savingsRatePct}%`
                    : "N/D"}
                </p>
                <p className="mt-1 text-xs tabular-nums text-muted">
                  Balance: {formatCurrency(summary.monthlyBalance, currency, locale)}
                </p>
              </Card>

              <Card elevation="base" className="p-4 sm:p-5">
                <p className="text-xs font-medium text-muted">
                  Gasto mensual estimado
                </p>
                <p className="font-display mt-2 text-2xl font-bold tabular-nums text-ink">
                  {report.projectedMonthExpenses !== null
                    ? formatCurrency(
                        report.projectedMonthExpenses,
                        currency,
                        locale
                      )
                    : "N/D"}
                </p>
                <p className="mt-1 text-xs text-muted">
                  Al ritmo diario actual
                </p>
              </Card>

              <Card elevation="base" className="p-4 sm:p-5">
                <p className="text-xs font-medium text-muted">
                  Recurrentes detectados
                </p>
                <p className="font-display mt-2 text-2xl font-bold tabular-nums text-ink">
                  {formatCurrency(report.monthlyRecurringTotal, currency, locale)}
                </p>
                <p className="mt-1 text-xs text-muted">
                  {report.recurringExpenses.length}{" "}
                  {report.recurringExpenses.length === 1
                    ? "patrón"
                    : "patrones"}
                </p>
              </Card>

              <Card elevation="warm" className="p-4 sm:p-5">
                <p className="text-xs font-medium text-muted">
                  Gastos hormiga del mes
                </p>
                <p className="font-display mt-2 text-2xl font-bold tabular-nums text-expense">
                  {formatCurrency(
                    report.antExpenses.totalAmount,
                    currency,
                    locale
                  )}
                </p>
                <p className="mt-1 text-xs tabular-nums text-muted">
                  {report.antExpenses.count} compras ≤{" "}
                  {formatCurrency(
                    report.antExpenses.thresholdAmount,
                    currency,
                    locale
                  )}
                </p>
              </Card>
            </div>
          </FadeIn>

          {/* Insights automáticos */}
          {report.insights.length > 0 ? (
            <Card>
              <CardHeader
                title="Insights automáticos"
                description="Observaciones deterministas generadas a partir de tus movimientos y presupuestos reales"
              />
              <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {report.insights.map((insight) => (
                  <li
                    key={insight.id}
                    className="flex items-start gap-3 rounded-xl border border-border bg-background/60 p-4"
                  >
                    <span
                      className={cn(
                        "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg",
                        insight.tone === "positive" && "bg-soft text-primary",
                        insight.tone === "warning" &&
                          "bg-expense/10 text-expense",
                        insight.tone === "neutral" && "bg-surface text-muted"
                      )}
                    >
                      {insight.tone === "positive" ? (
                        <CheckCircle2 className="size-4" aria-hidden="true" />
                      ) : insight.tone === "warning" ? (
                        <AlertTriangle className="size-4" aria-hidden="true" />
                      ) : (
                        <Info className="size-4" aria-hidden="true" />
                      )}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-ink">
                        {insight.title}
                      </p>
                      <p className="mt-0.5 text-xs leading-relaxed text-muted">
                        {insight.detail}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}

          {/* Gráficas */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <CashflowChartCard
                data={cashflowSeries}
                currency={currency}
                locale={locale}
              />
            </div>
            <div className="lg:col-span-5">
              <ExpenseBreakdownCard
                data={expenseBreakdown}
                currency={currency}
                locale={locale}
              />
            </div>
          </div>

          {/* Recurrentes y Hormiga */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader
                title="Gastos recurrentes"
                description="Cargos repetidos con importes consistentes"
                action={
                  <Repeat className="size-4 text-muted" aria-hidden="true" />
                }
              />
              {report.recurringExpenses.length === 0 ? (
                <p className="text-sm text-muted">
                  Aún no hay suficientes repeticiones para detectar gastos
                  recurrentes.
                </p>
              ) : (
                <ul className="divide-y divide-border/70">
                  {report.recurringExpenses.map((item) => (
                    <li
                      key={item.key}
                      className="flex items-center justify-between py-2.5 first:pt-0 last:pb-0 text-sm"
                    >
                      <div>
                        <p className="font-medium text-ink">
                          {item.description}
                        </p>
                        <p className="text-xs text-muted">
                          {item.categoryName} · {item.occurrences} registros ·
                          Último: {formatShortDate(item.lastDate, locale)}
                        </p>
                      </div>
                      <span className="font-semibold tabular-nums text-ink">
                        ~{formatCurrency(item.averageAmount, currency, locale)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card>
              <CardHeader
                title="Detalle de gastos hormiga"
                description={`Compras menores o iguales a ${formatCurrency(report.antExpenses.thresholdAmount, currency, locale)} en el mes`}
                action={
                  <Coffee className="size-4 text-muted" aria-hidden="true" />
                }
              />
              {report.antExpenses.topItems.length === 0 ? (
                <p className="text-sm text-muted">
                  No se detectaron gastos hormiga en el mes actual.
                </p>
              ) : (
                <ul className="divide-y divide-border/70">
                  {report.antExpenses.topItems.map((item) => (
                    <li
                      key={item.description}
                      className="flex items-center justify-between py-2.5 first:pt-0 last:pb-0 text-sm"
                    >
                      <div>
                        <p className="font-medium text-ink">
                          {item.description}
                        </p>
                        <p className="text-xs text-muted">
                          {item.occurrences}{" "}
                          {item.occurrences === 1 ? "vez" : "veces"} este mes
                        </p>
                      </div>
                      <span className="font-semibold tabular-nums text-expense">
                        {formatCurrency(item.totalAmount, currency, locale)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>

          <Card>
            <CardHeader
              title="Evolución del flujo neto mensual"
              description="Diferencia mensual entre ingresos y gastos"
            />
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={cashflowSeries}
                  margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#E6EAE7"
                  />
                  <XAxis
                    dataKey="label"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#89918C", fontSize: 12 }}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#89918C", fontSize: 12 }}
                  />
                  <Tooltip
                    formatter={(value) =>
                      formatCurrency(Number(value ?? 0), currency, locale)
                    }
                  />
                  <Area
                    type="monotone"
                    dataKey="net"
                    name="Balance neto"
                    stroke="#174C3C"
                    fill="#EAF3ED"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>

          {projections.hasEnoughData ? (
            <Card>
              <CardHeader
                title="Proyecciones financieras (próximos 3 meses)"
                description={`Estimación determinista basada en tus últimos ${projections.monthsAnalyzed} mes(es) reales · Promedio neto mensual: ${formatCurrency(projections.averageMonthlyNet, currency, locale)}`}
              />
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <div className="h-60 lg:col-span-7">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={projections.points}
                      margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        vertical={false}
                        stroke="#E6EAE7"
                      />
                      <XAxis
                        dataKey="label"
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: "#89918C", fontSize: 12 }}
                      />
                      <YAxis
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: "#89918C", fontSize: 12 }}
                      />
                      <Tooltip
                        formatter={(value) =>
                          formatCurrency(Number(value ?? 0), currency, locale)
                        }
                      />
                      <Area
                        type="monotone"
                        dataKey="projectedNetWorth"
                        name="Patrimonio proyectado"
                        stroke="#72A88A"
                        fill="#EAF3ED"
                        strokeWidth={2}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>

                <ul className="divide-y divide-border/70 lg:col-span-5">
                  {projections.points.map((pt) => (
                    <li
                      key={pt.monthKey}
                      className="flex items-center justify-between py-3 first:pt-0 last:pb-0 text-sm"
                    >
                      <div>
                        <p className="font-semibold capitalize text-ink">
                          {pt.label}
                        </p>
                        <p className="text-xs tabular-nums text-muted">
                          Ingresos ~
                          {formatCurrency(pt.projectedIncome, currency, locale)}{" "}
                          · Gastos ~
                          {formatCurrency(
                            pt.projectedExpenses,
                            currency,
                            locale
                          )}
                        </p>
                      </div>
                      <span className="font-semibold tabular-nums text-primary">
                        {formatCurrency(pt.projectedNetWorth, currency, locale)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </Card>
          ) : null}
        </div>
      )}
    </>
  );
}
