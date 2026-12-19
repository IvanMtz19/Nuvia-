/**
 * Formatting helpers for currency and dates in Nuvia.
 */

export function formatCurrency(
  amount: number,
  currency: string = "MXN",
  locale: string = "es-MX"
): string {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

/**
 * Formats currency values compactly for chart axes (e.g., $1.5k, $20k).
 */
export function formatCompactCurrency(
  amount: number,
  currency: string = "MXN",
  locale: string = "es-MX"
): string {
  const abs = Math.abs(amount);
  const symbol =
    new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      currencyDisplay: "narrowSymbol",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    })
      .formatToParts(0)
      .find((part) => part.type === "currency")?.value ?? "$";

  const sign = amount < 0 ? "-" : "";

  if (abs >= 1_000_000) {
    const val = abs / 1_000_000;
    return `${sign}${symbol}${val % 1 === 0 ? val.toFixed(0) : val.toFixed(1)}M`;
  }
  if (abs >= 1_000) {
    const val = abs / 1_000;
    return `${sign}${symbol}${val % 1 === 0 ? val.toFixed(0) : val.toFixed(1)}k`;
  }
  return `${sign}${symbol}${Math.round(abs)}`;
}

export function formatShortDate(
  isoDate: string,
  locale: string = "es-MX"
): string {
  const dateOnlyMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  const date = dateOnlyMatch
    ? new Date(
        Number(dateOnlyMatch[1]),
        Number(dateOnlyMatch[2]) - 1,
        Number(dateOnlyMatch[3])
      )
    : new Date(isoDate);

  if (Number.isNaN(date.getTime())) {
    return isoDate;
  }

  return new Intl.DateTimeFormat(locale, {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

/**
 * Formats a full human-readable date with capitalized weekday (e.g., "Sábado, 19 de diciembre de 2026").
 */
export function formatFullDate(
  date: Date = new Date(),
  locale: string = "es-MX"
): string {
  const formatted = new Intl.DateTimeFormat(locale, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);

  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

export function formatMonthLabel(
  date: Date = new Date(),
  locale: string = "es-MX"
): string {
  const formatted = new Intl.DateTimeFormat(locale, {
    month: "long",
    year: "numeric",
  }).format(date);

  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}
