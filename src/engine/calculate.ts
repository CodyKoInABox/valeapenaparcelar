import {
  findBreakEvenAnnualRatePercent,
  findBreakEvenCashDiscountPercent,
} from './breakeven'
import { normalizePurchase } from './normalize'
import {
  annualPercentToMonthlyRate,
  presentValue,
  resolveAnnualRatePercent,
} from './rates'
import {
  investmentTaxFields,
  simulateCashCashbackFinalNet,
  simulateInstallmentPath,
} from './simulate'
import type {
  CalculationInput,
  CalculationResult,
  Verdict,
} from './types'

const DEFAULT_TIE_TOLERANCE = 0.01
const DEFAULT_FIRST_INSTALLMENT_DAYS = 30

function verdictFromAdvantage(
  advantageAmount: number,
  tieTolerance: number,
): Verdict {
  if (Math.abs(advantageAmount) <= tieTolerance) return 'tie'
  return advantageAmount > 0 ? 'installments' : 'cash'
}

/**
 * Compare paying à vista vs parcelar no cartão, given investment yield,
 * Brazilian IR, and optional cashback.
 *
 * Pure function — no I/O, no UI. Safe to call from React, workers, or tests.
 */
export function calculate(input: CalculationInput): CalculationResult {
  const purchase = normalizePurchase(input.purchase)
  const annualRatePercent = resolveAnnualRatePercent(input.investment)
  const monthlyRate = annualPercentToMonthlyRate(annualRatePercent)
  const { taxRegime, fixedIrPercent, applyIof } = investmentTaxFields(
    input.investment,
  )

  const cashbackPercent = input.cashback?.cashbackPercent ?? 0
  const applyCashbackOnCash = input.cashback?.applyCashbackOnCash ?? false
  const firstInstallmentDays =
    input.options?.firstInstallmentDays ?? DEFAULT_FIRST_INSTALLMENT_DAYS
  const tieTolerance = input.options?.tieTolerance ?? DEFAULT_TIE_TOLERANCE

  if (cashbackPercent < 0 || cashbackPercent > 100) {
    throw new Error('cashbackPercent must be between 0 and 100')
  }
  if (firstInstallmentDays < 0) {
    throw new Error('firstInstallmentDays must be >= 0')
  }

  const sim = simulateInstallmentPath({
    purchase,
    annualRatePercent,
    taxRegime,
    fixedIrPercent,
    applyIof,
    cashbackPercent,
    firstInstallmentDays,
  })

  const { totalCashbackCash, cashCashbackFinalNet } =
    simulateCashCashbackFinalNet({
      cashPrice: purchase.cashPrice,
      cashbackPercent,
      applyCashbackOnCash,
      annualRatePercent,
      taxRegime,
      fixedIrPercent,
      applyIof,
      firstInstallmentDays,
      horizonDays: sim.horizonDays,
    })

  const effectiveCostCash = purchase.cashPrice - cashCashbackFinalNet
  const effectiveCostInstallments =
    purchase.cashPrice -
    sim.finalRemainingBalanceNet +
    sim.totalOutOfPocketDeficit

  const advantageAmount = effectiveCostCash - effectiveCostInstallments
  // Equivalent: finalRemainingBalanceNet - totalOutOfPocketDeficit - cashCashbackFinalNet

  const advantagePresentValue = presentValue(
    advantageAmount,
    annualRatePercent,
    sim.horizonDays,
  )

  const advantagePercentOfCash =
    purchase.cashPrice > 0
      ? (advantageAmount / purchase.cashPrice) * 100
      : 0

  const totalIofPaid = sim.totalIofPaid + sim.finalRedemptionIof
  const totalIrPaid = sim.totalIrPaid + sim.finalRedemptionIr
  const totalNetYield = sim.totalGrossYield - totalIofPaid - totalIrPaid

  const breakEvenCashDiscountPercent = findBreakEvenCashDiscountPercent(
    input,
    purchase,
    annualRatePercent,
  )
  const breakEvenAnnualRatePercent = findBreakEvenAnnualRatePercent(
    input,
    purchase,
  )

  return {
    verdict: verdictFromAdvantage(advantageAmount, tieTolerance),
    advantageAmount,
    advantagePresentValue,
    advantagePercentOfCash,
    purchase,
    totalCashbackInstallments: sim.totalCashbackInstallments,
    totalCashbackCash,
    cashCashbackFinalNet,
    totalGrossYield: sim.totalGrossYield,
    totalIofPaid,
    totalIrPaid,
    totalNetYield,
    totalOutOfPocketDeficit: sim.totalOutOfPocketDeficit,
    finalRemainingBalanceGross: sim.finalRemainingBalanceGross,
    finalRemainingBalanceNet: sim.finalRemainingBalanceNet,
    finalRedemptionIof: sim.finalRedemptionIof,
    finalRedemptionIr: sim.finalRedemptionIr,
    effectiveCostCash,
    effectiveCostInstallments,
    breakEvenCashDiscountPercent,
    breakEvenAnnualRatePercent,
    monthlySchedule: sim.monthlySchedule,
    resolvedAnnualRatePercent: annualRatePercent,
    monthlyRate,
    firstInstallmentDays,
    horizonDays: sim.horizonDays,
  }
}
