import type { PaymentArrangement } from '../types/domain';

/**
 * Converts whole Nigerian Naira integer amount into kobo minor units.
 * Avoids floating-point arithmetic.
 */
export function nairaToKobo(naira: number): number {
  if (!Number.isFinite(naira) || naira < 0) {
    throw new Error('Invalid Naira amount');
  }
  return Math.round(naira) * 100;
}

/**
 * Formats an integer kobo amount as Nigerian Naira (₦).
 * Uses integer division when whole Naira, preserving exact tabular alignment.
 */
export function formatNairaFromKobo(kobo: number): string {
  const safeKobo = Math.trunc(Number.isFinite(kobo) ? kobo : 0);
  const wholeNaira = Math.trunc(safeKobo / 100);
  const remainder = Math.abs(safeKobo % 100);

  if (remainder === 0) {
    return `₦${wholeNaira.toLocaleString('en-NG')}`;
  }
  const nairaDecimal = (safeKobo / 100).toLocaleString('en-NG', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `₦${nairaDecimal}`;
}

export function calculateLineTotalKobo(
  unitPriceKobo: number,
  addonsUnitTotalKobo: number,
  quantity: number
): number {
  const safeUnit = Math.trunc(unitPriceKobo);
  const safeAddons = Math.trunc(addonsUnitTotalKobo);
  const safeQty = Math.trunc(quantity);
  if (safeUnit < 0 || safeAddons < 0 || safeQty < 1) {
    throw new Error('Invalid line item quantity or price');
  }
  return (safeUnit + safeAddons) * safeQty;
}

/**
 * Computes exact integer deposit and balance in kobo using integer arithmetic.
 * Rounded to nearest 100 kobo (₦1) to keep Naira checkout totals clean and exact.
 */
export function calculateDepositBreakdownKobo(
  totalKobo: number,
  arrangement: PaymentArrangement,
  depositPercentage: number
): { amountDueUpfrontKobo: number; outstandingBalanceKobo: number } {
  const safeTotal = Math.trunc(totalKobo);
  if (safeTotal < 0) {
    throw new Error('Total cannot be negative');
  }

  if (arrangement === 'full') {
    return { amountDueUpfrontKobo: safeTotal, outstandingBalanceKobo: 0 };
  }

  if (arrangement === 'on_delivery') {
    return { amountDueUpfrontKobo: 0, outstandingBalanceKobo: safeTotal };
  }

  const pct = Math.min(99, Math.max(1, Math.trunc(depositPercentage)));
  // Compute deposit in whole Naira steps using integer math: ((totalKobo / 100) * pct / 100) * 100
  const totalNaira = Math.trunc(safeTotal / 100);
  const depositNaira = Math.round((totalNaira * pct) / 100);
  const amountDueUpfrontKobo = depositNaira * 100;
  const outstandingBalanceKobo = safeTotal - amountDueUpfrontKobo;

  return { amountDueUpfrontKobo, outstandingBalanceKobo };
}
