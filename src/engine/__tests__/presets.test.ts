import { describe, expect, it } from 'vitest'
import {
  CASHBACK_PRESETS,
  DEFAULT_CDI_ANNUAL_PERCENT,
  getCashbackPreset,
  getInvestmentPreset,
  INVESTMENT_PRESETS,
  POUPANCA_ANNUAL_PERCENT,
} from '../presets'

describe('investment & cashback presets', () => {
  it('includes the required Brazilian presets', () => {
    const ids = INVESTMENT_PRESETS.map((p) => p.id)
    expect(ids).toEqual(
      expect.arrayContaining([
        'cdb-100-cdi',
        'caixinha-100-cdi',
        'caixinha-115-cdi',
        'tesouro-selic',
        'lci-lca-90-cdi',
        'poupanca',
        'custom',
      ]),
    )
  })

  it('marks LCI/LCA and Poupança as IR-exempt', () => {
    expect(getInvestmentPreset('lci-lca-90-cdi')?.taxRegime).toBe('exempt')
    expect(getInvestmentPreset('poupanca')?.taxRegime).toBe('exempt')
    expect(getInvestmentPreset('poupanca')?.annualRatePercent).toBe(
      POUPANCA_ANNUAL_PERCENT,
    )
  })

  it('uses CDI multipliers for CDI-linked products', () => {
    expect(getInvestmentPreset('cdb-100-cdi')?.cdiPercent).toBe(100)
    expect(getInvestmentPreset('caixinha-115-cdi')?.cdiPercent).toBe(115)
    expect(getInvestmentPreset('lci-lca-90-cdi')?.cdiPercent).toBe(90)
  })

  it('exposes cashback presets 0 / 0.5 / 1 / 1.5 / 2', () => {
    expect(CASHBACK_PRESETS.map((c) => c.cashbackPercent)).toEqual([
      0, 0.5, 1, 1.5, 2,
    ])
    expect(getCashbackPreset('cb-1')?.cashbackPercent).toBe(1)
  })

  it('documents a default CDI reference', () => {
    expect(DEFAULT_CDI_ANNUAL_PERCENT).toBe(14.75)
  })
})
