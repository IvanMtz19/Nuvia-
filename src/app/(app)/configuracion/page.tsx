import type { Metadata } from "next";
import { Database, Sparkles } from "lucide-react";
import { isSupabaseConfigured } from "@/lib/data/supabase/client";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardHeader } from "@/components/ui/Card";

export const metadata: Metadata = {
  title: "Configuración",
};

export default function ConfiguracionPage() {
  const supabaseReady = isSupabaseConfigured();

  return (
    <>
      <PageHeader
        title="Configuración"
        subtitle="Estado del entorno, persistencia y arquitectura de Nuvia"
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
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
                  ? "Variables de entorno de Supabase detectadas"
                  : "Pendiente de configurar credenciales de Supabase"}
              </p>
              <p className="mt-1 text-muted">
                {supabaseReady
                  ? "El cliente de Supabase está listo para conectarse a tu proyecto."
                  : "Configura NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_ANON_KEY en .env.local y aplica la migración inicial en supabase/migrations/0001_initial_schema.sql."}
              </p>
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Asistente financiero con IA"
            description="Preparación arquitectónica para futuras versiones"
          />
          <div className="flex items-start gap-3 rounded-xl border border-border bg-background p-4">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-soft text-primary">
              <Sparkles className="size-4.5" aria-hidden="true" />
            </span>
            <div className="text-sm">
              <p className="font-medium text-ink">
                Arquitectura preparada (no conectado)
              </p>
              <p className="mt-1 text-muted">
                El contrato de contexto financiero (FinancialAssistantPort) está
                listo en el dominio para consultar movimientos, metas y
                presupuestos cuando decidas integrar un proveedor de IA.
              </p>
            </div>
          </div>
        </Card>
      </div>
    </>
  );
}
