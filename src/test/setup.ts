import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, beforeEach } from 'vitest'

beforeEach(() => {
  localStorage.clear()
  // Ensure calculator tests start from defaults, not a leftover shared URL.
  window.history.replaceState({}, '', '/')
})

afterEach(() => {
  cleanup()
  localStorage.clear()
})
