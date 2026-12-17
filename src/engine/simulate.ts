import { periodYieldFromAnnual } from './rates'
import { resolveIrRate } from './tax'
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
  cashbackPercent: number
  firstInstallmentDays: number
}

export interface SimulationResult {
  monthlySchedule: MonthBreakdown[]
  totalCashbackInstallments: number
  totalGrossYield: number
  totalIrPaid: number
  totalOutOfPocketDeficit: number
  finalRemainingBalanceGross: number
  finalRemainingBalanceNet: number
  finalRedemptionIr: number
  horizonDays: number
}

/**
 * Simulate investing `cashPrice` on day 0 and paying installments from the
 * portfolio, with cashback offset per installment and proportional IR on
 * the earnings share of each withdrawal.
 */
export function simulateInstallmentPath(
  params: SimulationParams,
): SimulationResult {
  const {
    purchase,
    annualRatePercent,
    taxRegime,
    fixedIrPercent,
    cashbackPercent,
    firstInstallmentDays,
  } = params

  const { cashPrice, installmentAmount, installments } = purchase
  const horizonDays = firstInstallmentDays + (installments - 1) * 30

  let principal = cashPrice
  let earnings = 0
  let totalCashbackInstallments = 0
  let totalGrossYield = 0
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
    irPaid: 0,
    netWithdrawal: 0,
    outOfPocketDeficit: 0,
    cashbackSurplus: 0,
    closingBalanceGross: cashPrice,
    principal,
    earnings,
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

    const irRate = resolveIrRate(taxRegime, elapsedDays, fixedIrPercent)

    let netCashNeeded = 0
    let grossWithdrawal = 0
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
        // Net received from gross withdrawal W: W * (1 - earningsFraction * irRate)
        const netFactor = 1 - earningsFraction * irRate

        if (netFactor <= 1e-15) {
          // Pathological: entire balance is earnings taxed at ~100% — take all
          grossWithdrawal = balance
          irPaid = earnings * irRate
          netWithdrawal = grossWithdrawal - irPaid
          outOfPocketDeficit = Math.max(0, netCashNeeded - netWithdrawal)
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
            irPaid = earnPortion * irRate
            netWithdrawal = grossWithdrawal - irPaid
            principal = Math.max(0, principal - prinPortion)
            earnings = Math.max(0, earnings - earnPortion)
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
            irPaid = earnings * irRate
            netWithdrawal = grossWithdrawal - irPaid
            outOfPocketDeficit = Math.max(0, netCashNeeded - netWithdrawal)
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
      irPaid,
      netWithdrawal,
      outOfPocketDeficit,
      cashbackSurplus,
      closingBalanceGross,
      principal,
      earnings,
      irRate,
    })

    previousElapsed = elapsedDays
  }

  const finalRemainingBalanceGross = principal + earnings
  const finalIrRate = resolveIrRate(
    taxRegime,
    horizonDays,
    fixedIrPercent,
  )
  const finalRedemptionIr = earnings * finalIrRate
  const finalRemainingBalanceNet =
    finalRemainingBalanceGross - finalRedemptionIr

  return {
    monthlySchedule: schedule,
    totalCashbackInstallments,
    totalGrossYield,
    totalIrPaid,
    totalOutOfPocketDeficit,
    finalRemainingBalanceGross,
    finalRemainingBalanceNet,
    finalRedemptionIr,
    horizonDays,
  }
}

/**
 * Future value (net of IR) of cash-purchase cashback credited at
 * `firstInstallmentDays` and left invested until `horizonDays`.
 */
export function simulateCashCashbackFinalNet(args: {
  cashPrice: number
  cashbackPercent: number
  applyCashbackOnCash: boolean
  annualRatePercent: number
  taxRegime: TaxRegime
  fixedIrPercent: number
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
  const irRate = resolveIrRate(taxRegime, horizonDays, fixedIrPercent)
  const cashCashbackFinalNet = grossFinal - earnings * irRate

  return { totalCashbackCash, cashCashbackFinalNet }
}

export function investmentTaxFields(investment: InvestmentInput): {
  taxRegime: TaxRegime
  fixedIrPercent: number
} {
  return {
    taxRegime: investment.taxRegime,
    fixedIrPercent: investment.fixedIrPercent ?? 15,
  }
}
