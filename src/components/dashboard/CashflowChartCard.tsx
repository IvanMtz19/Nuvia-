"use client";

import { BarChart3, Sparkles } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { MonthlyCashflowPoint } from "@/lib/domain/types";
import { formatCompactCurrency, formatCurrency } from "@/lib/utils/format";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";

interface CashflowChartCardProps {
  data: MonthlyCashflowPoint[];
  currency?: string;
  locale?: string;
}

export function CashflowChartCard({
  data,
  currency = "MXN",
  locale = "es-MX",
}: CashflowChartCardProps) {
  const hasLimitedHistory = data.length > 0 && data.length < 3;

  return (
    <Card elevation="raised" className="flex h-full flex-col">
      <CardHeader
        title="Evolución de ingresos y gastos"
        description="Comparativa mensual de flujo financiero"
        action={
          data.length > 0 ? (
            <div
              className="flex flex-wrap items-center gap-2"
              aria-label="Leyenda de la gráfica"
            >
              <span className="inline-flex items-center gap-1.5 rounded-full bg-soft px-2.5 py-1 text-[11px] font-medium text-primary">
                <span className="size-2 rounded-full bg-primary" />
                Ingresos
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-expense-soft px-2.5 py-1 text-[11px] font-medium text-expense">
                <span className="size-2 rounded-full bg-expense" />
                Gastos
              </span>
            </div>
          ) : undefined
        }
      />

      {data.length === 0 ? (
        <EmptyState
          icon={BarChart3}
          illustration="chart"
          title="Aún no hay movimientos para graficar"
          description="Cuando registres tus primeros ingresos y gastos, aquí verás la evolución mensual de tu flujo de dinero."
          actionLabel="Registrar movimiento"
          actionHref="/movimientos"
          compact
          className="flex-1"
        />
      ) : (
        <div className="flex flex-1 flex-col gap-3">
          <div className="h-52 min-h-[208px] w-full sm:h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data}
                barGap={6}
                margin={{ top: 10, right: 8, left: 0, bottom: 2 }}
              >
                <defs>
                  <linearGradient
                    id="nuviaIncomeBar"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="0%" stopColor="#1f755c" />
                    <stop offset="100%" stopColor="#0f352b" />
                  </linearGradient>
                  <linearGradient
                    id="nuviaExpenseBar"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="0%" stopColor="#db7a7a" />
                    <stop offset="100%" stopColor="#b54343" />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 5"
                  vertical={false}
                  stroke="#e4e4dc"
                />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#55625b", fontSize: 12 }}
                  dy={6}
                />
                <YAxis
                  width={54}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#55625b", fontSize: 11.5 }}
                  tickFormatter={(value) =>
                    formatCompactCurrency(Number(value ?? 0), currency, locale)
                  }
                />
                <Tooltip
                  cursor={{ fill: "#e9f3ee", opacity: 0.45, radius: 10 }}
                  formatter={(value) =>
                    formatCurrency(Number(value ?? 0), currency, locale)
                  }
                  labelStyle={{
                    color: "#18211b",
                    fontWeight: 600,
                    marginBottom: "4px",
                  }}
                  contentStyle={{
                    backgroundColor: "#ffffff",
                    border: "1px solid #e4e4dc",
                    borderRadius: "14px",
                    fontSize: "12px",
                    boxShadow: "0 12px 28px -10px rgba(15,53,43,0.16)",
                  }}
                />
                <Bar
                  dataKey="income"
                  name="Ingresos"
                  fill="url(#nuviaIncomeBar)"
                  radius={[6, 6, 2, 2]}
                  barSize={14}
                />
                <Bar
                  dataKey="expenses"
                  name="Gastos"
                  fill="url(#nuviaExpenseBar)"
                  radius={[6, 6, 2, 2]}
                  barSize={14}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {hasLimitedHistory ? (
            <div className="flex items-start gap-2.5 rounded-xl border border-secondary/25 bg-soft/55 px-3.5 py-2.5 text-xs leading-relaxed text-forest">
              <Sparkles
                className="mt-0.5 size-3.5 shrink-0 text-primary"
                aria-hidden="true"
              />
              <p>
                Aún tienes pocos meses registrados; conforme sumes historial,
                verás tendencias más claras.
              </p>
            </div>
          ) : null}
        </div>
      )}
    </Card>
  );
}
