import { describe, expect, it } from 'vitest'
import { calculate } from '../calculate'
import { normalizePurchase } from '../normalize'
import {
  computePrepaidAmount,
  simulatePrepaymentPath,
} from '../prepayment'
import { POUPANCA_ANNUAL_PERCENT } from '../presets'
import type { CalculationInput } from '../types'

function input(
  overrides: Partial<CalculationInput> & {
    purchase: CalculationInput['purchase']
  },
): CalculationInput {
  return {
    investment: {
      annualRatePercent: 14.75,
      taxRegime: 'regressive',
    },
    ...overrides,
  }
}

describe('computePrepaidAmount — compound discount math', () => {
  it('1 installment yields zero discount (prepaid = installment)', () => {
    const prepaid = computePrepaidAmount(500, 1, 10)
    expect(prepaid).toBeCloseTo(500, 10)
  })

  it('1 installment ignores the annual rate (m-1 = 0)', () => {
    expect(computePrepaidAmount(1000, 1, 0)).toBeCloseTo(1000, 10)
    expect(computePrepaidAmount(1000, 1, 50)).toBeCloseTo(1000, 10)
  })

  it('12× with 10% a.a. discounts ~4.24% of the installment total', () => {
    // Nubank-style: Σ 100 / (1+d_m)^(m-1) for m=1..12, d_m=(1.10)^(1/12)-1
    const prepaid = computePrepaidAmount(100, 12, 10)
    expect(prepaid).toBeCloseTo(1149.1396920239781, 8)
    expect(1200 - prepaid).toBeCloseTo(50.860307976021886, 8)
  })

  it('0% annual discount leaves the total unchanged', () => {
    expect(computePrepaidAmount(250, 12, 0)).toBeCloseTo(3000, 10)
  })
})

describe('calculate — prepayment scenarios', () => {
  it('disabled prepayment keeps 2-way verdict (no prepaymentSummary)', () => {
    const result = calculate(
      input({
        purchase: {
          mode: 'cash-vs-total',
          cashPrice: 1200,
          totalInstallmentPrice: 1200,
          installments: 12,
        },
        prepayment: { enabled: false, annualDiscountPercent: 10 },
      }),
    )
    expect(result.prepaymentSummary).toBeUndefined()
    expect(result.verdict).toBe('installments')
    expect(['installments', 'cash', 'tie']).toContain(result.verdict)
  })

  it('omitted prepayment is backward-compatible (2-way only)', () => {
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
    expect(result.prepaymentSummary).toBeUndefined()
    expect(result.verdict).not.toBe('prepayment')
  })

  it('1 installment with prepayment → 0 discount and near-tie with cash at 0% yield', () => {
    const result = calculate(
      input({
        purchase: {
          mode: 'cash-vs-total',
          cashPrice: 500,
          totalInstallmentPrice: 500,
          installments: 1,
        },
        investment: { annualRatePercent: 0, taxRegime: 'exempt' },
        prepayment: { enabled: true, annualDiscountPercent: 10 },
        options: { firstInstallmentDays: 30 },
      }),
    )
    expect(result.prepaymentSummary).toBeDefined()
    expect(result.prepaymentSummary!.prepaidAmount).toBeCloseTo(500, 8)
    expect(result.prepaymentSummary!.prepaymentDiscountAmount).toBeCloseTo(
      0,
      8,
    )
    expect(Math.abs(result.prepaymentSummary!.advantageVsCash)).toBeLessThan(
      0.02,
    )
  })

  it('12× · 10% a.a. discount vs Poupança → prepayment wins', () => {
    const result = calculate(
      input({
        purchase: {
          mode: 'cash-vs-total',
          cashPrice: 1200,
          totalInstallmentPrice: 1200,
          installments: 12,
        },
        investment: {
          annualRatePercent: POUPANCA_ANNUAL_PERCENT,
          taxRegime: 'exempt',
        },
        prepayment: { enabled: true, annualDiscountPercent: 10 },
      }),
    )
    expect(result.verdict).toBe('prepayment')
    expect(result.prepaymentSummary).toBeDefined()
    expect(result.prepaymentSummary!.advantageVsCash).toBeGreaterThan(0)
    expect(result.prepaymentSummary!.advantageVsInstallments).toBeGreaterThan(
      0,
    )
    expect(result.prepaymentSummary!.effectiveCost).toBeLessThan(
      result.effectiveCostCash,
    )
    expect(result.prepaymentSummary!.effectiveCost).toBeLessThan(
      result.effectiveCostInstallments,
    )
  })

  it('12× · 8% a.a. discount vs CDB 100% CDI 14.75% → normal installments win', () => {
    const result = calculate(
      input({
        purchase: {
          mode: 'cash-vs-total',
          cashPrice: 1200,
          totalInstallmentPrice: 1200,
          installments: 12,
        },
        investment: {
          cdiPercent: 100,
          cdiAnnualPercent: 14.75,
          taxRegime: 'regressive',
        },
        prepayment: { enabled: true, annualDiscountPercent: 8 },
      }),
    )
    expect(result.verdict).toBe('installments')
    expect(result.prepaymentSummary).toBeDefined()
    expect(result.prepaymentSummary!.advantageVsInstallments).toBeLessThan(0)
    expect(result.effectiveCostInstallments).toBeLessThan(
      result.prepaymentSummary!.effectiveCost,
    )
    expect(result.effectiveCostInstallments).toBeLessThan(
      result.effectiveCostCash,
    )
  })

  it('large upfront discount → cash wins even with prepayment enabled', () => {
    const result = calculate(
      input({
        purchase: {
          mode: 'list-plus-discount',
          listPrice: 1000,
          cashDiscountPercent: 15,
          installments: 3,
        },
        investment: { annualRatePercent: 14.75, taxRegime: 'regressive' },
        prepayment: { enabled: true, annualDiscountPercent: 10 },
      }),
    )
    expect(result.verdict).toBe('cash')
    expect(result.prepaymentSummary).toBeDefined()
    expect(result.effectiveCostCash).toBeLessThan(
      result.prepaymentSummary!.effectiveCost,
    )
    expect(result.effectiveCostCash).toBeLessThan(
      result.effectiveCostInstallments,
    )
  })

  it('cashback + IOF (< 30d) interaction with prepayment', () => {
    const result = calculate(
      input({
        purchase: {
          mode: 'cash-vs-total',
          cashPrice: 1200,
          totalInstallmentPrice: 1200,
          installments: 12,
        },
        investment: {
          annualRatePercent: 14.75,
          taxRegime: 'regressive',
          applyIof: true,
        },
        cashback: { cashbackPercent: 1 },
        prepayment: { enabled: true, annualDiscountPercent: 10 },
        options: { firstInstallmentDays: 15 },
      }),
    )

    const summary = result.prepaymentSummary!
    expect(summary).toBeDefined()
    expect(summary.cashbackEarned).toBeCloseTo(
      summary.prepaidAmount * 0.01,
      8,
    )
    // First invoice at day 15 → IOF applies on the yield portion withdrawn
    expect(summary.iofPaid).toBeGreaterThan(0)
    expect(summary.irPaid).toBeGreaterThan(0)
    expect(summary.netYield).toBeCloseTo(
      summary.grossYield - summary.iofPaid - summary.irPaid,
      8,
    )
    // Cashback reduces the withdrawal vs a no-cashback run
    const noCb = calculate(
      input({
        purchase: {
          mode: 'cash-vs-total',
          cashPrice: 1200,
          totalInstallmentPrice: 1200,
          installments: 12,
        },
        investment: {
          annualRatePercent: 14.75,
          taxRegime: 'regressive',
          applyIof: true,
        },
        cashback: { cashbackPercent: 0 },
        prepayment: { enabled: true, annualDiscountPercent: 10 },
        options: { firstInstallmentDays: 15 },
      }),
    )
    expect(summary.finalNetBalance).toBeGreaterThan(
      noCb.prepaymentSummary!.finalNetBalance,
    )
  })

  it('prepaymentSummary fields are internally consistent', () => {
    const result = calculate(
      input({
        purchase: {
          mode: 'cash-vs-total',
          cashPrice: 2400,
          totalInstallmentPrice: 2400,
          installments: 12,
        },
        investment: { annualRatePercent: 6.17, taxRegime: 'exempt' },
        prepayment: { enabled: true, annualDiscountPercent: 10 },
      }),
    )
    const s = result.prepaymentSummary!
    expect(s.prepaidAmount + s.prepaymentDiscountAmount).toBeCloseTo(
      result.purchase.totalInstallmentPrice,
      8,
    )
    expect(s.prepaymentDiscountPercent).toBeCloseTo(
      (s.prepaymentDiscountAmount / result.purchase.totalInstallmentPrice) *
        100,
      8,
    )
    expect(s.advantageVsCash).toBeCloseTo(
      result.effectiveCostCash - s.effectiveCost,
      8,
    )
    expect(s.advantageVsInstallments).toBeCloseTo(
      result.effectiveCostInstallments - s.effectiveCost,
      8,
    )
    expect(s.effectiveCost).toBeCloseTo(
      result.purchase.cashPrice - s.finalNetBalance + s.outOfPocketDeficit,
      8,
    )
  })
})

describe('simulatePrepaymentPath — deficit when prepaid exceeds portfolio', () => {
  it('records outOfPocketDeficit when investment cannot cover prepaid invoice', () => {
    const purchase = normalizePurchase({
      mode: 'cash-plus-interest',
      cashPrice: 1000,
      monthlyInterestRate: 8,
      installments: 12,
    })
    // Tiny yield, high store interest → prepaid still large vs cashPrice yield
    const summary = simulatePrepaymentPath({
      purchase,
      annualRatePercent: 0,
      taxRegime: 'exempt',
      fixedIrPercent: 0,
      applyIof: false,
      cashbackPercent: 0,
      firstInstallmentDays: 30,
      horizonDays: 30 + 11 * 30,
      annualDiscountPercent: 5,
      effectiveCostCash: purchase.cashPrice,
      effectiveCostInstallments: purchase.cashPrice,
    })
    // Prepaid with only 5% discount on a high-interest Price schedule still
    // exceeds cashPrice, so paying it drains the portfolio with a deficit.
    expect(summary.prepaidAmount).toBeGreaterThan(purchase.cashPrice)
    expect(summary.outOfPocketDeficit).toBeGreaterThan(0)
    expect(summary.finalNetBalance).toBeCloseTo(0, 6)
  })
})
