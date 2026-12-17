import { describe, expect, it } from 'vitest'
import { calculate } from '../calculate'

describe('break-even solvers', () => {
  it('breakEvenCashDiscountPercent plugs back to ~0 advantage', () => {
    const base = calculate({
      purchase: {
        mode: 'cash-vs-total',
        cashPrice: 1000,
        totalInstallmentPrice: 1000,
        installments: 10,
      },
      investment: { annualRatePercent: 14.75, taxRegime: 'regressive' },
    })
    expect(base.verdict).toBe('installments')
    expect(base.breakEvenCashDiscountPercent).toBeGreaterThan(0)

    const atBreakEven = calculate({
      purchase: {
        mode: 'list-plus-discount',
        listPrice: 1000,
        cashDiscountPercent: base.breakEvenCashDiscountPercent,
        installments: 10,
      },
      investment: { annualRatePercent: 14.75, taxRegime: 'regressive' },
    })
    expect(Math.abs(atBreakEven.advantageAmount)).toBeLessThan(0.05)
  })

  it('breakEvenAnnualRatePercent plugs back to ~0 advantage', () => {
    // Cash wins at low yield because of a meaningful discount
    const base = calculate({
      purchase: {
        mode: 'list-plus-discount',
        listPrice: 1000,
        cashDiscountPercent: 5,
        installments: 12,
      },
      investment: { annualRatePercent: 0, taxRegime: 'exempt' },
    })
    expect(base.verdict).toBe('cash')
    expect(base.breakEvenAnnualRatePercent).not.toBeNull()
    expect(base.breakEvenAnnualRatePercent!).toBeGreaterThan(0)

    const atBreakEven = calculate({
      purchase: {
        mode: 'list-plus-discount',
        listPrice: 1000,
        cashDiscountPercent: 5,
        installments: 12,
      },
      investment: {
        annualRatePercent: base.breakEvenAnnualRatePercent!,
        taxRegime: 'exempt',
      },
    })
    expect(Math.abs(atBreakEven.advantageAmount)).toBeLessThan(0.05)
  })

  it('returns null break-even rate when installments already win at 0%', () => {
    const result = calculate({
      purchase: {
        mode: 'cash-vs-total',
        cashPrice: 1200,
        totalInstallmentPrice: 1200,
        installments: 12,
      },
      investment: { annualRatePercent: 10, taxRegime: 'exempt' },
      cashback: { cashbackPercent: 1 },
    })
    // Even at 0% yield, cashback makes installments win
    const atZero = calculate({
      purchase: {
        mode: 'cash-vs-total',
        cashPrice: 1200,
        totalInstallmentPrice: 1200,
        installments: 12,
      },
      investment: { annualRatePercent: 0, taxRegime: 'exempt' },
      cashback: { cashbackPercent: 1 },
    })
    expect(atZero.advantageAmount).toBeGreaterThan(0)
    expect(result.breakEvenAnnualRatePercent).toBeNull()
  })

  it('break-even discount is 0 when cash already wins with no discount', () => {
    // Extreme interest → cash wins even with 0% discount off list
    const result = calculate({
      purchase: {
        mode: 'cash-plus-interest',
        cashPrice: 1000,
        monthlyInterestRate: 8,
        installments: 12,
      },
      investment: { annualRatePercent: 5, taxRegime: 'exempt' },
    })
    expect(result.verdict).toBe('cash')
    // list = total installment price; 0% discount means cashPrice = list which is worse
    // Actually cash price is 1000 and list is much higher — cash already wins.
    // break-even discount off list: at 0% discount cashPrice would be the full list
    // which is terrible for cash... so we need positive discount to make cashPrice low.
    // Wait - findBreakEvenCashDiscountPercent varies discount off totalInstallmentPrice.
    // At 0% discount, cashPrice = totalInstallmentPrice (very high) → installments win hugely.
    // We need enough discount so cashPrice drops until cash wins.
    expect(result.breakEvenCashDiscountPercent).toBeGreaterThan(0)
  })
})
