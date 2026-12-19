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
import {
  OrganicWaveBackdrop,
  SubtleGridPattern,
} from "@/components/dashboard/DashboardVisuals";

interface SummaryMetricsGridProps {
  summary: DashboardSummary;
  hasGoals?: boolean;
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
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold tabular-nums",
        isGood ? "bg-soft text-primary" : "bg-expense-soft text-expense"
      )}
    >
      {changePct > 0 ? "+" : ""}
      {changePct}%
    </span>
  );
}

export function SummaryMetricsGrid({
  summary,
  hasGoals = false,
  currency = "MXN",
  locale = "es-MX",
}: SummaryMetricsGridProps) {
  const positiveAvailable = Math.max(0, summary.availableBalance);
  const positiveSaved = Math.max(0, summary.savedBalance);
  const totalPositive = positiveAvailable + positiveSaved;
  const availablePct =
    totalPositive > 0
      ? Math.round((positiveAvailable / totalPositive) * 100)
      : 100;
  const savedPct = totalPositive > 0 ? 100 - availablePct : 0;

  const hasAssignedGoals = hasGoals && summary.goalsAllocatedTotal > 0;
  const unassignedSavings = Math.max(
    0,
    summary.savedBalance - summary.goalsAllocatedTotal
  );
  const savingsSlotLabel = hasAssignedGoals ? "En ahorro" : "Ahorro sin asignar";

  const isBalancePositive = summary.monthlyBalance > 0;
  const isBalanceNegative = summary.monthlyBalance < 0;

  return (
    <section aria-label="Resumen financiero">
      <div className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-12">
        {/* Hero Card: Patrimonio Total */}
        <FadeIn className="lg:col-span-5">
          <div className="nuvia-hero-surface relative flex h-full flex-col justify-between overflow-hidden p-6 text-white sm:p-7">
            {/* Textura botánica generada con Nano Banana */}
            <img
              src="/images/dashboard/hero-botanical-texture.jpg"
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 size-full object-cover object-right opacity-45 mix-blend-soft-light"
            />
            {/* Brillo especular superior sutil */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(139,224,186,0.18),transparent_58%)]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-mint/45 to-transparent"
            />

            <div className="relative">
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-2 text-xs font-medium tracking-[0.06em] text-white/85 uppercase">
                  <Landmark className="size-4 text-mint" aria-hidden="true" />
                  Patrimonio total
                </span>
                <Link
                  href="/cuentas"
                  className="inline-flex min-h-8 items-center gap-1 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium text-white backdrop-blur-xs transition-colors hover:bg-white/20"
                >
                  <span>Cuentas</span>
                  <ArrowUpRight className="size-3.5" aria-hidden="true" />
                </Link>
              </div>

              <p className="font-display mt-5 text-3xl leading-none font-bold tracking-normal tabular-nums sm:text-[42px]">
                <AnimatedAmount
                  value={summary.totalNetWorth}
                  format={(n) => formatCurrency(n, currency, locale)}
                />
              </p>

              {/* Barra de proporción Disponible vs Ahorro */}
              <div className="mt-6 space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs font-medium text-white/80">
                  <span>Distribución de liquidez</span>
                  <span className="tabular-nums">
                    {availablePct}% disp. · {savedPct}% ahorro
                  </span>
                </div>
                <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-white/15 p-[2px]">
                  <div
                    className="h-full rounded-full bg-mint transition-[width] duration-500"
                    style={{ width: `${availablePct}%` }}
                  />
                  {savedPct > 0 ? (
                    <div
                      className="ml-0.5 h-full rounded-full bg-warm transition-[width] duration-500"
                      style={{ width: `${savedPct}%` }}
                    />
                  ) : null}
                </div>
              </div>
            </div>

            <div className="relative mt-7 grid grid-cols-2 gap-4 border-t border-white/15 pt-4">
              <div>
                <p className="flex items-center gap-1.5 text-[11px] font-medium tracking-[0.04em] text-white/75 uppercase">
                  <span className="size-2 rounded-full bg-mint" />
                  Disponible
                </p>
                <p className="font-display mt-1 text-base font-semibold tracking-normal tabular-nums text-white sm:text-lg">
                  {formatCurrency(summary.availableBalance, currency, locale)}
                </p>
              </div>
              <div>
                <p className="flex items-center gap-1.5 text-[11px] font-medium tracking-[0.04em] text-white/75 uppercase">
                  <span className="size-2 rounded-full bg-warm" />
                  {savingsSlotLabel}
                </p>
                <p className="font-display mt-1 text-base font-semibold tracking-normal tabular-nums text-mint sm:text-lg">
                  {formatCurrency(summary.savedBalance, currency, locale)}
                </p>
              </div>
            </div>
          </div>
        </FadeIn>

        {/* Bento asimétrico derecho (2 niveles) */}
        <div className="flex flex-col gap-4 lg:col-span-7">
          {/* Nivel superior: Balance del mes protagonista (7) + Ahorro cálido (5) */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
            <FadeIn delay={0.05} className="sm:col-span-7">
              <div
                className={cn(
                  "nuvia-card-hover relative flex h-full flex-col justify-between overflow-hidden rounded-[var(--radius-card)] border p-5 sm:p-6",
                  isBalanceNegative
                    ? "border-expense/25 shadow-[var(--shadow-card-elevated)] [background:var(--gradient-surface-rose)]"
                    : "border-secondary/30 shadow-[var(--shadow-card-elevated)] [background:var(--gradient-surface-mint)]"
                )}
              >
                <OrganicWaveBackdrop
                  variant={isBalanceNegative ? "rose" : "mint"}
                  className={isBalanceNegative ? "opacity-[0.12]" : "opacity-[0.18]"}
                />

                <div className="relative flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={cn(
                        "flex size-9 items-center justify-center rounded-xl shadow-[var(--shadow-card-flat)]",
                        isBalanceNegative
                          ? "bg-expense-soft text-expense"
                          : "bg-surface text-primary"
                      )}
                    >
                      <Scale className="size-4" aria-hidden="true" />
                    </span>
                    <span className="font-display text-sm font-semibold tracking-normal text-ink">
                      Balance del mes
                    </span>
                  </div>
                  <span
                    className={cn(
                      "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                      isBalanceNegative
                        ? "bg-expense-soft text-expense"
                        : isBalancePositive
                          ? "bg-soft text-primary"
                          : "bg-surface/80 text-muted"
                    )}
                  >
                    {isBalanceNegative
                      ? "Déficit"
                      : isBalancePositive
                        ? "Superávit"
                        : "Equilibrado"}
                  </span>
                </div>

                <div className="relative mt-5">
                  <p
                    className={cn(
                      "font-display text-[28px] leading-tight font-bold tracking-normal tabular-nums sm:text-[32px]",
                      isBalanceNegative
                        ? "text-expense"
                        : isBalancePositive
                          ? "text-forest"
                          : "text-ink"
                    )}
                  >
                    {isBalancePositive ? "+" : ""}
                    <AnimatedAmount
                      value={summary.monthlyBalance}
                      format={(n) => formatCurrency(n, currency, locale)}
                    />
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    {isBalanceNegative
                      ? "Tus gastos superan tus ingresos este mes"
                      : isBalancePositive
                        ? "Flujo neto favorable en el periodo actual"
                        : "Ingresos y gastos igualados este mes"}
                  </p>
                </div>
              </div>
            </FadeIn>

            <FadeIn delay={0.1} className="sm:col-span-5">
              <Card
                elevation="warm"
                interactive
                className="relative flex h-full flex-col justify-between overflow-hidden p-5 sm:p-6"
              >
                <SubtleGridPattern dotColor="#B87A2B" className="opacity-[0.14]" />

                <div className="relative flex items-center justify-between gap-2">
                  <span className="font-display text-sm font-semibold tracking-normal text-ink">
                    {hasAssignedGoals
                      ? "Asignado a metas"
                      : "Ahorro sin asignar"}
                  </span>
                  <span className="flex size-9 items-center justify-center rounded-xl bg-warm-soft text-warm-ink">
                    <PiggyBank className="size-4" aria-hidden="true" />
                  </span>
                </div>

                <div className="relative mt-5">
                  <p className="font-display text-2xl leading-tight font-bold tracking-normal tabular-nums text-ink">
                    <AnimatedAmount
                      value={
                        hasAssignedGoals
                          ? summary.goalsAllocatedTotal
                          : summary.savedBalance
                      }
                      format={(n) => formatCurrency(n, currency, locale)}
                    />
                  </p>
                  <p className="mt-1 text-xs text-warm-ink">
                    {hasAssignedGoals
                      ? unassignedSavings > 0
                        ? `Sin asignar: ${formatCurrency(unassignedSavings, currency, locale)}`
                        : "Progreso en objetivos activos"
                      : "Apartado sin meta vinculada"}
                  </p>
                </div>
              </Card>
            </FadeIn>
          </div>

          {/* Nivel inferior: Ingresos y Gastos (sobrias con acento lateral superior) */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FadeIn delay={0.14}>
              <Card
                elevation="raised"
                interactive
                className="relative flex h-full flex-col justify-between overflow-hidden p-5"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-primary via-secondary to-mint"
                />
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-muted">
                    Ingresos del mes
                  </span>
                  <span className="flex size-8 items-center justify-center rounded-xl bg-soft text-primary">
                    <TrendingUp className="size-4" aria-hidden="true" />
                  </span>
                </div>
                <div className="mt-3 flex flex-wrap items-baseline justify-between gap-2">
                  <p className="font-display text-2xl font-bold tracking-normal tabular-nums text-ink">
                    <AnimatedAmount
                      value={summary.monthlyIncome}
                      format={(n) => formatCurrency(n, currency, locale)}
                    />
                  </p>
                  <DeltaPill changePct={summary.incomeChangePct} />
                </div>
                {summary.previousMonthIncome !== null ? (
                  <p className="mt-1.5 text-xs tabular-nums text-muted">
                    Mes anterior:{" "}
                    {formatCurrency(
                      summary.previousMonthIncome,
                      currency,
                      locale
                    )}
                  </p>
                ) : (
                  <p className="mt-1.5 text-xs text-muted">
                    Entradas registradas del periodo
                  </p>
                )}
              </Card>
            </FadeIn>

            <FadeIn delay={0.18}>
              <Card
                elevation="raised"
                interactive
                className="relative flex h-full flex-col justify-between overflow-hidden p-5"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-expense via-[#d97878] to-[#f1b8b8]"
                />
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-muted">
                    Gastos del mes
                  </span>
                  <span className="flex size-8 items-center justify-center rounded-xl bg-expense-soft text-expense">
                    <TrendingDown className="size-4" aria-hidden="true" />
                  </span>
                </div>
                <div className="mt-3 flex flex-wrap items-baseline justify-between gap-2">
                  <p
                    className={cn(
                      "font-display text-2xl font-bold tracking-normal tabular-nums",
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
                  <p className="mt-1.5 text-xs tabular-nums text-muted">
                    Mes anterior:{" "}
                    {formatCurrency(
                      summary.previousMonthExpenses,
                      currency,
                      locale
                    )}
                  </p>
                ) : (
                  <p className="mt-1.5 text-xs text-muted">
                    Salidas registradas del periodo
                  </p>
                )}
              </Card>
            </FadeIn>
          </div>
        </div>
      </div>
    </section>
  );
}
