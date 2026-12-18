import type { Metadata } from "next";
import { BarChart3 } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";

export const metadata: Metadata = {
  title: "Análisis",
};

export default function AnalisisPage() {
  return (
    <>
      <PageHeader
        title="Análisis"
        subtitle="Estadísticas reales de ingresos, gastos, ahorro y comparativas"
      />
      <Card>
        <EmptyState
          icon={BarChart3}
          title="No hay datos suficientes para analizar"
          description="Nuvia solo muestra métricas y comparativas basadas en tus registros reales. Agrega cuentas y movimientos para desbloquear este análisis."
          actionLabel="Volver al inicio"
          actionHref="/"
        />
      </Card>
    </>
  );
}
