import { Suspense } from "react";
import type { Metadata } from "next";
import { BudgetsView } from "@/components/presupuestos/BudgetsView";

export const metadata: Metadata = {
  title: "Presupuestos",
};

export default function PresupuestosPage() {
  return (
    <Suspense
      fallback={
        <div className="h-64 animate-pulse rounded-2xl border border-border bg-surface" />
      }
    >
      <BudgetsView />
    </Suspense>
  );
}
