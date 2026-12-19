import Link from "next/link";
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight } from "lucide-react";
import type { Account, Category, Transaction } from "@/lib/domain/types";
import { formatCurrency, formatShortDate } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";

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
  const categoryMap = new Map(categories.map((c) => [c.id, c.name]));

  const recent = [...transactions]
    .sort((a, b) => b.occurredOn.localeCompare(a.occurredOn))
    .slice(0, 5);

  return (
    <Card className="flex h-full flex-col">
      <CardHeader
        title="Movimientos recientes"
        description="Últimos ingresos y gastos registrados"
        action={
          recent.length > 0 ? (
            <Link
              href="/movimientos"
              className="text-sm font-medium text-primary hover:underline"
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
        <ul className="divide-y divide-border">
          {recent.map((tx) => {
            const isIncome = tx.type === "income";
            const accountName = accountMap.get(tx.accountId) ?? "Cuenta";
            const categoryName = tx.categoryId
              ? categoryMap.get(tx.categoryId) ?? "Sin categoría"
              : "Sin categoría";

            return (
              <li
                key={tx.id}
                className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className={cn(
                      "flex size-9 shrink-0 items-center justify-center rounded-xl",
                      isIncome
                        ? "bg-soft text-primary"
                        : "bg-expense/10 text-expense"
                    )}
                  >
                    {isIncome ? (
                      <ArrowDownLeft className="size-4" aria-hidden="true" />
                    ) : (
                      <ArrowUpRight className="size-4" aria-hidden="true" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-ink">
                      {tx.description}
                    </p>
                    <p className="truncate text-xs text-muted">
                      {categoryName} · {accountName} ·{" "}
                      {formatShortDate(tx.occurredOn, locale)}
                    </p>
                  </div>
                </div>

                <span
                  className={cn(
                    "shrink-0 text-sm font-semibold tabular-nums",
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
