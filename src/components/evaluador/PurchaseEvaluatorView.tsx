"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Scale,
  ShieldAlert,
} from "lucide-react";
import type {
  PurchaseEvaluationResult,
  SavedPurchaseEvaluation,
} from "@/lib/domain/types";
import { calculateDashboardSummary } from "@/lib/domain/finance";
import { buildFinancialAnalysisReport } from "@/lib/domain/insights";
import { evaluatePurchase } from "@/lib/domain/purchase-evaluator";
import { createSupabaseBrowserClient } from "@/lib/data/supabase/client";
import {
  fetchPurchaseEvaluations,
  savePurchaseEvaluation,
} from "@/lib/data/finance-service";
import { useFinanceWorkspace } from "@/lib/data/useFinanceWorkspace";
import { formatCurrency, formatShortDate } from "@/lib/utils/format";
import { cn } from "@/lib/utils/cn";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardHeader } from "@/components/ui/Card";

export function PurchaseEvaluatorView() {
  const { data, loading, error } = useFinanceWorkspace();

  const currency = data?.profile?.currency ?? "MXN";
  const locale = data?.profile?.locale ?? "es-MX";

  const [itemName, setItemName] = useState("");
  const [amount, setAmount] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [isEssential, setIsEssential] = useState(false);

  const [result, setResult] = useState<PurchaseEvaluationResult | null>(null);
  const [history, setHistory] = useState<SavedPurchaseEvaluation[]>([]);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const accounts = useMemo(() => data?.accounts ?? [], [data?.accounts]);
  const transfers = useMemo(() => data?.transfers ?? [], [data?.transfers]);
  const categories = useMemo(() => data?.categories ?? [], [data?.categories]);
  const expenseCategories = useMemo(
    () => categories.filter((c) => c.type === "expense"),
    [categories]
  );
  const transactions = useMemo(
    () => data?.transactions ?? [],
    [data?.transactions]
  );
  const budgets = useMemo(() => data?.budgets ?? [], [data?.budgets]);
  const savingsGoals = useMemo(
    () => data?.savingsGoals ?? [],
    [data?.savingsGoals]
  );

  const referenceDate = useMemo(() => new Date(), []);

  useEffect(() => {
    let active = true;
    const supabase = createSupabaseBrowserClient();
    if (!supabase || !data?.userId) return;

    fetchPurchaseEvaluations(supabase, data.userId)
      .then((items) => {
        if (active) setHistory(items);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [data?.userId]);

  async function handleEvaluate(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);

    const parsedAmount = Number(amount);
    if (!itemName.trim()) {
      setFormError("Describe qué compra deseas evaluar.");
      return;
    }
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setFormError("Ingresa un importe válido mayor a cero.");
      return;
    }

    const summary = calculateDashboardSummary(
      accounts,
      transactions,
      savingsGoals,
      referenceDate,
      transfers
    );
    const analysis = buildFinancialAnalysisReport({
      accounts,
      categories,
      transactions,
      budgets,
      savingsGoals,
      transfers,
      referenceDate,
      currency,
      locale,
    });

    const evaluation = evaluatePurchase({
      input: {
        itemName: itemName.trim(),
        amount: parsedAmount,
        categoryId: categoryId || null,
        isEssential,
      },
      summary,
      budgets,
      categories,
      transactions,
      savingsGoals,
      monthlyRecurringTotal: analysis.monthlyRecurringTotal,
      referenceDate,
      currency,
      locale,
    });

    setResult(evaluation);

    const supabase = createSupabaseBrowserClient();
    if (supabase && data && !data.pendingMigration0002) {
      setSaving(true);
      try {
        const saved = await savePurchaseEvaluation(supabase, data.userId, {
          itemName: itemName.trim(),
          amount: parsedAmount,
          categoryId: categoryId || null,
          verdict: evaluation.verdict,
          summary: evaluation.summary,
        });
        setHistory((prev) => [saved, ...prev].slice(0, 10));
      } catch {
        // Si falla el guardado en historial, el resultado determinista sigue visible.
      } finally {
        setSaving(false);
      }
    }
  }

  return (
    <>
      <PageHeader
        title="Evaluador de compras"
        subtitle="Analiza si una compra es viable según tu liquidez real, presupuestos, gastos recurrentes y metas"
      />

      {error ? (
        <div
          role="alert"
          className="mb-6 rounded-xl border border-expense/30 bg-expense/10 px-4 py-3 text-sm text-expense"
        >
          {error}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader
            title="Simular compra"
            description="Cálculo determinista basado en tus datos actuales"
            action={<Scale className="size-4 text-muted" aria-hidden="true" />}
          />

          <form onSubmit={handleEvaluate} className="space-y-4">
            {formError ? (
              <div
                role="alert"
                className="rounded-xl border border-expense/30 bg-expense/10 px-3.5 py-2.5 text-sm text-expense"
              >
                {formError}
              </div>
            ) : null}

            <div>
              <label
                htmlFor="eval-item"
                className="mb-1.5 block text-sm font-medium text-ink"
              >
                ¿Qué planeas comprar?
              </label>
              <input
                id="eval-item"
                type="text"
                required
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                placeholder="Ej. Monitor, Vuelo, Electrodoméstico..."
                className="min-h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm text-ink"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="eval-amount"
                  className="mb-1.5 block text-sm font-medium text-ink"
                >
                  Precio estimado
                </label>
                <input
                  id="eval-amount"
                  type="number"
                  step="0.01"
                  min="0.01"
                  inputMode="decimal"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.00"
                  className="min-h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm tabular-nums text-ink"
                />
              </div>

              <div>
                <label
                  htmlFor="eval-category"
                  className="mb-1.5 block text-sm font-medium text-ink"
                >
                  Categoría (opcional)
                </label>
                <select
                  id="eval-category"
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="min-h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-ink"
                >
                  <option value="">Sin categoría</option>
                  {expenseCategories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center gap-2.5 pt-1">
              <input
                id="eval-essential"
                type="checkbox"
                checked={isEssential}
                onChange={(e) => setIsEssential(e.target.checked)}
                className="size-4 accent-primary"
              />
              <label
                htmlFor="eval-essential"
                className="text-sm text-ink select-none"
              >
                Es una compra esencial o urgente
              </label>
            </div>

            <button
              type="submit"
              disabled={loading || saving}
              className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-primary px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-primary/90 disabled:opacity-60"
            >
              {saving ? "Evaluando y guardando..." : "Evaluar viabilidad"}
            </button>
          </form>
        </Card>

        <div className="space-y-6 lg:col-span-7">
          <Card>
            <CardHeader
              title="Resultado de la evaluación"
              description="Impacto real sobre tu liquidez, presupuestos y metas"
            />

            {!result ? (
              <div className="rounded-xl border border-dashed border-border bg-background/60 px-6 py-10 text-center text-sm text-muted">
                Ingresa el nombre y el monto de la compra para ver el análisis
                cuantitativo en tiempo real.
              </div>
            ) : (
              <div className="space-y-5">
                <div
                  className={cn(
                    "flex items-start gap-3 rounded-xl border p-4",
                    result.verdict === "viable" &&
                      "border-secondary/40 bg-soft text-primary",
                    result.verdict === "caution" &&
                      "border-amber-500/30 bg-amber-500/10 text-amber-800",
                    result.verdict === "not_recommended" &&
                      "border-expense/30 bg-expense/10 text-expense"
                  )}
                >
                  {result.verdict === "viable" ? (
                    <CheckCircle2
                      className="mt-0.5 size-5 shrink-0"
                      aria-hidden="true"
                    />
                  ) : result.verdict === "caution" ? (
                    <AlertTriangle
                      className="mt-0.5 size-5 shrink-0"
                      aria-hidden="true"
                    />
                  ) : (
                    <ShieldAlert
                      className="mt-0.5 size-5 shrink-0"
                      aria-hidden="true"
                    />
                  )}
                  <div>
                    <p className="text-base font-semibold">{result.headline}</p>
                    <p className="mt-0.5 text-sm opacity-90">
                      {result.summary}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="rounded-xl border border-border bg-background/60 p-3.5">
                    <p className="text-xs text-muted">Liquidez actual</p>
                    <p className="mt-1 text-lg font-semibold tabular-nums text-ink">
                      {formatCurrency(
                        result.availableBefore,
                        currency,
                        locale
                      )}
                    </p>
                  </div>
                  <div className="rounded-xl border border-border bg-background/60 p-3.5">
                    <p className="text-xs text-muted">Liquidez después</p>
                    <p
                      className={cn(
                        "mt-1 text-lg font-semibold tabular-nums",
                        result.availableAfter < 0 ? "text-expense" : "text-ink"
                      )}
                    >
                      {formatCurrency(result.availableAfter, currency, locale)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-border bg-background/60 p-3.5">
                    <p className="text-xs text-muted">Impacto en liquidez</p>
                    <p className="mt-1 text-lg font-semibold tabular-nums text-ink">
                      {result.liquidityImpactPct}%
                    </p>
                  </div>
                </div>

                <div>
                  <h3 className="mb-2 text-sm font-semibold text-ink">
                    Factores analizados
                  </h3>
                  <ul className="space-y-1.5 text-sm text-muted">
                    {result.recommendations.map((rec, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-primary" />
                        <span>{rec}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </Card>

          {history.length > 0 ? (
            <Card>
              <CardHeader
                title="Evaluaciones recientes"
                description="Historial guardado en tu cuenta"
              />
              <ul className="divide-y divide-border/70">
                {history.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-4 py-2.5 first:pt-0 last:pb-0 text-sm"
                  >
                    <div>
                      <p className="font-medium text-ink">{item.itemName}</p>
                      <p className="text-xs text-muted">
                        {formatShortDate(item.createdAt, locale)} ·{" "}
                        {item.verdict === "viable"
                          ? "Viable"
                          : item.verdict === "caution"
                            ? "Con precaución"
                            : "No recomendable"}
                      </p>
                    </div>
                    <span className="font-semibold tabular-nums text-ink">
                      {formatCurrency(item.amount, currency, locale)}
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}
        </div>
      </div>
    </>
  );
}
