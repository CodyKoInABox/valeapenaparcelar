import type { CashbackPreset, InvestmentPreset } from './types'

/**
 * Default reference CDI / Selic annual rate (% a.a.).
 *
 * Update this constant when the official CDI/Selic changes so presets that
 * use `cdiPercent` stay realistic. Users can always override via
 * `investment.cdiAnnualPercent` or `investment.annualRatePercent`.
 *
 * Approximate mid-2024 / late-cycle reference — not live market data.
 */
export const DEFAULT_CDI_ANNUAL_PERCENT = 14.75

/**
 * Approximate Poupança gross annual yield used by the `poupanca` preset.
 * Real poupança depends on Selic rules (TR + 0.5% a.m. or 70% of Selic);
 * this is a convenient long-run stand-in (~0.5% a.m. ≈ 6.17% a.a.).
 */
export const POUPANCA_ANNUAL_PERCENT = 6.17

export const INVESTMENT_PRESETS: readonly InvestmentPreset[] = [
  {
    id: 'cdb-100-cdi',
    name: 'CDB 100% do CDI',
    shortLabel: 'CDB 100%',
    description:
      'Certificado de Depósito Bancário rendendo 100% do CDI, com IR regressivo.',
    taxRegime: 'regressive',
    cdiPercent: 100,
    category: 'cdb',
  },
  {
    id: 'caixinha-100-cdi',
    name: 'Caixinha / Cofrinho 100% CDI',
    shortLabel: 'Caixinha 100%',
    description:
      'Reserva de liquidez (Nubank Caixinha, Inter Cofrinho, etc.) a 100% do CDI, IR regressivo.',
    taxRegime: 'regressive',
    cdiPercent: 100,
    category: 'caixinha',
  },
  {
    id: 'caixinha-115-cdi',
    name: 'Caixinha Turbo / 115% CDI',
    shortLabel: 'Caixinha 115%',
    description:
      'Caixinha promocional ou CDB de liquidez diária a 115% do CDI, IR regressivo.',
    taxRegime: 'regressive',
    cdiPercent: 115,
    category: 'caixinha',
  },
  {
    id: 'tesouro-selic',
    name: 'Tesouro Selic',
    shortLabel: 'Tesouro Selic',
    description:
      'Título público indexado à Selic (≈ 100% Selic/CDI), com IR regressivo.',
    taxRegime: 'regressive',
    cdiPercent: 100,
    category: 'tesouro',
  },
  {
    id: 'lci-lca-90-cdi',
    name: 'LCI / LCA 90% CDI',
    shortLabel: 'LCI/LCA 90%',
    description:
      'Letras de Crédito Imobiliário/Agropecuário a 90% do CDI, isentas de IR para pessoa física.',
    taxRegime: 'exempt',
    cdiPercent: 90,
    category: 'lci-lca',
  },
  {
    id: 'poupanca',
    name: 'Poupança',
    shortLabel: 'Poupança',
    description:
      'Caderneta de poupança (~6,17% a.a. de referência), isenta de IR.',
    taxRegime: 'exempt',
    annualRatePercent: POUPANCA_ANNUAL_PERCENT,
    category: 'poupanca',
  },
  {
    id: 'custom',
    name: 'Personalizado',
    shortLabel: 'Custom',
    description:
      'Informe manualmente a taxa anual (ou % do CDI) e o regime de IR.',
    taxRegime: 'regressive',
    cdiPercent: 100,
    category: 'custom',
  },
] as const

export const CASHBACK_PRESETS: readonly CashbackPreset[] = [
  { id: 'cb-0', label: 'Sem cashback', cashbackPercent: 0 },
  { id: 'cb-0.5', label: '0,5%', cashbackPercent: 0.5 },
  { id: 'cb-1', label: '1%', cashbackPercent: 1 },
  { id: 'cb-1.5', label: '1,5%', cashbackPercent: 1.5 },
  { id: 'cb-2', label: '2%', cashbackPercent: 2 },
] as const

export function getInvestmentPreset(
  id: string,
): InvestmentPreset | undefined {
  return INVESTMENT_PRESETS.find((p) => p.id === id)
}

export function getCashbackPreset(id: string): CashbackPreset | undefined {
  return CASHBACK_PRESETS.find((p) => p.id === id)
}
