import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/data/supabase/server";
import {
  dispatchSmartNotificationsForUser,
  getVapidConfig,
  sendPushToSubscription,
  type PushSubscriptionRecord,
} from "@/lib/push/web-push";

export async function POST(request: Request) {
  try {
    const { isConfigured } = getVapidConfig();
    if (!isConfigured) {
      return NextResponse.json(
        { error: "Faltan las claves VAPID en el servidor." },
        { status: 500 }
      );
    }

    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return NextResponse.json(
        { error: "Supabase no configurado" },
        { status: 500 }
      );
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    const body = (await request.json().catch(() => null)) as {
      mode?: "test" | "sync";
    } | null;

    if (body?.mode === "sync") {
      const summary = await dispatchSmartNotificationsForUser(
        supabase,
        user.id,
        {
          maxPerRun: 5,
        }
      );
      return NextResponse.json({ ok: true, ...summary });
    }

    const { data: subs, error } = await supabase
      .from("push_subscriptions")
      .select("id, user_id, endpoint, p256dh, auth")
      .eq("user_id", user.id);

    if (error) {
      return NextResponse.json(
        {
          error:
            "No se pudieron consultar tus suscripciones. Verifica la migración 0005.",
        },
        { status: 500 }
      );
    }

    if (!subs || subs.length === 0) {
      return NextResponse.json(
        { error: "No tienes dispositivos suscritos todavía." },
        { status: 400 }
      );
    }

    let delivered = 0;
    let lastError: string | undefined;
    let lastStatus: number | undefined;
    for (const sub of subs as PushSubscriptionRecord[]) {
      const res = await sendPushToSubscription(supabase, sub, {
        title: "Nuvia — Notificaciones activas",
        body: "Las alertas push ya están funcionando en este dispositivo.",
        url: "/notificaciones",
        tag: "nuvia-test-push",
      });
      if (res.ok) {
        delivered += 1;
      } else {
        lastError = res.error;
        lastStatus = res.statusCode;
      }
    }

    if (delivered === 0) {
      return NextResponse.json(
        {
          error: lastError
            ? `No se pudo entregar (${lastStatus ?? "error"}): ${lastError}`
            : "No se pudo entregar la notificación. Vuelve a activar las notificaciones en este dispositivo.",
        },
        { status: 502 }
      );
    }

    return NextResponse.json({ ok: true, delivered });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Error interno al enviar push.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
