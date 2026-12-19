"use client";

import { PieChart as PieChartIcon } from "lucide-react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import type { CategoryExpenseSlice } from "@/lib/domain/types";
import { formatCompactCurrency, formatCurrency } from "@/lib/utils/format";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { CategoryBadgeIcon } from "@/components/dashboard/DashboardVisuals";

const CATEGORICAL_PALETTE = [
  "#195E4A",
  "#D89A4B",
  "#4E7B92",
  "#6AA387",
  "#8B6B9B",
  "#C97B63",
];

interface ExpenseBreakdownCardProps {
  data: CategoryExpenseSlice[];
  currency?: string;
  locale?: string;
}

export function ExpenseBreakdownCard({
  data,
  currency = "MXN",
  locale = "es-MX",
}: ExpenseBreakdownCardProps) {
  const totalExpenses = data.reduce((sum, slice) => sum + slice.amount, 0);

  return (
    <Card elevation="tinted" className="flex h-full flex-col">
      <CardHeader
        title="Distribución de gastos"
        description="Gastos del mes agrupados por categoría"
      />

      {data.length === 0 ? (
        <EmptyState
          icon={PieChartIcon}
          illustration="chart"
          title="Sin gastos registrados este mes"
          description="Registra tus gastos por categoría para visualizar en qué se concentra tu presupuesto."
          compact
          className="flex-1"
        />
      ) : (
        <div className="flex flex-1 flex-col justify-between gap-3">
          <div className="relative h-48 min-h-[192px] w-full sm:h-52">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart margin={{ top: 8, right: 8, bottom: 8, left: 8 }}>
                <Pie
                  data={data}
                  dataKey="amount"
                  nameKey="categoryName"
                  cx="50%"
                  cy="50%"
                  innerRadius="58%"
                  outerRadius="82%"
                  paddingAngle={3}
                  cornerRadius={5}
                  stroke="rgba(255,255,255,0.9)"
                  strokeWidth={2}
                >
                  {data.map((entry, idx) => (
                    <Cell
                      key={entry.categoryId}
                      fill={
                        CATEGORICAL_PALETTE[idx % CATEGORICAL_PALETTE.length] ||
                        entry.color
                      }
                    />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value) =>
                    formatCurrency(Number(value ?? 0), currency, locale)
                  }
                  contentStyle={{
                    backgroundColor: "#ffffff",
                    border: "1px solid #e4e4dc",
                    borderRadius: "14px",
                    fontSize: "12px",
                    boxShadow: "0 12px 28px -10px rgba(15,53,43,0.16)",
                  }}
                />
              </PieChart>
            </ResponsiveContainer>

            {/* Total central dentro de la dona */}
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-[11px] font-medium tracking-[0.04em] text-muted uppercase">
                Total mes
              </span>
              <span className="font-display mt-0.5 text-lg font-bold tracking-normal tabular-nums text-ink sm:text-xl">
                {formatCompactCurrency(totalExpenses, currency, locale)}
              </span>
            </div>
          </div>

          <ul className="space-y-2.5">
            {data.slice(0, 4).map((slice, idx) => {
              const color =
                CATEGORICAL_PALETTE[idx % CATEGORICAL_PALETTE.length] ||
                slice.color;
              return (
                <li
                  key={slice.categoryId}
                  className="flex items-center justify-between gap-3 rounded-xl bg-surface/75 px-3 py-2 text-sm shadow-[var(--shadow-card-flat)]"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <CategoryBadgeIcon
                      name={slice.categoryName}
                      tintColor={color}
                      size="sm"
                    />
                    <span className="truncate font-medium text-ink">
                      {slice.categoryName}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-baseline gap-2.5 tabular-nums">
                    <span className="text-xs font-medium text-muted">
                      {formatCurrency(slice.amount, currency, locale)}
                    </span>
                    <span className="min-w-[2.5rem] text-right font-display text-xs font-bold text-ink">
                      {slice.percentage}%
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </Card>
  );
}
