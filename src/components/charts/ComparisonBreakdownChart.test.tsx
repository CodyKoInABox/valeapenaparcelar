import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { calculate } from '../../engine'
import {
  createDefaultFormState,
  formToCashback,
  formToInvestment,
  formToOptions,
  formToPurchase,
} from '../../lib/calculatorDefaults'
import { ComparisonBreakdownChart } from './ComparisonBreakdownChart'

function defaultResult() {
  const state = createDefaultFormState()
  return calculate({
    purchase: formToPurchase(state),
    investment: formToInvestment(state),
    cashback: formToCashback(state),
    options: formToOptions(state),
  })
}

function resultWithIof() {
  const state = {
    ...createDefaultFormState(),
    firstInstallmentDays: 15,
    applyIof: true,
  }
  return calculate({
    purchase: formToPurchase(state),
    investment: formToInvestment(state),
    cashback: formToCashback(state),
    options: formToOptions(state),
  })
}

describe('ComparisonBreakdownChart', () => {
  it('renderiza barras para as métricas de comparação', () => {
    render(<ComparisonBreakdownChart result={defaultResult()} />)

    expect(screen.getByTestId('comparison-breakdown-chart')).toBeInTheDocument()
    expect(screen.getByTestId('comparison-breakdown-svg')).toBeInTheDocument()
    expect(screen.getByTestId('comparison-row-effectiveCost')).toBeInTheDocument()
    expect(screen.getByTestId('comparison-row-grossYield')).toBeInTheDocument()
    expect(screen.queryByTestId('comparison-row-iofPaid')).not.toBeInTheDocument()
    expect(screen.getByTestId('comparison-row-irPaid')).toBeInTheDocument()
    expect(screen.getByTestId('comparison-row-cashback')).toBeInTheDocument()
    expect(screen.getByTestId('comparison-row-netAdvantage')).toBeInTheDocument()
  })

  it('mostra IOF pago quando totalIofPaid > 0', () => {
    const result = resultWithIof()
    expect(result.totalIofPaid).toBeGreaterThan(0)
    render(<ComparisonBreakdownChart result={result} />)
    expect(screen.getByTestId('comparison-row-iofPaid')).toBeInTheDocument()
  })

  it('abre tooltip ao focar uma métrica', () => {
    render(<ComparisonBreakdownChart result={defaultResult()} />)

    fireEvent.focus(screen.getByTestId('comparison-focus-grossYield'))

    const tooltip = screen.getByTestId('comparison-chart-tooltip')
    expect(tooltip).toHaveTextContent(/Rendimento bruto/)
    expect(tooltip).toHaveTextContent(/À vista/)
    expect(tooltip).toHaveTextContent(/Parcelado/)
  })
})
