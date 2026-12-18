import { Suspense } from "react";
import type { Metadata } from "next";
import { ConfiguracionView } from "@/components/configuracion/ConfiguracionView";

export const metadata: Metadata = {
  title: "Configuración",
};

export default function ConfiguracionPage() {
  const aiLlmEnabled = Boolean(process.env.GEMINI_API_KEY);

  return (
    <Suspense
      fallback={
        <div className="h-64 animate-pulse rounded-2xl border border-border bg-surface" />
      }
    >
      <ConfiguracionView aiLlmEnabled={aiLlmEnabled} />
    </Suspense>
  );
}
