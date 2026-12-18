import type {
  Category,
  RecurringSuggestion,
  Transaction,
  TransactionType,
} from "./types";
import { parseLocalDateParts } from "./finance";
import { detectRecurringExpenses } from "./insights";

function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const KEYWORD_CATEGORY_HINTS: Array<{ keywords: string[]; categoryNames: string[] }> = [
  {
    keywords: ["uber", "didi", "taxi", "gasolina", "metro", "autobus", "peaje", "estacionamiento"],
    categoryNames: ["transporte"],
  },
  {
    keywords: ["super", "walmart", "soriana", "oxxo", "mercado", "cafe", "restaurante", "comida", "tacos", "cena"],
    categoryNames: ["alimentacion"],
  },
  {
    keywords: ["netflix", "spotify", "disney", "hbo", "icloud", "youtube", "amazon prime", "suscripcion"],
    categoryNames: ["suscripciones"],
  },
  {
    keywords: ["luz", "cfe", "agua", "internet", "telmex", "gas", "telefono", "renta", "celular"],
    categoryNames: ["servicios"],
  },
  {
    keywords: ["farmacia", "doctor", "consulta", "hospital", "dentista", "medicamento"],
    categoryNames: ["salud"],
  },
  {
    keywords: ["curso", "universidad", "colegiatura", "libro", "udemy", "escuela"],
    categoryNames: ["educacion"],
  },
  {
    keywords: ["cine", "concierto", "juego", "steam", "boleto", "bar"],
    categoryNames: ["entretenimiento"],
  },
  {
    keywords: ["nomina", "sueldo", "quincena", "salario", "pago empresa"],
    categoryNames: ["salario"],
  },
];

/**
 * Suggests the best category for a transaction description based on:
 * 1. The user's own historical transactions with a matching description.
 * 2. Deterministic keyword matching against the user's categories.
 */
export function suggestCategoryForDescription(
  description: string,
  type: TransactionType,
  categories: Category[],
  transactions: Transaction[]
): Category | null {
  const norm = normalizeText(description);
  if (norm.length < 2) return null;

  const matchingTypeCategories = categories.filter((c) => c.type === type);
  if (matchingTypeCategories.length === 0) return null;

  // 1. Learn from user's own history first
  for (const tx of transactions) {
    if (tx.type !== type || !tx.categoryId) continue;
    const txNorm = normalizeText(tx.description);
    if (txNorm === norm || (norm.length >= 4 && txNorm.includes(norm))) {
      const found = matchingTypeCategories.find((c) => c.id === tx.categoryId);
      if (found) return found;
    }
  }

  // 2. Deterministic keyword match
  for (const rule of KEYWORD_CATEGORY_HINTS) {
    if (rule.keywords.some((kw) => norm.includes(kw))) {
      const matched = matchingTypeCategories.find((cat) => {
        const catNorm = normalizeText(cat.name);
        return rule.categoryNames.some((target) => catNorm.includes(target));
      });
      if (matched) return matched;
    }
  }

  return null;
}

/**
 * Identifies detected recurring expenses that have NOT yet been recorded in the current month,
 * so the user can register them with 1 click.
 */
export function buildPendingRecurringSuggestions(
  transactions: Transaction[],
  categories: Category[],
  referenceDate: Date = new Date()
): RecurringSuggestion[] {
  const recurring = detectRecurringExpenses(transactions, categories);
  if (recurring.length === 0) return [];

  const year = referenceDate.getFullYear();
  const month = referenceDate.getMonth();

  const currentMonthKeys = new Set<string>();
  for (const tx of transactions) {
    if (tx.type !== "expense") continue;
    const parts = parseLocalDateParts(tx.occurredOn);
    if (parts && parts.year === year && parts.month === month) {
      currentMonthKeys.add(normalizeText(tx.description));
    }
  }

  const suggestions: RecurringSuggestion[] = [];
  for (const item of recurring) {
    if (currentMonthKeys.has(item.key)) continue;
    const latestTx = transactions.find(
      (t) => t.type === "expense" && normalizeText(t.description) === item.key
    );
    if (!latestTx) continue;

    suggestions.push({
      key: item.key,
      description: item.description,
      suggestedAmount: item.averageAmount,
      categoryId: latestTx.categoryId,
      categoryName: item.categoryName,
      accountId: latestTx.accountId,
      lastDate: item.lastDate,
      estimatedCadenceDays: item.estimatedCadenceDays,
    });
  }

  return suggestions;
}
