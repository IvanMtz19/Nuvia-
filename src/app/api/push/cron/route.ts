import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import {
  dispatchSmartNotificationsForUser,
  getVapidConfig,
} from "@/lib/push/web-push";

async function handleCron(request: Request) {
  const cronSecret = process.env.CRON_SECRET?.trim();
  if (cronSecret) {
    const authHeader = request.headers.get("authorization");
    if (authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }
  } else {
    return NextResponse.json(
      { error: "CRON_SECRET no está configurado en el servidor." },
      { status: 500 }
    );
  }

  const { isConfigured } = getVapidConfig();
  if (!isConfigured) {
    return NextResponse.json(
      { error: "Claves VAPID no configuradas." },
      { status: 500 }
    );
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!url || !serviceKey) {
    return NextResponse.json(
      { error: "Falta SUPABASE_SERVICE_ROLE_KEY para ejecutar el cron." },
      { status: 500 }
    );
  }

  const admin = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: subUsers, error } = await admin
    .from("push_subscriptions")
    .select("user_id");

  if (error) {
    return NextResponse.json(
      { error: "Error consultando suscripciones" },
      { status: 500 }
    );
  }

  const uniqueUserIds = Array.from(
    new Set((subUsers ?? []).map((row) => String(row.user_id)))
  );

  let totalSent = 0;
  for (const userId of uniqueUserIds) {
    const res = await dispatchSmartNotificationsForUser(admin, userId, {
      maxPerRun: 5,
    });
    totalSent += res.sent;
  }

  return NextResponse.json({
    ok: true,
    usersProcessed: uniqueUserIds.length,
    notificationsSent: totalSent,
  });
}

export async function GET(request: Request) {
  return handleCron(request);
}

export async function POST(request: Request) {
  return handleCron(request);
}
