import { DEFAULT_CDI_ANNUAL_PERCENT } from './presets'
import type { InvestmentInput } from './types'

const DAYS_PER_YEAR = 365

/** Convert a percent annual rate to an exact equivalent monthly decimal rate. */
export function annualPercentToMonthlyRate(annualRatePercent: number): number {
  return (1 + annualRatePercent / 100) ** (1 / 12) - 1
}

/** Convert a monthly decimal rate to an equivalent annual percent. */
export function monthlyRateToAnnualPercent(monthlyRate: number): number {
  return ((1 + monthlyRate) ** 12 - 1) * 100
}

/**
 * Gross yield over `days` given an annual percent rate.
 * Uses exact day compounding: (1 + r_annual)^(days/365) - 1.
 */
export function periodYieldFromAnnual(
  annualRatePercent: number,
  days: number,
): number {
  if (days <= 0) return 0
  return (1 + annualRatePercent / 100) ** (days / DAYS_PER_YEAR) - 1
}

/** Discount a future amount back to day 0 using the same day convention. */
export function presentValue(
  futureAmount: number,
  annualRatePercent: number,
  days: number,
): number {
  if (days <= 0) return futureAmount
  const factor = (1 + annualRatePercent / 100) ** (days / DAYS_PER_YEAR)
  return futureAmount / factor
}

/**
 * Resolve the gross annual investment rate (%) from CDI multiplier or
 * an explicit annual rate.
 */
export function resolveAnnualRatePercent(investment: InvestmentInput): number {
  if (
    investment.annualRatePercent !== undefined &&
    Number.isFinite(investment.annualRatePercent)
  ) {
    return investment.annualRatePercent
  }
  const cdiAnnual =
    investment.cdiAnnualPercent ?? DEFAULT_CDI_ANNUAL_PERCENT
  const cdiMultiplier = (investment.cdiPercent ?? 100) / 100
  return cdiAnnual * cdiMultiplier
}

/**
 * Tabela Price installment amount for principal `pv`, monthly rate `i`
 * (decimal), and `n` payments.
 */
export function priceInstallmentAmount(
  pv: number,
  monthlyRate: number,
  n: number,
): number {
  if (n <= 0) return 0
  if (Math.abs(monthlyRate) < 1e-15) return pv / n
  const factor = (1 + monthlyRate) ** n
  return (pv * monthlyRate * factor) / (factor - 1)
}

/**
 * Present value of `n` payments of `pmt` at monthly rate `i` (Tabela Price).
 */
export function pricePresentValue(
  pmt: number,
  monthlyRate: number,
  n: number,
): number {
  if (n <= 0) return 0
  if (Math.abs(monthlyRate) < 1e-15) return pmt * n
  const factor = (1 + monthlyRate) ** n
  return (pmt * (factor - 1)) / (monthlyRate * factor)
}

/**
 * Solve for the monthly interest rate (decimal) such that the present value
 * of `n` payments of `pmt` equals `pv` (Tabela Price inverse).
 *
 * Handles 0% and negative implied rates (when total installments < cash price)
 * via a hybrid Newton–Raphson / bisection search.
 */
export function impliedMonthlyRate(
  pv: number,
  pmt: number,
  n: number,
): number {
  if (n <= 0 || pv <= 0) return 0
  if (pmt <= 0) return Number.POSITIVE_INFINITY

  const total = pmt * n
  // Exact zero-interest case
  if (Math.abs(total - pv) < 1e-9 * Math.max(1, pv)) return 0

  // f(i) = PV(pmt, i, n) - pv  → find root
  const f = (i: number): number => pricePresentValue(pmt, i, n) - pv

  // Derivative for Newton: d/di of annuity factor
  const df = (i: number): number => {
    if (Math.abs(i) < 1e-12) {
      // Limit of derivative as i→0: -pmt * n(n+1)/2
      return (-pmt * n * (n + 1)) / 2
    }
    const factor = (1 + i) ** n
    const num = pmt * ((factor - 1) / i - (n * factor) / (1 + i))
    // d/di [pmt * (factor-1)/(i*factor)] =
    // pmt * (i*n*(1+i)^{n-1}*i*factor - (factor-1)*(factor + i*n*(1+i)^{n-1})) / (i*factor)^2
    // Simpler finite form:
    const denom = i * factor
    const dNumer = n * (1 + i) ** (n - 1)
    const dDenom = factor + i * dNumer
    return (pmt * (dNumer * denom - (factor - 1) * dDenom)) / denom ** 2
  }

  // Bracket: negative rates when total < pv, positive otherwise
  let lo = total < pv ? -0.9999 : -0.5
  let hi = total < pv ? 0.5 : 10

  // Expand bracket if needed
  for (let k = 0; k < 40; k++) {
    const flo = f(lo)
    const fhi = f(hi)
    if (flo === 0) return lo
    if (fhi === 0) return hi
    if (flo * fhi < 0) break
    if (total >= pv) {
      hi *= 2
    } else {
      lo = (lo - 1) / 2 // push toward -1
    }
  }

  let i = (lo + hi) / 2
  for (let iter = 0; iter < 80; iter++) {
    const fi = f(i)
    if (Math.abs(fi) < 1e-12 * Math.max(1, pv)) return i

    const deriv = df(i)
    let next = i
    if (Math.abs(deriv) > 1e-14) {
      next = i - fi / deriv
    }

    // Keep Newton inside bracket; otherwise bisect
    if (next <= lo || next >= hi || !Number.isFinite(next)) {
      if (f(lo) * fi < 0) {
        hi = i
      } else {
        lo = i
      }
      next = (lo + hi) / 2
    } else {
      if (f(lo) * fi < 0) {
        hi = i
      } else {
        lo = i
      }
    }
    if (Math.abs(next - i) < 1e-15) return next
    i = next
  }
  return i
}

/** Monthly rate in percent (a.m.). */
export function impliedMonthlyInterestPercent(
  pv: number,
  pmt: number,
  n: number,
): number {
  return impliedMonthlyRate(pv, pmt, n) * 100
}
