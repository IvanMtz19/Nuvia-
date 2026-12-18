import { Suspense } from "react";
import type { Metadata } from "next";
import { TransactionsView } from "@/components/movimientos/TransactionsView";

export const metadata: Metadata = {
  title: "Movimientos",
};

export default function MovimientosPage() {
  return (
    <Suspense
      fallback={
        <div className="h-64 animate-pulse rounded-2xl border border-border bg-surface" />
      }
    >
      <TransactionsView />
    </Suspense>
  );
}
