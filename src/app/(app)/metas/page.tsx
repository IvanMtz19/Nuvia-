import type { Metadata } from "next";
import { Target } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";

export const metadata: Metadata = {
  title: "Metas de ahorro",
};

export default function MetasPage() {
  return (
    <>
      <PageHeader
        title="Metas de ahorro"
        subtitle="Define objetivos financieros y sigue su progreso"
      />
      <Card>
        <EmptyState
          icon={Target}
          title="Todavía no tienes metas de ahorro"
          description="Crea objetivos con cantidad meta, monto ahorrado y fecha límite opcional para dar seguimiento claro a tus metas."
          actionLabel="Volver al inicio"
          actionHref="/"
        />
      </Card>
    </>
  );
}
