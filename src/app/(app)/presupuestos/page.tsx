import type { Metadata } from "next";
import { PiggyBank } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";

export const metadata: Metadata = {
  title: "Presupuestos",
};

export default function PresupuestosPage() {
  return (
    <>
      <PageHeader
        title="Presupuestos"
        subtitle="Define límites mensuales por categoría y controla tu consumo"
      />
      <Card>
        <EmptyState
          icon={PiggyBank}
          title="Sin presupuestos configurados"
          description="Establece límites mensuales por categoría para recibir alertas visuales cuando te acerques o superes tu presupuesto."
          actionLabel="Volver al inicio"
          actionHref="/"
        />
      </Card>
    </>
  );
}
