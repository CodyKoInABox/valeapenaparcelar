import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Calculator } from './Calculator'
import {
  BCB_RATES_STORAGE_KEY,
  type BcbRates,
} from '../../lib/bcbRates'
import { DEFAULT_CDI_ANNUAL_PERCENT } from '../../engine'

const official: BcbRates = {
  cdiAnnualPercent: 13.65,
  cdiDate: '17/12/2026',
  selicAnnualPercent: 13.75,
  selicDate: '18/12/2026',
  fetchedAt: Date.now(),
}

function stubBcbFetch(rates: BcbRates = official) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string | URL) => {
      const href = String(url)
      if (href.includes('4389')) {
        return {
          ok: true,
          json: async () => [
            { data: rates.cdiDate, valor: String(rates.cdiAnnualPercent) },
          ],
        } as Response
      }
      if (href.includes('432')) {
        return {
          ok: true,
          json: async () => [
            { data: rates.selicDate, valor: String(rates.selicAnnualPercent) },
          ],
        } as Response
      }
      return { ok: false, status: 404, json: async () => [] } as Response
    }),
  )
}

describe('Investment section · BCB rates', () => {
  beforeEach(() => {
    localStorage.clear()
    window.history.replaceState({}, '', '/')
  })

  it('auto-applies the official CDI on a fresh default visit', async () => {
    stubBcbFetch()
    render(<Calculator />)

    await waitFor(() => {
      expect(screen.getByTestId('bcb-rates-live')).toBeInTheDocument()
    })

    const cdiField = screen.getByRole('textbox', {
      name: /cdi de referência/i,
    })
    await waitFor(() => {
      expect(cdiField).toHaveValue('13,65')
    })

    expect(screen.getByTestId('bcb-rates-live')).toHaveTextContent(
      /17\/12\/2026/,
    )
    expect(screen.getByTestId('bcb-rates-refresh')).toBeInTheDocument()
    expect(screen.queryByTestId('bcb-rates-apply')).not.toBeInTheDocument()
  })

  it('does not overwrite an explicit URL cdi param; offers apply instead', async () => {
    stubBcbFetch()
    window.history.replaceState({}, '', '/?cdi=12.5')
    render(<Calculator />)

    const cdiField = screen.getByRole('textbox', {
      name: /cdi de referência/i,
    })
    expect(cdiField).toHaveValue('12,50')

    await waitFor(() => {
      expect(screen.getByTestId('bcb-rates-apply')).toBeInTheDocument()
    })
    expect(screen.getByTestId('bcb-rates-apply')).toHaveTextContent(
      /Aplicar CDI BCB \(13,65%\)/,
    )
    expect(cdiField).toHaveValue('12,50')

    await userEvent.click(screen.getByTestId('bcb-rates-apply'))
    await waitFor(() => {
      expect(cdiField).toHaveValue('13,65')
    })
  })

  it('does not overwrite a manual CDI edit', async () => {
    stubBcbFetch()
    const user = userEvent.setup()
    render(<Calculator />)

    const cdiField = screen.getByRole('textbox', {
      name: /cdi de referência/i,
    })

    await user.clear(cdiField)
    await user.type(cdiField, '11,11')
    await user.tab()

    expect(cdiField).toHaveValue('11,11')

    await waitFor(() => {
      expect(screen.getByTestId('bcb-rates-apply')).toBeInTheDocument()
    })
    expect(cdiField).toHaveValue('11,11')
    expect(Number.parseFloat(
      (cdiField as HTMLInputElement).value.replace(',', '.'),
    )).not.toBe(DEFAULT_CDI_ANNUAL_PERCENT)
  })

  it('uses cached BCB rates without waiting on the network', async () => {
    localStorage.setItem(BCB_RATES_STORAGE_KEY, JSON.stringify(official))
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)

    render(<Calculator />)

    expect(screen.getByTestId('bcb-rates-live')).toHaveTextContent(
      /CDI 13,65% · Selic 13,75%/,
    )
    await waitFor(() => {
      expect(
        screen.getByRole('textbox', { name: /cdi de referência/i }),
      ).toHaveValue('13,65')
    })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('shows the offline fallback when BCB is unreachable', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockRejectedValue(new TypeError('Failed to fetch')),
    )
    render(<Calculator />)

    await waitFor(() => {
      expect(screen.getByTestId('bcb-rates-error')).toBeInTheDocument()
    })
    expect(screen.getByRole('button', { name: /tentar novamente/i })).toBeInTheDocument()
    expect(
      screen.getByRole('textbox', { name: /cdi de referência/i }),
    ).toHaveValue('14,75')
  })
})
