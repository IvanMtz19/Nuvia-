import Link from "next/link";
import { Target } from "lucide-react";
import type { SavingsGoal } from "@/lib/domain/types";
import { formatCurrency } from "@/lib/utils/format";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";

interface ActiveGoalsCardProps {
  goals: SavingsGoal[];
  currency?: string;
  locale?: string;
}

export function ActiveGoalsCard({
  goals,
  currency = "MXN",
  locale = "es-MX",
}: ActiveGoalsCardProps) {
  const activeGoals = goals.filter((g) => !g.isCompleted).slice(0, 4);

  return (
    <Card className="flex h-full flex-col">
      <CardHeader
        title="Metas de ahorro"
        description="Seguimiento de tus objetivos activos"
        action={
          activeGoals.length > 0 ? (
            <Link
              href="/metas"
              className="text-sm font-medium text-primary hover:underline"
            >
              Gestionar
            </Link>
          ) : undefined
        }
      />

      {activeGoals.length === 0 ? (
        <EmptyState
          icon={Target}
          illustration="goals"
          title="Aún no tienes metas, crea la primera"
          description="Define objetivos como un fondo de emergencia o un viaje y visualiza tu progreso paso a paso."
          actionLabel="Crear meta de ahorro"
          actionHref="/metas"
          compact
          className="flex-1"
        />
      ) : (
        <ul className="space-y-4">
          {activeGoals.map((goal) => {
            const pct = Math.min(
              100,
              Math.round((goal.currentAmount / goal.targetAmount) * 100)
            );
            return (
              <li key={goal.id} className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-ink">{goal.name}</span>
                  <span className="text-xs font-medium tabular-nums text-muted">
                    {pct}%
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-background">
                  <div
                    className="h-full rounded-full bg-primary transition-[width] duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <p className="text-xs tabular-nums text-muted">
                  {formatCurrency(goal.currentAmount, currency, locale)} de{" "}
                  {formatCurrency(goal.targetAmount, currency, locale)}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
