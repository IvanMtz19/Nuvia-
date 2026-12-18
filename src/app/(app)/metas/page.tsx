import { Suspense } from "react";
import type { Metadata } from "next";
import { GoalsView } from "@/components/metas/GoalsView";

export const metadata: Metadata = {
  title: "Metas de ahorro",
};

export default function MetasPage() {
  return (
    <Suspense
      fallback={
        <div className="h-64 animate-pulse rounded-2xl border border-border bg-surface" />
      }
    >
      <GoalsView />
    </Suspense>
  );
}
