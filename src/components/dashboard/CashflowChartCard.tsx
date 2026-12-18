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
    <Card className="flex h-full flex-col">
      <CardHeader
        title="Evolución de ingresos y gastos"
        description="Comparativa mensual de flujo financiero"
      />

      {data.length === 0 ? (
        <EmptyState
          icon={BarChart3}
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
                contentStyle={{
                  backgroundColor: "#FFFFFF",
                  border: "1px solid #E6EAE7",
                  borderRadius: "12px",
                  fontSize: "12px",
                }}
              />
              <Bar
                dataKey="income"
                name="Ingresos"
                fill="#174C3C"
                radius={[6, 6, 0, 0]}
              />
              <Bar
                dataKey="expenses"
                name="Gastos"
                fill="#D96B6B"
                radius={[6, 6, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </Card>
  );
}
