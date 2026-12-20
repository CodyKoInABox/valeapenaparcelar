import { describe, expect, it } from 'vitest'
import { calculate } from '../calculate'
import {
  effectiveYieldTaxRate,
  getIofRate,
  IOF_RATES_BY_DAY,
  resolveIofRate,
  shouldApplyIof,
  taxesOnYieldPortion,
} from '../tax'

/** Official day-1..29 rates for exhaustive table coverage. */
const OFFICIAL_IOF: ReadonlyArray<{ day: number; rate: number }> = [
  { day: 1, rate: 0.96 },
  { day: 2, rate: 0.93 },
  { day: 3, rate: 0.9 },
  { day: 4, rate: 0.86 },
  { day: 5, rate: 0.83 },
  { day: 6, rate: 0.8 },
  { day: 7, rate: 0.76 },
  { day: 8, rate: 0.73 },
  { day: 9, rate: 0.7 },
  { day: 10, rate: 0.66 },
  { day: 11, rate: 0.63 },
  { day: 12, rate: 0.6 },
  { day: 13, rate: 0.56 },
  { day: 14, rate: 0.53 },
  { day: 15, rate: 0.5 },
  { day: 16, rate: 0.46 },
  { day: 17, rate: 0.43 },
  { day: 18, rate: 0.4 },
  { day: 19, rate: 0.36 },
  { day: 20, rate: 0.33 },
  { day: 21, rate: 0.3 },
  { day: 22, rate: 0.26 },
  { day: 23, rate: 0.23 },
  { day: 24, rate: 0.2 },
  { day: 25, rate: 0.16 },
  { day: 26, rate: 0.13 },
  { day: 27, rate: 0.1 },
  { day: 28, rate: 0.06 },
  { day: 29, rate: 0.03 },
]

describe('getIofRate — official Brazilian regressive table', () => {
  it('returns 0 for days ≤ 0 and ≥ 30', () => {
    expect(getIofRate(0)).toBe(0)
    expect(getIofRate(-1)).toBe(0)
    expect(getIofRate(-100)).toBe(0)
    expect(getIofRate(30)).toBe(0)
    expect(getIofRate(31)).toBe(0)
    expect(getIofRate(365)).toBe(0)
  })

  it('matches the official rate for every day 1–29', () => {
    expect(OFFICIAL_IOF).toHaveLength(29)
    for (const { day, rate } of OFFICIAL_IOF) {
      expect(getIofRate(day)).toBe(rate)
      expect(IOF_RATES_BY_DAY[day]).toBe(rate)
    }
  })

  it('floors fractional elapsed days into the table', () => {
    expect(getIofRate(15.9)).toBe(0.5)
    expect(getIofRate(29.99)).toBe(0.03)
  })
})

describe('IOF applicability helpers', () => {
  it('never applies IOF on exempt regimes', () => {
    expect(shouldApplyIof('exempt', true)).toBe(false)
    expect(shouldApplyIof('exempt', undefined)).toBe(false)
    expect(resolveIofRate('exempt', 15, true)).toBe(0)
  })

  it('defaults to on for taxable regimes and respects applyIof=false', () => {
    expect(shouldApplyIof('regressive')).toBe(true)
    expect(shouldApplyIof('fixed', undefined)).toBe(true)
    expect(shouldApplyIof('regressive', false)).toBe(false)
    expect(resolveIofRate('regressive', 15)).toBe(0.5)
    expect(resolveIofRate('regressive', 15, false)).toBe(0)
  })
})

describe('Brazilian tax order: IOF then IR', () => {
  it('applies IOF first, then IR on (yield − IOF)', () => {
    const yieldPortion = 100
    const iofRate = 0.5 // day 15
    const irRate = 0.225
    const { iofPaid, irPaid } = taxesOnYieldPortion(
      yieldPortion,
      iofRate,
      irRate,
    )

    expect(iofPaid).toBeCloseTo(50, 10)
    expect(irPaid).toBeCloseTo(50 * 0.225, 10)

    const effective = effectiveYieldTaxRate(iofRate, irRate)
    expect(effective).toBeCloseTo(1 - (1 - 0.5) * (1 - 0.225), 12)
    expect(iofPaid + irPaid).toBeCloseTo(yieldPortion * effective, 10)
  })

  it('reduces to IR-only when IOF is zero', () => {
    const { iofPaid, irPaid } = taxesOnYieldPortion(80, 0, 0.2)
    expect(iofPaid).toBe(0)
    expect(irPaid).toBeCloseTo(16, 10)
  })
})

describe('IOF in calculation paths', () => {
  const purchase = {
    mode: 'cash-vs-total' as const,
    cashPrice: 5000,
    totalInstallmentPrice: 5000,
    installments: 6,
  }

  it('15-day first invoice produces nonzero totalIofPaid', () => {
    const result = calculate({
      purchase,
      investment: { annualRatePercent: 14.75, taxRegime: 'regressive' },
      options: { firstInstallmentDays: 15 },
    })

    expect(result.firstInstallmentDays).toBe(15)
    expect(result.totalIofPaid).toBeGreaterThan(0)
    expect(result.monthlySchedule[1]?.iofRate).toBe(0.5)
    expect(result.monthlySchedule[1]?.iofPaid).toBeGreaterThan(0)
    // Month 2 is day 45 → IOF gone
    expect(result.monthlySchedule[2]?.iofRate).toBe(0)
    expect(result.monthlySchedule[2]?.iofPaid).toBe(0)
    expect(result.totalNetYield).toBeCloseTo(
      result.totalGrossYield - result.totalIofPaid - result.totalIrPaid,
      8,
    )
  })

  it('30-day first invoice produces totalIofPaid === 0', () => {
    const result = calculate({
      purchase,
      investment: { annualRatePercent: 14.75, taxRegime: 'regressive' },
      options: { firstInstallmentDays: 30 },
    })

    expect(result.totalIofPaid).toBe(0)
    expect(result.finalRedemptionIof).toBe(0)
    for (const row of result.monthlySchedule) {
      expect(row.iofPaid).toBe(0)
      expect(row.iofRate).toBe(0)
    }
  })

  it('exempt investment ignores IOF even before day 30', () => {
    const result = calculate({
      purchase,
      investment: {
        annualRatePercent: 14.75,
        taxRegime: 'exempt',
        applyIof: true,
      },
      options: { firstInstallmentDays: 15 },
    })

    expect(result.totalIofPaid).toBe(0)
    expect(result.totalIrPaid).toBeCloseTo(0, 8)
    expect(result.monthlySchedule[1]?.iofRate).toBe(0)
    expect(result.monthlySchedule[1]?.iofPaid).toBe(0)
  })

  it('applyIof=false disables IOF on taxable regimes', () => {
    const withIof = calculate({
      purchase,
      investment: {
        annualRatePercent: 14.75,
        taxRegime: 'regressive',
        applyIof: true,
      },
      options: { firstInstallmentDays: 15 },
    })
    const withoutIof = calculate({
      purchase,
      investment: {
        annualRatePercent: 14.75,
        taxRegime: 'regressive',
        applyIof: false,
      },
      options: { firstInstallmentDays: 15 },
    })

    expect(withIof.totalIofPaid).toBeGreaterThan(0)
    expect(withoutIof.totalIofPaid).toBe(0)
    expect(withoutIof.finalRemainingBalanceNet).toBeGreaterThan(
      withIof.finalRemainingBalanceNet,
    )
  })

  it('withdrawal net equals gross minus IOF minus IR (IOF then IR order)', () => {
    const result = calculate({
      purchase: {
        mode: 'cash-vs-total',
        cashPrice: 1000,
        totalInstallmentPrice: 1000,
        installments: 2,
      },
      investment: {
        annualRatePercent: 20,
        taxRegime: 'fixed',
        fixedIrPercent: 20,
      },
      options: { firstInstallmentDays: 15 },
    })
    const m1 = result.monthlySchedule[1]!
    expect(m1.iofRate).toBe(0.5)
    expect(m1.iofPaid).toBeGreaterThan(0)
    expect(m1.irPaid).toBeGreaterThan(0)
    expect(m1.grossWithdrawal - m1.netWithdrawal).toBeCloseTo(
      m1.iofPaid + m1.irPaid,
      8,
    )

    // Reconstruct gross yield portion from IOF, then check IR on (yield − IOF)
    const earnPortion = m1.iofPaid / m1.iofRate
    expect(earnPortion).toBeGreaterThan(0)
    expect(m1.irPaid).toBeCloseTo((earnPortion - m1.iofPaid) * m1.irRate, 8)
  })

  it('break-even cash discount stays consistent with IOF active', () => {
    const base = calculate({
      purchase: {
        mode: 'cash-vs-total',
        cashPrice: 1000,
        totalInstallmentPrice: 1000,
        installments: 10,
      },
      investment: {
        annualRatePercent: 14.75,
        taxRegime: 'regressive',
        applyIof: true,
      },
      options: { firstInstallmentDays: 15 },
    })
    expect(base.totalIofPaid).toBeGreaterThan(0)
    expect(base.breakEvenCashDiscountPercent).toBeGreaterThan(0)

    const atBreakEven = calculate({
      purchase: {
        mode: 'list-plus-discount',
        listPrice: 1000,
        cashDiscountPercent: base.breakEvenCashDiscountPercent,
        installments: 10,
      },
      investment: {
        annualRatePercent: 14.75,
        taxRegime: 'regressive',
        applyIof: true,
      },
      options: { firstInstallmentDays: 15 },
    })
    expect(Math.abs(atBreakEven.advantageAmount)).toBeLessThan(0.05)
  })
})
