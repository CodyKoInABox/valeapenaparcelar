import { useCallback, useEffect, useRef, useState } from 'react'
import {
  fetchOfficialBcbRates,
  readFreshCachedBcbRates,
  type BcbRates,
} from '../lib/bcbRates'

export type BcbRatesUiStatus = 'idle' | 'loading' | 'ready' | 'error'

export type UseBcbRatesResult = {
  rates: BcbRates | null
  status: BcbRatesUiStatus
  /** True when the current `rates` came from a fresh localStorage hit. */
  fromCache: boolean
  refresh: () => Promise<void>
}

type InitialSnapshot = {
  rates: BcbRates | null
  fromCache: boolean
  status: BcbRatesUiStatus
}

function readInitialSnapshot(): InitialSnapshot {
  if (typeof window === 'undefined') {
    return { rates: null, fromCache: false, status: 'idle' }
  }
  const cached = readFreshCachedBcbRates()
  if (cached) {
    return { rates: cached, fromCache: true, status: 'ready' }
  }
  // Start in loading so the mount effect only updates from the async fetch.
  return { rates: null, fromCache: false, status: 'loading' }
}

/**
 * Load official BCB CDI/Selic rates without blocking first paint.
 *
 * Fresh cache → ready immediately. Otherwise a background fetch runs; failures
 * surface as `error` with `rates === null` so the UI keeps the default constant.
 */
export function useBcbRates(): UseBcbRatesResult {
  const [snapshot] = useState(readInitialSnapshot)
  const [rates, setRates] = useState<BcbRates | null>(snapshot.rates)
  const [fromCache, setFromCache] = useState(snapshot.fromCache)
  const [status, setStatus] = useState<BcbRatesUiStatus>(snapshot.status)
  const requestId = useRef(0)
  const hadFreshCache = snapshot.fromCache

  const refresh = useCallback(async () => {
    const id = ++requestId.current
    setStatus('loading')

    const next = await fetchOfficialBcbRates({ skipCacheRead: true })
    if (id !== requestId.current) return

    if (next) {
      setRates(next)
      setFromCache(false)
      setStatus('ready')
      return
    }

    setRates(null)
    setFromCache(false)
    setStatus('error')
  }, [])

  useEffect(() => {
    if (hadFreshCache) return

    let cancelled = false
    const id = ++requestId.current

    void fetchOfficialBcbRates().then((next) => {
      if (cancelled || id !== requestId.current) return
      if (next) {
        setRates(next)
        setFromCache(false)
        setStatus('ready')
      } else {
        setRates(null)
        setFromCache(false)
        setStatus('error')
      }
    })

    return () => {
      cancelled = true
    }
  }, [hadFreshCache])

  return { rates, status, fromCache, refresh }
}
