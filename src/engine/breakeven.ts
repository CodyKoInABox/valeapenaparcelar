import { normalizePurchase } from './normalize'
import { annualPercentToMonthlyRate } from './rates'
import { resolveEffectiveCashbackPercent } from './rewards'
import {
  investmentTaxFields,
  simulateCashCashbackFinalNet,
  simulateInstallmentPath,
} from './simulate'
import type {
  CalculationInput,
  NormalizedPurchase,
  PurchaseInput,
} from './types'

const TIE_EPS = 0.01

function advantageFor(
  purchase: NormalizedPurchase,
  annualRatePercent: number,
  input: CalculationInput,
): number {
  const { effectiveCashbackPercent: cashbackPercent } =
    resolveEffectiveCashbackPercent({
      cashbackPercent: input.cashback?.cashbackPercent,
      cardReward: input.cashback?.cardReward,
    })
  const applyCashbackOnCash = input.cashback?.applyCashbackOnCash ?? false
  const firstInstallmentDays = input.options?.firstInstallmentDays ?? 30
  const { taxRegime, fixedIrPercent, applyIof } = investmentTaxFields(
    input.investment,
  )

  const sim = simulateInstallmentPath({
    purchase,
    annualRatePercent,
    taxRegime,
    fixedIrPercent,
    applyIof,
    cashbackPercent,
    firstInstallmentDays,
  })

  const { cashCashbackFinalNet } = simulateCashCashbackFinalNet({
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

  // Positive = installments win
  return (
    sim.finalRemainingBalanceNet -
    sim.totalOutOfPocketDeficit -
    cashCashbackFinalNet
  )
}

/**
 * Minimum cash discount % (of a fixed list/installment total) such that
 * paying cash beats installments. Holds installment terms fixed and varies
 * the cash price via discount off `totalInstallmentPrice`.
 */
export function findBreakEvenCashDiscountPercent(
  input: CalculationInput,
  purchase: NormalizedPurchase,
  annualRatePercent: number,
): number {
  const listPrice = purchase.totalInstallmentPrice
  if (listPrice <= 0) return 0

  const evalDiscount = (discountPercent: number): number => {
    const cashPrice = listPrice * (1 - discountPercent / 100)
    const trial: NormalizedPurchase = normalizePurchase({
      mode: 'cash-vs-total',
      cashPrice,
      totalInstallmentPrice: listPrice,
      installments: purchase.installments,
    })
    // advantage > 0 → installments still win → need more discount for cash
    return advantageFor(trial, annualRatePercent, input)
  }

  // If even at 0% discount cash already wins (advantage <= 0), break-even is 0
  // (or negative discount — we clamp to 0 as "no discount needed")
  const atZero = evalDiscount(0)
  if (atZero <= TIE_EPS) {
    // Cash already wins or ties with no discount — find how little discount
    // would still keep cash ahead. Report 0 when cash wins at 0% discount.
    if (atZero <= 0) return 0
  }

  // If even at ~100% discount (cashPrice≈0) installments still win, return 100
  const atFull = evalDiscount(99.999)
  if (atFull > TIE_EPS) return 100

  // Binary search for discount where advantage ≈ 0
  let lo = 0
  let hi = 100
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2
    const adv = evalDiscount(mid)
    if (adv > 0) {
      // Installments still ahead → need larger cash discount
      lo = mid
    } else {
      hi = mid
    }
  }
  return (lo + hi) / 2
}

/**
 * Minimum gross annual investment rate (%) for installments to beat cash.
 * Returns `null` when installments already win at 0% yield.
 */
export function findBreakEvenAnnualRatePercent(
  input: CalculationInput,
  purchase: NormalizedPurchase,
): number | null {
  const atZero = advantageFor(purchase, 0, input)
  if (atZero >= -TIE_EPS) {
    // Already win or tie at 0% yield
    return null
  }

  // Search upward for a rate that flips advantage to >= 0
  let lo = 0
  let hi = 5
  let advHi = advantageFor(purchase, hi, input)
  for (let expand = 0; expand < 20 && advHi < 0; expand++) {
    hi *= 2
    advHi = advantageFor(purchase, hi, input)
    if (hi > 1_000_000) {
      // Pathological — never breaks even (e.g. ruinous interest)
      return hi
    }
  }

  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2
    const adv = advantageFor(purchase, mid, input)
    if (adv < 0) {
      lo = mid
    } else {
      hi = mid
    }
  }
  return (lo + hi) / 2
}

/** Rebuild a PurchaseInput for break-even re-entry tests. */
export function purchaseInputFromNormalized(
  purchase: NormalizedPurchase,
  mode: PurchaseInput['mode'] = 'cash-vs-total',
): PurchaseInput {
  switch (mode) {
    case 'cash-vs-total':
      return {
        mode: 'cash-vs-total',
        cashPrice: purchase.cashPrice,
        totalInstallmentPrice: purchase.totalInstallmentPrice,
        installments: purchase.installments,
      }
    case 'list-plus-discount':
      return {
        mode: 'list-plus-discount',
        listPrice: purchase.totalInstallmentPrice,
        cashDiscountPercent: purchase.cashDiscountPercent,
        installments: purchase.installments,
      }
    case 'cash-plus-installment':
      return {
        mode: 'cash-plus-installment',
        cashPrice: purchase.cashPrice,
        installmentAmount: purchase.installmentAmount,
        installments: purchase.installments,
      }
    case 'cash-plus-interest':
      return {
        mode: 'cash-plus-interest',
        cashPrice: purchase.cashPrice,
        monthlyInterestRate: purchase.impliedMonthlyInterestPercent,
        installments: purchase.installments,
      }
  }
}

/** Exported for tests that want the monthly rate of a break-even annual %. */
export function breakEvenMonthlyRate(annualRatePercent: number): number {
  return annualPercentToMonthlyRate(annualRatePercent)
}
