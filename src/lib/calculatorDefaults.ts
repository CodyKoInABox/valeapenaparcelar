import {
  DEFAULT_CDI_ANNUAL_PERCENT,
  DEFAULT_POINTS_RATE,
  DEFAULT_POINTS_UNIT,
  DEFAULT_PREPAYMENT_ANNUAL_DISCOUNT_PERCENT,
  DEFAULT_USD_TO_BRL,
  DEFAULT_VALUE_PER_THOUSAND_POINTS,
  getInvestmentPreset,
} from '../engine'
import type {
  CardRewardMode,
  CashbackInput,
  CalculationOptions,
  InvestmentInput,
  PointsUnit,
  PrepaymentInput,
  PurchaseInput,
  PurchaseInputMode,
  TaxRegime,
} from '../engine'

/** UI-level calculator form state (purchase fields kept flat for mode switching). */
export type CalculatorFormState = {
  mode: PurchaseInputMode
  listPrice: number
  cashDiscountPercent: number
  cashPrice: number
  totalInstallmentPrice: number
  installmentAmount: number
  monthlyInterestRate: number
  installments: number
  cashbackPercent: number
  applyCashbackOnCash: boolean
  /** Card reward UI mode. Default `'cashback'`. */
  cardRewardMode: CardRewardMode
  /** Pontos/milhas accrual base when `cardRewardMode === 'points'`. */
  pointsUnit: PointsUnit
  /** Points per US$ or per R$ depending on `pointsUnit`. */
  pointsRate: number
  /** USD → BRL quote for `per-usd` accrual. */
  usdToBrl: number
  /** R$ value of 1.000 points (milheiro). */
  valuePerThousandPoints: number
  firstInstallmentDays: number
  investmentPresetId: string
  cdiAnnualPercent: number
  cdiPercent: number
  annualRatePercent: number
  taxRegime: TaxRegime
  fixedIrPercent: number
  /**
   * Consider regressive IOF on yield for redemptions before day 30.
   * Ignored for exempt regimes (LCI/LCA, Poupança). Default `true`.
   */
  applyIof: boolean
  /** When true, rate comes from CDI multiplier; otherwise from annualRatePercent. */
  useCdiLink: boolean
  /** Simulate card installment prepayment (Nubank / Inter / Itaú). */
  prepaymentEnabled: boolean
  /** Bank annual prepayment discount (% a.a.). Default 10. */
  prepaymentAnnualDiscountPercent: number
}

export const INSTALLMENT_CHIPS = [2, 3, 6, 10, 12, 18, 24] as const
export const CASHBACK_CHIPS = [0, 0.5, 1, 1.5, 2] as const
export const FIRST_INSTALLMENT_DAY_CHIPS = [15, 30, 40] as const
export const PREPAYMENT_DISCOUNT_CHIPS = [5, 8, 10, 12] as const

/** Quick presets for pontos por US$ (when unit is per-usd). */
export const POINTS_PER_USD_CHIPS = [1.5, 2.2, 3] as const
/** Quick presets for pontos por R$ (when unit is per-brl). */
export const POINTS_PER_BRL_CHIPS = [0.5, 1, 1.5] as const
/** Quick milheiro value chips (R$ / 1.000 pts). */
export const MILHEIRO_CHIPS = [15, 20, 25, 30] as const

export const MODE_OPTIONS: ReadonlyArray<{
  id: PurchaseInputMode
  label: string
  shortLabel: string
  description: string
}> = [
  {
    id: 'list-plus-discount',
    label: 'Desconto à vista',
    shortLabel: 'Desconto',
    description: 'Preço de tabela + desconto percentual ao pagar à vista.',
  },
  {
    id: 'cash-vs-total',
    label: 'À vista vs. Total',
    shortLabel: 'À vista vs. Total',
    description: 'Informe o preço à vista e o total parcelado.',
  },
  {
    id: 'cash-plus-installment',
    label: 'Valor da parcela',
    shortLabel: 'Parcela',
    description: 'Preço à vista e o valor de cada parcela.',
  },
  {
    id: 'cash-plus-interest',
    label: 'Juros ao mês',
    shortLabel: 'Juros a.m.',
    description: 'Preço à vista e a taxa de juros mensal da loja.',
  },
]

export const TAX_REGIME_OPTIONS: ReadonlyArray<{
  id: TaxRegime
  label: string
  help: string
}> = [
  {
    id: 'regressive',
    label: 'Tabela Regressiva',
    help: 'IR de 22,5% (até 180 dias) até 15% (acima de 720 dias), típico de CDB e Tesouro.',
  },
  {
    id: 'exempt',
    label: 'Isento',
    help: 'Sem IR para pessoa física — LCI/LCA e Poupança.',
  },
  {
    id: 'fixed',
    label: 'Alíquota fixa %',
    help: 'Aplique uma alíquota constante informada por você.',
  },
]

const defaultPreset = getInvestmentPreset('cdb-100-cdi')!

export function createDefaultFormState(): CalculatorFormState {
  return {
    mode: 'list-plus-discount',
    listPrice: 3000,
    cashDiscountPercent: 5,
    cashPrice: 2850,
    totalInstallmentPrice: 3000,
    installmentAmount: 250,
    monthlyInterestRate: 0,
    installments: 12,
    cashbackPercent: 0,
    applyCashbackOnCash: false,
    cardRewardMode: 'cashback',
    pointsUnit: DEFAULT_POINTS_UNIT,
    pointsRate: DEFAULT_POINTS_RATE,
    usdToBrl: DEFAULT_USD_TO_BRL,
    valuePerThousandPoints: DEFAULT_VALUE_PER_THOUSAND_POINTS,
    firstInstallmentDays: 30,
    investmentPresetId: defaultPreset.id,
    cdiAnnualPercent: DEFAULT_CDI_ANNUAL_PERCENT,
    cdiPercent: defaultPreset.cdiPercent ?? 100,
    annualRatePercent: DEFAULT_CDI_ANNUAL_PERCENT,
    taxRegime: defaultPreset.taxRegime,
    fixedIrPercent: 15,
    applyIof: true,
    useCdiLink: true,
    prepaymentEnabled: false,
    prepaymentAnnualDiscountPercent: DEFAULT_PREPAYMENT_ANNUAL_DISCOUNT_PERCENT,
  }
}

export type ExampleScenario = {
  id: string
  label: string
  description: string
  apply: (current: CalculatorFormState) => CalculatorFormState
}

export const EXAMPLE_SCENARIOS: readonly ExampleScenario[] = [
  {
    id: '12x-5pct',
    label: '12x sem juros · 5% à vista',
    description: 'Tabela de R$ 3.000 em 12x, 5% de desconto à vista.',
    apply: (current) => ({
      ...createDefaultFormState(),
      investmentPresetId: current.investmentPresetId,
      cdiAnnualPercent: current.cdiAnnualPercent,
      cdiPercent: current.cdiPercent,
      annualRatePercent: current.annualRatePercent,
      taxRegime: current.taxRegime,
      fixedIrPercent: current.fixedIrPercent,
      applyIof: current.applyIof,
      useCdiLink: current.useCdiLink,
      mode: 'list-plus-discount',
      listPrice: 3000,
      cashDiscountPercent: 5,
      installments: 12,
      cashbackPercent: 0,
    }),
  },
  {
    id: '10x-10pct',
    label: '10x com juros · 10% à vista',
    description: 'À vista R$ 2.700 vs. total parcelado R$ 3.000 em 10x.',
    apply: (current) => ({
      ...createDefaultFormState(),
      investmentPresetId: current.investmentPresetId,
      cdiAnnualPercent: current.cdiAnnualPercent,
      cdiPercent: current.cdiPercent,
      annualRatePercent: current.annualRatePercent,
      taxRegime: current.taxRegime,
      fixedIrPercent: current.fixedIrPercent,
      applyIof: current.applyIof,
      useCdiLink: current.useCdiLink,
      mode: 'cash-vs-total',
      cashPrice: 2700,
      totalInstallmentPrice: 3000,
      installments: 10,
      cashbackPercent: 0,
    }),
  },
  {
    id: '12x-cashback',
    label: '12x sem desconto + cashback',
    description: 'Mesmo preço à vista e parcelado, com 1% de cashback nas parcelas.',
    apply: (current) => ({
      ...createDefaultFormState(),
      investmentPresetId: current.investmentPresetId,
      cdiAnnualPercent: current.cdiAnnualPercent,
      cdiPercent: current.cdiPercent,
      annualRatePercent: current.annualRatePercent,
      taxRegime: current.taxRegime,
      fixedIrPercent: current.fixedIrPercent,
      applyIof: current.applyIof,
      useCdiLink: current.useCdiLink,
      mode: 'cash-vs-total',
      cashPrice: 3000,
      totalInstallmentPrice: 3000,
      installments: 12,
      cashbackPercent: 1,
      applyCashbackOnCash: false,
    }),
  },
]

export function formToPurchase(state: CalculatorFormState): PurchaseInput {
  switch (state.mode) {
    case 'list-plus-discount':
      return {
        mode: 'list-plus-discount',
        listPrice: state.listPrice,
        cashDiscountPercent: state.cashDiscountPercent,
        installments: state.installments,
      }
    case 'cash-vs-total':
      return {
        mode: 'cash-vs-total',
        cashPrice: state.cashPrice,
        totalInstallmentPrice: state.totalInstallmentPrice,
        installments: state.installments,
      }
    case 'cash-plus-installment':
      return {
        mode: 'cash-plus-installment',
        cashPrice: state.cashPrice,
        installmentAmount: state.installmentAmount,
        installments: state.installments,
      }
    case 'cash-plus-interest':
      return {
        mode: 'cash-plus-interest',
        cashPrice: state.cashPrice,
        monthlyInterestRate: state.monthlyInterestRate,
        installments: state.installments,
      }
  }
}

export function formToInvestment(state: CalculatorFormState): InvestmentInput {
  const base: InvestmentInput = {
    taxRegime: state.taxRegime,
    fixedIrPercent:
      state.taxRegime === 'fixed' ? state.fixedIrPercent : undefined,
    applyIof: state.taxRegime === 'exempt' ? false : state.applyIof,
  }

  if (state.useCdiLink) {
    return {
      ...base,
      cdiPercent: state.cdiPercent,
      cdiAnnualPercent: state.cdiAnnualPercent,
    }
  }

  return {
    ...base,
    annualRatePercent: state.annualRatePercent,
  }
}

export function formToCashback(state: CalculatorFormState): CashbackInput {
  const base: CashbackInput = {
    cashbackPercent: state.cashbackPercent,
    applyCashbackOnCash: state.applyCashbackOnCash,
  }
  if (state.cardRewardMode !== 'points') {
    return base
  }
  return {
    ...base,
    cardReward: {
      mode: 'points',
      pointsUnit: state.pointsUnit,
      pointsRate: state.pointsRate,
      usdToBrl: state.usdToBrl,
      valuePerThousandPoints: state.valuePerThousandPoints,
    },
  }
}

export function formToPrepayment(state: CalculatorFormState): PrepaymentInput {
  return {
    enabled: state.prepaymentEnabled,
    annualDiscountPercent: state.prepaymentAnnualDiscountPercent,
  }
}

export function formToOptions(state: CalculatorFormState): CalculationOptions {
  return {
    firstInstallmentDays: state.firstInstallmentDays,
  }
}

export function applyInvestmentPreset(
  state: CalculatorFormState,
  presetId: string,
): CalculatorFormState {
  const preset = getInvestmentPreset(presetId)
  if (!preset) return state

  const useCdiLink = preset.annualRatePercent === undefined
  return {
    ...state,
    investmentPresetId: preset.id,
    taxRegime: preset.taxRegime,
    fixedIrPercent: preset.fixedIrPercent ?? state.fixedIrPercent,
    cdiPercent: preset.cdiPercent ?? state.cdiPercent,
    annualRatePercent:
      preset.annualRatePercent ??
      ((preset.cdiPercent ?? 100) / 100) * state.cdiAnnualPercent,
    useCdiLink,
  }
}
