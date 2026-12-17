import { describe, expect, it } from 'vitest'
import { calculate } from '../calculate'
import { regressiveIrRate, resolveIrRate } from '../tax'

describe('Brazilian IR regressive brackets', () => {
  it('maps elapsed days to the correct rates', () => {
    expect(regressiveIrRate(1)).toBe(0.225)
    expect(regressiveIrRate(180)).toBe(0.225)
    expect(regressiveIrRate(181)).toBe(0.2)
    expect(regressiveIrRate(360)).toBe(0.2)
    expect(regressiveIrRate(361)).toBe(0.175)
    expect(regressiveIrRate(720)).toBe(0.175)
    expect(regressiveIrRate(721)).toBe(0.15)
    expect(regressiveIrRate(2000)).toBe(0.15)
  })

  it('exempt regime is always 0', () => {
    expect(resolveIrRate('exempt', 30)).toBe(0)
    expect(resolveIrRate('exempt', 900)).toBe(0)
  })

  it('fixed regime uses the provided percent', () => {
    expect(resolveIrRate('fixed', 100, 15)).toBeCloseTo(0.15, 10)
    expect(resolveIrRate('fixed', 100, 0)).toBe(0)
  })
})

describe('IR in calculation paths', () => {
  it('regressive IR reduces net remaining vs exempt', () => {
    const purchase = {
      mode: 'cash-vs-total' as const,
      cashPrice: 5000,
      totalInstallmentPrice: 5000,
      installments: 12,
    }
    const taxed = calculate({
      purchase,
      investment: { annualRatePercent: 14.75, taxRegime: 'regressive' },
    })
    const exempt = calculate({
      purchase,
      investment: { annualRatePercent: 14.75, taxRegime: 'exempt' },
    })

    expect(taxed.totalIrPaid).toBeGreaterThan(0)
    expect(exempt.totalIrPaid).toBeCloseTo(0, 8)
    expect(taxed.finalRemainingBalanceNet).toBeLessThan(
      exempt.finalRemainingBalanceNet,
    )
    // Schedule IR rates should follow brackets as days elapse
    const month6 = taxed.monthlySchedule[6]
    expect(month6?.elapsedDays).toBe(30 + 5 * 30) // 180
    expect(month6?.irRate).toBe(0.225)
    const month7 = taxed.monthlySchedule[7]
    expect(month7?.elapsedDays).toBe(210)
    expect(month7?.irRate).toBe(0.2)
  })

  it('LCI/LCA exempt path pays no IR', () => {
    const result = calculate({
      purchase: {
        mode: 'cash-vs-total',
        cashPrice: 3000,
        totalInstallmentPrice: 3000,
        installments: 24,
      },
      investment: {
        cdiPercent: 90,
        cdiAnnualPercent: 14.75,
        taxRegime: 'exempt',
      },
    })
    expect(result.totalIrPaid).toBeCloseTo(0, 8)
    expect(result.finalRedemptionIr).toBeCloseTo(0, 8)
    expect(result.verdict).toBe('installments')
  })

  it('Poupança exempt with low yield still models correctly', () => {
    const result = calculate({
      purchase: {
        mode: 'cash-vs-total',
        cashPrice: 1200,
        totalInstallmentPrice: 1200,
        installments: 12,
      },
      investment: { annualRatePercent: 6.17, taxRegime: 'exempt' },
    })
    expect(result.totalIrPaid).toBeCloseTo(0, 8)
    expect(result.advantageAmount).toBeGreaterThan(0)
  })

  it('long horizon (>720d) uses 15% IR bracket', () => {
    const result = calculate({
      purchase: {
        mode: 'cash-vs-total',
        cashPrice: 10_000,
        totalInstallmentPrice: 10_000,
        installments: 36, // horizon = 30 + 35*30 = 1080 days
      },
      investment: { annualRatePercent: 12, taxRegime: 'regressive' },
    })
    expect(result.horizonDays).toBeGreaterThan(720)
    const last = result.monthlySchedule[36]
    expect(last?.irRate).toBe(0.15)
  })

  it('IR applies only to earnings portion of withdrawals', () => {
    const result = calculate({
      purchase: {
        mode: 'cash-vs-total',
        cashPrice: 1000,
        totalInstallmentPrice: 1000,
        installments: 2,
      },
      investment: { annualRatePercent: 20, taxRegime: 'fixed', fixedIrPercent: 20 },
      options: { firstInstallmentDays: 30 },
    })
    const m1 = result.monthlySchedule[1]
    expect(m1).toBeDefined()
    // Gross withdrawal should exceed net by exactly irPaid
    expect(m1!.grossWithdrawal - m1!.netWithdrawal).toBeCloseTo(m1!.irPaid, 8)
    // Some earnings should remain or have been partially withdrawn
    expect(m1!.irPaid).toBeGreaterThan(0)
  })
})
