/**
 * Pure financial-engine types for Vale a Pena Parcelar.
 * Zero UI dependencies — consumed by calculator UI and charts in later PRs.
 */

/** How the user describes the store offer. */
export type PurchaseInputMode =
  | 'cash-vs-total'
  | 'list-plus-discount'
  | 'cash-plus-installment'
  | 'cash-plus-interest'

/** Brazilian income-tax regime on fixed-income earnings. */
export type TaxRegime = 'regressive' | 'exempt' | 'fixed'

export type InvestmentCategory =
  | 'cdb'
  | 'caixinha'
  | 'tesouro'
  | 'lci-lca'
  | 'poupanca'
  | 'custom'

export interface PurchaseInputCashVsTotal {
  mode: 'cash-vs-total'
  /** Preço à vista (Pix / boleto / 1x). */
  cashPrice: number
  /** Soma de todas as parcelas. */
  totalInstallmentPrice: number
  installments: number
}

export interface PurchaseInputListPlusDiscount {
  mode: 'list-plus-discount'
  /** Preço de tabela / parcelado (sem desconto). */
  listPrice: number
  /** Desconto percentual ao pagar à vista (0–100). */
  cashDiscountPercent: number
  installments: number
}

export interface PurchaseInputCashPlusInstallment {
  mode: 'cash-plus-installment'
  cashPrice: number
  /** Valor de cada parcela. */
  installmentAmount: number
  installments: number
}

export interface PurchaseInputCashPlusInterest {
  mode: 'cash-plus-interest'
  cashPrice: number
  /** Taxa de juros mensal informada pela loja (% a.m.). */
  monthlyInterestRate: number
  installments: number
}

export type PurchaseInput =
  | PurchaseInputCashVsTotal
  | PurchaseInputListPlusDiscount
  | PurchaseInputCashPlusInstallment
  | PurchaseInputCashPlusInterest

export interface InvestmentInput {
  /**
   * Gross annual yield in percent. Mutually exclusive with `cdiPercent`
   * (if both set, `annualRatePercent` wins).
   */
  annualRatePercent?: number
  /**
   * Multiplier of the reference CDI (e.g. 100 = 100% do CDI, 115 = 115%).
   * Converted via `cdiAnnualPercent`.
   */
  cdiPercent?: number
  /** Reference CDI / Selic annual rate in percent (default from presets). */
  cdiAnnualPercent?: number
  taxRegime: TaxRegime
  /** Required when `taxRegime === 'fixed'` (percent, e.g. 15). */
  fixedIrPercent?: number
  /**
   * Apply regressive IOF on yield for redemptions before 30 days.
   * Defaults to `true` for taxable regimes (`regressive` / `fixed`);
   * never applied when `taxRegime === 'exempt'`.
   */
  applyIof?: boolean
}

/** How the card reward is configured in the UI / URL. */
export type CardRewardMode = 'cashback' | 'points'

/** Accrual base for pontos/milhas. */
export type PointsUnit = 'per-usd' | 'per-brl'

/**
 * Optional card reward configuration alongside `cashbackPercent`.
 * When omitted or `mode === 'cashback'`, the engine uses `cashbackPercent`.
 * When `mode === 'points'`, pontos/milhas are converted into an equivalent
 * cashback percent that feeds the same reward timing paths.
 */
export interface CardRewardInput {
  mode: CardRewardMode
  /** Accrual base. Default `'per-usd'` when switching to points. */
  pointsUnit?: PointsUnit
  /** Points per US$ or per R$, depending on `pointsUnit`. Default `2.2`. */
  pointsRate?: number
  /** USD → BRL quote used when `pointsUnit === 'per-usd'`. Default `5.5`. */
  usdToBrl?: number
  /**
   * R$ value of 1.000 points (milheiro). Default `25`
   * → ~1,00% equivalent cashback with the other defaults.
   */
  valuePerThousandPoints?: number
}

export interface CashbackInput {
  /** Cashback percent of each payment (0–100). Ignored when points mode is on. */
  cashbackPercent?: number
  /**
   * Whether the cash (à vista) purchase also earns cashback / points.
   * Default `false` — typical for Pix/boleto.
   */
  applyCashbackOnCash?: boolean
  /**
   * Optional pontos/milhas configuration. Omitted → cashback mode
   * (full backward compatibility).
   */
  cardReward?: CardRewardInput
}

/** Reward metadata exposed on `CalculationResult` for UI labels. */
export interface RewardSummary {
  mode: CardRewardMode
  /** Percent fed into installment / cash / prepayment reward paths. */
  effectiveCashbackPercent: number
  /** Points per R$ 1 (0 in cashback mode). */
  pointsPerBrl: number
  /** Estimated points on the full installment total. */
  installmentsPoints: number
  /** Estimated points on the cash price when `applyCashbackOnCash` is on. */
  cashPoints: number
  /**
   * Estimated points on the prepaid invoice amount when prepayment is enabled;
   * otherwise `0`.
   */
  prepaymentPoints: number
}

/**
 * Optional card installment prepayment simulation
 * (Nubank / Inter / Itaú “antecipar parcelas” discount).
 */
export interface PrepaymentInput {
  /** When false/omitted, prepayment is skipped (2-way cash vs installments). */
  enabled: boolean
  /**
   * Bank’s annual prepayment discount rate (% a.a.).
   * Default `10` when enabled without an explicit rate.
   */
  annualDiscountPercent: number
}

export interface CalculationOptions {
  /**
   * Days until the first installment invoice is due (billing cycle).
   * Default `30`.
   */
  firstInstallmentDays?: number
  /** Absolute tolerance (R$) for declaring a tie. Default `0.01`. */
  tieTolerance?: number
}

export interface CalculationInput {
  purchase: PurchaseInput
  investment: InvestmentInput
  cashback?: CashbackInput
  /** Optional “Parcelar + Antecipar” comparison mode. */
  prepayment?: PrepaymentInput
  options?: CalculationOptions
}

/** Normalized purchase numbers shared by all input modes. */
export interface NormalizedPurchase {
  cashPrice: number
  totalInstallmentPrice: number
  installmentAmount: number
  installments: number
  cashDiscountAmount: number
  cashDiscountPercent: number
  /**
   * Implied monthly interest rate (% a.m.) solving Tabela Price with PV = cashPrice.
   * May be negative when the installment total is below the cash price.
   */
  impliedMonthlyInterestPercent: number
  impliedAnnualInterestPercent: number
}

export interface MonthBreakdown {
  /** 0 = initial state (day 0); 1..n = installment months. */
  month: number
  /** Elapsed calendar days from day 0. */
  elapsedDays: number
  /** Days in this growth period (0 for month 0). */
  periodDays: number
  /** Gross period yield rate applied to the opening balance (decimal). */
  periodYieldRate: number
  openingBalanceGross: number
  grossYield: number
  balanceAfterYield: number
  /** Cashback credited this month (0 for month 0). */
  cashback: number
  installmentDue: number
  /** Cash needed from the investment after cashback offset. */
  netCashNeeded: number
  /** Gross amount withdrawn from the investment (before IOF/IR withhold). */
  grossWithdrawal: number
  /** IOF withheld on the earnings portion of the withdrawal (before IR). */
  iofPaid: number
  /** IR withheld on the earnings portion after IOF. */
  irPaid: number
  /** Net cash obtained from the investment toward the installment. */
  netWithdrawal: number
  /** Extra cash paid out of pocket when the investment is insufficient. */
  outOfPocketDeficit: number
  /** Surplus cashback added to the balance when cashback > installment. */
  cashbackSurplus: number
  closingBalanceGross: number
  /** Cost basis (principal) after this month's movements. */
  principal: number
  /** Accumulated gross earnings still in the balance. */
  earnings: number
  /** IOF rate (decimal) applicable for this month's elapsed days. */
  iofRate: number
  /** IR rate (decimal) applicable for this month's elapsed days. */
  irRate: number
}

/**
 * Winning strategy at the shared horizon.
 * `'prepayment'` only appears when `prepayment.enabled` is true.
 */
export type Verdict = 'installments' | 'cash' | 'prepayment' | 'tie'

/** Summary of the Parcelar + Antecipar path (present when prepayment is enabled). */
export interface PrepaymentSummary {
  prepaidAmount: number
  prepaymentDiscountAmount: number
  prepaymentDiscountPercent: number
  cashbackEarned: number
  grossYield: number
  iofPaid: number
  irPaid: number
  netYield: number
  outOfPocketDeficit: number
  finalNetBalance: number
  effectiveCost: number
  /** Positive → prepayment cheaper than cash. */
  advantageVsCash: number
  /** Positive → prepayment cheaper than normal installments. */
  advantageVsInstallments: number
}

export interface CalculationResult {
  verdict: Verdict
  /**
   * Net R$ advantage of installments vs cash at the shared horizon.
   * Positive → installments beat cash; negative → cash beats installments.
   * Unchanged when prepayment is enabled (use `prepaymentSummary` for 3-way).
   */
  advantageAmount: number
  /** Present value (day 0) of `advantageAmount` discounted at the investment rate. */
  advantagePresentValue: number
  /** `advantageAmount` as a percent of `cashPrice`. */
  advantagePercentOfCash: number

  purchase: NormalizedPurchase

  totalCashbackInstallments: number
  totalCashbackCash: number
  /** Future value (net of IOF/IR) of cash-purchase cashback at the horizon. */
  cashCashbackFinalNet: number
  /**
   * Reward mode metadata (cashback % vs pontos/milhas equivalent) so the UI
   * can show both the R$ benefit and estimated points earned.
   */
  rewardSummary: RewardSummary
  totalGrossYield: number
  /** Total IOF withheld on withdrawals + final redemption (0 when ≥ 30 days). */
  totalIofPaid: number
  totalIrPaid: number
  /** `totalGrossYield - totalIofPaid - totalIrPaid`. */
  totalNetYield: number
  totalOutOfPocketDeficit: number
  finalRemainingBalanceGross: number
  finalRemainingBalanceNet: number
  /** IOF that would be paid if the remaining balance were redeemed on the final day. */
  finalRedemptionIof: number
  /** IR that would be paid if the remaining balance were redeemed on the final day. */
  finalRedemptionIr: number

  effectiveCostCash: number
  effectiveCostInstallments: number

  /**
   * Present when `prepayment.enabled` is true — apples-to-apples Parcelar +
   * Antecipar path at the same Month N horizon.
   */
  prepaymentSummary?: PrepaymentSummary

  /**
   * Minimum upfront cash discount % for paying cash to beat installments
   * (holding list/installment prices fixed where applicable).
   */
  breakEvenCashDiscountPercent: number
  /**
   * Minimum gross annual investment rate % for installments to beat cash.
   * `null` when installments already win at 0% yield (e.g. cashback-driven).
   */
  breakEvenAnnualRatePercent: number | null

  monthlySchedule: MonthBreakdown[]

  /** Resolved gross annual investment rate used in the run (%). */
  resolvedAnnualRatePercent: number
  /** Equivalent monthly rate (decimal). */
  monthlyRate: number
  firstInstallmentDays: number
  horizonDays: number
}

export interface InvestmentPreset {
  id: string
  name: string
  shortLabel: string
  description: string
  taxRegime: TaxRegime
  /** CDI multiplier in percent (100 = 100% do CDI). */
  cdiPercent?: number
  /** Fixed annual rate when not CDI-linked (e.g. Poupança). */
  annualRatePercent?: number
  fixedIrPercent?: number
  category: InvestmentCategory
}

export interface CashbackPreset {
  id: string
  label: string
  cashbackPercent: number
}
