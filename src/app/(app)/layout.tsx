import type { ReactNode } from "react";
import { AppSidebar } from "@/components/layout/AppSidebar";
import { MotionProvider } from "@/components/ui/MotionPrimitives";

export default function AppShellLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <MotionProvider>
      <div className="min-h-dvh bg-background text-ink">
        <a href="#main-content" className="skip-link">
          Saltar al contenido principal
        </a>

        <AppSidebar />

        <main
          id="main-content"
          tabIndex={-1}
          className="ps-64 min-h-dvh outline-none"
        >
          <div className="mx-auto max-w-[1280px] px-8 py-8">{children}</div>
        </main>
      </div>
    </MotionProvider>
  );
}
