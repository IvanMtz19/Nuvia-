import type { Metadata } from "next";
import { ArrowLeftRight } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";

export const metadata: Metadata = {
  title: "Movimientos",
};

export default function MovimientosPage() {
  return (
    <>
      <PageHeader
        title="Movimientos"
        subtitle="Registra, busca y filtra tus ingresos y gastos manuales"
      />
      <Card>
        <EmptyState
          icon={ArrowLeftRight}
          title="Sin movimientos registrados"
          description="En la siguiente etapa podrás crear, editar y eliminar ingresos y gastos, además de filtrarlos por categoría, cuenta, fecha y tipo."
          actionLabel="Volver al inicio"
          actionHref="/"
        />
      </Card>
    </>
  );
}
