import { Suspense } from "react";
import type { Metadata } from "next";
import { NuviaAiView } from "@/components/asistente/NuviaAiView";

export const metadata: Metadata = {
  title: "Nuvia AI",
};

export default function AsistentePage() {
  const aiLlmEnabled = Boolean(process.env.GEMINI_API_KEY);

  return (
    <Suspense
      fallback={
        <div className="h-80 animate-pulse rounded-2xl border border-border bg-surface" />
      }
    >
      <NuviaAiView aiLlmEnabled={aiLlmEnabled} />
    </Suspense>
  );
}
