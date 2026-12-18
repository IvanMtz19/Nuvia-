import {
  Landmark,
  PiggyBank,
  TrendingDown,
  TrendingUp,
  Wallet,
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

export function SummaryMetricsGrid({
  summary,
  currency = "MXN",
  locale = "es-MX",
}: SummaryMetricsGridProps) {
  const metrics = [
    {
      label: "Patrimonio total",
      value: summary.totalNetWorth,
      icon: Landmark,
      tone: "primary" as const,
      hint: summary.hasData ? "Cuentas activas" : "Sin cuentas registradas",
    },
    {
      label: "Dinero disponible",
      value: summary.availableBalance,
      icon: Wallet,
      tone: "neutral" as const,
      hint: summary.hasData ? "Liquidez inmediata" : "Sin saldo disponible",
    },
    {
      label: "Dinero ahorrado",
      value: summary.savedBalance,
      icon: PiggyBank,
      tone: "secondary" as const,
      hint: summary.hasData ? "Ahorro y metas" : "Sin ahorro registrado",
    },
    {
      label: "Ingresos del mes",
      value: summary.monthlyIncome,
      icon: TrendingUp,
      tone: "income" as const,
      hint:
        summary.previousMonthIncome !== null
          ? `Mes anterior: ${formatCurrency(summary.previousMonthIncome, currency, locale)}`
          : "Sin comparativa previa",
    },
    {
      label: "Gastos del mes",
      value: summary.monthlyExpenses,
      icon: TrendingDown,
      tone: "expense" as const,
      hint:
        summary.previousMonthExpenses !== null
          ? `Mes anterior: ${formatCurrency(summary.previousMonthExpenses, currency, locale)}`
          : "Sin comparativa previa",
    },
  ];

  return (
    <section aria-label="Resumen financiero">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-5">
        {metrics.map((metric, index) => {
          const Icon = metric.icon;
          return (
            <FadeIn key={metric.label} delay={index * 0.04}>
              <Card className="p-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-muted">
                    {metric.label}
                  </span>
                  <span
                    className={cn(
                      "flex size-8 items-center justify-center rounded-lg",
                      metric.tone === "primary" && "bg-soft text-primary",
                      metric.tone === "secondary" && "bg-soft text-primary",
                      metric.tone === "income" && "bg-soft text-primary",
                      metric.tone === "expense" &&
                        "bg-expense/10 text-expense",
                      metric.tone === "neutral" && "bg-background text-ink"
                    )}
                  >
                    <Icon className="size-4" aria-hidden="true" />
                  </span>
                </div>

                <p
                  className={cn(
                    "mt-3 text-2xl font-semibold tracking-tight tabular-nums",
                    metric.tone === "expense" && summary.monthlyExpenses > 0
                      ? "text-expense"
                      : "text-ink"
                  )}
                >
                  {formatCurrency(metric.value, currency, locale)}
                </p>

                <p className="mt-1.5 text-xs text-muted">{metric.hint}</p>
              </Card>
            </FadeIn>
          );
        })}
      </div>
    </section>
  );
}
