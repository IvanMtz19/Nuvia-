import { Suspense } from "react";
import type { Metadata } from "next";
import { PurchaseEvaluatorView } from "@/components/evaluador/PurchaseEvaluatorView";

export const metadata: Metadata = {
  title: "Evaluador de compras",
};

export default function EvaluadorPage() {
  return (
    <Suspense
      fallback={
        <div className="h-64 animate-pulse rounded-2xl border border-border bg-surface" />
      }
    >
      <PurchaseEvaluatorView />
    </Suspense>
  );
}
