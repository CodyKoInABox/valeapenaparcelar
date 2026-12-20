import {
  formatCurrency,
  formatNumber,
  type CalculationResult,
  type RewardSummary,
} from '../engine'

/** Row / column label for the reward metric. */
export function rewardMetricLabel(summary: RewardSummary | undefined): string {
  return summary?.mode === 'points' ? 'Pontos/milhas' : 'Cashback'
}

export function rewardReceivedLabel(
  summary: RewardSummary | undefined,
): string {
  return summary?.mode === 'points'
    ? 'Pontos/milhas recebidos'
    : 'Cashback recebido'
}

/**
 * Format a reward cell: in points mode show `~X pts` plus the R$ equivalent;
 * otherwise just the currency amount.
 */
export function formatRewardCell(
  amountReais: number,
  points: number | undefined,
  summary: RewardSummary | undefined,
): string {
  if (summary?.mode !== 'points') {
    return formatCurrency(amountReais)
  }
  const pts = points ?? 0
  if (pts <= 0 && amountReais <= 0) {
    return `${formatCurrency(0)} · ~0 pts`
  }
  return `~${formatNumber(pts, 0)} pts (${formatCurrency(amountReais)})`
}

export function formatScheduleRewardCell(
  cashbackReais: number,
  pointsPerBrl: number,
  installmentDue: number,
  mode: RewardSummary['mode'] | undefined,
): string {
  if (mode !== 'points') {
    return formatCurrency(cashbackReais)
  }
  const pts =
    pointsPerBrl > 0 && installmentDue > 0
      ? installmentDue * pointsPerBrl
      : 0
  if (cashbackReais <= 0 && pts <= 0) return formatCurrency(0)
  return `~${formatNumber(pts, 0)} pts · ${formatCurrency(cashbackReais)}`
}

export function rewardSummaryFromResult(
  result: CalculationResult,
): RewardSummary {
  return result.rewardSummary
}
