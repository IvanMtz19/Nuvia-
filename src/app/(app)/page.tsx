import { Suspense } from "react";
import { DashboardView } from "@/components/dashboard/DashboardView";

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-6 animate-pulse">
          <div className="h-12 w-64 rounded-xl bg-border/50" />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-5">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-32 rounded-2xl bg-surface border border-border" />
            ))}
          </div>
        </div>
      }
    >
      <DashboardView />
    </Suspense>
  );
}
