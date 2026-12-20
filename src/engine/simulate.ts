import { periodYieldFromAnnual } from './rates'
import {
  resolveIofRate,
  resolveIrRate,
  taxesOnYieldPortion,
  effectiveYieldTaxRate,
} from './tax'
import type {
  InvestmentInput,
  MonthBreakdown,
  NormalizedPurchase,
  TaxRegime,
} from './types'

export interface SimulationParams {
  purchase: NormalizedPurchase
  annualRatePercent: number
  taxRegime: TaxRegime
  fixedIrPercent: number
  /** When false (or regime is exempt), IOF is skipped. Default true via caller. */
  applyIof: boolean
  cashbackPercent: number
  firstInstallmentDays: number
}

export interface SimulationResult {
  monthlySchedule: MonthBreakdown[]
  totalCashbackInstallments: number
  totalGrossYield: number
  totalIofPaid: number
  totalIrPaid: number
  totalOutOfPocketDeficit: number
  finalRemainingBalanceGross: number
  finalRemainingBalanceNet: number
  finalRedemptionIof: number
  finalRedemptionIr: number
  horizonDays: number
}

/**
 * Simulate investing `cashPrice` on day 0 and paying installments from the
 * portfolio, with cashback offset per installment and proportional IOF then IR
 * on the earnings share of each withdrawal (Brazilian tax order).
 */
export function simulateInstallmentPath(
  params: SimulationParams,
): SimulationResult {
  const {
    purchase,
    annualRatePercent,
    taxRegime,
    fixedIrPercent,
    applyIof,
    cashbackPercent,
    firstInstallmentDays,
  } = params

  const { cashPrice, installmentAmount, installments } = purchase
  const horizonDays = firstInstallmentDays + (installments - 1) * 30

  let principal = cashPrice
  let earnings = 0
  let totalCashbackInstallments = 0
  let totalGrossYield = 0
  let totalIofPaid = 0
  let totalIrPaid = 0
  let totalOutOfPocketDeficit = 0

  const schedule: MonthBreakdown[] = []

  // Month 0 — initial state
  schedule.push({
    month: 0,
    elapsedDays: 0,
    periodDays: 0,
    periodYieldRate: 0,
    openingBalanceGross: cashPrice,
    grossYield: 0,
    balanceAfterYield: cashPrice,
    cashback: 0,
    installmentDue: 0,
    netCashNeeded: 0,
    grossWithdrawal: 0,
    iofPaid: 0,
    irPaid: 0,
    netWithdrawal: 0,
    outOfPocketDeficit: 0,
    cashbackSurplus: 0,
    closingBalanceGross: cashPrice,
    principal,
    earnings,
    iofRate: resolveIofRate(taxRegime, 0, applyIof),
    irRate: resolveIrRate(taxRegime, 0, fixedIrPercent),
  })

  let previousElapsed = 0

  for (let m = 1; m <= installments; m++) {
    const elapsedDays = firstInstallmentDays + (m - 1) * 30
    const periodDays = elapsedDays - previousElapsed
    const openingBalanceGross = principal + earnings

    const periodYieldRate = periodYieldFromAnnual(
      annualRatePercent,
      periodDays,
    )
    const grossYield = openingBalanceGross * periodYieldRate
    earnings += grossYield
    totalGrossYield += grossYield
    const balanceAfterYield = principal + earnings

    const cashback = installmentAmount * (cashbackPercent / 100)
    totalCashbackInstallments += cashback

    const iofRate = resolveIofRate(taxRegime, elapsedDays, applyIof)
    const irRate = resolveIrRate(taxRegime, elapsedDays, fixedIrPercent)
    const yieldTaxRate = effectiveYieldTaxRate(iofRate, irRate)

    let netCashNeeded = 0
    let grossWithdrawal = 0
    let iofPaid = 0
    let irPaid = 0
    let netWithdrawal = 0
    let outOfPocketDeficit = 0
    let cashbackSurplus = 0

    if (cashback >= installmentAmount) {
      // Cashback covers the installment; surplus stays in the portfolio as principal
      cashbackSurplus = cashback - installmentAmount
      principal += cashbackSurplus
    } else {
      netCashNeeded = installmentAmount - cashback
      const balance = principal + earnings

      if (balance <= 1e-12) {
        outOfPocketDeficit = netCashNeeded
        totalOutOfPocketDeficit += outOfPocketDeficit
      } else {
        // Earnings fraction of the current balance
        const earningsFraction = balance > 0 ? earnings / balance : 0
        // Net received from gross withdrawal W after IOF then IR on yield share:
        // W * (1 - earningsFraction * (1 - (1-iof)*(1-ir)))
        const netFactor = 1 - earningsFraction * yieldTaxRate

        if (netFactor <= 1e-15) {
          // Pathological: entire balance is earnings taxed at ~100% — take all
          grossWithdrawal = balance
          ;({ iofPaid, irPaid } = taxesOnYieldPortion(earnings, iofRate, irRate))
          netWithdrawal = grossWithdrawal - iofPaid - irPaid
          outOfPocketDeficit = Math.max(0, netCashNeeded - netWithdrawal)
          totalIofPaid += iofPaid
          totalIrPaid += irPaid
          totalOutOfPocketDeficit += outOfPocketDeficit
          principal = 0
          earnings = 0
        } else {
          const idealGross = netCashNeeded / netFactor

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
            totalIofPaid += iofPaid
            totalIrPaid += irPaid
            // Tiny residual from rounding — treat as covered
            const short = netCashNeeded - netWithdrawal
            if (short > 1e-6) {
              outOfPocketDeficit = short
              totalOutOfPocketDeficit += outOfPocketDeficit
            }
          } else {
            // Drain the portfolio
            grossWithdrawal = balance
            ;({ iofPaid, irPaid } = taxesOnYieldPortion(
              earnings,
              iofRate,
              irRate,
            ))
            netWithdrawal = grossWithdrawal - iofPaid - irPaid
            outOfPocketDeficit = Math.max(0, netCashNeeded - netWithdrawal)
            totalIofPaid += iofPaid
            totalIrPaid += irPaid
            totalOutOfPocketDeficit += outOfPocketDeficit
            principal = 0
            earnings = 0
          }
        }
      }
    }

    const closingBalanceGross = principal + earnings

    schedule.push({
      month: m,
      elapsedDays,
      periodDays,
      periodYieldRate,
      openingBalanceGross,
      grossYield,
      balanceAfterYield,
      cashback,
      installmentDue: installmentAmount,
      netCashNeeded,
      grossWithdrawal,
      iofPaid,
      irPaid,
      netWithdrawal,
      outOfPocketDeficit,
      cashbackSurplus,
      closingBalanceGross,
      principal,
      earnings,
      iofRate,
      irRate,
    })

    previousElapsed = elapsedDays
  }

  const finalRemainingBalanceGross = principal + earnings
  const finalIofRate = resolveIofRate(taxRegime, horizonDays, applyIof)
  const finalIrRate = resolveIrRate(taxRegime, horizonDays, fixedIrPercent)
  const { iofPaid: finalRedemptionIof, irPaid: finalRedemptionIr } =
    taxesOnYieldPortion(earnings, finalIofRate, finalIrRate)
  const finalRemainingBalanceNet =
    finalRemainingBalanceGross - finalRedemptionIof - finalRedemptionIr

  return {
    monthlySchedule: schedule,
    totalCashbackInstallments,
    totalGrossYield,
    totalIofPaid,
    totalIrPaid,
    totalOutOfPocketDeficit,
    finalRemainingBalanceGross,
    finalRemainingBalanceNet,
    finalRedemptionIof,
    finalRedemptionIr,
    horizonDays,
  }
}

/**
 * Future value (net of IOF/IR) of cash-purchase cashback credited at
 * `firstInstallmentDays` and left invested until `horizonDays`.
 * IOF applies when the tax elapsed days at redemption are under 30.
 */
export function simulateCashCashbackFinalNet(args: {
  cashPrice: number
  cashbackPercent: number
  applyCashbackOnCash: boolean
  annualRatePercent: number
  taxRegime: TaxRegime
  fixedIrPercent: number
  applyIof: boolean
  firstInstallmentDays: number
  horizonDays: number
}): { totalCashbackCash: number; cashCashbackFinalNet: number } {
  const {
    cashPrice,
    cashbackPercent,
    applyCashbackOnCash,
    annualRatePercent,
    taxRegime,
    fixedIrPercent,
    applyIof,
    firstInstallmentDays,
    horizonDays,
  } = args

  if (!applyCashbackOnCash || cashbackPercent <= 0 || cashPrice <= 0) {
    return { totalCashbackCash: 0, cashCashbackFinalNet: 0 }
  }

  const totalCashbackCash = cashPrice * (cashbackPercent / 100)
  // Credited at firstInstallmentDays, then compounds until horizon
  const growthDays = Math.max(0, horizonDays - firstInstallmentDays)
  const growth = periodYieldFromAnnual(annualRatePercent, growthDays)
  const grossFinal = totalCashbackCash * (1 + growth)
  const earnings = grossFinal - totalCashbackCash
  const iofRate = resolveIofRate(taxRegime, horizonDays, applyIof)
  const irRate = resolveIrRate(taxRegime, horizonDays, fixedIrPercent)
  const { iofPaid, irPaid } = taxesOnYieldPortion(earnings, iofRate, irRate)
  const cashCashbackFinalNet = grossFinal - iofPaid - irPaid

  return { totalCashbackCash, cashCashbackFinalNet }
}

export function investmentTaxFields(investment: InvestmentInput): {
  taxRegime: TaxRegime
  fixedIrPercent: number
  applyIof: boolean
} {
  return {
    taxRegime: investment.taxRegime,
    fixedIrPercent: investment.fixedIrPercent ?? 15,
    applyIof: investment.applyIof !== false,
  }
}
