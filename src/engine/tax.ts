import type { TaxRegime } from './types'

/**
 * Brazilian Renda Fixa regressive IR table by elapsed days since application.
 *
 * | Elapsed days | IR    |
 * |--------------|-------|
 * | ≤ 180        | 22.5% |
 * | 181 – 360    | 20%   |
 * | 361 – 720    | 17.5% |
 * | > 720        | 15%   |
 */
export function regressiveIrRate(elapsedDays: number): number {
  if (elapsedDays <= 180) return 0.225
  if (elapsedDays <= 360) return 0.2
  if (elapsedDays <= 720) return 0.175
  return 0.15
}

export function resolveIrRate(
  regime: TaxRegime,
  elapsedDays: number,
  fixedIrPercent = 15,
): number {
  switch (regime) {
    case 'exempt':
      return 0
    case 'fixed':
      return Math.max(0, fixedIrPercent) / 100
    case 'regressive':
      return regressiveIrRate(elapsedDays)
  }
}

/**
 * Official Brazilian regressive IOF on fixed-income yield for redemptions
 * before 30 days. Index = elapsed calendar day (1–29). Day 0 / ≥30 → 0.
 *
 * Source: Decreto nº 6.306/2007 (tabela regressiva do IOF).
 */
export const IOF_RATES_BY_DAY: readonly number[] = [
  0, // day 0 — unused; getIofRate returns 0 for ≤0
  0.96, 0.93, 0.9, 0.86, 0.83, 0.8, 0.76, 0.73, 0.7, 0.66, 0.63, 0.6, 0.56,
  0.53, 0.5, 0.46, 0.43, 0.4, 0.36, 0.33, 0.3, 0.26, 0.23, 0.2, 0.16, 0.13,
  0.1, 0.06, 0.03,
]

/**
 * Regressive IOF rate (decimal) for a redemption after `elapsedDays`.
 * Days 1–29 follow the official table; ≤0 or ≥30 → 0.
 */
export function getIofRate(elapsedDays: number): number {
  if (!Number.isFinite(elapsedDays) || elapsedDays <= 0 || elapsedDays >= 30) {
    return 0
  }
  const day = Math.floor(elapsedDays)
  return IOF_RATES_BY_DAY[day] ?? 0
}

/**
 * IOF is never applied to exempt regimes (LCI/LCA, Poupança).
 * For taxable regimes, defaults to on (`applyIof !== false`).
 */
export function shouldApplyIof(
  taxRegime: TaxRegime,
  applyIof?: boolean,
): boolean {
  if (taxRegime === 'exempt') return false
  return applyIof !== false
}

export function resolveIofRate(
  taxRegime: TaxRegime,
  elapsedDays: number,
  applyIof?: boolean,
): number {
  if (!shouldApplyIof(taxRegime, applyIof)) return 0
  return getIofRate(elapsedDays)
}

/**
 * Combined effective tax rate on yield when IOF is taken first, then IR
 * on the remaining yield: `1 - (1 - iofRate) * (1 - irRate)`.
 */
export function effectiveYieldTaxRate(iofRate: number, irRate: number): number {
  return 1 - (1 - iofRate) * (1 - irRate)
}

/**
 * Split taxes on a gross yield portion: IOF first, then IR on (yield − IOF).
 */
export function taxesOnYieldPortion(
  grossYieldPortion: number,
  iofRate: number,
  irRate: number,
): { iofPaid: number; irPaid: number } {
  const iofPaid = grossYieldPortion * iofRate
  const irPaid = (grossYieldPortion - iofPaid) * irRate
  return { iofPaid, irPaid }
}
