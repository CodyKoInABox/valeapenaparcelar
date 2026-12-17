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
