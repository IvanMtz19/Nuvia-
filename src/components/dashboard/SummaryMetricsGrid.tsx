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
        "inline-flex items-center rounded-full px-2 py-0.5 text-[10.5px] font-semibold tabular-nums sm:px-2.5 sm:text-[11px]",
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
      <div className="grid grid-cols-1 gap-3 sm:gap-4 lg:grid-cols-12">
        {/* Hero Card: Patrimonio Total */}
        <FadeIn className="lg:col-span-5">
          <div className="nuvia-hero-surface relative flex h-full flex-col justify-between overflow-hidden p-4.5 text-white sm:p-6">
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
                <span className="inline-flex items-center gap-2 text-[11px] font-medium tracking-[0.06em] text-white/85 uppercase sm:text-xs">
                  <Landmark className="size-3.5 text-mint sm:size-4" aria-hidden="true" />
                  Patrimonio total
                </span>
                <Link
                  href="/cuentas"
                  className="inline-flex min-h-8 items-center gap-1 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[11.5px] font-medium text-white backdrop-blur-xs transition-colors hover:bg-white/20 sm:px-3 sm:text-xs"
                >
                  <span>Cuentas</span>
                  <ArrowUpRight className="size-3.5" aria-hidden="true" />
                </Link>
              </div>

              <p className="font-display mt-3 text-[30px] leading-none font-bold tracking-normal tabular-nums sm:mt-4 sm:text-[40px]">
                <AnimatedAmount
                  value={summary.totalNetWorth}
                  format={(n) => formatCurrency(n, currency, locale)}
                />
              </p>

              {/* Barra de proporción Disponible vs Ahorro */}
              <div className="mt-4 space-y-1.5 sm:mt-5 sm:space-y-2">
                <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-white/80 sm:text-xs">
                  <span>Distribución de liquidez</span>
                  <span className="tabular-nums">
                    {availablePct}% disp. · {savedPct}% ahorro
                  </span>
                </div>
                <div className="flex h-2 w-full overflow-hidden rounded-full bg-white/15 p-[2px] sm:h-2.5">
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

            <div className="relative mt-4.5 grid grid-cols-2 gap-3 border-t border-white/15 pt-3.5 sm:mt-6 sm:gap-4 sm:pt-4">
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 text-[10.5px] font-medium tracking-[0.04em] text-white/75 uppercase sm:text-[11px]">
                  <span className="size-2 shrink-0 rounded-full bg-mint" />
                  <span className="truncate">Disponible</span>
                </p>
                <p className="font-display mt-0.5 truncate text-[15px] font-semibold tracking-normal tabular-nums text-white sm:mt-1 sm:text-lg">
                  {formatCurrency(summary.availableBalance, currency, locale)}
                </p>
              </div>
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 text-[10.5px] font-medium tracking-[0.04em] text-white/75 uppercase sm:text-[11px]">
                  <span className="size-2 shrink-0 rounded-full bg-warm" />
                  <span className="truncate">{savingsSlotLabel}</span>
                </p>
                <p className="font-display mt-0.5 truncate text-[15px] font-semibold tracking-normal tabular-nums text-mint sm:mt-1 sm:text-lg">
                  {formatCurrency(summary.savedBalance, currency, locale)}
                </p>
              </div>
            </div>
          </div>
        </FadeIn>

        {/* Bento asimétrico derecho (compacto en móvil) */}
        <div className="flex flex-col gap-3 sm:gap-4 lg:col-span-7">
          {/* Nivel superior: Balance del mes (7) + Ahorro cálido (5) */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-12 sm:gap-4">
            <FadeIn delay={0.05} className="col-span-2 sm:col-span-7">
              <div
                className={cn(
                  "nuvia-card-hover relative flex h-full flex-col justify-between overflow-hidden rounded-[var(--radius-card)] border p-4 sm:p-5",
                  isBalanceNegative
                    ? "border-expense/25 shadow-[var(--shadow-card-elevated)] [background:var(--gradient-surface-rose)]"
                    : "border-secondary/30 shadow-[var(--shadow-card-elevated)] [background:var(--gradient-surface-mint)]"
                )}
              >
                <OrganicWaveBackdrop
                  variant={isBalanceNegative ? "rose" : "mint"}
                  className={isBalanceNegative ? "opacity-[0.12]" : "opacity-[0.18]"}
                />

                <div className="relative flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className={cn(
                        "flex size-8 shrink-0 items-center justify-center rounded-xl shadow-[var(--shadow-card-flat)] sm:size-9",
                        isBalanceNegative
                          ? "bg-expense-soft text-expense"
                          : "bg-surface text-primary"
                      )}
                    >
                      <Scale className="size-4" aria-hidden="true" />
                    </span>
                    <span className="font-display truncate text-sm font-semibold tracking-normal text-ink">
                      Balance del mes
                    </span>
                  </div>
                  <span
                    className={cn(
                      "inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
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

                <div className="relative mt-3 sm:mt-4">
                  <p
                    className={cn(
                      "font-display text-2xl leading-tight font-bold tracking-normal tabular-nums sm:text-[30px]",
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
                  <p className="mt-0.5 text-xs text-muted">
                    {isBalanceNegative
                      ? "Tus gastos superan tus ingresos este mes"
                      : isBalancePositive
                        ? "Flujo neto favorable en el periodo actual"
                        : "Ingresos y gastos igualados este mes"}
                  </p>
                </div>
              </div>
            </FadeIn>

            <FadeIn delay={0.1} className="col-span-2 sm:col-span-5">
              <Card
                elevation="warm"
                interactive
                className="relative flex h-full flex-row items-center justify-between gap-3 overflow-hidden p-4 sm:flex-col sm:items-stretch sm:justify-between sm:p-5"
              >
                <SubtleGridPattern dotColor="#B87A2B" className="opacity-[0.14]" />

                <div className="relative flex min-w-0 items-center gap-2.5 sm:justify-between sm:gap-2">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-warm-soft text-warm-ink sm:order-2 sm:size-9">
                    <PiggyBank className="size-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 sm:order-1">
                    <span className="font-display block truncate text-sm font-semibold tracking-normal text-ink">
                      {hasAssignedGoals
                        ? "Asignado a metas"
                        : "Ahorro sin asignar"}
                    </span>
                    <span className="block truncate text-[11.5px] text-warm-ink sm:hidden">
                      {hasAssignedGoals
                        ? unassignedSavings > 0
                          ? `Sin asignar: ${formatCurrency(unassignedSavings, currency, locale)}`
                          : "En objetivos activos"
                        : "Sin meta vinculada"}
                    </span>
                  </div>
                </div>

                <div className="relative shrink-0 text-right sm:mt-4 sm:text-left">
                  <p className="font-display text-xl leading-tight font-bold tracking-normal tabular-nums text-ink sm:text-2xl">
                    <AnimatedAmount
                      value={
                        hasAssignedGoals
                          ? summary.goalsAllocatedTotal
                          : summary.savedBalance
                      }
                      format={(n) => formatCurrency(n, currency, locale)}
                    />
                  </p>
                  <p className="mt-0.5 hidden text-xs text-warm-ink sm:block">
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

          {/* Nivel inferior: Ingresos y Gastos lado a lado también en móvil */}
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            <FadeIn delay={0.14}>
              <Card
                elevation="raised"
                interactive
                className="relative flex h-full flex-col justify-between overflow-hidden p-3.5 sm:p-4.5"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-primary via-secondary to-mint"
                />
                <div className="flex items-center justify-between gap-1.5">
                  <span className="truncate text-[11.5px] font-medium text-muted sm:text-xs">
                    Ingresos del mes
                  </span>
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-soft text-primary sm:size-8 sm:rounded-xl">
                    <TrendingUp className="size-3.5 sm:size-4" aria-hidden="true" />
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap items-baseline justify-between gap-1.5 sm:mt-2.5">
                  <p className="font-display text-[17px] leading-tight font-bold tracking-normal tabular-nums text-ink min-[400px]:text-xl sm:text-2xl">
                    <AnimatedAmount
                      value={summary.monthlyIncome}
                      format={(n) => formatCurrency(n, currency, locale)}
                    />
                  </p>
                  <DeltaPill changePct={summary.incomeChangePct} />
                </div>
                {summary.previousMonthIncome !== null ? (
                  <p className="mt-1 truncate text-[11px] tabular-nums text-muted sm:text-xs">
                    Ant.:{" "}
                    {formatCurrency(
                      summary.previousMonthIncome,
                      currency,
                      locale
                    )}
                  </p>
                ) : (
                  <p className="mt-1 truncate text-[11px] text-muted sm:text-xs">
                    Entradas del periodo
                  </p>
                )}
              </Card>
            </FadeIn>

            <FadeIn delay={0.18}>
              <Card
                elevation="raised"
                interactive
                className="relative flex h-full flex-col justify-between overflow-hidden p-3.5 sm:p-4.5"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-expense via-[#d97878] to-[#f1b8b8]"
                />
                <div className="flex items-center justify-between gap-1.5">
                  <span className="truncate text-[11.5px] font-medium text-muted sm:text-xs">
                    Gastos del mes
                  </span>
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-expense-soft text-expense sm:size-8 sm:rounded-xl">
                    <TrendingDown className="size-3.5 sm:size-4" aria-hidden="true" />
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap items-baseline justify-between gap-1.5 sm:mt-2.5">
                  <p
                    className={cn(
                      "font-display text-[17px] leading-tight font-bold tracking-normal tabular-nums min-[400px]:text-xl sm:text-2xl",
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
                  <p className="mt-1 truncate text-[11px] tabular-nums text-muted sm:text-xs">
                    Ant.:{" "}
                    {formatCurrency(
                      summary.previousMonthExpenses,
                      currency,
                      locale
                    )}
                  </p>
                ) : (
                  <p className="mt-1 truncate text-[11px] text-muted sm:text-xs">
                    Salidas del periodo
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
