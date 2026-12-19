import Link from "next/link";
import { ArrowRight, PiggyBank } from "lucide-react";
import type { SavingsGoal } from "@/lib/domain/types";
import { formatCurrency } from "@/lib/utils/format";
import { Card, CardHeader } from "@/components/ui/Card";

interface ActiveGoalsCardProps {
  goals: SavingsGoal[];
  savedBalance?: number;
  currency?: string;
  locale?: string;
}

export function ActiveGoalsCard({
  goals,
  savedBalance = 0,
  currency = "MXN",
  locale = "es-MX",
}: ActiveGoalsCardProps) {
  const activeGoals = goals.filter((g) => !g.isCompleted).slice(0, 4);

  return (
    <Card
      elevation={activeGoals.length === 0 ? "warm" : "raised"}
      className="flex h-full flex-col"
    >
      <CardHeader
        title="Metas de ahorro"
        description="Seguimiento de tus objetivos activos"
        action={
          activeGoals.length > 0 ? (
            <Link
              href="/metas"
              className="inline-flex min-h-8 items-center rounded-full bg-soft px-3 py-1 text-xs font-semibold text-primary transition-colors hover:bg-primary hover:text-white"
            >
              Gestionar
            </Link>
          ) : undefined
        }
      />

      {activeGoals.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center rounded-[var(--radius-card-sm)] border border-dashed border-warm/35 bg-surface-warm/70 px-5 py-6 text-center">
          <div className="mb-4 overflow-hidden rounded-2xl border border-warm/20 bg-surface-warm shadow-[var(--shadow-card-flat)]">
            <img
              src="/images/dashboard/empty-goals-illustration.jpg"
              alt=""
              aria-hidden="true"
              className="size-28 object-cover sm:size-32"
            />
          </div>

          <h3 className="font-display text-base font-bold tracking-normal text-ink">
            Aún no tienes metas
          </h3>
          <p className="mt-1.5 max-w-xs text-sm leading-relaxed text-muted">
            Define objetivos como un fondo de emergencia o un viaje para darle
            propósito a tus ahorros.
          </p>

          {savedBalance > 0 ? (
            <p className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-warm/30 bg-warm-soft px-3 py-1 text-xs font-semibold tabular-nums text-warm-ink">
              <PiggyBank className="size-3.5 shrink-0" aria-hidden="true" />
              <span>
                Tienes {formatCurrency(savedBalance, currency, locale)} en
                ahorro sin asignar
              </span>
            </p>
          ) : null}

          <Link
            href="/metas"
            className="mt-5 inline-flex min-h-10 items-center justify-center gap-2 rounded-[var(--radius-control)] bg-primary px-4 py-2 text-sm font-semibold text-white shadow-[var(--shadow-card-flat)] transition-colors hover:bg-forest"
          >
            <span>Crear mi primera meta</span>
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <ul className="space-y-4">
          {activeGoals.map((goal) => {
            const pct = Math.min(
              100,
              Math.round((goal.currentAmount / goal.targetAmount) * 100)
            );
            return (
              <li
                key={goal.id}
                className="space-y-2 rounded-2xl border border-border-subtle bg-elevated/80 p-3.5"
              >
                <div className="flex items-center justify-between gap-3 text-sm">
                  <span className="truncate font-semibold text-ink">
                    {goal.name}
                  </span>
                  <span className="font-display shrink-0 rounded-full bg-soft px-2 py-0.5 text-xs font-bold tabular-nums text-primary">
                    {pct}%
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-border-subtle">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-forest via-primary to-secondary transition-[width] duration-500"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <p className="text-xs tabular-nums text-muted">
                  <span className="font-semibold text-ink">
                    {formatCurrency(goal.currentAmount, currency, locale)}
                  </span>{" "}
                  de {formatCurrency(goal.targetAmount, currency, locale)}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
