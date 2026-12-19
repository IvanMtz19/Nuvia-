import Link from "next/link";
import { ArrowLeftRight } from "lucide-react";
import type { Account, Category, Transaction } from "@/lib/domain/types";
import { formatCurrency, formatShortDate } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { CategoryBadgeIcon } from "@/components/dashboard/DashboardVisuals";

interface RecentTransactionsCardProps {
  transactions: Transaction[];
  accounts: Account[];
  categories: Category[];
  currency?: string;
  locale?: string;
}

export function RecentTransactionsCard({
  transactions,
  accounts,
  categories,
  currency = "MXN",
  locale = "es-MX",
}: RecentTransactionsCardProps) {
  const accountMap = new Map(accounts.map((a) => [a.id, a.name]));
  const categoryMap = new Map(categories.map((c) => [c.id, c]));

  const recent = [...transactions]
    .sort((a, b) => b.occurredOn.localeCompare(a.occurredOn))
    .slice(0, 5);

  return (
    <Card elevation="base" className="flex h-full flex-col">
      <CardHeader
        title="Movimientos recientes"
        description="Últimos ingresos y gastos registrados"
        action={
          recent.length > 0 ? (
            <Link
              href="/movimientos"
              className="inline-flex min-h-8 items-center rounded-full bg-soft px-3 py-1 text-xs font-semibold text-primary transition-colors hover:bg-primary hover:text-white"
            >
              Ver todos
            </Link>
          ) : undefined
        }
      />

      {recent.length === 0 ? (
        <EmptyState
          icon={ArrowLeftRight}
          illustration="transactions"
          title="Todavía no hay movimientos"
          description="Tus ingresos y gastos recientes aparecerán aquí con su cuenta, categoría y fecha."
          actionLabel="Ir a Movimientos"
          actionHref="/movimientos"
          compact
          className="flex-1"
        />
      ) : (
        <ul className="divide-y divide-border-subtle">
          {recent.map((tx) => {
            const isIncome = tx.type === "income";
            const accountName = accountMap.get(tx.accountId) ?? "Cuenta";
            const category = tx.categoryId
              ? categoryMap.get(tx.categoryId) ?? null
              : null;
            const categoryName = category?.name ?? "Sin categoría";

            return (
              <li
                key={tx.id}
                className="-mx-2 flex items-center justify-between gap-4 rounded-xl px-2 py-3 transition-colors first:pt-1 last:pb-1 hover:bg-elevated"
              >
                <div className="flex min-w-0 items-center gap-3.5">
                  <CategoryBadgeIcon
                    name={category?.name ?? tx.description}
                    isIncome={isIncome}
                    tintColor={isIncome ? "#195E4A" : undefined}
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink">
                      {tx.description}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-muted">
                      {categoryName} · {accountName} ·{" "}
                      {formatShortDate(tx.occurredOn, locale)}
                    </p>
                  </div>
                </div>

                <span
                  className={cn(
                    "font-display shrink-0 text-sm font-bold tracking-normal tabular-nums sm:text-[15px]",
                    isIncome ? "text-primary" : "text-expense"
                  )}
                >
                  {isIncome ? "+" : "-"}
                  {formatCurrency(tx.amount, currency, locale)}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
