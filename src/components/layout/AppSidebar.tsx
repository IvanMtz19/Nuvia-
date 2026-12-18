"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeftRight,
  BarChart3,
  LayoutDashboard,
  PiggyBank,
  Settings,
  Target,
  User,
  Wallet,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { NuviaLogo } from "@/components/ui/NuviaLogo";

const NAV_ITEMS = [
  { href: "/", label: "Inicio", icon: LayoutDashboard },
  { href: "/movimientos", label: "Movimientos", icon: ArrowLeftRight },
  { href: "/cuentas", label: "Cuentas", icon: Wallet },
  { href: "/presupuestos", label: "Presupuestos", icon: PiggyBank },
  { href: "/metas", label: "Metas de ahorro", icon: Target },
  { href: "/analisis", label: "Análisis", icon: BarChart3 },
  { href: "/configuracion", label: "Configuración", icon: Settings },
] as const;

export function AppSidebar() {
  const pathname = usePathname();

  return (
    <aside className="fixed inset-y-0 inset-inline-start-0 z-30 flex w-64 flex-col border-r border-border bg-surface">
      <div className="flex h-16 items-center border-b border-border/70 px-6">
        <Link href="/" className="rounded-lg focus-visible:outline-primary">
          <NuviaLogo />
        </Link>
      </div>

      <nav
        aria-label="Navegación principal"
        className="flex-1 overflow-y-auto px-3 py-5 [scrollbar-gutter:stable]"
      >
        <ul className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            const Icon = item.icon;

            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "group flex min-h-10 items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-soft text-primary"
                      : "text-muted hover:bg-background hover:text-ink"
                  )}
                >
                  <Icon
                    aria-hidden="true"
                    className={cn(
                      "size-4.5 shrink-0 transition-colors",
                      isActive
                        ? "text-primary"
                        : "text-muted group-hover:text-ink"
                    )}
                  />
                  <span>{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="border-t border-border/70 p-3">
        <Link
          href="/configuracion"
          className="flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-background"
        >
          <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-soft text-primary">
            <User className="size-4.5" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-ink">
              Espacio personal
            </p>
            <p className="truncate text-xs text-muted">
              Administración manual
            </p>
          </div>
        </Link>
      </div>
    </aside>
  );
}
