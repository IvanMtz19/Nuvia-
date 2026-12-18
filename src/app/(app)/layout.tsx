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
      <div className="min-h-dvh overflow-x-hidden bg-background text-ink">
        <a href="#main-content" className="skip-link">
          Saltar al contenido principal
        </a>

        <AppSidebar />

        <main
          id="main-content"
          tabIndex={-1}
          className="pt-14 pb-20 lg:pt-0 lg:pb-0 lg:ps-64 min-h-dvh outline-none"
        >
          <div className="mx-auto max-w-[1280px] px-4 py-5 sm:px-6 lg:px-8 lg:py-8">
            {children}
          </div>
        </main>
      </div>
    </MotionProvider>
  );
}
