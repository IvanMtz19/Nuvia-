import type { RecurringFrequency } from "./types";
import { parseLocalDateParts } from "./finance";

function formatIsoDate(year: number, monthZeroIndexed: number, day: number): string {
  return `${year}-${String(monthZeroIndexed + 1).padStart(2, "0")}-${String(
    day
  ).padStart(2, "0")}`;
}

/**
 * Computes the next due date (YYYY-MM-DD) after applying a periodic rule.
 */
export function computeNextDueDate(
  currentDueDate: string,
  frequency: RecurringFrequency,
  dayOfMonth?: number | null
): string {
  const parts = parseLocalDateParts(currentDueDate);
  const base = parts
    ? new Date(parts.year, parts.month, parts.day)
    : new Date();

  if (frequency === "weekly") {
    base.setDate(base.getDate() + 7);
    return formatIsoDate(base.getFullYear(), base.getMonth(), base.getDate());
  }

  if (frequency === "biweekly") {
    base.setDate(base.getDate() + 15);
    return formatIsoDate(base.getFullYear(), base.getMonth(), base.getDate());
  }

  // Monthly: advance 1 month and clamp to dayOfMonth (or original day)
  const targetDay = dayOfMonth ?? base.getDate();
  const nextMonth = new Date(base.getFullYear(), base.getMonth() + 1, 1);
  const maxDaysInMonth = new Date(
    nextMonth.getFullYear(),
    nextMonth.getMonth() + 1,
    0
  ).getDate();
  const clampedDay = Math.min(Math.max(1, targetDay), maxDaysInMonth);

  return formatIsoDate(
    nextMonth.getFullYear(),
    nextMonth.getMonth(),
    clampedDay
  );
}

export function getFrequencyLabel(
  frequency: RecurringFrequency,
  dayOfMonth?: number | null
): string {
  switch (frequency) {
    case "weekly":
      return "Semanal";
    case "biweekly":
      return "Quincenal";
    case "monthly":
      return dayOfMonth ? `Mensual (día ${dayOfMonth})` : "Mensual";
  }
}
