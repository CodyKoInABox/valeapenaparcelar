import { DEFAULT_CDI_ANNUAL_PERCENT } from '../engine'
import {
  referenceRateFromBcb,
  type BcbRates,
} from './bcbRates'
import type { CalculatorFormState } from './calculatorDefaults'

const RATE_EPS = 0.005

export function ratesApproximatelyEqual(a: number, b: number): boolean {
  return Math.abs(a - b) < RATE_EPS
}

/**
 * Whether the current reference rate looks like something the app may safely
 * auto-update (default constant or an official BCB CDI/Selic value).
 */
export function isFollowableReferenceRate(
  current: number,
  rates: BcbRates,
): boolean {
  return (
    ratesApproximatelyEqual(current, DEFAULT_CDI_ANNUAL_PERCENT) ||
    ratesApproximatelyEqual(current, rates.cdiAnnualPercent) ||
    ratesApproximatelyEqual(current, rates.selicAnnualPercent)
  )
}

/** Patch that applies the official BCB reference onto CDI-linked form state. */
export function applyBcbReferenceToForm(
  state: CalculatorFormState,
  rates: BcbRates,
): Partial<CalculatorFormState> {
  const reference = referenceRateFromBcb(rates, state.investmentPresetId)
  const annual = reference.annualPercent

  if (state.useCdiLink) {
    return {
      cdiAnnualPercent: annual,
      annualRatePercent: (state.cdiPercent / 100) * annual,
    }
  }

  // Custom fixed-rate mode: still allow an explicit “apply BCB” action.
  return {
    cdiAnnualPercent: rates.cdiAnnualPercent,
    annualRatePercent: annual,
  }
}

export function shouldAutoApplyBcbRates(
  state: CalculatorFormState,
  rates: BcbRates,
  rateLocked: boolean,
): boolean {
  if (rateLocked) return false
  // Never clobber presets that intentionally ignore CDI (e.g. Poupança).
  if (!state.useCdiLink) return false
  if (!isFollowableReferenceRate(state.cdiAnnualPercent, rates)) return false

  const target = referenceRateFromBcb(rates, state.investmentPresetId)
  return !ratesApproximatelyEqual(state.cdiAnnualPercent, target.annualPercent)
}

export function bcbApplyButtonLabel(
  state: CalculatorFormState,
  rates: BcbRates,
): string | null {
  // Poupança keeps its own fixed reference — no apply chip.
  if (!state.useCdiLink && state.investmentPresetId === 'poupanca') return null

  const target = referenceRateFromBcb(rates, state.investmentPresetId)
  const current = state.useCdiLink
    ? state.cdiAnnualPercent
    : state.annualRatePercent

  if (ratesApproximatelyEqual(current, target.annualPercent)) return null

  const formatted = target.annualPercent.toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })

  if (target.kind === 'selic') {
    return `Aplicar Selic BCB (${formatted}%)`
  }
  return `Aplicar CDI BCB (${formatted}%)`
}
