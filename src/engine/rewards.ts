import type {
  CardRewardInput,
  CardRewardMode,
  PointsUnit,
  RewardSummary,
} from './types'

/** Defaults applied when switching the card reward mode to pontos/milhas. */
export const DEFAULT_POINTS_UNIT: PointsUnit = 'per-usd'
export const DEFAULT_POINTS_RATE = 2.2
export const DEFAULT_USD_TO_BRL = 5.5
export const DEFAULT_VALUE_PER_THOUSAND_POINTS = 25

export const DEFAULT_CARD_REWARD_POINTS: Readonly<
  Required<Omit<CardRewardInput, 'mode'>> & { mode: 'points' }
> = {
  mode: 'points',
  pointsUnit: DEFAULT_POINTS_UNIT,
  pointsRate: DEFAULT_POINTS_RATE,
  usdToBrl: DEFAULT_USD_TO_BRL,
  valuePerThousandPoints: DEFAULT_VALUE_PER_THOUSAND_POINTS,
}

/**
 * Points earned per R$ 1 of spend.
 * `per-usd` converts via the USD/BRL quote; a non-positive quote yields 0.
 */
export function pointsPerBrl(input: {
  pointsUnit: PointsUnit
  pointsRate: number
  usdToBrl: number
}): number {
  const rate = Number.isFinite(input.pointsRate) ? input.pointsRate : 0
  if (rate <= 0) return 0
  if (input.pointsUnit === 'per-brl') return rate
  const usdToBrl = Number.isFinite(input.usdToBrl) ? input.usdToBrl : 0
  if (usdToBrl <= 0) return 0
  return rate / usdToBrl
}

/**
 * Convert pontos/milhas into an equivalent cashback percent.
 * `pointsPerBrl * (valuePerThousandPoints / 1000) * 100`
 * ≡ `pointsPerBrl * (valuePerThousandPoints / 10)`.
 */
export function pointsToEffectiveCashbackPercent(input: {
  pointsUnit: PointsUnit
  pointsRate: number
  usdToBrl: number
  valuePerThousandPoints: number
}): number {
  const perBrl = pointsPerBrl(input)
  const milheiro = Number.isFinite(input.valuePerThousandPoints)
    ? input.valuePerThousandPoints
    : 0
  if (perBrl <= 0 || milheiro <= 0) return 0
  return perBrl * (milheiro / 10)
}

export function resolveCardReward(
  cardReward: CardRewardInput | undefined,
): Required<CardRewardInput> {
  if (!cardReward || cardReward.mode !== 'points') {
    return {
      mode: 'cashback',
      pointsUnit: DEFAULT_POINTS_UNIT,
      pointsRate: DEFAULT_POINTS_RATE,
      usdToBrl: DEFAULT_USD_TO_BRL,
      valuePerThousandPoints: DEFAULT_VALUE_PER_THOUSAND_POINTS,
    }
  }
  return {
    mode: 'points',
    pointsUnit: cardReward.pointsUnit ?? DEFAULT_POINTS_UNIT,
    pointsRate:
      cardReward.pointsRate !== undefined &&
      Number.isFinite(cardReward.pointsRate)
        ? cardReward.pointsRate
        : DEFAULT_POINTS_RATE,
    usdToBrl:
      cardReward.usdToBrl !== undefined && Number.isFinite(cardReward.usdToBrl)
        ? cardReward.usdToBrl
        : DEFAULT_USD_TO_BRL,
    valuePerThousandPoints:
      cardReward.valuePerThousandPoints !== undefined &&
      Number.isFinite(cardReward.valuePerThousandPoints)
        ? cardReward.valuePerThousandPoints
        : DEFAULT_VALUE_PER_THOUSAND_POINTS,
  }
}

/**
 * Resolve the cashback % that feeds installments, applyCashbackOnCash,
 * prepayment, and break-even — either the explicit percent or the
 * pontos/milhas equivalent.
 */
export function resolveEffectiveCashbackPercent(args: {
  cashbackPercent?: number
  cardReward?: CardRewardInput
}): { mode: CardRewardMode; effectiveCashbackPercent: number; pointsPerBrl: number } {
  const cashbackPercent =
    args.cashbackPercent !== undefined && Number.isFinite(args.cashbackPercent)
      ? args.cashbackPercent
      : 0
  const reward = resolveCardReward(args.cardReward)
  if (reward.mode !== 'points') {
    return {
      mode: 'cashback',
      effectiveCashbackPercent: cashbackPercent,
      pointsPerBrl: 0,
    }
  }
  const perBrl = pointsPerBrl(reward)
  return {
    mode: 'points',
    effectiveCashbackPercent: pointsToEffectiveCashbackPercent(reward),
    pointsPerBrl: perBrl,
  }
}

export function estimatePointsEarned(
  amount: number,
  perBrl: number,
): number {
  if (!Number.isFinite(amount) || amount <= 0 || perBrl <= 0) return 0
  return amount * perBrl
}

export function buildRewardSummary(args: {
  mode: CardRewardMode
  effectiveCashbackPercent: number
  pointsPerBrl: number
  totalInstallmentPrice: number
  cashPrice: number
  applyCashbackOnCash: boolean
  prepaidAmount?: number
}): RewardSummary {
  const perBrl = args.mode === 'points' ? args.pointsPerBrl : 0
  return {
    mode: args.mode,
    effectiveCashbackPercent: args.effectiveCashbackPercent,
    pointsPerBrl: perBrl,
    installmentsPoints: estimatePointsEarned(
      args.totalInstallmentPrice,
      perBrl,
    ),
    cashPoints: args.applyCashbackOnCash
      ? estimatePointsEarned(args.cashPrice, perBrl)
      : 0,
    prepaymentPoints:
      args.prepaidAmount !== undefined
        ? estimatePointsEarned(args.prepaidAmount, perBrl)
        : 0,
  }
}
