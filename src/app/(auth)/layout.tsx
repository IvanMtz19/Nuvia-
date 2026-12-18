import type { ReactNode } from "react";
import { NuviaLogo } from "@/components/ui/NuviaLogo";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-background px-4 py-12">
      <div className="mb-8">
        <NuviaLogo />
      </div>
      <main className="w-full max-w-md rounded-2xl border border-border bg-surface p-8 shadow-[0_1px_3px_rgba(32,41,35,0.05)]">
        {children}
      </main>
    </div>
  );
}
