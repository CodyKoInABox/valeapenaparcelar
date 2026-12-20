import { describe, expect, it } from 'vitest'
import { DEFAULT_CDI_ANNUAL_PERCENT } from '../engine'
import { createDefaultFormState } from './calculatorDefaults'
import type { BcbRates } from './bcbRates'
import {
  applyBcbReferenceToForm,
  bcbApplyButtonLabel,
  isFollowableReferenceRate,
  ratesApproximatelyEqual,
  shouldAutoApplyBcbRates,
} from './bcbRateSync'

const rates: BcbRates = {
  cdiAnnualPercent: 13.65,
  cdiDate: '17/12/2026',
  selicAnnualPercent: 13.75,
  selicDate: '18/12/2026',
  fetchedAt: 1,
}

describe('bcbRateSync', () => {
  it('compares rates with a small epsilon', () => {
    expect(ratesApproximatelyEqual(13.65, 13.651)).toBe(true)
    expect(ratesApproximatelyEqual(13.65, 13.7)).toBe(false)
  })

  it('treats default and official BCB values as followable', () => {
    expect(isFollowableReferenceRate(DEFAULT_CDI_ANNUAL_PERCENT, rates)).toBe(
      true,
    )
    expect(isFollowableReferenceRate(13.65, rates)).toBe(true)
    expect(isFollowableReferenceRate(13.75, rates)).toBe(true)
    expect(isFollowableReferenceRate(11.11, rates)).toBe(false)
  })

  it('auto-applies on default unlocked CDI-linked state', () => {
    const state = createDefaultFormState()
    expect(shouldAutoApplyBcbRates(state, rates, false)).toBe(true)
    expect(shouldAutoApplyBcbRates(state, rates, true)).toBe(false)
  })

  it('does not auto-apply poupança or custom stored rates', () => {
    const poupanca = {
      ...createDefaultFormState(),
      investmentPresetId: 'poupanca',
      useCdiLink: false,
      annualRatePercent: 6.17,
    }
    expect(shouldAutoApplyBcbRates(poupanca, rates, false)).toBe(false)

    const custom = {
      ...createDefaultFormState(),
      cdiAnnualPercent: 11.11,
    }
    expect(shouldAutoApplyBcbRates(custom, rates, false)).toBe(false)
  })

  it('applies Selic for tesouro-selic and CDI otherwise', () => {
    const cdb = createDefaultFormState()
    expect(applyBcbReferenceToForm(cdb, rates)).toEqual({
      cdiAnnualPercent: 13.65,
      annualRatePercent: 13.65,
    })

    const tesouro = {
      ...createDefaultFormState(),
      investmentPresetId: 'tesouro-selic',
    }
    expect(applyBcbReferenceToForm(tesouro, rates)).toEqual({
      cdiAnnualPercent: 13.75,
      annualRatePercent: 13.75,
    })
  })

  it('builds the apply button label only when the value differs', () => {
    const state = {
      ...createDefaultFormState(),
      cdiAnnualPercent: 14.75,
    }
    expect(bcbApplyButtonLabel(state, rates)).toBe('Aplicar CDI BCB (13,65%)')

    const matched = {
      ...createDefaultFormState(),
      cdiAnnualPercent: 13.65,
    }
    expect(bcbApplyButtonLabel(matched, rates)).toBeNull()

    const tesouro = {
      ...createDefaultFormState(),
      investmentPresetId: 'tesouro-selic',
      cdiAnnualPercent: 13.65,
    }
    expect(bcbApplyButtonLabel(tesouro, rates)).toBe(
      'Aplicar Selic BCB (13,75%)',
    )
  })
})
