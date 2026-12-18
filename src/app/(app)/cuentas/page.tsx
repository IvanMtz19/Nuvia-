import type { Metadata } from "next";
import { Wallet } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";

export const metadata: Metadata = {
  title: "Cuentas",
};

export default function CuentasPage() {
  return (
    <>
      <PageHeader
        title="Cuentas"
        subtitle="Administra tus cuentas bancarias, efectivo y ahorro manual"
      />
      <Card>
        <EmptyState
          icon={Wallet}
          title="Aún no has creado cuentas"
          description="Aquí podrás dar de alta cuentas bancarias, efectivo o ahorro con saldo inicial y cálculo automático a partir de tus movimientos."
          actionLabel="Volver al inicio"
          actionHref="/"
        />
      </Card>
    </>
  );
}
