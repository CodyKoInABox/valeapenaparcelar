import {
  DEFAULT_CDI_ANNUAL_PERCENT,
  getInvestmentPreset,
} from '../engine'
import type { PointsUnit, PurchaseInputMode, TaxRegime } from '../engine'
import {
  createDefaultFormState,
  type CalculatorFormState,
} from './calculatorDefaults'

/** localStorage key for the last simulation (when the URL has no query params). */
export const SIMULATION_STORAGE_KEY = 'vap-simulation'

const MODES: readonly PurchaseInputMode[] = [
  'list-plus-discount',
  'cash-vs-total',
  'cash-plus-installment',
  'cash-plus-interest',
] as const

const TAX_REGIMES: readonly TaxRegime[] = [
  'regressive',
  'exempt',
  'fixed',
] as const

const MODE_SET = new Set<string>(MODES)
const TAX_SET = new Set<string>(TAX_REGIMES)

/** Short query keys kept deliberately readable in shared links. */
const KEY = {
  mode: 'm',
  price: 'p',
  discount: 'd',
  total: 't',
  installmentAmount: 'a',
  monthlyInterest: 'j',
  installments: 'n',
  cashback: 'cb',
  cashbackOnCash: 'cbc',
  /** Card reward mode: `pts` when pontos/milhas; omitted for cashback. */
  rewardMode: 'rw',
  /** Points unit: `usd` | `brl`. */
  pointsUnit: 'pu',
  /** Points rate (per US$ or per R$). */
  pointsRate: 'pr',
  /** USD → BRL quote. */
  usdToBrl: 'usd',
  /** Milheiro value (R$ / 1.000 pts). */
  milheiro: 'mil',
  firstDays: 'fd',
  investment: 'inv',
  cdiAnnual: 'cdi',
  cdiPercent: 'pct',
  annualRate: 'rate',
  taxRegime: 'ir',
  fixedIr: 'fir',
  useCdiLink: 'link',
  applyIof: 'iof',
  /** Antecipação de parcelas enabled (`1` when on; omitted when off). */
  prepayment: 'ant',
  /** Annual prepayment discount % a.a. */
  prepaymentRate: 'antr',
} as const

const POINTS_UNITS: readonly PointsUnit[] = ['per-usd', 'per-brl'] as const
const POINTS_UNIT_SET = new Set<string>(POINTS_UNITS)

function encodePointsUnit(unit: PointsUnit): string {
  return unit === 'per-brl' ? 'brl' : 'usd'
}

function decodePointsUnit(raw: string | null): PointsUnit | undefined {
  if (raw === 'brl' || raw === 'per-brl') return 'per-brl'
  if (raw === 'usd' || raw === 'per-usd') return 'per-usd'
  return undefined
}

function isPointsUnit(value: string): value is PointsUnit {
  return POINTS_UNIT_SET.has(value)
}

function clamp(n: number, min: number, max: number): number {
  if (!Number.isFinite(n)) return min
  return Math.min(max, Math.max(min, n))
}

function parseNumber(raw: string | null): number | undefined {
  if (raw === null || raw === '') return undefined
  const n = Number(raw)
  return Number.isFinite(n) ? n : undefined
}

function parseBool01(raw: string | null): boolean | undefined {
  if (raw === null || raw === '') return undefined
  if (raw === '1' || raw === 'true') return true
  if (raw === '0' || raw === 'false') return false
  return undefined
}

function formatParam(n: number, digits = 2): string {
  if (!Number.isFinite(n)) return '0'
  if (Number.isInteger(n)) return String(n)
  const fixed = n.toFixed(digits)
  return fixed.replace(/\.?0+$/, '')
}

function isMode(value: string): value is PurchaseInputMode {
  return MODE_SET.has(value)
}

function isTaxRegime(value: string): value is TaxRegime {
  return TAX_SET.has(value)
}

/**
 * Encode calculator state into short URLSearchParams, omitting values that
 * match the defaults so shared links stay tidy.
 */
export function encodeFormState(
  state: CalculatorFormState,
  defaults: CalculatorFormState = createDefaultFormState(),
): URLSearchParams {
  const params = new URLSearchParams()

  const set = (key: string, value: string) => {
    params.set(key, value)
  }

  if (state.mode !== defaults.mode) set(KEY.mode, state.mode)

  switch (state.mode) {
    case 'list-plus-discount':
      if (state.listPrice !== defaults.listPrice) {
        set(KEY.price, formatParam(state.listPrice))
      }
      if (state.cashDiscountPercent !== defaults.cashDiscountPercent) {
        set(KEY.discount, formatParam(state.cashDiscountPercent))
      }
      break
    case 'cash-vs-total':
      if (state.cashPrice !== defaults.cashPrice) {
        set(KEY.price, formatParam(state.cashPrice))
      }
      if (state.totalInstallmentPrice !== defaults.totalInstallmentPrice) {
        set(KEY.total, formatParam(state.totalInstallmentPrice))
      }
      break
    case 'cash-plus-installment':
      if (state.cashPrice !== defaults.cashPrice) {
        set(KEY.price, formatParam(state.cashPrice))
      }
      if (state.installmentAmount !== defaults.installmentAmount) {
        set(KEY.installmentAmount, formatParam(state.installmentAmount))
      }
      break
    case 'cash-plus-interest':
      if (state.cashPrice !== defaults.cashPrice) {
        set(KEY.price, formatParam(state.cashPrice))
      }
      if (state.monthlyInterestRate !== defaults.monthlyInterestRate) {
        set(KEY.monthlyInterest, formatParam(state.monthlyInterestRate, 4))
      }
      break
  }

  if (state.installments !== defaults.installments) {
    set(KEY.installments, String(Math.round(state.installments)))
  }
  if (state.cashbackPercent !== defaults.cashbackPercent) {
    set(KEY.cashback, formatParam(state.cashbackPercent))
  }
  if (state.applyCashbackOnCash !== defaults.applyCashbackOnCash) {
    set(KEY.cashbackOnCash, state.applyCashbackOnCash ? '1' : '0')
  }

  // Pontos/milhas: omitted entirely in default cashback mode.
  if (state.cardRewardMode === 'points') {
    set(KEY.rewardMode, 'pts')
    if (state.pointsUnit !== defaults.pointsUnit) {
      set(KEY.pointsUnit, encodePointsUnit(state.pointsUnit))
    }
    if (state.pointsRate !== defaults.pointsRate) {
      set(KEY.pointsRate, formatParam(state.pointsRate))
    }
    if (state.usdToBrl !== defaults.usdToBrl) {
      set(KEY.usdToBrl, formatParam(state.usdToBrl))
    }
    if (state.valuePerThousandPoints !== defaults.valuePerThousandPoints) {
      set(KEY.milheiro, formatParam(state.valuePerThousandPoints))
    }
  }

  if (state.firstInstallmentDays !== defaults.firstInstallmentDays) {
    set(KEY.firstDays, String(Math.round(state.firstInstallmentDays)))
  }
  if (state.investmentPresetId !== defaults.investmentPresetId) {
    set(KEY.investment, state.investmentPresetId)
  }
  if (state.cdiAnnualPercent !== defaults.cdiAnnualPercent) {
    set(KEY.cdiAnnual, formatParam(state.cdiAnnualPercent))
  }
  if (state.useCdiLink !== defaults.useCdiLink) {
    set(KEY.useCdiLink, state.useCdiLink ? '1' : '0')
  }
  if (state.useCdiLink) {
    if (state.cdiPercent !== defaults.cdiPercent) {
      set(KEY.cdiPercent, formatParam(state.cdiPercent))
    }
  } else if (state.annualRatePercent !== defaults.annualRatePercent) {
    set(KEY.annualRate, formatParam(state.annualRatePercent))
  }
  if (state.taxRegime !== defaults.taxRegime) {
    set(KEY.taxRegime, state.taxRegime)
  }
  if (
    state.taxRegime === 'fixed' &&
    state.fixedIrPercent !== defaults.fixedIrPercent
  ) {
    set(KEY.fixedIr, formatParam(state.fixedIrPercent))
  }
  // Omit when default true — shared links stay short; `iof=0` when disabled.
  if (state.applyIof !== defaults.applyIof) {
    set(KEY.applyIof, state.applyIof ? '1' : '0')
  }

  // Prepayment: omitted entirely when disabled; `ant=1&antr=…` when on.
  if (state.prepaymentEnabled) {
    set(KEY.prepayment, '1')
    if (
      state.prepaymentAnnualDiscountPercent !==
      defaults.prepaymentAnnualDiscountPercent
    ) {
      set(
        KEY.prepaymentRate,
        formatParam(state.prepaymentAnnualDiscountPercent),
      )
    }
  }

  return params
}

/**
 * Decode and clamp query params into a full CalculatorFormState.
 * Unknown / malformed values fall back to defaults — never throws.
 */
export function decodeFormState(
  params: URLSearchParams | string,
  defaults: CalculatorFormState = createDefaultFormState(),
): CalculatorFormState {
  const search =
    typeof params === 'string' ? new URLSearchParams(params) : params

  const next: CalculatorFormState = { ...defaults }

  const modeRaw = search.get(KEY.mode)
  if (modeRaw && isMode(modeRaw)) {
    next.mode = modeRaw
  }

  const price = parseNumber(search.get(KEY.price))
  const discount = parseNumber(search.get(KEY.discount))
  const total = parseNumber(search.get(KEY.total))
  const installmentAmount = parseNumber(search.get(KEY.installmentAmount))
  const monthlyInterest = parseNumber(search.get(KEY.monthlyInterest))
  const installments = parseNumber(search.get(KEY.installments))
  const cashback = parseNumber(search.get(KEY.cashback))
  const cashbackOnCash = parseBool01(search.get(KEY.cashbackOnCash))
  const rewardModeRaw = search.get(KEY.rewardMode)
  const pointsUnitRaw = search.get(KEY.pointsUnit)
  const pointsRate = parseNumber(search.get(KEY.pointsRate))
  const usdToBrl = parseNumber(search.get(KEY.usdToBrl))
  const milheiro = parseNumber(search.get(KEY.milheiro))
  const firstDays = parseNumber(search.get(KEY.firstDays))
  const inv = search.get(KEY.investment)
  const cdiAnnual = parseNumber(search.get(KEY.cdiAnnual))
  const cdiPercent = parseNumber(search.get(KEY.cdiPercent))
  const annualRate = parseNumber(search.get(KEY.annualRate))
  const taxRaw = search.get(KEY.taxRegime)
  const fixedIr = parseNumber(search.get(KEY.fixedIr))
  const useCdiLink = parseBool01(search.get(KEY.useCdiLink))
  const applyIof = parseBool01(search.get(KEY.applyIof))
  const prepaymentEnabled = parseBool01(search.get(KEY.prepayment))
  const prepaymentRate = parseNumber(search.get(KEY.prepaymentRate))

  if (price !== undefined) {
    const clamped = clamp(price, 0.01, 10_000_000)
    if (next.mode === 'list-plus-discount') {
      next.listPrice = clamped
    } else {
      next.cashPrice = clamped
    }
  }

  if (discount !== undefined) {
    next.cashDiscountPercent = clamp(discount, 0, 100)
  }
  if (total !== undefined) {
    next.totalInstallmentPrice = clamp(total, 0.01, 10_000_000)
  }
  if (installmentAmount !== undefined) {
    next.installmentAmount = clamp(installmentAmount, 0.01, 10_000_000)
  }
  if (monthlyInterest !== undefined) {
    next.monthlyInterestRate = clamp(monthlyInterest, -50, 100)
  }
  if (installments !== undefined) {
    next.installments = Math.round(clamp(installments, 1, 72))
  }
  if (cashback !== undefined) {
    next.cashbackPercent = clamp(cashback, 0, 100)
  }
  if (cashbackOnCash !== undefined) {
    next.applyCashbackOnCash = cashbackOnCash
  }
  if (rewardModeRaw === 'pts' || rewardModeRaw === 'points') {
    next.cardRewardMode = 'points'
  } else if (rewardModeRaw === 'cb' || rewardModeRaw === 'cashback') {
    next.cardRewardMode = 'cashback'
  }
  const decodedUnit = decodePointsUnit(pointsUnitRaw)
  if (decodedUnit) {
    next.pointsUnit = decodedUnit
  }
  if (pointsRate !== undefined) {
    next.pointsRate = clamp(pointsRate, 0, 100)
  }
  if (usdToBrl !== undefined) {
    next.usdToBrl = clamp(usdToBrl, 0, 100)
  }
  if (milheiro !== undefined) {
    next.valuePerThousandPoints = clamp(milheiro, 0, 10_000)
  }
  if (firstDays !== undefined) {
    next.firstInstallmentDays = Math.round(clamp(firstDays, 1, 90))
  }

  if (inv) {
    const preset = getInvestmentPreset(inv)
    if (preset) {
      next.investmentPresetId = preset.id
      // Apply preset defaults only when the caller did not override rate/IR.
      if (useCdiLink === undefined && annualRate === undefined && cdiPercent === undefined) {
        next.useCdiLink = preset.annualRatePercent === undefined
        next.cdiPercent = preset.cdiPercent ?? next.cdiPercent
        next.annualRatePercent =
          preset.annualRatePercent ?? next.annualRatePercent
      }
      if (taxRaw === null) {
        next.taxRegime = preset.taxRegime
        if (preset.fixedIrPercent !== undefined) {
          next.fixedIrPercent = preset.fixedIrPercent
        }
      }
    }
  }

  if (cdiAnnual !== undefined) {
    next.cdiAnnualPercent = clamp(cdiAnnual, 0, 100)
  } else {
    next.cdiAnnualPercent = clamp(
      next.cdiAnnualPercent,
      0,
      100,
    ) || DEFAULT_CDI_ANNUAL_PERCENT
  }

  if (useCdiLink !== undefined) {
    next.useCdiLink = useCdiLink
  } else if (annualRate !== undefined && cdiPercent === undefined) {
    next.useCdiLink = false
  } else if (cdiPercent !== undefined) {
    next.useCdiLink = true
  }

  if (cdiPercent !== undefined) {
    next.cdiPercent = clamp(cdiPercent, 0, 500)
  }
  if (annualRate !== undefined) {
    next.annualRatePercent = clamp(annualRate, 0, 100)
  }

  if (taxRaw && isTaxRegime(taxRaw)) {
    next.taxRegime = taxRaw
  }
  if (fixedIr !== undefined) {
    next.fixedIrPercent = clamp(fixedIr, 0, 100)
  }
  if (applyIof !== undefined) {
    next.applyIof = applyIof
  }
  if (prepaymentEnabled !== undefined) {
    next.prepaymentEnabled = prepaymentEnabled
  }
  if (prepaymentRate !== undefined) {
    next.prepaymentAnnualDiscountPercent = clamp(prepaymentRate, 0, 100)
  }

  // Keep derived list/cash fields coherent for mode switches in the UI.
  if (next.mode === 'list-plus-discount') {
    next.cashPrice =
      next.listPrice * (1 - next.cashDiscountPercent / 100)
    next.totalInstallmentPrice = next.listPrice
    next.installmentAmount = next.listPrice / next.installments
  }

  return next
}

/** True when the search string carries at least one known calculator key. */
export function hasSimulationQuery(
  params: URLSearchParams | string,
): boolean {
  const search =
    typeof params === 'string' ? new URLSearchParams(params) : params
  return Object.values(KEY).some((key) => search.has(key))
}

/**
 * True when the shared URL explicitly sets the CDI reference (`cdi`) or a
 * custom annual rate (`rate`). BCB auto-apply must not overwrite these.
 */
export function hasExplicitRateQuery(
  params: URLSearchParams | string,
): boolean {
  const search =
    typeof params === 'string' ? new URLSearchParams(params) : params
  return search.has(KEY.cdiAnnual) || search.has(KEY.annualRate)
}

function num(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined
}

function bool(value: unknown): boolean | undefined {
  return typeof value === 'boolean' ? value : undefined
}

/**
 * Validate a loosely-typed stored object into a clamped CalculatorFormState.
 * Used by localStorage restore so mode-specific fields survive round-trips.
 */
export function sanitizeFormState(
  input: unknown,
  defaults: CalculatorFormState = createDefaultFormState(),
): CalculatorFormState | null {
  if (!input || typeof input !== 'object') return null
  const record = input as Record<string, unknown>
  const next: CalculatorFormState = { ...defaults }

  if (typeof record.mode === 'string' && isMode(record.mode)) {
    next.mode = record.mode
  }

  const listPrice = num(record.listPrice)
  const cashPrice = num(record.cashPrice)
  const cashDiscountPercent = num(record.cashDiscountPercent)
  const totalInstallmentPrice = num(record.totalInstallmentPrice)
  const installmentAmount = num(record.installmentAmount)
  const monthlyInterestRate = num(record.monthlyInterestRate)
  const installments = num(record.installments)
  const cashbackPercent = num(record.cashbackPercent)
  const applyCashbackOnCash = bool(record.applyCashbackOnCash)
  const pointsRate = num(record.pointsRate)
  const usdToBrl = num(record.usdToBrl)
  const valuePerThousandPoints = num(record.valuePerThousandPoints)
  const firstInstallmentDays = num(record.firstInstallmentDays)
  const cdiAnnualPercent = num(record.cdiAnnualPercent)
  const cdiPercent = num(record.cdiPercent)
  const annualRatePercent = num(record.annualRatePercent)
  const fixedIrPercent = num(record.fixedIrPercent)
  const useCdiLink = bool(record.useCdiLink)
  const applyIof = bool(record.applyIof)
  const prepaymentEnabled = bool(record.prepaymentEnabled)
  const prepaymentAnnualDiscountPercent = num(
    record.prepaymentAnnualDiscountPercent,
  )

  if (listPrice !== undefined) next.listPrice = clamp(listPrice, 0.01, 10_000_000)
  if (cashPrice !== undefined) next.cashPrice = clamp(cashPrice, 0.01, 10_000_000)
  if (cashDiscountPercent !== undefined) {
    next.cashDiscountPercent = clamp(cashDiscountPercent, 0, 100)
  }
  if (totalInstallmentPrice !== undefined) {
    next.totalInstallmentPrice = clamp(totalInstallmentPrice, 0.01, 10_000_000)
  }
  if (installmentAmount !== undefined) {
    next.installmentAmount = clamp(installmentAmount, 0.01, 10_000_000)
  }
  if (monthlyInterestRate !== undefined) {
    next.monthlyInterestRate = clamp(monthlyInterestRate, -50, 100)
  }
  if (installments !== undefined) {
    next.installments = Math.round(clamp(installments, 1, 72))
  }
  if (cashbackPercent !== undefined) {
    next.cashbackPercent = clamp(cashbackPercent, 0, 100)
  }
  if (applyCashbackOnCash !== undefined) {
    next.applyCashbackOnCash = applyCashbackOnCash
  }
  if (record.cardRewardMode === 'points' || record.cardRewardMode === 'cashback') {
    next.cardRewardMode = record.cardRewardMode
  }
  if (typeof record.pointsUnit === 'string' && isPointsUnit(record.pointsUnit)) {
    next.pointsUnit = record.pointsUnit
  }
  if (pointsRate !== undefined) {
    next.pointsRate = clamp(pointsRate, 0, 100)
  }
  if (usdToBrl !== undefined) {
    next.usdToBrl = clamp(usdToBrl, 0, 100)
  }
  if (valuePerThousandPoints !== undefined) {
    next.valuePerThousandPoints = clamp(valuePerThousandPoints, 0, 10_000)
  }
  if (firstInstallmentDays !== undefined) {
    next.firstInstallmentDays = Math.round(clamp(firstInstallmentDays, 1, 90))
  }

  if (typeof record.investmentPresetId === 'string') {
    const preset = getInvestmentPreset(record.investmentPresetId)
    if (preset) next.investmentPresetId = preset.id
  }

  if (cdiAnnualPercent !== undefined) {
    next.cdiAnnualPercent = clamp(cdiAnnualPercent, 0, 100)
  }
  if (cdiPercent !== undefined) next.cdiPercent = clamp(cdiPercent, 0, 500)
  if (annualRatePercent !== undefined) {
    next.annualRatePercent = clamp(annualRatePercent, 0, 100)
  }
  if (typeof record.taxRegime === 'string' && isTaxRegime(record.taxRegime)) {
    next.taxRegime = record.taxRegime
  }
  if (fixedIrPercent !== undefined) {
    next.fixedIrPercent = clamp(fixedIrPercent, 0, 100)
  }
  if (useCdiLink !== undefined) next.useCdiLink = useCdiLink
  if (applyIof !== undefined) next.applyIof = applyIof
  if (prepaymentEnabled !== undefined) {
    next.prepaymentEnabled = prepaymentEnabled
  }
  if (prepaymentAnnualDiscountPercent !== undefined) {
    next.prepaymentAnnualDiscountPercent = clamp(
      prepaymentAnnualDiscountPercent,
      0,
      100,
    )
  }

  return next
}

export function readStoredSimulation(): CalculatorFormState | null {
  try {
    const raw = localStorage.getItem(SIMULATION_STORAGE_KEY)
    if (!raw) return null
    return sanitizeFormState(JSON.parse(raw))
  } catch {
    return null
  }
}

export function persistSimulation(state: CalculatorFormState): void {
  try {
    localStorage.setItem(SIMULATION_STORAGE_KEY, JSON.stringify(state))
  } catch {
    /* ignore blocked / quota errors */
  }
}

/**
 * Resolve initial form state: URL query params win over localStorage.
 * Falls back to defaults when neither is present / usable.
 */
export function resolveInitialFormState(
  search: string | URLSearchParams = typeof window !== 'undefined'
    ? window.location.search
    : '',
  options?: {
    readStorage?: () => CalculatorFormState | null
    defaults?: CalculatorFormState
  },
): CalculatorFormState {
  const defaults = options?.defaults ?? createDefaultFormState()
  const params =
    typeof search === 'string' ? new URLSearchParams(search) : search

  if (hasSimulationQuery(params)) {
    return decodeFormState(params, defaults)
  }

  const stored = (options?.readStorage ?? readStoredSimulation)()
  return stored ?? defaults
}

/**
 * Build an absolute shareable URL for the current simulation.
 * Omits default values so the query string stays short.
 */
export function buildShareUrl(
  state: CalculatorFormState,
  options?: {
    origin?: string
    pathname?: string
    defaults?: CalculatorFormState
  },
): string {
  const origin =
    options?.origin ??
    (typeof window !== 'undefined' ? window.location.origin : '')
  const pathname =
    options?.pathname ??
    (typeof window !== 'undefined' ? window.location.pathname : '/')
  const params = encodeFormState(state, options?.defaults)
  const query = params.toString()
  const base = `${origin}${pathname}`
  return query ? `${base}?${query}` : base
}
