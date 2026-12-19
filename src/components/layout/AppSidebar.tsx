"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowLeftRight,
  BarChart3,
  Bell,
  CalendarClock,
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
  const [quickActionsOpen, setQuickActionsOpen] = useState(false);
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

  useEffect(() => {
    if (!quickActionsOpen && !mobileOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setQuickActionsOpen(false);
        setMobileOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [quickActionsOpen, mobileOpen]);

  async function handleSignOut() {
    const supabase = createSupabaseBrowserClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    router.push("/login");
    router.refresh();
  }

  function handleQuickAction(action: "movimiento" | "periodico") {
    setQuickActionsOpen(false);
    setMobileOpen(false);

    if (pathname.startsWith("/movimientos")) {
      window.dispatchEvent(
        new CustomEvent("nuvia:quick-action", { detail: action })
      );
      return;
    }

    if (action === "movimiento") {
      router.push("/movimientos?nuevo=movimiento");
    } else {
      router.push("/movimientos?tab=programados&nuevo=periodico");
    }
  }

  const initials = (userInfo.name || "U")
    .split(" ")
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");

  const renderNavLinks = () => (
    <nav
      aria-label="Navegación principal"
      className="no-scrollbar flex-1 space-y-5 overflow-y-auto px-3 py-5"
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
      <header className="fixed inset-x-0 top-0 z-30 flex items-center justify-between border-b border-border-subtle bg-surface px-4 pt-[env(safe-area-inset-top)] shadow-[var(--shadow-card-flat)] lg:hidden">
        <div className="flex h-14 w-full items-center justify-between">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center rounded-lg"
        >
          <NuviaLogo />
        </Link>
        <div className="flex items-center gap-0.5">
          <Link
            href="/notificaciones"
            aria-label="Notificaciones"
            className={cn(
              "flex size-11 items-center justify-center rounded-xl transition-colors",
              pathname.startsWith("/notificaciones")
                ? "bg-soft text-primary"
                : "text-muted hover:bg-background hover:text-ink"
            )}
          >
            <Bell className="size-5" aria-hidden="true" />
          </Link>
          <Link
            href="/configuracion"
            aria-label="Configuración"
            className={cn(
              "flex size-11 items-center justify-center rounded-xl transition-colors",
              pathname.startsWith("/configuracion")
                ? "bg-soft text-primary"
                : "text-muted hover:bg-background hover:text-ink"
            )}
          >
            <Settings className="size-5" aria-hidden="true" />
          </Link>
        </div>
        </div>
      </header>

      {/* Backdrop y menú flotante de acciones rápidas del botón central + */}
      <AnimatePresence>
        {quickActionsOpen ? (
          <div className="fixed inset-0 z-40 lg:hidden">
            <motion.button
              type="button"
              aria-label="Cerrar menú rápido"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => setQuickActionsOpen(false)}
              className="fixed inset-0 bg-forest-deep/45 backdrop-blur-[2px]"
            />
            <motion.div
              role="menu"
              aria-label="Acciones rápidas"
              initial={{ opacity: 0, y: 12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.96 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="fixed inset-x-4 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] z-10 mx-auto max-w-sm rounded-[var(--radius-card)] border border-border-subtle bg-surface p-2 shadow-[var(--shadow-card-elevated)]"
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => handleQuickAction("movimiento")}
                className="flex min-h-14 w-full items-center gap-3.5 rounded-[var(--radius-card-sm)] px-3.5 py-2.5 text-left transition-colors hover:bg-soft/70 active:bg-soft"
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-white shadow-[var(--shadow-card-flat)]">
                  <ArrowLeftRight className="size-4.5" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="font-display block text-sm font-semibold text-ink">
                    Registrar movimiento
                  </span>
                  <span className="block text-xs text-muted">
                    Ingreso o gasto manual
                  </span>
                </span>
              </button>

              <div className="mx-3 my-1 h-px bg-border-subtle" />

              <button
                type="button"
                role="menuitem"
                onClick={() => handleQuickAction("periodico")}
                className="flex min-h-14 w-full items-center gap-3.5 rounded-[var(--radius-card-sm)] px-3.5 py-2.5 text-left transition-colors hover:bg-warm-soft/80 active:bg-warm-soft"
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-warm-soft text-warm-ink">
                  <CalendarClock className="size-4.5" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="font-display block text-sm font-semibold text-ink">
                    Programar periódico
                  </span>
                  <span className="block text-xs text-muted">
                    Sueldo, renta o pago fijo
                  </span>
                </span>
              </button>
            </motion.div>
          </div>
        ) : null}
      </AnimatePresence>

      {/* Barra inferior tipo App Móvil (< lg) con botón central flotante */}
      <nav
        aria-label="Navegación móvil"
        className="fixed inset-x-0 bottom-0 z-50 border-t border-border-subtle bg-surface/95 px-1 pt-1 pb-[max(0.45rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_-16px_rgba(15,53,43,0.18)] backdrop-blur-md lg:hidden"
      >
        <ul className="mx-auto grid max-w-md grid-cols-5 items-end">
          <li>
            <Link
              href="/"
              onClick={() => setQuickActionsOpen(false)}
              aria-current={pathname === "/" ? "page" : undefined}
              className={cn(
                "flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[11px] font-medium transition-colors",
                pathname === "/"
                  ? "bg-soft/75 text-primary"
                  : "text-muted hover:text-ink"
              )}
            >
              <LayoutDashboard className="size-5" aria-hidden="true" />
              <span className="truncate">Inicio</span>
            </Link>
          </li>

          <li>
            <Link
              href="/movimientos"
              onClick={() => setQuickActionsOpen(false)}
              aria-current={
                pathname.startsWith("/movimientos") ? "page" : undefined
              }
              className={cn(
                "flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[11px] font-medium transition-colors",
                pathname.startsWith("/movimientos")
                  ? "bg-soft/75 text-primary"
                  : "text-muted hover:text-ink"
              )}
            >
              <ArrowLeftRight className="size-5" aria-hidden="true" />
              <span className="truncate">Movim.</span>
            </Link>
          </li>

          {/* Botón central flotante que abre el menú rápido (+ / ×) */}
          <li className="flex justify-center">
            <button
              type="button"
              onClick={() => setQuickActionsOpen((prev) => !prev)}
              aria-label={
                quickActionsOpen
                  ? "Cerrar acciones rápidas"
                  : "Abrir acciones rápidas"
              }
              aria-expanded={quickActionsOpen}
              aria-haspopup="menu"
              className={cn(
                "-mt-5 mb-0.5 flex size-14 items-center justify-center rounded-full text-white shadow-[0_10px_24px_-6px_rgba(15,53,43,0.55)] ring-4 ring-background transition-colors active:scale-95 motion-safe:transition-transform",
                quickActionsOpen
                  ? "bg-forest-deep"
                  : "bg-gradient-to-br from-primary via-forest to-forest-deep"
              )}
            >
              <Plus
                className={cn(
                  "size-6 motion-safe:transition-transform motion-safe:duration-200",
                  quickActionsOpen && "rotate-45"
                )}
                aria-hidden="true"
              />
            </button>
          </li>

          <li>
            <Link
              href="/asistente"
              onClick={() => setQuickActionsOpen(false)}
              aria-current={
                pathname.startsWith("/asistente") ? "page" : undefined
              }
              className={cn(
                "flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[11px] font-medium transition-colors",
                pathname.startsWith("/asistente")
                  ? "bg-soft/75 text-primary"
                  : "text-muted hover:text-ink"
              )}
            >
              <Sparkles className="size-5" aria-hidden="true" />
              <span className="truncate">Nuvia AI</span>
            </Link>
          </li>

          <li>
            <button
              type="button"
              onClick={() => {
                setQuickActionsOpen(false);
                setMobileOpen(true);
              }}
              aria-expanded={mobileOpen}
              className={cn(
                "flex min-h-11 w-full flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[11px] font-medium transition-colors",
                mobileOpen
                  ? "bg-soft/75 text-primary"
                  : "text-muted hover:text-ink"
              )}
            >
              <MoreHorizontal className="size-5" aria-hidden="true" />
              <span className="truncate">Más</span>
            </button>
          </li>
        </ul>
      </nav>

      {/* Drawer móvil "Más" */}
      <AnimatePresence>
        {mobileOpen ? (
          <div
            className="fixed inset-0 z-50 flex lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Menú completo de Nuvia"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22 }}
              className="fixed inset-0 bg-forest-deep/50 backdrop-blur-[2px]"
              onClick={() => setMobileOpen(false)}
            />
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{
                type: "spring",
                stiffness: 360,
                damping: 36,
                mass: 0.85,
              }}
              className="relative z-10 flex w-76 max-w-[85vw] flex-col bg-gradient-to-b from-forest to-forest-deep pt-[env(safe-area-inset-top)] text-white shadow-2xl"
            >
              <div className="flex h-14 items-center justify-between border-b border-white/12 px-5">
                <NuviaLogo inverted />
                <button
                  type="button"
                  aria-label="Cerrar menú"
                  onClick={() => setMobileOpen(false)}
                  className="flex size-11 items-center justify-center rounded-lg text-white/75 hover:bg-white/10 hover:text-white"
                >
                  <X className="size-4.5" aria-hidden="true" />
                </button>
              </div>
              {renderNavLinks()}
              {renderProfileFooter()}
            </motion.aside>
          </div>
        ) : null}
      </AnimatePresence>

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
