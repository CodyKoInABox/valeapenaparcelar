import { describe, expect, it } from 'vitest'
import { calculate } from '../calculate'
import {
  DEFAULT_CARD_REWARD_POINTS,
  estimatePointsEarned,
  pointsPerBrl,
  pointsToEffectiveCashbackPercent,
  resolveEffectiveCashbackPercent,
} from '../rewards'

describe('points / miles reward math', () => {
  it('converts per-usd accrual with the default milheiro into 1,00% cashback', () => {
    const perBrl = pointsPerBrl({
      pointsUnit: 'per-usd',
      pointsRate: 2.2,
      usdToBrl: 5.5,
    })
    expect(perBrl).toBeCloseTo(0.4, 10)

    const effective = pointsToEffectiveCashbackPercent({
      pointsUnit: 'per-usd',
      pointsRate: 2.2,
      usdToBrl: 5.5,
      valuePerThousandPoints: 25,
    })
    expect(effective).toBeCloseTo(1, 10)
  })

  it('uses pointsRate directly when unit is per-brl', () => {
    expect(
      pointsPerBrl({
        pointsUnit: 'per-brl',
        pointsRate: 1,
        usdToBrl: 5.5,
      }),
    ).toBeCloseTo(1, 10)

    expect(
      pointsToEffectiveCashbackPercent({
        pointsUnit: 'per-brl',
        pointsRate: 1,
        usdToBrl: 99,
        valuePerThousandPoints: 20,
      }),
    ).toBeCloseTo(2, 10)
  })

  it('returns 0 points-per-BRL when usdToBrl is 0 or negative', () => {
    expect(
      pointsPerBrl({
        pointsUnit: 'per-usd',
        pointsRate: 2.2,
        usdToBrl: 0,
      }),
    ).toBe(0)
    expect(
      pointsPerBrl({
        pointsUnit: 'per-usd',
        pointsRate: 2.2,
        usdToBrl: -1,
      }),
    ).toBe(0)
    expect(
      pointsToEffectiveCashbackPercent({
        pointsUnit: 'per-usd',
        pointsRate: 2.2,
        usdToBrl: 0,
        valuePerThousandPoints: 25,
      }),
    ).toBe(0)
  })

  it('returns 0 when pointsRate is 0', () => {
    expect(
      pointsPerBrl({
        pointsUnit: 'per-usd',
        pointsRate: 0,
        usdToBrl: 5.5,
      }),
    ).toBe(0)
    expect(
      pointsPerBrl({
        pointsUnit: 'per-brl',
        pointsRate: 0,
        usdToBrl: 5.5,
      }),
    ).toBe(0)
  })

  it('keeps cashback mode when cardReward is omitted', () => {
    const resolved = resolveEffectiveCashbackPercent({
      cashbackPercent: 1.5,
    })
    expect(resolved.mode).toBe('cashback')
    expect(resolved.effectiveCashbackPercent).toBeCloseTo(1.5, 10)
    expect(resolved.pointsPerBrl).toBe(0)
  })

  it('uses default points config when mode is points without overrides', () => {
    const resolved = resolveEffectiveCashbackPercent({
      cashbackPercent: 99,
      cardReward: { mode: 'points' },
    })
    expect(resolved.mode).toBe('points')
    expect(resolved.effectiveCashbackPercent).toBeCloseTo(1, 10)
    expect(resolved.pointsPerBrl).toBeCloseTo(
      DEFAULT_CARD_REWARD_POINTS.pointsRate /
        DEFAULT_CARD_REWARD_POINTS.usdToBrl,
      10,
    )
  })
})

describe('points / miles integration with calculate()', () => {
  const purchase = {
    mode: 'cash-vs-total' as const,
    cashPrice: 3000,
    totalInstallmentPrice: 3000,
    installments: 12,
  }

  it('matches an explicit 1% cashback run with default points settings', () => {
    const withCashback = calculate({
      purchase,
      investment: { annualRatePercent: 0, taxRegime: 'exempt' },
      cashback: { cashbackPercent: 1, applyCashbackOnCash: false },
    })
    const withPoints = calculate({
      purchase,
      investment: { annualRatePercent: 0, taxRegime: 'exempt' },
      cashback: {
        cashbackPercent: 0,
        applyCashbackOnCash: false,
        cardReward: { mode: 'points' },
      },
    })

    expect(withPoints.rewardSummary.mode).toBe('points')
    expect(withPoints.rewardSummary.effectiveCashbackPercent).toBeCloseTo(1, 8)
    expect(withPoints.totalCashbackInstallments).toBeCloseTo(
      withCashback.totalCashbackInstallments,
      6,
    )
    expect(withPoints.advantageAmount).toBeCloseTo(
      withCashback.advantageAmount,
      6,
    )
    // 3000 * (2.2 / 5.5) = 1200 pts
    expect(withPoints.rewardSummary.installmentsPoints).toBeCloseTo(1200, 8)
    expect(withPoints.rewardSummary.cashPoints).toBe(0)
  })

  it('earns cash points when applyCashbackOnCash is on', () => {
    const result = calculate({
      purchase,
      investment: { annualRatePercent: 0, taxRegime: 'exempt' },
      cashback: {
        applyCashbackOnCash: true,
        cardReward: {
          mode: 'points',
          pointsUnit: 'per-brl',
          pointsRate: 1,
          valuePerThousandPoints: 20,
        },
      },
    })

    expect(result.rewardSummary.effectiveCashbackPercent).toBeCloseTo(2, 8)
    expect(result.totalCashbackCash).toBeCloseTo(60, 6) // 2% of 3000
    expect(result.rewardSummary.cashPoints).toBeCloseTo(3000, 8)
    expect(estimatePointsEarned(3000, 1)).toBeCloseTo(3000, 8)
  })

  it('estimates prepayment points on the prepaid invoice amount', () => {
    const result = calculate({
      purchase,
      investment: { annualRatePercent: 12, taxRegime: 'exempt' },
      cashback: {
        cardReward: {
          mode: 'points',
          pointsUnit: 'per-usd',
          pointsRate: 2.2,
          usdToBrl: 5.5,
          valuePerThousandPoints: 25,
        },
      },
      prepayment: { enabled: true, annualDiscountPercent: 10 },
    })

    expect(result.prepaymentSummary).toBeDefined()
    const prepaid = result.prepaymentSummary!.prepaidAmount
    expect(result.rewardSummary.prepaymentPoints).toBeCloseTo(
      prepaid * (2.2 / 5.5),
      6,
    )
    expect(result.prepaymentSummary!.cashbackEarned).toBeCloseTo(
      prepaid * 0.01,
      6,
    )
  })
})
