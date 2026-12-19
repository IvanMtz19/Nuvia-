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
import { AnimatedAmount, FadeIn } from "@/components/ui/MotionPrimitives";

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
  const positiveAvailable = Math.max(0, summary.availableBalance);
  const positiveSaved = Math.max(0, summary.savedBalance);
  const totalPositive = positiveAvailable + positiveSaved;
  const availablePct =
    totalPositive > 0 ? Math.round((positiveAvailable / totalPositive) * 100) : 100;
  const savedPct = totalPositive > 0 ? 100 - availablePct : 0;

  return (
    <section aria-label="Resumen financiero">
      <div className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-12">
        {/* Hero Card: Patrimonio Total */}
        <FadeIn className="lg:col-span-5">
          <div className="relative flex h-full flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-br from-primary via-forest to-forest-deep p-6 text-white shadow-[0_14px_34px_-12px_rgba(9,36,29,0.5)]">
            {/* Textura orgánica sutil */}
            <svg
              aria-hidden="true"
              viewBox="0 0 360 220"
              className="pointer-events-none absolute inset-0 size-full opacity-[0.14]"
              fill="none"
            >
              <path
                d="M-20 180 C 60 120, 140 200, 220 130 C 280 78, 320 110, 390 40"
                stroke="#8BE0BA"
                strokeWidth="2"
              />
              <path
                d="M-20 205 C 70 145, 160 220, 250 150 C 310 102, 340 130, 390 70"
                stroke="#8BE0BA"
                strokeWidth="1.5"
              />
              <circle cx="315" cy="36" r="68" fill="#8BE0BA" opacity="0.18" />
            </svg>

            <div className="relative">
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-2 text-xs font-medium tracking-wider text-white/80 uppercase">
                  <Landmark className="size-4 text-mint" aria-hidden="true" />
                  Patrimonio total
                </span>
                <Link
                  href="/cuentas"
                  className="inline-flex min-h-8 items-center gap-1 rounded-full bg-white/12 px-3 py-1 text-xs font-medium text-white transition-colors hover:bg-white/20"
                >
                  <span>Cuentas</span>
                  <ArrowUpRight className="size-3.5" aria-hidden="true" />
                </Link>
              </div>

              <p className="font-display mt-4 text-3xl font-semibold tracking-tight tabular-nums sm:text-[38px]">
                <AnimatedAmount
                  value={summary.totalNetWorth}
                  format={(n) => formatCurrency(n, currency, locale)}
                />
              </p>

              {/* Barra de proporción Disponible vs En ahorro */}
              <div className="mt-5 space-y-2">
                <div className="flex items-center justify-between text-[11px] font-medium text-white/75">
                  <span>Distribución de liquidez</span>
                  <span className="tabular-nums">
                    {availablePct}% disp. · {savedPct}% ahorro
                  </span>
                </div>
                <div className="flex h-2 w-full overflow-hidden rounded-full bg-white/15">
                  <div
                    className="h-full bg-mint transition-[width] duration-500"
                    style={{ width: `${availablePct}%` }}
                  />
                  {savedPct > 0 ? (
                    <div
                      className="h-full bg-warm transition-[width] duration-500"
                      style={{ width: `${savedPct}%` }}
                    />
                  ) : null}
                </div>
              </div>
            </div>

            <div className="relative mt-6 grid grid-cols-2 gap-4 border-t border-white/15 pt-4">
              <div>
                <p className="flex items-center gap-1.5 text-[11px] font-medium text-white/70 uppercase">
                  <span className="size-2 rounded-full bg-mint" />
                  Disponible
                </p>
                <p className="font-display mt-0.5 text-base font-semibold tabular-nums text-white sm:text-lg">
                  {formatCurrency(summary.availableBalance, currency, locale)}
                </p>
              </div>
              <div>
                <p className="flex items-center gap-1.5 text-[11px] font-medium text-white/70 uppercase">
                  <span className="size-2 rounded-full bg-warm" />
                  En ahorro
                </p>
                <p className="font-display mt-0.5 text-base font-semibold tabular-nums text-mint sm:text-lg">
                  {formatCurrency(summary.savedBalance, currency, locale)}
                </p>
              </div>
            </div>
          </div>
        </FadeIn>

        {/* 2x2 Secondary KPIs */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
          <FadeIn delay={0.05}>
            <Card
              elevation="raised"
              className="flex h-full flex-col justify-between p-5 hover:-translate-y-0.5 hover:border-secondary/50"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-muted">
                  Ingresos del mes
                </span>
                <span className="flex size-8 items-center justify-center rounded-xl bg-soft text-primary">
                  <TrendingUp className="size-4" aria-hidden="true" />
                </span>
              </div>
              <div className="mt-3 flex items-baseline justify-between gap-2">
                <p className="font-display text-2xl font-semibold tracking-tight tabular-nums text-ink">
                  <AnimatedAmount
                    value={summary.monthlyIncome}
                    format={(n) => formatCurrency(n, currency, locale)}
                  />
                </p>
                <DeltaPill changePct={summary.incomeChangePct} />
              </div>
              {summary.previousMonthIncome !== null ? (
                <p className="mt-1.5 text-xs text-muted">
                  Mes anterior:{" "}
                  {formatCurrency(summary.previousMonthIncome, currency, locale)}
                </p>
              ) : (
                <p className="mt-1.5 text-xs text-muted">Entradas del periodo</p>
              )}
            </Card>
          </FadeIn>

          <FadeIn delay={0.1}>
            <Card
              elevation="raised"
              className="flex h-full flex-col justify-between p-5 hover:-translate-y-0.5 hover:border-expense/40"
            >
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
                    "font-display text-2xl font-semibold tracking-tight tabular-nums",
                    summary.monthlyExpenses > 0 ? "text-expense" : "text-ink"
                  )}
                >
                  <AnimatedAmount
                    value={summary.monthlyExpenses}
                    format={(n) => formatCurrency(n, currency, locale)}
                  />
                </p>
                <DeltaPill changePct={summary.expenseChangePct} inverse />
              </div>
              {summary.previousMonthExpenses !== null ? (
                <p className="mt-1.5 text-xs text-muted">
                  Mes anterior:{" "}
                  {formatCurrency(
                    summary.previousMonthExpenses,
                    currency,
                    locale
                  )}
                </p>
              ) : (
                <p className="mt-1.5 text-xs text-muted">Salidas del periodo</p>
              )}
            </Card>
          </FadeIn>

          <FadeIn delay={0.15}>
            <Card
              elevation="tinted"
              className="flex h-full flex-col justify-between p-5 hover:-translate-y-0.5 hover:border-secondary/50"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-muted">
                  Balance del mes
                </span>
                <span className="flex size-8 items-center justify-center rounded-xl bg-surface text-ink shadow-xs">
                  <Scale className="size-4" aria-hidden="true" />
                </span>
              </div>
              <p
                className={cn(
                  "font-display mt-3 text-2xl font-semibold tracking-tight tabular-nums",
                  summary.monthlyBalance < 0
                    ? "text-expense"
                    : summary.monthlyBalance > 0
                      ? "text-primary"
                      : "text-ink"
                )}
              >
                {summary.monthlyBalance > 0 ? "+" : ""}
                <AnimatedAmount
                  value={summary.monthlyBalance}
                  format={(n) => formatCurrency(n, currency, locale)}
                />
              </p>
              <p className="mt-1.5 text-xs text-muted">
                Flujo neto mensual
              </p>
            </Card>
          </FadeIn>

          <FadeIn delay={0.2}>
            <Card
              elevation="raised"
              className="flex h-full flex-col justify-between p-5 hover:-translate-y-0.5 hover:border-warm/50"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-muted">
                  Asignado a metas
                </span>
                <span className="flex size-8 items-center justify-center rounded-xl bg-warm-soft text-warm">
                  <PiggyBank className="size-4" aria-hidden="true" />
                </span>
              </div>
              <p className="font-display mt-3 text-2xl font-semibold tracking-tight tabular-nums text-ink">
                <AnimatedAmount
                  value={summary.goalsAllocatedTotal}
                  format={(n) => formatCurrency(n, currency, locale)}
                />
              </p>
              <p className="mt-1.5 text-xs text-muted">
                Progreso en objetivos
              </p>
            </Card>
          </FadeIn>
        </div>
      </div>
    </section>
  );
}
