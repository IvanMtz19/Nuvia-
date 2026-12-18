"use client";

import Link from "next/link";
import { Plus } from "lucide-react";
import {
  buildCategoryExpenseBreakdown,
  buildMonthlyCashflowSeries,
  calculateDashboardSummary,
} from "@/lib/domain/finance";
import type {
  Account,
  Category,
  SavingsGoal,
  Transaction,
} from "@/lib/domain/types";
import { PageHeader } from "@/components/layout/PageHeader";
import { SummaryMetricsGrid } from "@/components/dashboard/SummaryMetricsGrid";
import { CashflowChartCard } from "@/components/dashboard/CashflowChartCard";
import { ExpenseBreakdownCard } from "@/components/dashboard/ExpenseBreakdownCard";
import { RecentTransactionsCard } from "@/components/dashboard/RecentTransactionsCard";
import { ActiveGoalsCard } from "@/components/dashboard/ActiveGoalsCard";
import { FadeIn } from "@/components/ui/MotionPrimitives";

export function DashboardView() {
  // Etapa 1: estado inicial limpio conectado a la lógica de dominio real (sin datos ficticios).
  const accounts: Account[] = [];
  const categories: Category[] = [];
  const transactions: Transaction[] = [];
  const savingsGoals: SavingsGoal[] = [];

  const referenceDate = new Date();
  const summary = calculateDashboardSummary(
    accounts,
    transactions,
    savingsGoals,
    referenceDate
  );
  const cashflowSeries = buildMonthlyCashflowSeries(transactions);
  const expenseBreakdown = buildCategoryExpenseBreakdown(
    transactions,
    categories,
    referenceDate
  );

  return (
    <>
      <PageHeader
        title="Inicio"
        subtitle="Resumen general de tus finanzas personales"
        action={
          <Link
            href="/movimientos"
            className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-primary/90"
          >
            <Plus className="size-4" aria-hidden="true" />
            <span>Registrar movimiento</span>
          </Link>
        }
      />

      <div className="space-y-6">
        <SummaryMetricsGrid summary={summary} />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <FadeIn delay={0.08} className="lg:col-span-7">
            <CashflowChartCard data={cashflowSeries} />
          </FadeIn>
          <FadeIn delay={0.12} className="lg:col-span-5">
            <ExpenseBreakdownCard data={expenseBreakdown} />
          </FadeIn>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <FadeIn delay={0.16} className="lg:col-span-7">
            <RecentTransactionsCard
              transactions={transactions}
              accounts={accounts}
              categories={categories}
            />
          </FadeIn>
          <FadeIn delay={0.2} className="lg:col-span-5">
            <ActiveGoalsCard goals={savingsGoals} />
          </FadeIn>
        </div>
      </div>
    </>
  );
}
