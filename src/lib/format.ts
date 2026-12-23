/**
 * Integer-cent formatting helpers.
 * All monetary values are stored/manipulated as integer cents (number).
 * These utilities convert between cents and dollars for display/input.
 */

export const CENTS_PER_DOLLAR = 100;

/** Convert dollars (float) → integer cents, safely rounding. */
export function dollarsToCents(dollars: number): number {
  if (!Number.isFinite(dollars)) return 0;
  return Math.round(dollars * CENTS_PER_DOLLAR);
}

/** Convert integer cents → dollars (float) for display. */
export function centsToDollars(cents: number): number {
  if (!Number.isFinite(cents)) return 0;
  return cents / CENTS_PER_DOLLAR;
}

/** Clamp a cents value to >= 0. */
export function clampCentsMinZero(cents: number): number {
  return Math.max(0, Math.floor(cents));
}

/** Format integer cents as a currency string (e.g., "$1,234.56"). */
export function formatCents(cents: number, options: Intl.NumberFormatOptions = {}): string {
  const dollars = centsToDollars(clampCentsMinZero(cents));
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
    ...options,
  }).format(dollars);
}

/** Format integer cents as a plain number string with 2 decimals (e.g., "1,234.56"). */
export function formatCentsPlain(cents: number): string {
  const dollars = centsToDollars(clampCentsMinZero(cents));
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(dollars);
}

/** Parse a user input string (e.g., "1,234.56" or "1234") → integer cents. */
export function parseDollarInput(input: string): number {
  const cleaned = input.replace(/[$,]/g, "").trim();
  if (cleaned === "") return 0;
  const parsed = Number.parseFloat(cleaned);
  if (!Number.isFinite(parsed)) return 0;
  return dollarsToCents(parsed);
}

/** Compute percentage (0–100) of `part` relative to `total`, safe for zero total. */
export function safePercent(part: number, total: number): number {
  if (total <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((part / total) * 100)));
}

/** Distribute `totalCents` across `weights` (array of numbers) proportionally, returning integer cents that sum exactly to total. */
export function distributeProportionally(totalCents: number, weights: number[]): number[] {
  if (totalCents <= 0 || weights.length === 0) return weights.map(() => 0);
  const totalWeight = weights.reduce((a, b) => a + b, 0);
  if (totalWeight <= 0) return weights.map(() => 0);

  // Initial floor allocation
  const allocations = weights.map((w) => Math.floor((totalCents * w) / totalWeight));
  let remainder = totalCents - allocations.reduce((a, b) => a + b, 0);

  // Distribute remainder to largest fractional parts
  const fractions: { index: number; frac: number }[] = weights.map((w, i) => ({
    index: i,
    frac: ((totalCents * w) / totalWeight) - (allocations[i] ?? 0),
  }));
  fractions.sort((a, b) => b.frac - a.frac);

  let count = 0;
  let i = 0;
  while (count < remainder && i < fractions.length) {
    const fraction = fractions[i];
    if (!fraction) {
      i++;
      continue;
    }
    const idx = fraction.index;
    if (allocations[idx] === undefined) {
      i++;
      continue;
    }
    allocations[idx] += 1;
    count++;
    i++;
  }
  return allocations;
}