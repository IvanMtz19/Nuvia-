import * as webpush from "web-push";
import type { SupabaseClient } from "@supabase/supabase-js";
import { fetchFinanceWorkspace } from "@/lib/data/finance-service";
import { buildSmartNotifications } from "@/lib/domain/notifications";
import type { NotificationStatus } from "@/lib/domain/types";

export interface PushSubscriptionRecord {
  id: string;
  user_id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
}

export interface PushMessagePayload {
  title: string;
  body: string;
  url?: string;
  tag?: string;
}

function normalizeVapidKey(raw: string | undefined): string {
  if (!raw) return "";
  return raw
    .trim()
    .replace(/^["']|["']$/g, "")
    .replace(/\s+/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

export function getVapidConfig() {
  const publicKey = normalizeVapidKey(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY);
  const privateKey = normalizeVapidKey(process.env.VAPID_PRIVATE_KEY);
  const subject =
    process.env.VAPID_SUBJECT?.trim().replace(/^["']|["']$/g, "") ||
    "mailto:hola@nuvia.app";

  return {
    publicKey,
    privateKey,
    subject,
    isConfigured: Boolean(publicKey && privateKey),
  };
}

let vapidInitialized = false;

function ensureVapidInitialized(): boolean {
  const { publicKey, privateKey, subject, isConfigured } = getVapidConfig();
  if (!isConfigured) return false;
  if (!vapidInitialized) {
    webpush.setVapidDetails(subject, publicKey, privateKey);
    vapidInitialized = true;
  }
  return true;
}

export async function sendPushToSubscription(
  supabase: SupabaseClient,
  subscription: PushSubscriptionRecord,
  payload: PushMessagePayload
): Promise<{ ok: boolean; expired?: boolean; error?: string; statusCode?: number }> {
  if (!ensureVapidInitialized()) {
    return { ok: false, error: "Claves VAPID no configuradas." };
  }

  try {
    await webpush.sendNotification(
      {
        endpoint: subscription.endpoint,
        keys: {
          p256dh: subscription.p256dh,
          auth: subscription.auth,
        },
      },
      JSON.stringify(payload),
      { TTL: 60 * 60 * 12 }
    );
    return { ok: true };
  } catch (err: unknown) {
    const statusCode =
      typeof err === "object" && err !== null && "statusCode" in err
        ? Number((err as { statusCode?: number }).statusCode)
        : undefined;
    const message =
      err instanceof Error
        ? err.message
        : typeof err === "object" && err !== null && "body" in err
          ? String((err as { body?: unknown }).body)
          : "Error desconocido al enviar push";

    if (statusCode === 404 || statusCode === 410) {
      await supabase
        .from("push_subscriptions")
        .delete()
        .eq("id", subscription.id);
      return { ok: false, expired: true, statusCode, error: message };
    }

    return { ok: false, statusCode, error: message };
  }
}

export async function dispatchSmartNotificationsForUser(
  supabase: SupabaseClient,
  userId: string,
  options?: { maxPerRun?: number }
): Promise<{ sent: number; skipped: number; pendingAlerts: number }> {
  if (!ensureVapidInitialized()) {
    return { sent: 0, skipped: 0, pendingAlerts: 0 };
  }

  const { data: subs, error: subsError } = await supabase
    .from("push_subscriptions")
    .select("id, user_id, endpoint, p256dh, auth")
    .eq("user_id", userId);

  if (subsError || !subs || subs.length === 0) {
    return { sent: 0, skipped: 0, pendingAlerts: 0 };
  }

  const workspace = await fetchFinanceWorkspace(supabase, userId);
  const stateMap = new Map<string, NotificationStatus>(
    Object.entries(workspace.notificationStates)
  );

  const notifications = buildSmartNotifications({
    accounts: workspace.accounts,
    categories: workspace.categories,
    transactions: workspace.transactions,
    budgets: workspace.budgets,
    savingsGoals: workspace.savingsGoals,
    transfers: workspace.transfers,
    recurringRules: workspace.recurringRules,
    preferences: workspace.preferences,
    stateMap,
    currency: workspace.profile?.currency ?? "MXN",
    locale: workspace.profile?.locale ?? "es-MX",
  }).filter((n) => n.status === "unread");

  if (notifications.length === 0) {
    return { sent: 0, skipped: 0, pendingAlerts: 0 };
  }

  const { data: sentRows } = await supabase
    .from("push_dispatch_log")
    .select("notification_key")
    .eq("user_id", userId)
    .in(
      "notification_key",
      notifications.map((n) => n.key)
    );

  const alreadySent = new Set(
    (sentRows ?? []).map((r) => String(r.notification_key))
  );
  const unsent = notifications.filter((n) => !alreadySent.has(n.key));
  const batch = unsent.slice(0, options?.maxPerRun ?? 5);

  let sent = 0;
  for (const item of batch) {
    let deliveredAny = false;
    for (const sub of subs as PushSubscriptionRecord[]) {
      const result = await sendPushToSubscription(supabase, sub, {
        title: item.title,
        body: item.message,
        url: item.actionHref,
        tag: item.key,
      });
      if (result.ok) {
        deliveredAny = true;
      }
    }

    if (deliveredAny) {
      await supabase.from("push_dispatch_log").upsert(
        {
          user_id: userId,
          notification_key: item.key,
          sent_at: new Date().toISOString(),
        },
        { onConflict: "user_id,notification_key" }
      );
      sent += 1;
    }
  }

  return {
    sent,
    skipped: notifications.length - unsent.length,
    pendingAlerts: notifications.length,
  };
}
