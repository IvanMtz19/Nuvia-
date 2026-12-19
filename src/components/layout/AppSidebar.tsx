"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowLeftRight,
  BarChart3,
  Bell,
  LayoutDashboard,
  LogOut,
  MoreHorizontal,
  PiggyBank,
  Plus,
  Scale,
  Settings,
  Sparkles,
  Target,
  Wallet,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { createSupabaseBrowserClient } from "@/lib/data/supabase/client";
import { NuviaLogo } from "@/components/ui/NuviaLogo";
import { PwaInstallButton } from "@/components/pwa/PwaManager";

const NAV_GROUPS = [
  {
    label: "Principal",
    items: [
      { href: "/", label: "Inicio", icon: LayoutDashboard },
      { href: "/movimientos", label: "Movimientos", icon: ArrowLeftRight },
      { href: "/cuentas", label: "Cuentas", icon: Wallet },
      { href: "/presupuestos", label: "Presupuestos", icon: PiggyBank },
      { href: "/metas", label: "Metas de ahorro", icon: Target },
    ],
  },
  {
    label: "Inteligencia",
    items: [
      { href: "/analisis", label: "Análisis", icon: BarChart3 },
      { href: "/evaluador", label: "Evaluador", icon: Scale },
      { href: "/asistente", label: "Nuvia AI", icon: Sparkles },
    ],
  },
  {
    label: "Sistema",
    items: [
      { href: "/notificaciones", label: "Notificaciones", icon: Bell },
      { href: "/configuracion", label: "Configuración", icon: Settings },
    ],
  },
] as const;

export function AppSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userInfo, setUserInfo] = useState<{
    name: string | null;
    email: string | null;
  }>({ name: null, email: null });

  useEffect(() => {
    let active = true;
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!active || !user) return;
      const name =
        (user.user_metadata?.full_name as string | undefined) ||
        user.email?.split("@")[0] ||
        "Usuario";
      setUserInfo({
        name,
        email: user.email ?? null,
      });
    });

    return () => {
      active = false;
    };
  }, []);

  async function handleSignOut() {
    const supabase = createSupabaseBrowserClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    router.push("/login");
    router.refresh();
  }

  const initials = (userInfo.name || "U")
    .split(" ")
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");

  const renderNavLinks = () => (
    <nav
      aria-label="Navegación principal"
      className="flex-1 space-y-5 overflow-y-auto px-3 py-5 [scrollbar-gutter:stable]"
    >
      {NAV_GROUPS.map((group) => (
        <div key={group.label}>
          <p className="mb-1.5 px-3.5 text-[11px] font-semibold tracking-wider text-white/70 uppercase">
            {group.label}
          </p>
          <ul className="space-y-0.5">
            {group.items.map((item) => {
              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              const Icon = item.icon;

              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    aria-current={isActive ? "page" : undefined}
                    className={cn(
                      "group flex min-h-10 items-center gap-3 rounded-xl px-3.5 py-2 text-sm font-medium transition-all",
                      isActive
                        ? "bg-white/15 text-white shadow-xs"
                        : "text-white/80 hover:bg-white/8 hover:text-white"
                    )}
                  >
                    <Icon
                      aria-hidden="true"
                      strokeWidth={isActive ? 2.1 : 1.85}
                      className={cn(
                        "size-4.5 shrink-0 transition-colors",
                        isActive
                          ? "text-mint"
                          : "text-white/75 group-hover:text-white"
                      )}
                    />
                    <span>{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );

  const renderProfileFooter = () => (
    <div className="border-t border-white/12 p-3">
      <PwaInstallButton />
      <div className="flex items-center gap-2 rounded-xl bg-white/8 px-2 py-2">
        <Link
          href="/configuracion"
          onClick={() => setMobileOpen(false)}
          className="flex min-w-0 flex-1 items-center gap-3 rounded-lg p-1 transition-opacity hover:opacity-90"
        >
          <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-mint/20 text-xs font-semibold text-white ring-1 ring-white/20">
            {initials || "U"}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-white">
              {userInfo.name || "Usuario"}
            </p>
            <p className="truncate text-xs text-white/70">
              {userInfo.email || "Sesión activa"}
            </p>
          </div>
        </Link>
        <button
          type="button"
          onClick={handleSignOut}
          aria-label="Cerrar sesión"
          title="Cerrar sesión"
          className="flex size-9 shrink-0 items-center justify-center rounded-lg text-white/75 transition-colors hover:bg-white/12 hover:text-white"
        >
          <LogOut className="size-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Barra superior móvil (< lg) */}
      <header className="fixed inset-x-0 top-0 z-30 flex h-14 items-center justify-between border-b border-border/80 bg-surface/95 px-4 backdrop-blur-md lg:hidden">
        <Link href="/" className="rounded-lg">
          <NuviaLogo />
        </Link>
        <div className="flex items-center gap-1">
          <Link
            href="/notificaciones"
            aria-label="Notificaciones"
            className="flex size-11 items-center justify-center rounded-xl text-muted hover:bg-background hover:text-ink"
          >
            <Bell className="size-5" aria-hidden="true" />
          </Link>
          <Link
            href="/configuracion"
            aria-label="Configuración"
            className="flex size-11 items-center justify-center rounded-xl text-muted hover:bg-background hover:text-ink"
          >
            <Settings className="size-5" aria-hidden="true" />
          </Link>
        </div>
      </header>

      {/* Barra inferior tipo App Móvil (< lg) con botón central flotante */}
      <nav
        aria-label="Navegación móvil"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border/90 bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
      >
        <ul className="grid grid-cols-5 items-end">
          <li>
            <Link
              href="/"
              aria-current={pathname === "/" ? "page" : undefined}
              className={cn(
                "flex min-h-13 flex-col items-center justify-center gap-1 px-1 py-1.5 text-[11px] font-medium",
                pathname === "/" ? "text-primary" : "text-muted"
              )}
            >
              <LayoutDashboard className="size-5" aria-hidden="true" />
              <span>Inicio</span>
            </Link>
          </li>

          <li>
            <Link
              href="/movimientos"
              aria-current={
                pathname.startsWith("/movimientos") ? "page" : undefined
              }
              className={cn(
                "flex min-h-13 flex-col items-center justify-center gap-1 px-1 py-1.5 text-[11px] font-medium",
                pathname.startsWith("/movimientos")
                  ? "text-primary"
                  : "text-muted"
              )}
            >
              <ArrowLeftRight className="size-5" aria-hidden="true" />
              <span>Movim.</span>
            </Link>
          </li>

          {/* Botón central flotante para Registrar movimiento */}
          <li className="flex justify-center">
            <Link
              href="/movimientos"
              aria-label="Registrar movimiento"
              className="-mt-4 mb-1.5 flex size-13 items-center justify-center rounded-full bg-gradient-to-br from-primary to-forest-deep text-white shadow-[0_8px_20px_-4px_rgba(15,53,43,0.5)] ring-4 ring-background transition-transform active:scale-95"
            >
              <Plus className="size-6" aria-hidden="true" />
            </Link>
          </li>

          <li>
            <Link
              href="/asistente"
              aria-current={
                pathname.startsWith("/asistente") ? "page" : undefined
              }
              className={cn(
                "flex min-h-13 flex-col items-center justify-center gap-1 px-1 py-1.5 text-[11px] font-medium",
                pathname.startsWith("/asistente")
                  ? "text-primary"
                  : "text-muted"
              )}
            >
              <Sparkles className="size-5" aria-hidden="true" />
              <span>Nuvia AI</span>
            </Link>
          </li>

          <li>
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-expanded={mobileOpen}
              className={cn(
                "flex min-h-13 w-full flex-col items-center justify-center gap-1 px-1 py-1.5 text-[11px] font-medium",
                mobileOpen ? "text-primary" : "text-muted"
              )}
            >
              <MoreHorizontal className="size-5" aria-hidden="true" />
              <span>Más</span>
            </button>
          </li>
        </ul>
      </nav>

      {/* Drawer móvil "Más" */}
      {mobileOpen ? (
        <div
          className="fixed inset-0 z-40 flex lg:hidden"
          role="dialog"
          aria-label="Menú completo de Nuvia"
        >
          <div
            className="fixed inset-0 bg-forest-deep/50 backdrop-blur-[2px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 flex w-76 max-w-[85vw] flex-col bg-gradient-to-b from-forest to-forest-deep text-white shadow-2xl">
            <div className="flex h-14 items-center justify-between border-b border-white/12 px-5">
              <NuviaLogo inverted />
              <button
                type="button"
                aria-label="Cerrar menú"
                onClick={() => setMobileOpen(false)}
                className="flex size-10 items-center justify-center rounded-lg text-white/75 hover:bg-white/10 hover:text-white"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>
            {renderNavLinks()}
            {renderProfileFooter()}
          </aside>
        </div>
      ) : null}

      {/* Barra lateral fija escritorio (>= lg) */}
      <aside className="fixed inset-y-0 start-0 z-30 hidden w-64 flex-col bg-gradient-to-b from-forest to-forest-deep text-white lg:flex">
        <div className="flex h-16 items-center border-b border-white/12 px-6">
          <Link href="/" className="rounded-lg">
            <NuviaLogo inverted />
          </Link>
        </div>
        {renderNavLinks()}
        {renderProfileFooter()}
      </aside>
    </>
  );
}
