"use client";

import { PieChart as PieChartIcon } from "lucide-react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import type { CategoryExpenseSlice } from "@/lib/domain/types";
import { formatCurrency } from "@/lib/utils/format";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";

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
  return (
    <Card elevation="raised" className="flex h-full flex-col">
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
        <div className="flex flex-1 flex-col gap-4">
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data}
                  dataKey="amount"
                  nameKey="categoryName"
                  innerRadius={54}
                  outerRadius={80}
                  paddingAngle={3}
                  stroke="#FFFFFF"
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
                    backgroundColor: "#FFFFFF",
                    border: "1px solid #E4E4DC",
                    borderRadius: "14px",
                    fontSize: "12px",
                    boxShadow: "0 10px 24px -8px rgba(15,53,43,0.14)",
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <ul className="space-y-2">
            {data.slice(0, 4).map((slice, idx) => {
              const color =
                CATEGORICAL_PALETTE[idx % CATEGORICAL_PALETTE.length] ||
                slice.color;
              return (
                <li
                  key={slice.categoryId}
                  className="flex items-center justify-between text-sm"
                >
                  <span className="flex items-center gap-2 text-ink">
                    <span
                      className="size-2.5 rounded-full"
                      style={{ backgroundColor: color }}
                    />
                    {slice.categoryName}
                  </span>
                  <span className="font-medium tabular-nums text-ink">
                    {slice.percentage}%
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </Card>
  );
}
