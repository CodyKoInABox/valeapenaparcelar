/**
 * Official CDI / Selic rates from Banco Central do Brasil (SGS JSON API).
 *
 * Series:
 * - 4389: Taxa CDI anualizada (base 252) — % a.a.
 * - 432:  Meta Selic definida pelo Copom — % a.a.
 *
 * Successful responses are cached in localStorage with a 6-hour TTL so the
 * calculator stays offline-resilient and never blocks first paint.
 */

export const BCB_RATES_STORAGE_KEY = 'vapp:bcb-rates:v1'
export const BCB_CACHE_TTL_MS = 6 * 60 * 60 * 1000
export const BCB_FETCH_TIMEOUT_MS = 6_000
/** Typical CDI ≈ Selic Meta − 0,10 p.p. when only one series is available. */
export const CDI_SELIC_SPREAD_PP = 0.1

export const BCB_CDI_SERIES_ID = 4389
export const BCB_SELIC_SERIES_ID = 432

export const BCB_CDI_URL =
  'https://api.bcb.gov.br/dados/serie/bcdata.sgs.4389/dados/ultimos/1?formato=json'
export const BCB_SELIC_URL =
  'https://api.bcb.gov.br/dados/serie/bcdata.sgs.432/dados/ultimos/1?formato=json'

export type BcbRates = {
  cdiAnnualPercent: number
  cdiDate: string
  selicAnnualPercent: number
  selicDate: string
  fetchedAt: number
}

export type BcbObservation = {
  date: string
  value: number
}

export type FetchOfficialBcbRatesOptions = {
  fetchImpl?: typeof fetch
  timeoutMs?: number
  now?: number
  /** When true, skip reading a fresh cache entry (still writes on success). */
  skipCacheRead?: boolean
  storage?: Pick<Storage, 'getItem' | 'setItem'> | null
}

type StorageLike = Pick<Storage, 'getItem' | 'setItem'>

function getDefaultStorage(): StorageLike | null {
  try {
    if (typeof localStorage === 'undefined') return null
    return localStorage
  } catch {
    return null
  }
}

/** Strict bounds for annual policy / money-market rates (% a.a.). */
export function isPlausibleAnnualRate(value: number): boolean {
  return Number.isFinite(value) && value > 0 && value < 100
}

const DATE_RE = /^\d{2}\/\d{2}\/\d{4}$/

/**
 * Parse a BCB SGS JSON payload shaped like
 * `[{"data":"DD/MM/YYYY","valor":"14.65"}]`.
 */
export function parseBcbObservation(payload: unknown): BcbObservation | null {
  if (!Array.isArray(payload) || payload.length === 0) return null
  const row = payload[0]
  if (!row || typeof row !== 'object') return null

  const data = (row as { data?: unknown }).data
  const valor = (row as { valor?: unknown }).valor
  if (typeof data !== 'string' || !DATE_RE.test(data)) return null

  const raw =
    typeof valor === 'number'
      ? valor
      : typeof valor === 'string'
        ? Number(valor.trim().replace(',', '.'))
        : Number.NaN

  if (!isPlausibleAnnualRate(raw)) return null
  return { date: data, value: raw }
}

export function isCacheFresh(
  rates: BcbRates,
  now: number = Date.now(),
  ttlMs: number = BCB_CACHE_TTL_MS,
): boolean {
  if (!Number.isFinite(rates.fetchedAt)) return false
  return now - rates.fetchedAt < ttlMs
}

function sanitizeCachedRates(raw: unknown): BcbRates | null {
  if (!raw || typeof raw !== 'object') return null
  const record = raw as Record<string, unknown>

  const cdiAnnualPercent = Number(record.cdiAnnualPercent)
  const selicAnnualPercent = Number(record.selicAnnualPercent)
  const fetchedAt = Number(record.fetchedAt)
  const cdiDate = record.cdiDate
  const selicDate = record.selicDate

  if (!isPlausibleAnnualRate(cdiAnnualPercent)) return null
  if (!isPlausibleAnnualRate(selicAnnualPercent)) return null
  if (!Number.isFinite(fetchedAt) || fetchedAt <= 0) return null
  if (typeof cdiDate !== 'string' || !DATE_RE.test(cdiDate)) return null
  if (typeof selicDate !== 'string' || !DATE_RE.test(selicDate)) return null

  return {
    cdiAnnualPercent,
    cdiDate,
    selicAnnualPercent,
    selicDate,
    fetchedAt,
  }
}

/** Read cached rates regardless of TTL (caller decides freshness). */
export function readCachedBcbRates(
  storage: StorageLike | null = getDefaultStorage(),
): BcbRates | null {
  if (!storage) return null
  try {
    const raw = storage.getItem(BCB_RATES_STORAGE_KEY)
    if (!raw) return null
    return sanitizeCachedRates(JSON.parse(raw))
  } catch {
    return null
  }
}

export function writeCachedBcbRates(
  rates: BcbRates,
  storage: StorageLike | null = getDefaultStorage(),
): void {
  if (!storage) return
  try {
    storage.setItem(BCB_RATES_STORAGE_KEY, JSON.stringify(rates))
  } catch {
    /* ignore quota / private-mode errors */
  }
}

export function readFreshCachedBcbRates(
  now: number = Date.now(),
  storage: StorageLike | null = getDefaultStorage(),
): BcbRates | null {
  const cached = readCachedBcbRates(storage)
  if (!cached || !isCacheFresh(cached, now)) return null
  return cached
}

function seriesUrl(seriesId: number): string {
  return `https://api.bcb.gov.br/dados/serie/bcdata.sgs.${seriesId}/dados/ultimos/1?formato=json`
}

/**
 * Fetch a single SGS series observation. Returns `null` on network, timeout,
 * HTTP, or payload errors — never throws.
 */
export async function fetchBcbSeriesObservation(
  seriesId: number,
  options: {
    fetchImpl?: typeof fetch
    signal?: AbortSignal
    timeoutMs?: number
  } = {},
): Promise<BcbObservation | null> {
  const fetchImpl = options.fetchImpl ?? fetch
  const timeoutMs = options.timeoutMs ?? BCB_FETCH_TIMEOUT_MS
  const controller = new AbortController()
  const onAbort = () => controller.abort()
  const external = options.signal

  if (external) {
    if (external.aborted) {
      controller.abort()
    } else {
      external.addEventListener('abort', onAbort, { once: true })
    }
  }

  const timer = setTimeout(() => controller.abort(), timeoutMs)

  try {
    const response = await fetchImpl(seriesUrl(seriesId), {
      method: 'GET',
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    })
    if (!response.ok) return null
    const payload: unknown = await response.json()
    return parseBcbObservation(payload)
  } catch {
    return null
  } finally {
    clearTimeout(timer)
    if (external) external.removeEventListener('abort', onAbort)
  }
}

function deriveCompanion(
  known: BcbObservation,
  kind: 'cdi-from-selic' | 'selic-from-cdi',
): BcbObservation {
  if (kind === 'cdi-from-selic') {
    const value = known.value - CDI_SELIC_SPREAD_PP
    return {
      date: known.date,
      value: isPlausibleAnnualRate(value) ? value : known.value,
    }
  }
  const value = known.value + CDI_SELIC_SPREAD_PP
  return {
    date: known.date,
    value: isPlausibleAnnualRate(value) ? value : known.value,
  }
}

/**
 * Load official CDI + Selic annual rates.
 *
 * Fresh localStorage cache wins immediately. Otherwise both series are
 * requested in parallel; a single success still yields a result via the
 * CDI ≈ Selic − 0,10% fallback. Total failure returns `null`.
 */
export async function fetchOfficialBcbRates(
  options: FetchOfficialBcbRatesOptions = {},
): Promise<BcbRates | null> {
  const now = options.now ?? Date.now()
  const storage =
    options.storage === undefined ? getDefaultStorage() : options.storage

  if (!options.skipCacheRead) {
    const fresh = readFreshCachedBcbRates(now, storage)
    if (fresh) return fresh
  }

  const fetchImpl = options.fetchImpl ?? fetch
  const timeoutMs = options.timeoutMs ?? BCB_FETCH_TIMEOUT_MS

  const [cdiObs, selicObs] = await Promise.all([
    fetchBcbSeriesObservation(BCB_CDI_SERIES_ID, { fetchImpl, timeoutMs }),
    fetchBcbSeriesObservation(BCB_SELIC_SERIES_ID, { fetchImpl, timeoutMs }),
  ])

  if (!cdiObs && !selicObs) return null

  const cdi = cdiObs ?? deriveCompanion(selicObs!, 'cdi-from-selic')
  const selic = selicObs ?? deriveCompanion(cdiObs!, 'selic-from-cdi')

  const rates: BcbRates = {
    cdiAnnualPercent: cdi.value,
    cdiDate: cdi.date,
    selicAnnualPercent: selic.value,
    selicDate: selic.date,
    fetchedAt: now,
  }

  writeCachedBcbRates(rates, storage)
  return rates
}

/** Prefer Selic for Tesouro Selic; CDI otherwise. */
export function referenceRateFromBcb(
  rates: BcbRates,
  investmentPresetId: string,
): { annualPercent: number; date: string; kind: 'cdi' | 'selic' } {
  if (investmentPresetId === 'tesouro-selic') {
    return {
      annualPercent: rates.selicAnnualPercent,
      date: rates.selicDate,
      kind: 'selic',
    }
  }
  return {
    annualPercent: rates.cdiAnnualPercent,
    date: rates.cdiDate,
    kind: 'cdi',
  }
}
