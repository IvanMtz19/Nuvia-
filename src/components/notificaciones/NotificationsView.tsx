"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Archive,
  Bell,
  CheckCheck,
  CheckCircle2,
  Info,
  ShieldAlert,
} from "lucide-react";
import type { NotificationStatus } from "@/lib/domain/types";
import { buildSmartNotifications } from "@/lib/domain/notifications";
import { createSupabaseBrowserClient } from "@/lib/data/supabase/client";
import {
  markManyNotificationsRead,
  upsertNotificationState,
} from "@/lib/data/finance-service";
import { useFinanceWorkspace } from "@/lib/data/useFinanceWorkspace";
import { cn } from "@/lib/utils/cn";
import { PageHeader } from "@/components/layout/PageHeader";
import { PushNotificationControls } from "@/components/pwa/PushNotificationControls";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";

type TabFilter = "unread" | "all" | "archived";

export function NotificationsView() {
  const { data, loading, error, reload } = useFinanceWorkspace();
  const [tab, setTab] = useState<TabFilter>("unread");
  const [busy, setBusy] = useState(false);

  const currency = data?.profile?.currency ?? "MXN";
  const locale = data?.profile?.locale ?? "es-MX";

  const notifications = useMemo(() => {
    if (!data) return [];
    const stateMap = new Map<string, NotificationStatus>(
      Object.entries(data.notificationStates)
    );
    return buildSmartNotifications({
      accounts: data.accounts,
      categories: data.categories,
      transactions: data.transactions,
      budgets: data.budgets,
      savingsGoals: data.savingsGoals,
      transfers: data.transfers,
      recurringRules: data.recurringRules,
      preferences: data.preferences,
      stateMap,
      currency,
      locale,
    });
  }, [data, currency, locale]);

  const unreadList = useMemo(
    () => notifications.filter((n) => n.status === "unread"),
    [notifications]
  );

  const filtered = useMemo(() => {
    if (tab === "unread") return unreadList;
    if (tab === "archived") {
      return notifications.filter((n) => n.status === "archived");
    }
    return notifications.filter((n) => n.status !== "archived");
  }, [notifications, tab, unreadList]);

  async function handleSetStatus(key: string, status: NotificationStatus) {
    if (!data || data.pendingMigration0003) return;
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    setBusy(true);
    try {
      await upsertNotificationState(supabase, data.userId, key, status);
      await reload();
    } finally {
      setBusy(false);
    }
  }

  async function handleMarkAllRead() {
    if (!data || data.pendingMigration0003 || unreadList.length === 0) return;
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    setBusy(true);
    try {
      await markManyNotificationsRead(
        supabase,
        data.userId,
        unreadList.map((n) => n.key)
      );
      await reload();
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Notificaciones"
        subtitle="Centro de alertas inteligentes sobre presupuestos, pagos recurrentes, metas y liquidez"
        action={
          unreadList.length > 0 && !data?.pendingMigration0003 ? (
            <button
              type="button"
              disabled={busy}
              onClick={handleMarkAllRead}
              className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-border bg-surface px-3.5 py-2 text-sm font-medium text-ink transition-colors hover:bg-background disabled:opacity-60"
            >
              <CheckCheck className="size-4 text-primary" aria-hidden="true" />
              <span>Marcar todas como leídas</span>
            </button>
          ) : undefined
        }
      />

      {data?.pendingMigration0003 ? (
        <div
          role="status"
          className="mb-6 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-800"
        >
          Para guardar el estado (leída / archivada) de tus notificaciones,
          ejecuta <code>supabase/migrations/0003_phase3_complete.sql</code> en
          Supabase.
        </div>
      ) : null}

      {error ? (
        <div
          role="alert"
          className="mb-6 rounded-xl border border-expense/30 bg-expense/10 px-4 py-3 text-sm text-expense"
        >
          {error}
        </div>
      ) : null}

      <div className="mb-6">
        <PushNotificationControls />
      </div>

      <div className="mb-6 flex items-center gap-2">
        {(
          [
            { id: "unread", label: `No leídas (${unreadList.length})` },
            { id: "all", label: "Activas" },
            { id: "archived", label: "Archivadas" },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={cn(
              "min-h-9 rounded-xl px-3.5 py-1.5 text-sm font-medium transition-colors",
              tab === item.id
                ? "bg-soft text-primary"
                : "text-muted hover:bg-surface hover:text-ink"
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="h-24 animate-pulse rounded-2xl border border-border bg-surface"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <Card>
          <EmptyState
            icon={Bell}
            title={
              tab === "unread"
                ? "No tienes notificaciones pendientes"
                : "Sin notificaciones en esta vista"
            }
            description="Cuando Nuvia detecte presupuestos cerca del límite, pagos recurrentes próximos, metas por vencer o cambios de liquidez, aparecerán aquí."
          />
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((notif) => (
            <Card key={notif.key} className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <span
                    className={cn(
                      "mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl",
                      notif.severity === "critical" &&
                        "bg-expense/10 text-expense",
                      notif.severity === "warning" &&
                        "bg-amber-500/15 text-amber-700",
                      notif.severity === "info" && "bg-soft text-primary"
                    )}
                  >
                    {notif.severity === "critical" ? (
                      <ShieldAlert className="size-4.5" aria-hidden="true" />
                    ) : notif.severity === "warning" ? (
                      <AlertTriangle className="size-4.5" aria-hidden="true" />
                    ) : (
                      <Info className="size-4.5" aria-hidden="true" />
                    )}
                  </span>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-sm font-semibold text-ink">
                        {notif.title}
                      </h2>
                      {notif.status === "unread" ? (
                        <span className="size-2 rounded-full bg-primary" />
                      ) : null}
                    </div>
                    <p className="mt-1 text-sm text-muted">{notif.message}</p>
                    <div className="mt-3">
                      <Link
                        href={notif.actionHref}
                        className="text-xs font-medium text-primary hover:underline"
                      >
                        {notif.actionLabel} →
                      </Link>
                    </div>
                  </div>
                </div>

                {!data?.pendingMigration0003 ? (
                  <div className="flex items-center gap-2">
                    {notif.status === "unread" ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleSetStatus(notif.key, "read")}
                        className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-border bg-background px-2.5 text-xs font-medium text-ink hover:bg-soft hover:text-primary"
                      >
                        <CheckCircle2
                          className="size-3.5"
                          aria-hidden="true"
                        />
                        <span>Leída</span>
                      </button>
                    ) : null}
                    {notif.status !== "archived" ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          void handleSetStatus(notif.key, "archived")
                        }
                        className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-border bg-background px-2.5 text-xs font-medium text-muted hover:text-ink"
                      >
                        <Archive className="size-3.5" aria-hidden="true" />
                        <span>Archivar</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleSetStatus(notif.key, "read")}
                        className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-border bg-background px-2.5 text-xs font-medium text-ink"
                      >
                        Restaurar
                      </button>
                    )}
                  </div>
                ) : null}
              </div>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
