import Link from "next/link";
import {
  ArrowUpRight,
  Landmark,
  PiggyBank,
  Scale,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import type { DashboardSummary } from "@/lib/domain/types";
import { formatCurrency } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";
import { Card } from "@/components/ui/Card";
import { FadeIn } from "@/components/ui/MotionPrimitives";

interface SummaryMetricsGridProps {
  summary: DashboardSummary;
  currency?: string;
  locale?: string;
}

function DeltaPill({
  changePct,
  inverse = false,
}: {
  changePct: number | null;
  inverse?: boolean;
}) {
  if (changePct === null) return null;
  const isPositive = changePct >= 0;
  const isGood = inverse ? !isPositive : isPositive;

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums",
        isGood ? "bg-soft text-primary" : "bg-expense/12 text-expense"
      )}
    >
      {changePct > 0 ? "+" : ""}
      {changePct}%
    </span>
  );
}

export function SummaryMetricsGrid({
  summary,
  currency = "MXN",
  locale = "es-MX",
}: SummaryMetricsGridProps) {
  return (
    <section aria-label="Resumen financiero">
      <div className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-12">
        {/* Hero Card: Patrimonio Total */}
        <FadeIn className="lg:col-span-5">
          <div className="relative flex h-full flex-col justify-between overflow-hidden rounded-2xl bg-forest p-6 text-white shadow-[0_10px_28px_-10px_rgba(17,56,45,0.45)]">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -end-10 -top-10 size-44 rounded-full bg-secondary/20 blur-2xl"
            />

            <div className="relative">
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-2 text-xs font-medium tracking-wide text-white/75 uppercase">
                  <Landmark className="size-4 text-secondary" aria-hidden="true" />
                  Patrimonio total
                </span>
                <Link
                  href="/cuentas"
                  className="inline-flex items-center gap-1 rounded-full bg-white/12 px-2.5 py-1 text-xs font-medium text-white/90 transition-colors hover:bg-white/20"
                >
                  <span>Cuentas</span>
                  <ArrowUpRight className="size-3.5" aria-hidden="true" />
                </Link>
              </div>

              <p className="mt-4 text-3xl font-semibold tracking-tight tabular-nums sm:text-4xl">
                {formatCurrency(summary.totalNetWorth, currency, locale)}
              </p>
              <p className="mt-1 text-xs text-white/65">
                {summary.hasData
                  ? "Suma consolidada de tus cuentas activas"
                  : "Crea tu primera cuenta para comenzar"}
              </p>
            </div>

            <div className="relative mt-6 grid grid-cols-2 gap-4 border-t border-white/12 pt-4">
              <div>
                <p className="text-[11px] font-medium text-white/60 uppercase">
                  Disponible
                </p>
                <p className="mt-0.5 text-base font-semibold tabular-nums text-white sm:text-lg">
                  {formatCurrency(summary.availableBalance, currency, locale)}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-medium text-white/60 uppercase">
                  En ahorro
                </p>
                <p className="mt-0.5 text-base font-semibold tabular-nums text-secondary sm:text-lg">
                  {formatCurrency(summary.savedBalance, currency, locale)}
                </p>
              </div>
            </div>
          </div>
        </FadeIn>

        {/* 2x2 Secondary KPIs */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
          <FadeIn delay={0.05}>
            <Card className="flex h-full flex-col justify-between p-5 hover:border-secondary/40">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-muted">
                  Ingresos del mes
                </span>
                <span className="flex size-8 items-center justify-center rounded-xl bg-soft text-primary">
                  <TrendingUp className="size-4" aria-hidden="true" />
                </span>
              </div>
              <div className="mt-3 flex items-baseline justify-between gap-2">
                <p className="text-2xl font-semibold tracking-tight tabular-nums text-ink">
                  {formatCurrency(summary.monthlyIncome, currency, locale)}
                </p>
                <DeltaPill changePct={summary.incomeChangePct} />
              </div>
              <p className="mt-1.5 text-xs text-muted">
                {summary.previousMonthIncome !== null
                  ? `Mes anterior: ${formatCurrency(summary.previousMonthIncome, currency, locale)}`
                  : "Sin comparativa previa"}
              </p>
            </Card>
          </FadeIn>

          <FadeIn delay={0.1}>
            <Card className="flex h-full flex-col justify-between p-5 hover:border-secondary/40">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-muted">
                  Gastos del mes
                </span>
                <span className="flex size-8 items-center justify-center rounded-xl bg-expense/12 text-expense">
                  <TrendingDown className="size-4" aria-hidden="true" />
                </span>
              </div>
              <div className="mt-3 flex items-baseline justify-between gap-2">
                <p
                  className={cn(
                    "text-2xl font-semibold tracking-tight tabular-nums",
                    summary.monthlyExpenses > 0 ? "text-expense" : "text-ink"
                  )}
                >
                  {formatCurrency(summary.monthlyExpenses, currency, locale)}
                </p>
                <DeltaPill changePct={summary.expenseChangePct} inverse />
              </div>
              <p className="mt-1.5 text-xs text-muted">
                {summary.previousMonthExpenses !== null
                  ? `Mes anterior: ${formatCurrency(summary.previousMonthExpenses, currency, locale)}`
                  : "Sin comparativa previa"}
              </p>
            </Card>
          </FadeIn>

          <FadeIn delay={0.15}>
            <Card className="flex h-full flex-col justify-between p-5 hover:border-secondary/40">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-muted">
                  Balance del mes
                </span>
                <span className="flex size-8 items-center justify-center rounded-xl bg-background text-ink">
                  <Scale className="size-4" aria-hidden="true" />
                </span>
              </div>
              <p
                className={cn(
                  "mt-3 text-2xl font-semibold tracking-tight tabular-nums",
                  summary.monthlyBalance < 0
                    ? "text-expense"
                    : summary.monthlyBalance > 0
                      ? "text-primary"
                      : "text-ink"
                )}
              >
                {summary.monthlyBalance > 0 ? "+" : ""}
                {formatCurrency(summary.monthlyBalance, currency, locale)}
              </p>
              <p className="mt-1.5 text-xs text-muted">
                Ingresos menos gastos del mes
              </p>
            </Card>
          </FadeIn>

          <FadeIn delay={0.2}>
            <Card className="flex h-full flex-col justify-between p-5 hover:border-secondary/40">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-muted">
                  Asignado a metas
                </span>
                <span className="flex size-8 items-center justify-center rounded-xl bg-soft text-primary">
                  <PiggyBank className="size-4" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-3 text-2xl font-semibold tracking-tight tabular-nums text-ink">
                {formatCurrency(summary.goalsAllocatedTotal, currency, locale)}
              </p>
              <p className="mt-1.5 text-xs text-muted">
                Progreso acumulado en objetivos
              </p>
            </Card>
          </FadeIn>
        </div>
      </div>
    </section>
  );
}
