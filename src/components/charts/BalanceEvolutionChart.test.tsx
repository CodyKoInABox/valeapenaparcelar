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
import { BalanceEvolutionChart } from './BalanceEvolutionChart'

function defaultResult() {
  const state = createDefaultFormState()
  return calculate({
    purchase: formToPurchase(state),
    investment: formToInvestment(state),
    cashback: formToCashback(state),
    options: formToOptions(state),
  })
}

describe('BalanceEvolutionChart', () => {
  it('renderiza o SVG e um ponto por mês do cronograma', () => {
    const result = defaultResult()
    render(<BalanceEvolutionChart result={result} />)

    expect(screen.getByTestId('balance-evolution-chart')).toBeInTheDocument()
    expect(screen.getByTestId('balance-evolution-svg')).toBeInTheDocument()
    expect(screen.getByTestId('balance-positive-area')).toBeInTheDocument()

    for (const row of result.monthlySchedule) {
      expect(screen.getByTestId(`balance-point-${row.month}`)).toBeInTheDocument()
    }
  })

  it('mostra tooltip ao focar um ponto do gráfico', () => {
    const result = defaultResult()
    render(<BalanceEvolutionChart result={result} />)

    expect(screen.queryByTestId('balance-chart-tooltip')).not.toBeInTheDocument()

    fireEvent.focus(screen.getByTestId('balance-point-1'))

    const tooltip = screen.getByTestId('balance-chart-tooltip')
    expect(tooltip).toBeInTheDocument()
    expect(tooltip).toHaveTextContent(/Mês 1/)
    expect(tooltip).toHaveTextContent(/Saldo/)
    expect(tooltip).toHaveTextContent(/Rend\. bruto/)
    expect(tooltip).toHaveTextContent(/IR/)
    expect(tooltip).toHaveTextContent(/Cashback/)
    expect(tooltip).toHaveTextContent(/Parcela/)
  })
})
