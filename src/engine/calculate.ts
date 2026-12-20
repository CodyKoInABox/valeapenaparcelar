import {
  findBreakEvenAnnualRatePercent,
  findBreakEvenCashDiscountPercent,
} from './breakeven'
import { normalizePurchase } from './normalize'
import {
  DEFAULT_PREPAYMENT_ANNUAL_DISCOUNT_PERCENT,
  simulatePrepaymentPath,
} from './prepayment'
import {
  annualPercentToMonthlyRate,
  presentValue,
  resolveAnnualRatePercent,
} from './rates'
import {
  buildRewardSummary,
  resolveEffectiveCashbackPercent,
} from './rewards'
import {
  investmentTaxFields,
  simulateCashCashbackFinalNet,
  simulateInstallmentPath,
} from './simulate'
import type {
  CalculationInput,
  CalculationResult,
  PrepaymentSummary,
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
 * Pick the lowest effective-cost strategy among cash / installments /
 * prepayment. Strategies within `tieTolerance` of the best cost are ties.
 */
function verdictFromThreeWay(
  effectiveCostCash: number,
  effectiveCostInstallments: number,
  effectiveCostPrepayment: number,
  tieTolerance: number,
): Verdict {
  const entries: Array<{ verdict: Exclude<Verdict, 'tie'>; cost: number }> = [
    { verdict: 'cash', cost: effectiveCostCash },
    { verdict: 'installments', cost: effectiveCostInstallments },
    { verdict: 'prepayment', cost: effectiveCostPrepayment },
  ]
  const bestCost = Math.min(...entries.map((e) => e.cost))
  const winners = entries.filter((e) => e.cost - bestCost <= tieTolerance)
  if (winners.length >= 2) return 'tie'
  return winners[0]?.verdict ?? 'tie'
}

/**
 * Compare paying à vista vs parcelar no cartão, given investment yield,
 * Brazilian IR/IOF, optional cashback, and optional installment prepayment.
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

  const applyCashbackOnCash = input.cashback?.applyCashbackOnCash ?? false
  const resolvedReward = resolveEffectiveCashbackPercent({
    cashbackPercent: input.cashback?.cashbackPercent,
    cardReward: input.cashback?.cardReward,
  })
  const cashbackPercent = resolvedReward.effectiveCashbackPercent
  const firstInstallmentDays =
    input.options?.firstInstallmentDays ?? DEFAULT_FIRST_INSTALLMENT_DAYS
  const tieTolerance = input.options?.tieTolerance ?? DEFAULT_TIE_TOLERANCE

  const prepaymentEnabled = input.prepayment?.enabled === true
  const prepaymentAnnualDiscount =
    input.prepayment?.annualDiscountPercent ??
    DEFAULT_PREPAYMENT_ANNUAL_DISCOUNT_PERCENT

  if (cashbackPercent < 0 || cashbackPercent > 100) {
    throw new Error(
      resolvedReward.mode === 'points'
        ? 'effectiveCashbackPercent from points/miles must be between 0 and 100'
        : 'cashbackPercent must be between 0 and 100',
    )
  }
  if (firstInstallmentDays < 0) {
    throw new Error('firstInstallmentDays must be >= 0')
  }
  if (
    prepaymentEnabled &&
    (!Number.isFinite(prepaymentAnnualDiscount) ||
      prepaymentAnnualDiscount < 0 ||
      prepaymentAnnualDiscount > 100)
  ) {
    throw new Error('prepayment.annualDiscountPercent must be between 0 and 100')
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

  let prepaymentSummary: PrepaymentSummary | undefined
  let verdict: Verdict

  if (prepaymentEnabled) {
    prepaymentSummary = simulatePrepaymentPath({
      purchase,
      annualRatePercent,
      taxRegime,
      fixedIrPercent,
      applyIof,
      cashbackPercent,
      firstInstallmentDays,
      horizonDays: sim.horizonDays,
      annualDiscountPercent: prepaymentAnnualDiscount,
      effectiveCostCash,
      effectiveCostInstallments,
    })
    verdict = verdictFromThreeWay(
      effectiveCostCash,
      effectiveCostInstallments,
      prepaymentSummary.effectiveCost,
      tieTolerance,
    )
  } else {
    verdict = verdictFromAdvantage(advantageAmount, tieTolerance)
  }

  const rewardSummary = buildRewardSummary({
    mode: resolvedReward.mode,
    effectiveCashbackPercent: cashbackPercent,
    pointsPerBrl: resolvedReward.pointsPerBrl,
    totalInstallmentPrice: purchase.totalInstallmentPrice,
    cashPrice: purchase.cashPrice,
    applyCashbackOnCash,
    prepaidAmount: prepaymentSummary?.prepaidAmount,
  })

  return {
    verdict,
    advantageAmount,
    advantagePresentValue,
    advantagePercentOfCash,
    purchase,
    totalCashbackInstallments: sim.totalCashbackInstallments,
    totalCashbackCash,
    cashCashbackFinalNet,
    rewardSummary,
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
    ...(prepaymentSummary ? { prepaymentSummary } : {}),
    breakEvenCashDiscountPercent,
    breakEvenAnnualRatePercent,
    monthlySchedule: sim.monthlySchedule,
    resolvedAnnualRatePercent: annualRatePercent,
    monthlyRate,
    firstInstallmentDays,
    horizonDays: sim.horizonDays,
  }
}
