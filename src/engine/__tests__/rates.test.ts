import { describe, expect, it } from 'vitest'
import {
  annualPercentToMonthlyRate,
  impliedMonthlyRate,
  monthlyRateToAnnualPercent,
  periodYieldFromAnnual,
  priceInstallmentAmount,
  pricePresentValue,
} from '../rates'

describe('rate helpers', () => {
  it('converts annual ↔ monthly consistently', () => {
    const monthly = annualPercentToMonthlyRate(12)
    expect(monthly).toBeCloseTo((1.12) ** (1 / 12) - 1, 12)
    expect(monthlyRateToAnnualPercent(monthly)).toBeCloseTo(12, 10)
  })

  it('Tabela Price round-trips PV and installment', () => {
    const pv = 1000
    const i = 0.01
    const n = 12
    const pmt = priceInstallmentAmount(pv, i, n)
    expect(pricePresentValue(pmt, i, n)).toBeCloseTo(pv, 8)
    expect(impliedMonthlyRate(pv, pmt, n)).toBeCloseTo(i, 8)
  })

  it('implied rate is 0 when total equals PV', () => {
    expect(impliedMonthlyRate(1200, 100, 12)).toBeCloseTo(0, 10)
  })

  it('implied rate is negative when total < PV', () => {
    expect(impliedMonthlyRate(1000, 80, 10)).toBeLessThan(0)
  })

  it('period yield uses day compounding', () => {
    const y365 = periodYieldFromAnnual(10, 365)
    expect(y365).toBeCloseTo(0.1, 12)
    const y0 = periodYieldFromAnnual(10, 0)
    expect(y0).toBe(0)
  })

  it('0% monthly rate splits principal evenly', () => {
    expect(priceInstallmentAmount(900, 0, 9)).toBeCloseTo(100, 12)
  })
})
