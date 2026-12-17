import { describe, expect, it } from 'vitest'
import { normalizePurchase } from '../normalize'
import { priceInstallmentAmount } from '../rates'

describe('normalizePurchase — input modes', () => {
  it('cash-vs-total computes installment amount and implied rates', () => {
    const n = normalizePurchase({
      mode: 'cash-vs-total',
      cashPrice: 1000,
      totalInstallmentPrice: 1200,
      installments: 12,
    })
    expect(n.installmentAmount).toBeCloseTo(100, 10)
    expect(n.cashDiscountAmount).toBeCloseTo(200, 10)
    expect(n.cashDiscountPercent).toBeCloseTo(200 / 12, 5)
    expect(n.impliedMonthlyInterestPercent).toBeGreaterThan(0)
    expect(n.impliedAnnualInterestPercent).toBeGreaterThan(
      n.impliedMonthlyInterestPercent,
    )
  })

  it('list-plus-discount derives cash price from discount %', () => {
    const n = normalizePurchase({
      mode: 'list-plus-discount',
      listPrice: 1000,
      cashDiscountPercent: 10,
      installments: 10,
    })
    expect(n.cashPrice).toBeCloseTo(900, 10)
    expect(n.totalInstallmentPrice).toBe(1000)
    expect(n.installmentAmount).toBeCloseTo(100, 10)
    expect(n.cashDiscountPercent).toBeCloseTo(10, 8)
  })

  it('cash-plus-installment totals installments', () => {
    const n = normalizePurchase({
      mode: 'cash-plus-installment',
      cashPrice: 900,
      installmentAmount: 100,
      installments: 10,
    })
    expect(n.totalInstallmentPrice).toBeCloseTo(1000, 10)
    expect(n.cashDiscountAmount).toBeCloseTo(100, 10)
  })

  it('cash-plus-interest uses Tabela Price', () => {
    const monthly = 1.5 // % a.m.
    const n = normalizePurchase({
      mode: 'cash-plus-interest',
      cashPrice: 1000,
      monthlyInterestRate: monthly,
      installments: 12,
    })
    const expected = priceInstallmentAmount(1000, monthly / 100, 12)
    expect(n.installmentAmount).toBeCloseTo(expected, 8)
    expect(n.totalInstallmentPrice).toBeCloseTo(expected * 12, 6)
    expect(n.impliedMonthlyInterestPercent).toBeCloseTo(monthly, 4)
  })

  it('handles 0% interest (equal cash and installment total)', () => {
    const n = normalizePurchase({
      mode: 'cash-vs-total',
      cashPrice: 1200,
      totalInstallmentPrice: 1200,
      installments: 12,
    })
    expect(n.impliedMonthlyInterestPercent).toBeCloseTo(0, 8)
    expect(n.cashDiscountPercent).toBeCloseTo(0, 8)
  })

  it('handles negative implied rate when installment total < cash', () => {
    const n = normalizePurchase({
      mode: 'cash-vs-total',
      cashPrice: 1000,
      totalInstallmentPrice: 900,
      installments: 6,
    })
    expect(n.impliedMonthlyInterestPercent).toBeLessThan(0)
    expect(n.cashDiscountAmount).toBeLessThan(0)
  })

  it('rejects invalid installments', () => {
    expect(() =>
      normalizePurchase({
        mode: 'cash-vs-total',
        cashPrice: 100,
        totalInstallmentPrice: 100,
        installments: 0,
      }),
    ).toThrow(/installments/)
  })

  it('rejects discount above 100%', () => {
    expect(() =>
      normalizePurchase({
        mode: 'list-plus-discount',
        listPrice: 100,
        cashDiscountPercent: 150,
        installments: 3,
      }),
    ).toThrow(/100/)
  })
})
