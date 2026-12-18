import { Suspense } from "react";
import type { Metadata } from "next";
import { AnalysisView } from "@/components/analisis/AnalysisView";

export const metadata: Metadata = {
  title: "Análisis",
};

export default function AnalisisPage() {
  return (
    <Suspense
      fallback={
        <div className="h-80 animate-pulse rounded-2xl border border-border bg-surface" />
      }
    >
      <AnalysisView />
    </Suspense>
  );
}
