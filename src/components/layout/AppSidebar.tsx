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

const MOBILE_TAB_ITEMS = [
  { href: "/", label: "Inicio", icon: LayoutDashboard },
  { href: "/movimientos", label: "Movimientos", icon: ArrowLeftRight },
  { href: "/cuentas", label: "Cuentas", icon: Wallet },
  { href: "/asistente", label: "Nuvia AI", icon: Sparkles },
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

  const renderNavLinks = (inverted: boolean) => (
    <nav
      aria-label="Navegación principal"
      className="flex-1 space-y-5 overflow-y-auto px-3 py-5 [scrollbar-gutter:stable]"
    >
      {NAV_GROUPS.map((group) => (
        <div key={group.label}>
          <p
            className={cn(
              "mb-1.5 px-3.5 text-[10.5px] font-semibold tracking-widest uppercase",
              inverted ? "text-white/45" : "text-muted/80"
            )}
          >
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
                      "group flex min-h-10 items-center justify-between gap-3 rounded-xl px-3.5 py-2 text-sm font-medium transition-all",
                      inverted
                        ? isActive
                          ? "bg-white/14 text-white shadow-xs"
                          : "text-white/70 hover:bg-white/8 hover:text-white"
                        : isActive
                          ? "bg-soft text-primary"
                          : "text-muted hover:bg-background hover:text-ink"
                    )}
                  >
                    <span className="flex items-center gap-3">
                      <Icon
                        aria-hidden="true"
                        className={cn(
                          "size-4.5 shrink-0 transition-colors",
                          inverted
                            ? isActive
                              ? "text-secondary"
                              : "text-white/60 group-hover:text-white"
                            : isActive
                              ? "text-primary"
                              : "text-muted group-hover:text-ink"
                        )}
                      />
                      <span>{item.label}</span>
                    </span>
                    {isActive && inverted ? (
                      <span className="size-1.5 rounded-full bg-secondary" />
                    ) : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );

  const renderProfileFooter = (inverted: boolean) => (
    <div
      className={cn(
        "border-t p-3",
        inverted ? "border-white/10" : "border-border/70"
      )}
    >
      <PwaInstallButton />
      <div
        className={cn(
          "flex items-center gap-2 rounded-xl px-2 py-2",
          inverted ? "bg-white/6" : "bg-background/70"
        )}
      >
        <Link
          href="/configuracion"
          onClick={() => setMobileOpen(false)}
          className="flex min-w-0 flex-1 items-center gap-3 rounded-lg p-1 transition-opacity hover:opacity-90"
        >
          <div
            className={cn(
              "flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
              inverted
                ? "bg-secondary/25 text-white ring-1 ring-white/15"
                : "bg-soft text-primary"
            )}
          >
            {initials || "U"}
          </div>
          <div className="min-w-0 flex-1">
            <p
              className={cn(
                "truncate text-sm font-medium",
                inverted ? "text-white" : "text-ink"
              )}
            >
              {userInfo.name || "Usuario"}
            </p>
            <p
              className={cn(
                "truncate text-xs",
                inverted ? "text-white/60" : "text-muted"
              )}
            >
              {userInfo.email || "Sesión activa"}
            </p>
          </div>
        </Link>
        <button
          type="button"
          onClick={handleSignOut}
          aria-label="Cerrar sesión"
          title="Cerrar sesión"
          className={cn(
            "flex size-9 shrink-0 items-center justify-center rounded-lg transition-colors",
            inverted
              ? "text-white/65 hover:bg-white/10 hover:text-white"
              : "text-muted hover:bg-background hover:text-expense"
          )}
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
            className="flex size-10 items-center justify-center rounded-xl text-muted hover:bg-background hover:text-ink"
          >
            <Bell className="size-5" aria-hidden="true" />
          </Link>
          <Link
            href="/configuracion"
            aria-label="Configuración"
            className="flex size-10 items-center justify-center rounded-xl text-muted hover:bg-background hover:text-ink"
          >
            <Settings className="size-5" aria-hidden="true" />
          </Link>
        </div>
      </header>

      {/* Barra inferior tipo App Móvil (< lg) */}
      <nav
        aria-label="Navegación móvil"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border/90 bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
      >
        <ul className="grid grid-cols-5">
          {MOBILE_TAB_ITEMS.map((item) => {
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
                    "flex min-h-14 flex-col items-center justify-center gap-1 px-1 py-1.5 text-[11px] font-medium transition-colors",
                    isActive ? "text-primary" : "text-muted"
                  )}
                >
                  <Icon
                    className={cn(
                      "size-5",
                      isActive ? "text-primary" : "text-muted"
                    )}
                    aria-hidden="true"
                  />
                  <span className="truncate">{item.label}</span>
                </Link>
              </li>
            );
          })}
          <li>
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-expanded={mobileOpen}
              className={cn(
                "flex min-h-14 w-full flex-col items-center justify-center gap-1 px-1 py-1.5 text-[11px] font-medium transition-colors",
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
            className="fixed inset-0 bg-forest/40 backdrop-blur-[2px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 flex w-76 max-w-[85vw] flex-col bg-forest text-white shadow-2xl">
            <div className="flex h-14 items-center justify-between border-b border-white/10 px-5">
              <NuviaLogo inverted />
              <button
                type="button"
                aria-label="Cerrar menú"
                onClick={() => setMobileOpen(false)}
                className="flex size-9 items-center justify-center rounded-lg text-white/70 hover:bg-white/10 hover:text-white"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>
            {renderNavLinks(true)}
            {renderProfileFooter(true)}
          </aside>
        </div>
      ) : null}

      {/* Barra lateral fija escritorio (>= lg) */}
      <aside className="fixed inset-y-0 inset-inline-start-0 z-30 hidden w-64 flex-col bg-forest text-white lg:flex">
        <div className="flex h-16 items-center border-b border-white/10 px-6">
          <Link href="/" className="rounded-lg">
            <NuviaLogo inverted />
          </Link>
        </div>
        {renderNavLinks(true)}
        {renderProfileFooter(true)}
      </aside>
    </>
  );
}
