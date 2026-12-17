import {
  impliedMonthlyInterestPercent,
  monthlyRateToAnnualPercent,
  priceInstallmentAmount,
} from './rates'
import type { NormalizedPurchase, PurchaseInput } from './types'

function assertPositive(name: string, value: number): void {
  if (!Number.isFinite(value) || value < 0) {
    throw new Error(`${name} must be a finite non-negative number`)
  }
}

function assertInstallments(n: number): void {
  if (!Number.isInteger(n) || n < 1) {
    throw new Error('installments must be an integer >= 1')
  }
}

/**
 * Normalize any of the four purchase input modes into a shared shape,
 * including implied monthly/annual interest via Tabela Price.
 */
export function normalizePurchase(input: PurchaseInput): NormalizedPurchase {
  assertInstallments(input.installments)
  const n = input.installments

  let cashPrice: number
  let totalInstallmentPrice: number
  let installmentAmount: number

  switch (input.mode) {
    case 'cash-vs-total': {
      assertPositive('cashPrice', input.cashPrice)
      assertPositive('totalInstallmentPrice', input.totalInstallmentPrice)
      cashPrice = input.cashPrice
      totalInstallmentPrice = input.totalInstallmentPrice
      installmentAmount = totalInstallmentPrice / n
      break
    }
    case 'list-plus-discount': {
      assertPositive('listPrice', input.listPrice)
      assertPositive('cashDiscountPercent', input.cashDiscountPercent)
      if (input.cashDiscountPercent > 100) {
        throw new Error('cashDiscountPercent cannot exceed 100')
      }
      totalInstallmentPrice = input.listPrice
      installmentAmount = totalInstallmentPrice / n
      cashPrice = input.listPrice * (1 - input.cashDiscountPercent / 100)
      break
    }
    case 'cash-plus-installment': {
      assertPositive('cashPrice', input.cashPrice)
      assertPositive('installmentAmount', input.installmentAmount)
      cashPrice = input.cashPrice
      installmentAmount = input.installmentAmount
      totalInstallmentPrice = installmentAmount * n
      break
    }
    case 'cash-plus-interest': {
      assertPositive('cashPrice', input.cashPrice)
      assertPositive('monthlyInterestRate', input.monthlyInterestRate)
      cashPrice = input.cashPrice
      const monthlyRate = input.monthlyInterestRate / 100
      installmentAmount = priceInstallmentAmount(cashPrice, monthlyRate, n)
      totalInstallmentPrice = installmentAmount * n
      break
    }
  }

  const cashDiscountAmount = totalInstallmentPrice - cashPrice
  const cashDiscountPercent =
    totalInstallmentPrice > 0
      ? (cashDiscountAmount / totalInstallmentPrice) * 100
      : 0

  const impliedMonthly = impliedMonthlyInterestPercent(
    cashPrice,
    installmentAmount,
    n,
  )
  const impliedAnnual = monthlyRateToAnnualPercent(impliedMonthly / 100)

  return {
    cashPrice,
    totalInstallmentPrice,
    installmentAmount,
    installments: n,
    cashDiscountAmount,
    cashDiscountPercent,
    impliedMonthlyInterestPercent: impliedMonthly,
    impliedAnnualInterestPercent: impliedAnnual,
  }
}
