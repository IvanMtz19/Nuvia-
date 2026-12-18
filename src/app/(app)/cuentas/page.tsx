import { Suspense } from "react";
import type { Metadata } from "next";
import { AccountsView } from "@/components/cuentas/AccountsView";

export const metadata: Metadata = {
  title: "Cuentas",
};

export default function CuentasPage() {
  return (
    <Suspense
      fallback={
        <div className="h-64 animate-pulse rounded-2xl border border-border bg-surface" />
      }
    >
      <AccountsView />
    </Suspense>
  );
}
