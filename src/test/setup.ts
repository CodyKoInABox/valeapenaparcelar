import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, beforeEach, vi } from 'vitest'

beforeEach(() => {
  localStorage.clear()
  // Ensure calculator tests start from defaults, not a leftover shared URL.
  window.history.replaceState({}, '', '/')
  // Keep unit/UI tests offline-deterministic; suites that need BCB stub fetch themselves.
  vi.stubGlobal(
    'fetch',
    vi.fn().mockRejectedValue(new TypeError('Network unavailable in tests')),
  )
})

afterEach(() => {
  cleanup()
  localStorage.clear()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})
