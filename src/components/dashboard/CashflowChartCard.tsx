"use client";

import { BarChart3 } from "lucide-react";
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
import { formatCurrency } from "@/lib/utils/format";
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
  return (
    <Card elevation="raised" className="flex h-full flex-col">
      <CardHeader
        title="Evolución de ingresos y gastos"
        description="Comparativa mensual de flujo financiero"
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
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
            >
              <defs>
                <linearGradient id="nuviaIncomeBar" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#195E4A" />
                  <stop offset="100%" stopColor="#0F352B" />
                </linearGradient>
                <linearGradient id="nuviaExpenseBar" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#D97878" />
                  <stop offset="100%" stopColor="#B84C4C" />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="#E4E4DC"
              />
              <XAxis
                dataKey="label"
                axisLine={false}
                tickLine={false}
                tick={{ fill: "#647069", fontSize: 12 }}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fill: "#647069", fontSize: 12 }}
              />
              <Tooltip
                cursor={{ fill: "#E9F3EE", opacity: 0.45 }}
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
              <Bar
                dataKey="income"
                name="Ingresos"
                fill="url(#nuviaIncomeBar)"
                radius={[8, 8, 2, 2]}
                maxBarSize={42}
              />
              <Bar
                dataKey="expenses"
                name="Gastos"
                fill="url(#nuviaExpenseBar)"
                radius={[8, 8, 2, 2]}
                maxBarSize={42}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </Card>
  );
}
