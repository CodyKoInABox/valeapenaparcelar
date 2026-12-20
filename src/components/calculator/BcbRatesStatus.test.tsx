import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { BcbRatesStatus } from './BcbRatesStatus'
import type { BcbRates } from '../../lib/bcbRates'

const rates: BcbRates = {
  cdiAnnualPercent: 13.65,
  cdiDate: '17/12/2026',
  selicAnnualPercent: 13.75,
  selicDate: '18/12/2026',
  fetchedAt: 1,
}

describe('BcbRatesStatus', () => {
  it('shows loading copy while the first fetch is in flight', () => {
    render(
      <BcbRatesStatus
        rates={null}
        status="loading"
        onRefresh={() => undefined}
      />,
    )
    expect(screen.getByTestId('bcb-rates-loading')).toHaveTextContent(
      /buscando cdi no banco central/i,
    )
  })

  it('shows official rates, date, and refresh control when ready', async () => {
    const user = userEvent.setup()
    const onRefresh = vi.fn()
    render(
      <BcbRatesStatus
        rates={rates}
        status="ready"
        onRefresh={onRefresh}
      />,
    )

    expect(screen.getByTestId('bcb-rates-live')).toHaveTextContent(
      /Taxa oficial BCB: CDI 13,65% · Selic 13,75% \(17\/12\/2026\)/,
    )
    await user.click(screen.getByTestId('bcb-rates-refresh'))
    expect(onRefresh).toHaveBeenCalledTimes(1)
  })

  it('shows offline fallback with retry', async () => {
    const user = userEvent.setup()
    const onRefresh = vi.fn()
    render(
      <BcbRatesStatus
        rates={null}
        status="error"
        onRefresh={onRefresh}
      />,
    )

    expect(screen.getByTestId('bcb-rates-error')).toHaveTextContent(
      /usando taxa de referência padrão/i,
    )
    await user.click(screen.getByRole('button', { name: /tentar novamente/i }))
    expect(onRefresh).toHaveBeenCalledTimes(1)
  })

  it('renders the apply badge when provided', async () => {
    const user = userEvent.setup()
    const onApply = vi.fn()
    render(
      <BcbRatesStatus
        rates={rates}
        status="ready"
        onRefresh={() => undefined}
        applyLabel="Aplicar CDI BCB (13,65%)"
        onApply={onApply}
      />,
    )

    await user.click(screen.getByTestId('bcb-rates-apply'))
    expect(onApply).toHaveBeenCalledTimes(1)
  })
})
