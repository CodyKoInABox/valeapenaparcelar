import { describe, expect, it } from 'vitest'
import { calculate } from '../calculate'
import { normalizePurchase } from '../normalize'
import { simulateInstallmentPath } from '../simulate'

describe('cashback modeling', () => {
  it('credits cashback only as each installment is paid', () => {
    const result = calculate({
      purchase: {
        mode: 'cash-vs-total',
        cashPrice: 1200,
        totalInstallmentPrice: 1200,
        installments: 12,
      },
      investment: { annualRatePercent: 0, taxRegime: 'exempt' },
      cashback: { cashbackPercent: 1, applyCashbackOnCash: false },
    })

    // Each month: installment 100, cashback 1
    for (let m = 1; m <= 12; m++) {
      const row = result.monthlySchedule[m]
      expect(row?.cashback).toBeCloseTo(1, 10)
      expect(row?.installmentDue).toBeCloseTo(100, 10)
      expect(row?.netCashNeeded).toBeCloseTo(99, 10)
    }
    expect(result.totalCashbackInstallments).toBeCloseTo(12, 8)
  })

  it('1% cashback on 12x with 0% yield gives exact cashback benefit', () => {
    const noCb = calculate({
      purchase: {
        mode: 'cash-vs-total',
        cashPrice: 1200,
        totalInstallmentPrice: 1200,
        installments: 12,
      },
      investment: { annualRatePercent: 0, taxRegime: 'exempt' },
      cashback: { cashbackPercent: 0 },
    })
    const withCb = calculate({
      purchase: {
        mode: 'cash-vs-total',
        cashPrice: 1200,
        totalInstallmentPrice: 1200,
        installments: 12,
      },
      investment: { annualRatePercent: 0, taxRegime: 'exempt' },
      cashback: { cashbackPercent: 1, applyCashbackOnCash: false },
    })

    // With 0% yield: noCb remaining ≈ 0; withCb keeps R$12 of cashback savings
    expect(noCb.finalRemainingBalanceNet).toBeCloseTo(0, 6)
    expect(withCb.finalRemainingBalanceNet).toBeCloseTo(12, 6)
    expect(withCb.advantageAmount - noCb.advantageAmount).toBeCloseTo(12, 6)
    expect(withCb.verdict).toBe('installments')
  })

  it('100% cashback covers the installment with no withdrawal', () => {
    const result = calculate({
      purchase: {
        mode: 'cash-plus-installment',
        cashPrice: 100,
        installmentAmount: 10,
        installments: 1,
      },
      investment: { annualRatePercent: 0, taxRegime: 'exempt' },
      cashback: { cashbackPercent: 100 },
      options: { firstInstallmentDays: 30 },
    })
    const month1 = result.monthlySchedule[1]
    expect(month1?.cashback).toBeCloseTo(10, 8)
    expect(month1?.netCashNeeded).toBeCloseTo(0, 8)
    expect(month1?.grossWithdrawal).toBeCloseTo(0, 8)
    expect(month1?.cashbackSurplus).toBeCloseTo(0, 8)
    // Portfolio untouched at 0% yield
    expect(result.finalRemainingBalanceGross).toBeCloseTo(100, 6)
  })

  it('surplus cashback above the installment adds to the balance', () => {
    // Surpluses require cashback > installment; exercise via the simulator
    // (public calculate() validates cashbackPercent to 0–100).
    const purchase = normalizePurchase({
      mode: 'cash-plus-installment',
      cashPrice: 100,
      installmentAmount: 10,
      installments: 1,
    })
    const sim = simulateInstallmentPath({
      purchase,
      annualRatePercent: 0,
      taxRegime: 'exempt',
      fixedIrPercent: 0,
      applyIof: false,
      cashbackPercent: 150, // R$15 on a R$10 installment
      firstInstallmentDays: 30,
    })
    expect(sim.monthlySchedule[1]?.cashbackSurplus).toBeCloseTo(5, 8)
    expect(sim.finalRemainingBalanceGross).toBeCloseTo(105, 6)
  })

  it('applyCashbackOnCash compounds cashback to the same horizon', () => {
    const without = calculate({
      purchase: {
        mode: 'cash-vs-total',
        cashPrice: 1000,
        totalInstallmentPrice: 1000,
        installments: 6,
      },
      investment: { annualRatePercent: 12, taxRegime: 'exempt' },
      cashback: { cashbackPercent: 2, applyCashbackOnCash: false },
    })
    const withCash = calculate({
      purchase: {
        mode: 'cash-vs-total',
        cashPrice: 1000,
        totalInstallmentPrice: 1000,
        installments: 6,
      },
      investment: { annualRatePercent: 12, taxRegime: 'exempt' },
      cashback: { cashbackPercent: 2, applyCashbackOnCash: true },
    })

    expect(withCash.totalCashbackCash).toBeCloseTo(20, 8)
    expect(withCash.cashCashbackFinalNet).toBeGreaterThan(
      withCash.totalCashbackCash,
    )
    // Cash option gets more valuable → installments advantage shrinks
    expect(withCash.advantageAmount).toBeLessThan(without.advantageAmount)
  })
})
