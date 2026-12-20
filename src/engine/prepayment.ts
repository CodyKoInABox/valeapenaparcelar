import { annualPercentToMonthlyRate, periodYieldFromAnnual } from './rates'
import {
  effectiveYieldTaxRate,
  resolveIofRate,
  resolveIrRate,
  taxesOnYieldPortion,
} from './tax'
import type {
  NormalizedPurchase,
  PrepaymentSummary,
  TaxRegime,
} from './types'

export const DEFAULT_PREPAYMENT_ANNUAL_DISCOUNT_PERCENT = 10

/**
 * Exact compound card installment prepayment (Nubank / Inter / Itaú style).
 *
 * Monthly discount rate `d_m = (1 + annual/100)^(1/12) - 1`.
 * Installment `m` is brought forward by `m - 1` months:
 * `prepaid = Σ installmentAmount / (1 + d_m)^(m - 1)`.
 */
export function computePrepaidAmount(
  installmentAmount: number,
  installments: number,
  annualDiscountPercent: number,
): number {
  if (installments <= 0 || installmentAmount <= 0) return 0
  const monthlyDiscount = annualPercentToMonthlyRate(annualDiscountPercent)
  let prepaid = 0
  for (let m = 1; m <= installments; m++) {
    prepaid += installmentAmount / (1 + monthlyDiscount) ** (m - 1)
  }
  return prepaid
}

export interface PrepaymentSimulationParams {
  purchase: NormalizedPurchase
  annualRatePercent: number
  taxRegime: TaxRegime
  fixedIrPercent: number
  applyIof: boolean
  cashbackPercent: number
  firstInstallmentDays: number
  /** Same horizon as the normal installment path. */
  horizonDays: number
  annualDiscountPercent: number
  /** Effective cost of the cash strategy at the shared horizon. */
  effectiveCostCash: number
  /** Effective cost of the normal installment strategy at the shared horizon. */
  effectiveCostInstallments: number
}

/**
 * Apples-to-apples prepayment path at Month N:
 * invest cashPrice on day 0 → at firstInstallmentDays pay the discounted
 * prepaid invoice (cashback offset, IOF then IR on withdrawal) → let any
 * remainder compound through horizonDays → redeem net of IOF/IR.
 */
export function simulatePrepaymentPath(
  params: PrepaymentSimulationParams,
): PrepaymentSummary {
  const {
    purchase,
    annualRatePercent,
    taxRegime,
    fixedIrPercent,
    applyIof,
    cashbackPercent,
    firstInstallmentDays,
    horizonDays,
    annualDiscountPercent,
    effectiveCostCash,
    effectiveCostInstallments,
  } = params

  const { cashPrice, installmentAmount, installments, totalInstallmentPrice } =
    purchase

  const prepaidAmount = computePrepaidAmount(
    installmentAmount,
    installments,
    annualDiscountPercent,
  )
  const prepaymentDiscountAmount = totalInstallmentPrice - prepaidAmount
  const prepaymentDiscountPercent =
    totalInstallmentPrice > 0
      ? (prepaymentDiscountAmount / totalInstallmentPrice) * 100
      : 0

  let principal = cashPrice
  let earnings = 0
  let totalGrossYield = 0
  let totalIofPaid = 0
  let totalIrPaid = 0
  let outOfPocketDeficit = 0

  // ——— Period 1: day 0 → firstInstallmentDays (Month 1 invoice) ———
  const period1Days = firstInstallmentDays
  const period1YieldRate = periodYieldFromAnnual(
    annualRatePercent,
    period1Days,
  )
  const period1GrossYield = (principal + earnings) * period1YieldRate
  earnings += period1GrossYield
  totalGrossYield += period1GrossYield

  const cashbackEarned = prepaidAmount * (cashbackPercent / 100)
  const iofRate = resolveIofRate(taxRegime, firstInstallmentDays, applyIof)
  const irRate = resolveIrRate(taxRegime, firstInstallmentDays, fixedIrPercent)
  const yieldTaxRate = effectiveYieldTaxRate(iofRate, irRate)

  if (cashbackEarned >= prepaidAmount) {
    // Cashback covers the prepaid invoice; surplus stays as principal
    principal += cashbackEarned - prepaidAmount
  } else {
    const netNeeded = prepaidAmount - cashbackEarned
    const balance = principal + earnings

    if (balance <= 1e-12) {
      outOfPocketDeficit = netNeeded
    } else {
      const earningsFraction = balance > 0 ? earnings / balance : 0
      const netFactor = 1 - earningsFraction * yieldTaxRate

      let grossWithdrawal = 0
      let iofPaid = 0
      let irPaid = 0
      let netWithdrawal = 0

      if (netFactor <= 1e-15) {
        grossWithdrawal = balance
        ;({ iofPaid, irPaid } = taxesOnYieldPortion(earnings, iofRate, irRate))
        netWithdrawal = grossWithdrawal - iofPaid - irPaid
        outOfPocketDeficit = Math.max(0, netNeeded - netWithdrawal)
        principal = 0
        earnings = 0
      } else {
        const idealGross = netNeeded / netFactor
        if (idealGross <= balance + 1e-9) {
          grossWithdrawal = Math.min(idealGross, balance)
          const earnPortion = grossWithdrawal * earningsFraction
          const prinPortion = grossWithdrawal - earnPortion
          ;({ iofPaid, irPaid } = taxesOnYieldPortion(
            earnPortion,
            iofRate,
            irRate,
          ))
          netWithdrawal = grossWithdrawal - iofPaid - irPaid
          principal = Math.max(0, principal - prinPortion)
          earnings = Math.max(0, earnings - earnPortion)
          const short = netNeeded - netWithdrawal
          if (short > 1e-6) {
            outOfPocketDeficit = short
          }
        } else {
          grossWithdrawal = balance
          ;({ iofPaid, irPaid } = taxesOnYieldPortion(
            earnings,
            iofRate,
            irRate,
          ))
          netWithdrawal = grossWithdrawal - iofPaid - irPaid
          outOfPocketDeficit = Math.max(0, netNeeded - netWithdrawal)
          principal = 0
          earnings = 0
        }
      }

      totalIofPaid += iofPaid
      totalIrPaid += irPaid
    }
  }

  // ——— Period 2: firstInstallmentDays → horizonDays (Month N) ———
  const remainingDays = Math.max(0, horizonDays - firstInstallmentDays)
  if (remainingDays > 0 && principal + earnings > 1e-12) {
    const period2YieldRate = periodYieldFromAnnual(
      annualRatePercent,
      remainingDays,
    )
    const period2GrossYield = (principal + earnings) * period2YieldRate
    earnings += period2GrossYield
    totalGrossYield += period2GrossYield
  }

  const finalGross = principal + earnings
  const finalIofRate = resolveIofRate(taxRegime, horizonDays, applyIof)
  const finalIrRate = resolveIrRate(taxRegime, horizonDays, fixedIrPercent)
  const { iofPaid: finalIof, irPaid: finalIr } = taxesOnYieldPortion(
    earnings,
    finalIofRate,
    finalIrRate,
  )
  totalIofPaid += finalIof
  totalIrPaid += finalIr

  const finalNetBalance = finalGross - finalIof - finalIr
  const netYield = totalGrossYield - totalIofPaid - totalIrPaid
  const effectiveCost =
    cashPrice - finalNetBalance + outOfPocketDeficit

  return {
    prepaidAmount,
    prepaymentDiscountAmount,
    prepaymentDiscountPercent,
    cashbackEarned,
    grossYield: totalGrossYield,
    iofPaid: totalIofPaid,
    irPaid: totalIrPaid,
    netYield,
    outOfPocketDeficit,
    finalNetBalance,
    effectiveCost,
    advantageVsCash: effectiveCostCash - effectiveCost,
    advantageVsInstallments: effectiveCostInstallments - effectiveCost,
  }
}
