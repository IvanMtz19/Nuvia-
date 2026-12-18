import { Suspense } from "react";
import type { Metadata } from "next";
import { NotificationsView } from "@/components/notificaciones/NotificationsView";

export const metadata: Metadata = {
  title: "Notificaciones",
};

export default function NotificacionesPage() {
  return (
    <Suspense
      fallback={
        <div className="h-64 animate-pulse rounded-2xl border border-border bg-surface" />
      }
    >
      <NotificationsView />
    </Suspense>
  );
}
