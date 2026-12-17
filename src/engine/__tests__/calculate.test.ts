import { describe, expect, it } from 'vitest'
import { calculate } from '../calculate'
import type { CalculationInput } from '../types'

const baseInvestment = {
  annualRatePercent: 14.75,
  taxRegime: 'regressive' as const,
}

function input(
  overrides: Partial<CalculationInput> & {
    purchase: CalculationInput['purchase']
  },
): CalculationInput {
  return {
    investment: baseInvestment,
    ...overrides,
  }
}

describe('calculate — core scenarios', () => {
  it('0% interest + 0% discount + positive yield → installments win', () => {
    const result = calculate(
      input({
        purchase: {
          mode: 'cash-vs-total',
          cashPrice: 1200,
          totalInstallmentPrice: 1200,
          installments: 12,
        },
      }),
    )
    expect(result.verdict).toBe('installments')
    expect(result.advantageAmount).toBeGreaterThan(0)
    expect(result.purchase.impliedMonthlyInterestPercent).toBeCloseTo(0, 6)
    expect(result.totalOutOfPocketDeficit).toBeCloseTo(0, 6)
    expect(result.finalRemainingBalanceNet).toBeGreaterThan(0)
  })

  it('large upfront discount (15% off on 3x) → cash wins', () => {
    const result = calculate(
      input({
        purchase: {
          mode: 'list-plus-discount',
          listPrice: 1000,
          cashDiscountPercent: 15,
          installments: 3,
        },
        investment: { annualRatePercent: 14.75, taxRegime: 'regressive' },
      }),
    )
    expect(result.verdict).toBe('cash')
    expect(result.advantageAmount).toBeLessThan(0)
    expect(result.purchase.cashPrice).toBeCloseTo(850, 10)
  })

  it('high interest rate → cash wins with deficit tracking', () => {
    const result = calculate(
      input({
        purchase: {
          mode: 'cash-plus-interest',
          cashPrice: 1000,
          monthlyInterestRate: 5, // 5% a.m. ruinous
          installments: 12,
        },
        investment: { annualRatePercent: 10, taxRegime: 'exempt' },
      }),
    )
    expect(result.verdict).toBe('cash')
    expect(result.advantageAmount).toBeLessThan(0)
    expect(result.totalOutOfPocketDeficit).toBeGreaterThan(0)
    // Schedule should show deficits once the portfolio is drained
    const deficitMonths = result.monthlySchedule.filter(
      (m) => m.outOfPocketDeficit > 0,
    )
    expect(deficitMonths.length).toBeGreaterThan(0)
  })

  it('1 installment with equal prices is a near-tie at low yield', () => {
    const result = calculate(
      input({
        purchase: {
          mode: 'cash-vs-total',
          cashPrice: 500,
          totalInstallmentPrice: 500,
          installments: 1,
        },
        investment: { annualRatePercent: 0, taxRegime: 'exempt' },
        options: { firstInstallmentDays: 30 },
      }),
    )
    // Pay 500 from 500 with 0% yield → remaining 0, advantage ≈ 0
    expect(result.finalRemainingBalanceNet).toBeCloseTo(0, 6)
    expect(Math.abs(result.advantageAmount)).toBeLessThan(0.02)
    expect(result.verdict).toBe('tie')
  })

  it('resolves CDI multiplier against reference CDI', () => {
    const result = calculate(
      input({
        purchase: {
          mode: 'cash-vs-total',
          cashPrice: 1000,
          totalInstallmentPrice: 1000,
          installments: 6,
        },
        investment: {
          cdiPercent: 100,
          cdiAnnualPercent: 14.75,
          taxRegime: 'regressive',
        },
      }),
    )
    expect(result.resolvedAnnualRatePercent).toBeCloseTo(14.75, 10)
  })

  it('monthly schedule has month 0 plus one row per installment', () => {
    const result = calculate(
      input({
        purchase: {
          mode: 'cash-plus-installment',
          cashPrice: 1000,
          installmentAmount: 100,
          installments: 10,
        },
      }),
    )
    expect(result.monthlySchedule).toHaveLength(11)
    expect(result.monthlySchedule[0]?.month).toBe(0)
    expect(result.monthlySchedule[10]?.month).toBe(10)
    expect(result.horizonDays).toBe(30 + 9 * 30)
  })

  it('effective costs and advantage are consistent', () => {
    const result = calculate(
      input({
        purchase: {
          mode: 'cash-vs-total',
          cashPrice: 2000,
          totalInstallmentPrice: 2000,
          installments: 6,
        },
      }),
    )
    expect(result.advantageAmount).toBeCloseTo(
      result.effectiveCostCash - result.effectiveCostInstallments,
      8,
    )
    expect(result.advantagePercentOfCash).toBeCloseTo(
      (result.advantageAmount / 2000) * 100,
      8,
    )
  })
})
