import type { ReactNode } from "react";
import { AppSidebar } from "@/components/layout/AppSidebar";
import { AppEntrance } from "@/components/ui/AppEntrance";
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
          className="min-h-dvh pt-[calc(0.5rem+env(safe-area-inset-top))] pb-[calc(6rem+env(safe-area-inset-bottom))] outline-none lg:ps-64 lg:pt-0 lg:pb-0"
        >
          <AppEntrance>
            <div className="mx-auto max-w-[1280px] px-4 py-4 sm:px-6 sm:py-5 lg:px-8 lg:py-6">
              {children}
            </div>
          </AppEntrance>
        </main>
      </div>
    </MotionProvider>
  );
}
