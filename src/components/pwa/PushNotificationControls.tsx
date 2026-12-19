"use client";

import { useEffect, useState } from "react";
import { Bell, BellOff, BellRing, Send, Smartphone } from "lucide-react";

interface PushStatusResponse {
  configured: boolean;
  publicKey: string | null;
  subscriptionCount: number;
  pendingMigration0005?: boolean;
}

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

async function getSwRegistrationWithTimeout(
  timeoutMs = 3000
): Promise<ServiceWorkerRegistration | null> {
  const existing = await navigator.serviceWorker.getRegistration();
  if (existing?.active) return existing;

  const regPromise = (async () => {
    const reg = existing ?? (await navigator.serviceWorker.register("/sw.js"));
    if (reg.active) return reg;
    return await navigator.serviceWorker.ready;
  })();

  const timeoutPromise = new Promise<null>((resolve) => {
    window.setTimeout(() => resolve(null), timeoutMs);
  });

  return Promise.race([regPromise, timeoutPromise]);
}

export function PushNotificationControls({
  compact = false,
}: {
  compact?: boolean;
}) {
  const [supported, setSupported] = useState(true);
  const [needsIosInstall, setNeedsIosInstall] = useState(false);
  const [permission, setPermission] = useState<NotificationPermission>("default");
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [publicKey, setPublicKey] = useState<string | null>(null);
  const [serverConfigured, setServerConfigured] = useState(true);
  const [pendingMigration, setPendingMigration] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{
    type: "ok" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const ua = window.navigator.userAgent;
      const isIos = /iPad|iPhone|iPod/.test(ua);
      const isStandalone =
        window.matchMedia("(display-mode: standalone)").matches ||
        ("standalone" in window.navigator &&
          Boolean((window.navigator as { standalone?: boolean }).standalone));

      const hasApis =
        "serviceWorker" in navigator &&
        "PushManager" in window &&
        "Notification" in window;

      if (!hasApis) {
        await Promise.resolve();
        if (cancelled) return;
        setNeedsIosInstall(isIos && !isStandalone);
        setSupported(false);
        setLoading(false);
        return;
      }

      try {
        const [reg, statusRes] = await Promise.all([
          getSwRegistrationWithTimeout(3000),
          fetch("/api/push/subscribe", { cache: "no-store" }),
        ]);

        const sub = reg ? await reg.pushManager.getSubscription() : null;
        const status = statusRes.ok
          ? ((await statusRes.json()) as PushStatusResponse)
          : null;

        if (cancelled) return;
        setNeedsIosInstall(isIos && !isStandalone);
        setPermission(Notification.permission);
        setIsSubscribed(Boolean(sub));
        if (status) {
          setServerConfigured(status.configured);
          setPublicKey(status.publicKey);
          setPendingMigration(Boolean(status.pendingMigration0005));
        }
      } catch {
        if (!cancelled) {
          setNeedsIosInstall(isIos && !isStandalone);
          setPermission(Notification.permission);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleEnable() {
    if (!publicKey) {
      setFeedback({
        type: "error",
        text: "Falta configurar la clave pública VAPID en el servidor.",
      });
      return;
    }

    setBusy(true);
    setFeedback(null);
    try {
      const perm = await Notification.requestPermission();
      setPermission(perm);

      if (perm !== "granted") {
        setFeedback({
          type: "error",
          text: "Permiso denegado. Habilita las notificaciones en la configuración de tu navegador.",
        });
        return;
      }

      const reg = await getSwRegistrationWithTimeout(6000);
      if (!reg) {
        throw new Error(
          "El service worker aún no está listo. Recarga la página e intenta de nuevo."
        );
      }
      let subscription = await reg.pushManager.getSubscription();
      if (!subscription) {
        subscription = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(publicKey),
        });
      }

      const res = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(subscription.toJSON()),
      });

      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        throw new Error(json.error ?? "No se pudo registrar este dispositivo.");
      }

      setIsSubscribed(true);
      setFeedback({
        type: "ok",
        text: "Notificaciones push activadas en este dispositivo.",
      });
    } catch (err) {
      setFeedback({
        type: "error",
        text:
          err instanceof Error
            ? err.message
            : "No se pudieron activar las notificaciones push.",
      });
    } finally {
      setBusy(false);
    }
  }

  async function handleDisable() {
    setBusy(true);
    setFeedback(null);
    try {
      const reg = await getSwRegistrationWithTimeout(4000);
      const subscription = reg
        ? await reg.pushManager.getSubscription()
        : null;
      const endpoint = subscription?.endpoint;
      if (subscription) {
        await subscription.unsubscribe();
      }
      await fetch("/api/push/subscribe", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ endpoint }),
      });

      setIsSubscribed(false);
      setFeedback({
        type: "ok",
        text: "Notificaciones push desactivadas en este dispositivo.",
      });
    } catch {
      setFeedback({
        type: "error",
        text: "No se pudo desactivar la suscripción en este dispositivo.",
      });
    } finally {
      setBusy(false);
    }
  }

  async function handleSendTest(mode: "test" | "sync") {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/push/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        error?: string;
        sent?: number;
        pendingAlerts?: number;
      };

      if (!res.ok) {
        throw new Error(
          json.error ?? `No se pudo enviar la notificación (HTTP ${res.status}).`
        );
      }

      if (mode === "sync") {
        setFeedback({
          type: "ok",
          text:
            (json.sent ?? 0) > 0
              ? `Se enviaron ${json.sent} alerta(s) pendiente(s) a tus dispositivos.`
              : "No hay alertas nuevas sin enviar en este momento.",
        });
      } else {
        setFeedback({
          type: "ok",
          text: "Notificación de prueba enviada. Revisa tu dispositivo.",
        });
      }
    } catch (err) {
      setFeedback({
        type: "error",
        text:
          err instanceof Error
            ? err.message
            : "Error al enviar la notificación.",
      });
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <div className="rounded-xl border border-border bg-background/60 px-4 py-3 text-xs text-muted">
        Verificando soporte de notificaciones push...
      </div>
    );
  }

  if (needsIosInstall) {
    return (
      <div className="rounded-xl border border-primary/20 bg-soft/60 px-4 py-3 text-xs text-ink">
        <div className="flex items-start gap-2.5">
          <Smartphone className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
          <div>
            <p className="font-medium">Instala Nuvia para recibir notificaciones en iPhone</p>
            <p className="mt-0.5 text-muted">
              En iOS, las notificaciones push funcionan únicamente cuando abres Nuvia desde tu pantalla de inicio (Compartir → Añadir a pantalla de inicio).
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (!supported) {
    return (
      <div className="rounded-xl border border-border bg-background/60 px-4 py-3 text-xs text-muted">
        Este navegador no soporta notificaciones Web Push.
      </div>
    );
  }

  return (
    <div
      className={
        compact
          ? "rounded-xl border border-border bg-background/60 p-3.5"
          : "rounded-2xl border border-border bg-surface p-4 sm:p-5"
      }
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-soft text-primary">
            {isSubscribed ? (
              <BellRing className="size-4" aria-hidden="true" />
            ) : (
              <Bell className="size-4" aria-hidden="true" />
            )}
          </div>
          <div>
            <p className="text-sm font-semibold text-ink">
              Notificaciones push en este dispositivo
            </p>
            <p className="mt-0.5 text-xs text-muted">
              {permission === "denied"
                ? "El permiso está bloqueado en el navegador. Actívalo en los ajustes del sitio."
                : isSubscribed
                  ? "Activas: recibirás alertas importantes incluso con la app cerrada."
                  : "Recibe alertas de presupuestos, pagos recurrentes y liquidez en tu teléfono."}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isSubscribed ? (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleSendTest("test")}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-border bg-surface px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:bg-background disabled:opacity-60"
              >
                <Send className="size-3.5 text-primary" aria-hidden="true" />
                <span>Probar</span>
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleSendTest("sync")}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-primary px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-primary/90 disabled:opacity-60"
              >
                <BellRing className="size-3.5" aria-hidden="true" />
                <span>Enviar alertas</span>
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleDisable()}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-border bg-surface px-3 py-1.5 text-xs font-medium text-muted transition-colors hover:text-expense disabled:opacity-60"
              >
                <BellOff className="size-3.5" aria-hidden="true" />
                <span>Desactivar</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              disabled={busy || !serverConfigured || permission === "denied"}
              onClick={() => void handleEnable()}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-primary/90 disabled:opacity-60"
            >
              <Bell className="size-3.5" aria-hidden="true" />
              <span>Activar push</span>
            </button>
          )}
        </div>
      </div>

      {pendingMigration ? (
        <p className="mt-2.5 text-xs text-amber-700">
          Ejecuta <code>supabase/migrations/0005_push_notifications.sql</code> en
          Supabase para guardar suscripciones de dispositivos.
        </p>
      ) : null}

      {!serverConfigured ? (
        <p className="mt-2.5 text-xs text-amber-700">
          Falta configurar <code>NEXT_PUBLIC_VAPID_PUBLIC_KEY</code> y{" "}
          <code>VAPID_PRIVATE_KEY</code> en el entorno.
        </p>
      ) : null}

      {feedback ? (
        <p
          role="status"
          className={`mt-2.5 text-xs ${
            feedback.type === "ok" ? "text-primary" : "text-expense"
          }`}
        >
          {feedback.text}
        </p>
      ) : null}
    </div>
  );
}
