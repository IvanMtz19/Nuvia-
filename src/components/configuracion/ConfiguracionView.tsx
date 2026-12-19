"use client";

import { useState, type FormEvent } from "react";
import {
  Bell,
  Database,
  Shield,
  Sliders,
  Sparkles,
  UserCheck,
} from "lucide-react";
import type { DashboardFocus, UserPreferences } from "@/lib/domain/types";
import {
  createSupabaseBrowserClient,
  isSupabaseConfigured,
} from "@/lib/data/supabase/client";
import {
  updateProfile,
  upsertUserPreferences,
} from "@/lib/data/finance-service";
import { useFinanceWorkspace } from "@/lib/data/useFinanceWorkspace";
import { PageHeader } from "@/components/layout/PageHeader";
import { PushNotificationControls } from "@/components/pwa/PushNotificationControls";
import { Card, CardHeader } from "@/components/ui/Card";

const CURRENCIES = [
  { code: "MXN", label: "MXN — Peso mexicano" },
  { code: "USD", label: "USD — Dólar estadounidense" },
  { code: "EUR", label: "EUR — Euro" },
  { code: "COP", label: "COP — Peso colombiano" },
  { code: "ARS", label: "ARS — Peso argentino" },
  { code: "CLP", label: "CLP — Peso chileno" },
  { code: "PEN", label: "PEN — Sol peruano" },
];

const LOCALES = [
  { code: "es-MX", label: "Español (México)" },
  { code: "es-ES", label: "Español (España)" },
  { code: "es-CO", label: "Español (Colombia)" },
  { code: "es-AR", label: "Español (Argentina)" },
  { code: "en-US", label: "English (United States)" },
];

export function ConfiguracionView({
  aiLlmEnabled,
}: {
  aiLlmEnabled: boolean;
}) {
  const { data, loading, reload } = useFinanceWorkspace();
  const supabaseReady = isSupabaseConfigured();

  const [draftName, setDraftName] = useState<string | null>(null);
  const [draftCurrency, setDraftCurrency] = useState<string | null>(null);
  const [draftLocale, setDraftLocale] = useState<string | null>(null);
  const [draftPrefs, setDraftPrefs] = useState<UserPreferences | null>(null);

  const [saving, setSaving] = useState(false);
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fullName = draftName ?? data?.profile?.fullName ?? "";
  const currency = draftCurrency ?? data?.profile?.currency ?? "MXN";
  const locale = draftLocale ?? data?.profile?.locale ?? "es-MX";
  const prefs = draftPrefs ?? data?.preferences ?? null;

  async function handleSaveProfile(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatusMessage(null);
    setErrorMessage(null);

    const supabase = createSupabaseBrowserClient();
    if (!supabase || !data) return;

    setSaving(true);
    try {
      await updateProfile(supabase, data.userId, {
        fullName,
        currency,
        locale,
      });
      setStatusMessage(
        "Preferencias de perfil, moneda y región actualizadas correctamente."
      );
      await reload();
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "No se pudo actualizar la configuración."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleSavePreferences(nextPrefs: UserPreferences) {
    setDraftPrefs(nextPrefs);
    setStatusMessage(null);
    setErrorMessage(null);

    if (!data || data.pendingMigration0003) return;
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    setSavingPrefs(true);
    try {
      await upsertUserPreferences(supabase, nextPrefs);
      setStatusMessage("Preferencias inteligentes y de privacidad guardadas.");
      await reload();
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "No se pudieron guardar las preferencias."
      );
    } finally {
      setSavingPrefs(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Configuración"
        subtitle="Perfil, personalización, notificaciones inteligentes y privacidad de datos"
      />

      {data?.pendingMigration0003 ? (
        <div
          role="status"
          className="mb-6 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-800"
        >
          Para guardar personalización, alertas y privacidad en Supabase,
          ejecuta <code>supabase/migrations/0003_phase3_complete.sql</code> en
          tu SQL Editor.
        </div>
      ) : null}

      {statusMessage ? (
        <div
          role="status"
          className="mb-6 rounded-xl border border-secondary/40 bg-soft px-4 py-3 text-sm text-primary"
        >
          {statusMessage}
        </div>
      ) : null}

      {errorMessage ? (
        <div
          role="alert"
          className="mb-6 rounded-xl border border-expense/30 bg-expense/10 px-4 py-3 text-sm text-expense"
        >
          {errorMessage}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Perfil y moneda */}
        <Card className="lg:col-span-2">
          <CardHeader
            title="Perfil y formato financiero"
            description="Personaliza tu nombre, moneda principal y formato regional en toda la aplicación"
            action={
              <span className="flex size-9 items-center justify-center rounded-lg bg-soft text-primary">
                <UserCheck className="size-4.5" aria-hidden="true" />
              </span>
            }
          />

          {loading ? (
            <div className="h-32 animate-pulse rounded-xl bg-background" />
          ) : (
            <form
              onSubmit={handleSaveProfile}
              className="grid grid-cols-1 gap-4 md:grid-cols-3"
            >
              <div>
                <label
                  htmlFor="cfg-name"
                  className="mb-1.5 block text-sm font-medium text-ink"
                >
                  Nombre completo
                </label>
                <input
                  id="cfg-name"
                  type="text"
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => setDraftName(e.target.value)}
                  placeholder="Tu nombre"
                  className="min-h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm text-ink"
                />
              </div>

              <div>
                <label
                  htmlFor="cfg-currency"
                  className="mb-1.5 block text-sm font-medium text-ink"
                >
                  Moneda principal
                </label>
                <select
                  id="cfg-currency"
                  value={currency}
                  onChange={(e) => setDraftCurrency(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-ink"
                >
                  {CURRENCIES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="cfg-locale"
                  className="mb-1.5 block text-sm font-medium text-ink"
                >
                  Región / Idioma numérico
                </label>
                <select
                  id="cfg-locale"
                  value={locale}
                  onChange={(e) => setDraftLocale(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-ink"
                >
                  {LOCALES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end md:col-span-3">
                <button
                  type="submit"
                  disabled={saving}
                  className="min-h-10 rounded-xl bg-primary px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-primary/90 disabled:opacity-60"
                >
                  {saving ? "Guardando..." : "Guardar preferencias"}
                </button>
              </div>
            </form>
          )}
        </Card>

        {/* Personalización avanzada */}
        {prefs ? (
          <Card>
            <CardHeader
              title="Personalización del Dashboard"
              description="Adapta qué módulos prioriza Nuvia según tu objetivo financiero"
              action={
                <Sliders className="size-4 text-muted" aria-hidden="true" />
              }
            />
            <div className="space-y-4">
              <div>
                <label
                  htmlFor="cfg-focus"
                  className="mb-1.5 block text-sm font-medium text-ink"
                >
                  Enfoque principal
                </label>
                <select
                  id="cfg-focus"
                  disabled={savingPrefs}
                  value={prefs.dashboardFocus}
                  onChange={(e) =>
                    void handleSavePreferences({
                      ...prefs,
                      dashboardFocus: e.target.value as DashboardFocus,
                    })
                  }
                  className="min-h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-ink"
                >
                  <option value="balanced">Equilibrado (visión general)</option>
                  <option value="saving">Enfocado en ahorro y metas</option>
                  <option value="control">
                    Enfocado en control de gastos y presupuestos
                  </option>
                </select>
              </div>

              <label className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background/60 px-3.5 py-2.5 text-sm">
                <span>Mostrar proyecciones en el Dashboard</span>
                <input
                  type="checkbox"
                  checked={prefs.showProjectionsOnDashboard}
                  onChange={(e) =>
                    void handleSavePreferences({
                      ...prefs,
                      showProjectionsOnDashboard: e.target.checked,
                    })
                  }
                  className="size-4 accent-primary"
                />
              </label>

              <label className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background/60 px-3.5 py-2.5 text-sm">
                <span>Mostrar alertas inteligentes en el Dashboard</span>
                <input
                  type="checkbox"
                  checked={prefs.showSmartAlertsOnDashboard}
                  onChange={(e) =>
                    void handleSavePreferences({
                      ...prefs,
                      showSmartAlertsOnDashboard: e.target.checked,
                    })
                  }
                  className="size-4 accent-primary"
                />
              </label>
            </div>
          </Card>
        ) : null}

        {/* Notificaciones inteligentes */}
        {prefs ? (
          <Card>
              <CardHeader
                title="Notificaciones inteligentes"
                description="Elige qué tipo de alertas deseas recibir"
                action={<Bell className="size-4 text-muted" aria-hidden="true" />}
              />
              <div className="mb-3">
                <PushNotificationControls compact />
              </div>
              <div className="space-y-2.5">
              {(
                [
                  {
                    key: "notifyBudgets",
                    label: "Presupuestos próximos a agotarse o excedidos",
                  },
                  {
                    key: "notifyRecurring",
                    label: "Recordatorios de pagos recurrentes próximos",
                  },
                  {
                    key: "notifyGoals",
                    label: "Avance y fechas límite de metas de ahorro",
                  },
                  {
                    key: "notifyUnusualExpenses",
                    label: "Detección de gastos inusuales",
                  },
                  {
                    key: "notifyLiquidity",
                    label: "Alertas preventivas de liquidez",
                  },
                ] as const
              ).map((item) => (
                <label
                  key={item.key}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background/60 px-3.5 py-2.5 text-sm"
                >
                  <span>{item.label}</span>
                  <input
                    type="checkbox"
                    checked={prefs[item.key]}
                    onChange={(e) =>
                      void handleSavePreferences({
                        ...prefs,
                        [item.key]: e.target.checked,
                      })
                    }
                    className="size-4 accent-primary"
                  />
                </label>
              ))}
            </div>
          </Card>
        ) : null}

        {/* Privacidad y uso de información */}
        {prefs ? (
          <Card className="lg:col-span-2">
            <CardHeader
              title="Privacidad y uso de información financiera"
              description="Controla cómo utilizan tus datos las funciones inteligentes de Nuvia"
              action={
                <Shield className="size-4 text-primary" aria-hidden="true" />
              }
            />
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <label className="flex items-start justify-between gap-4 rounded-xl border border-border bg-background/60 p-4 text-sm">
                <div>
                  <p className="font-medium text-ink">
                    Permitir acceso de Nuvia AI a mis datos financieros
                  </p>
                  <p className="mt-0.5 text-xs text-muted">
                    Si lo desactivas, el asistente no consultará tus cuentas,
                    movimientos ni metas.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={prefs.allowAiDataAccess}
                  onChange={(e) =>
                    void handleSavePreferences({
                      ...prefs,
                      allowAiDataAccess: e.target.checked,
                    })
                  }
                  className="mt-1 size-4 shrink-0 accent-primary"
                />
              </label>

              <label className="flex items-start justify-between gap-4 rounded-xl border border-border bg-background/60 p-4 text-sm">
                <div>
                  <p className="font-medium text-ink">
                    Automatización y categorización sugerida
                  </p>
                  <p className="mt-0.5 text-xs text-muted">
                    Permite sugerir categorías y detectar pagos recurrentes a
                    partir de tu historial.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={prefs.allowSmartPersonalization}
                  onChange={(e) =>
                    void handleSavePreferences({
                      ...prefs,
                      allowSmartPersonalization: e.target.checked,
                    })
                  }
                  className="mt-1 size-4 shrink-0 accent-primary"
                />
              </label>
            </div>
          </Card>
        ) : null}

        <Card>
          <CardHeader
            title="Base de datos y autenticación"
            description="Persistencia en PostgreSQL mediante Supabase"
          />
          <div className="flex items-start gap-3 rounded-xl border border-border bg-background p-4">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-soft text-primary">
              <Database className="size-4.5" aria-hidden="true" />
            </span>
            <div className="text-sm">
              <p className="font-medium text-ink">
                {supabaseReady
                  ? "Conectado a Supabase"
                  : "Pendiente de configurar credenciales de Supabase"}
              </p>
              <p className="mt-1 text-muted">
                {data?.pendingMigration0003
                  ? "Ejecuta supabase/migrations/0003_phase3_complete.sql para activar todas las tablas de Fase 3."
                  : "Todas las tablas y políticas RLS de la Fase 3 están activas."}
              </p>
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Nuvia AI"
            description="Estado del motor de consultas financieras"
          />
          <div className="flex items-start gap-3 rounded-xl border border-border bg-background p-4">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-soft text-primary">
              <Sparkles className="size-4.5" aria-hidden="true" />
            </span>
            <div className="text-sm">
              <p className="font-medium text-ink">
                {aiLlmEnabled
                  ? "Motor LLM externo conectado en servidor"
                  : "Motor determinista local activo"}
              </p>
              <p className="mt-1 text-muted">
                {aiLlmEnabled
                  ? "Nuvia AI sintetiza respuestas conversacionales usando tu contexto financiero real sin exponer claves en el frontend."
                  : "Nuvia AI responde usando cálculos deterministas sobre tus datos reales. Si deseas habilitar lenguaje natural con Gemini, agrega GEMINI_API_KEY en .env.local."}
              </p>
            </div>
          </div>
        </Card>
      </div>
    </>
  );
}
