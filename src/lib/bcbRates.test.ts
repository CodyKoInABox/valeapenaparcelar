import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  BCB_CACHE_TTL_MS,
  BCB_CDI_SERIES_ID,
  BCB_RATES_STORAGE_KEY,
  BCB_SELIC_SERIES_ID,
  CDI_SELIC_SPREAD_PP,
  fetchBcbSeriesObservation,
  fetchOfficialBcbRates,
  isCacheFresh,
  isPlausibleAnnualRate,
  parseBcbObservation,
  readCachedBcbRates,
  readFreshCachedBcbRates,
  referenceRateFromBcb,
  writeCachedBcbRates,
  type BcbRates,
} from './bcbRates'

function jsonResponse(body: unknown, ok = true, status = 200): Response {
  return {
    ok,
    status,
    json: async () => body,
  } as Response
}

function memoryStorage(seed?: Record<string, string>): Storage {
  const map = new Map<string, string>(Object.entries(seed ?? {}))
  return {
    get length() {
      return map.size
    },
    clear: () => map.clear(),
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      map.set(key, value)
    },
    removeItem: (key: string) => {
      map.delete(key)
    },
    key: (index: number) => [...map.keys()][index] ?? null,
  }
}

const sampleRates: BcbRates = {
  cdiAnnualPercent: 13.65,
  cdiDate: '17/12/2026',
  selicAnnualPercent: 13.75,
  selicDate: '18/12/2026',
  fetchedAt: 1_700_000_000_000,
}

describe('parseBcbObservation', () => {
  it('parses the official SGS payload shape', () => {
    expect(
      parseBcbObservation([{ data: '17/12/2026', valor: '14.65' }]),
    ).toEqual({ date: '17/12/2026', value: 14.65 })
  })

  it('accepts numeric valor and comma decimals', () => {
    expect(
      parseBcbObservation([{ data: '01/01/2026', valor: 13.5 }]),
    ).toEqual({ date: '01/01/2026', value: 13.5 })
    expect(
      parseBcbObservation([{ data: '01/01/2026', valor: '13,65' }]),
    ).toEqual({ date: '01/01/2026', value: 13.65 })
  })

  it('rejects malformed payloads and out-of-bounds rates', () => {
    expect(parseBcbObservation(null)).toBeNull()
    expect(parseBcbObservation([])).toBeNull()
    expect(parseBcbObservation([{ data: 'bad', valor: '10' }])).toBeNull()
    expect(parseBcbObservation([{ data: '01/01/2026', valor: 'nope' }])).toBeNull()
    expect(parseBcbObservation([{ data: '01/01/2026', valor: '0' }])).toBeNull()
    expect(parseBcbObservation([{ data: '01/01/2026', valor: '100' }])).toBeNull()
    expect(parseBcbObservation([{ data: '01/01/2026', valor: '-1' }])).toBeNull()
  })
})

describe('isPlausibleAnnualRate / cache helpers', () => {
  it('validates sensible annual rate bounds', () => {
    expect(isPlausibleAnnualRate(13.65)).toBe(true)
    expect(isPlausibleAnnualRate(0)).toBe(false)
    expect(isPlausibleAnnualRate(100)).toBe(false)
    expect(isPlausibleAnnualRate(Number.NaN)).toBe(false)
  })

  it('reports cache freshness from fetchedAt + TTL', () => {
    expect(isCacheFresh(sampleRates, sampleRates.fetchedAt + 1_000)).toBe(true)
    expect(
      isCacheFresh(sampleRates, sampleRates.fetchedAt + BCB_CACHE_TTL_MS),
    ).toBe(false)
  })
})

describe('localStorage cache', () => {
  let storage: Storage

  beforeEach(() => {
    storage = memoryStorage()
  })

  it('round-trips a valid cache entry', () => {
    writeCachedBcbRates(sampleRates, storage)
    expect(readCachedBcbRates(storage)).toEqual(sampleRates)
    expect(storage.getItem(BCB_RATES_STORAGE_KEY)).toContain('13.65')
  })

  it('returns null for corrupt / incomplete cache payloads', () => {
    storage.setItem(BCB_RATES_STORAGE_KEY, '{')
    expect(readCachedBcbRates(storage)).toBeNull()

    storage.setItem(
      BCB_RATES_STORAGE_KEY,
      JSON.stringify({ ...sampleRates, cdiAnnualPercent: 0 }),
    )
    expect(readCachedBcbRates(storage)).toBeNull()
  })

  it('readFreshCachedBcbRates respects TTL', () => {
    writeCachedBcbRates(sampleRates, storage)
    expect(
      readFreshCachedBcbRates(sampleRates.fetchedAt + 60_000, storage),
    ).toEqual(sampleRates)
    expect(
      readFreshCachedBcbRates(
        sampleRates.fetchedAt + BCB_CACHE_TTL_MS + 1,
        storage,
      ),
    ).toBeNull()
  })
})

describe('fetchBcbSeriesObservation', () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('returns the parsed observation on success', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(
      jsonResponse([{ data: '17/12/2026', valor: '13.65' }]),
    )
    await expect(
      fetchBcbSeriesObservation(BCB_CDI_SERIES_ID, { fetchImpl }),
    ).resolves.toEqual({ date: '17/12/2026', value: 13.65 })
    expect(fetchImpl).toHaveBeenCalledWith(
      expect.stringContaining(`bcdata.sgs.${BCB_CDI_SERIES_ID}`),
      expect.objectContaining({ method: 'GET' }),
    )
  })

  it('returns null on HTTP / network / malformed payload', async () => {
    await expect(
      fetchBcbSeriesObservation(BCB_CDI_SERIES_ID, {
        fetchImpl: vi.fn().mockResolvedValue(jsonResponse({}, false, 500)),
      }),
    ).resolves.toBeNull()

    await expect(
      fetchBcbSeriesObservation(BCB_CDI_SERIES_ID, {
        fetchImpl: vi.fn().mockRejectedValue(new TypeError('Failed to fetch')),
      }),
    ).resolves.toBeNull()

    await expect(
      fetchBcbSeriesObservation(BCB_CDI_SERIES_ID, {
        fetchImpl: vi
          .fn()
          .mockResolvedValue(jsonResponse([{ data: 'x', valor: '10' }])),
      }),
    ).resolves.toBeNull()
  })

  it('aborts via timeout and returns null', async () => {
    vi.useFakeTimers()
    const fetchImpl = vi.fn(
      (_url: string, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => {
            reject(new DOMException('Aborted', 'AbortError'))
          })
        }),
    )

    const pending = fetchBcbSeriesObservation(BCB_SELIC_SERIES_ID, {
      fetchImpl: fetchImpl as unknown as typeof fetch,
      timeoutMs: 50,
    })

    await vi.advanceTimersByTimeAsync(60)
    await expect(pending).resolves.toBeNull()
  })
})

describe('fetchOfficialBcbRates', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('happy path: fetches both series and caches the result', async () => {
    const storage = memoryStorage()
    const fetchImpl = vi.fn(async (url: string) => {
      if (String(url).includes(String(BCB_CDI_SERIES_ID))) {
        return jsonResponse([{ data: '17/12/2026', valor: '13.65' }])
      }
      if (String(url).includes(String(BCB_SELIC_SERIES_ID))) {
        return jsonResponse([{ data: '18/12/2026', valor: '13.75' }])
      }
      return jsonResponse([], false, 404)
    })

    const now = 1_800_000_000_000
    const rates = await fetchOfficialBcbRates({
      fetchImpl: fetchImpl as unknown as typeof fetch,
      storage,
      now,
      skipCacheRead: true,
    })

    expect(rates).toEqual({
      cdiAnnualPercent: 13.65,
      cdiDate: '17/12/2026',
      selicAnnualPercent: 13.75,
      selicDate: '18/12/2026',
      fetchedAt: now,
    })
    expect(readCachedBcbRates(storage)).toEqual(rates)
    expect(fetchImpl).toHaveBeenCalledTimes(2)
  })

  it('returns fresh cache without hitting the network', async () => {
    const storage = memoryStorage()
    writeCachedBcbRates(sampleRates, storage)
    const fetchImpl = vi.fn()

    const rates = await fetchOfficialBcbRates({
      fetchImpl: fetchImpl as unknown as typeof fetch,
      storage,
      now: sampleRates.fetchedAt + 1_000,
    })

    expect(rates).toEqual(sampleRates)
    expect(fetchImpl).not.toHaveBeenCalled()
  })

  it('falls back to Selic − spread when only Selic succeeds', async () => {
    const storage = memoryStorage()
    const fetchImpl = vi.fn(async (url: string) => {
      if (String(url).includes(String(BCB_SELIC_SERIES_ID))) {
        return jsonResponse([{ data: '18/12/2026', valor: '13.75' }])
      }
      throw new TypeError('offline')
    })

    const rates = await fetchOfficialBcbRates({
      fetchImpl: fetchImpl as unknown as typeof fetch,
      storage,
      now: 2_000,
      skipCacheRead: true,
    })

    expect(rates).toEqual({
      cdiAnnualPercent: 13.75 - CDI_SELIC_SPREAD_PP,
      cdiDate: '18/12/2026',
      selicAnnualPercent: 13.75,
      selicDate: '18/12/2026',
      fetchedAt: 2_000,
    })
  })

  it('falls back to CDI + spread when only CDI succeeds', async () => {
    const storage = memoryStorage()
    const fetchImpl = vi.fn(async (url: string) => {
      if (String(url).includes(String(BCB_CDI_SERIES_ID))) {
        return jsonResponse([{ data: '17/12/2026', valor: '13.65' }])
      }
      return jsonResponse([{ data: 'bad', valor: 'x' }])
    })

    const rates = await fetchOfficialBcbRates({
      fetchImpl: fetchImpl as unknown as typeof fetch,
      storage,
      now: 3_000,
      skipCacheRead: true,
    })

    expect(rates).toEqual({
      cdiAnnualPercent: 13.65,
      cdiDate: '17/12/2026',
      selicAnnualPercent: 13.65 + CDI_SELIC_SPREAD_PP,
      selicDate: '17/12/2026',
      fetchedAt: 3_000,
    })
  })

  it('returns null when both series fail (timeout / network / bad payload)', async () => {
    const storage = memoryStorage()
    const fetchImpl = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'))

    await expect(
      fetchOfficialBcbRates({
        fetchImpl: fetchImpl as unknown as typeof fetch,
        storage,
        now: 4_000,
        skipCacheRead: true,
      }),
    ).resolves.toBeNull()

    expect(readCachedBcbRates(storage)).toBeNull()
  })

  it('refetches when the cache entry is expired', async () => {
    const storage = memoryStorage()
    writeCachedBcbRates(sampleRates, storage)

    const fetchImpl = vi.fn(async (url: string) => {
      if (String(url).includes(String(BCB_CDI_SERIES_ID))) {
        return jsonResponse([{ data: '19/12/2026', valor: '13.40' }])
      }
      return jsonResponse([{ data: '19/12/2026', valor: '13.50' }])
    })

    const now = sampleRates.fetchedAt + BCB_CACHE_TTL_MS + 5
    const rates = await fetchOfficialBcbRates({
      fetchImpl: fetchImpl as unknown as typeof fetch,
      storage,
      now,
    })

    expect(rates?.cdiAnnualPercent).toBe(13.4)
    expect(rates?.selicAnnualPercent).toBe(13.5)
    expect(rates?.fetchedAt).toBe(now)
    expect(fetchImpl).toHaveBeenCalledTimes(2)
  })
})

describe('referenceRateFromBcb', () => {
  it('uses Selic for tesouro-selic and CDI otherwise', () => {
    expect(referenceRateFromBcb(sampleRates, 'tesouro-selic')).toEqual({
      annualPercent: 13.75,
      date: '18/12/2026',
      kind: 'selic',
    })
    expect(referenceRateFromBcb(sampleRates, 'cdb-100-cdi')).toEqual({
      annualPercent: 13.65,
      date: '17/12/2026',
      kind: 'cdi',
    })
  })
})
