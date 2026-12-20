import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { calculate } from '../engine'
import {
  createDefaultFormState,
  formToCashback,
  formToInvestment,
  formToOptions,
  formToPurchase,
} from '../lib/calculatorDefaults'
import * as clipboard from '../lib/clipboard'
import { buildScheduleCsv } from '../lib/scheduleCsv'
import { MonthlyScheduleTable } from './MonthlyScheduleTable'

function resultWithInstallments(installments: number) {
  const state = { ...createDefaultFormState(), installments }
  return calculate({
    purchase: formToPurchase(state),
    investment: formToInvestment(state),
    cashback: formToCashback(state),
    options: formToOptions(state),
  })
}

describe('MonthlyScheduleTable', () => {
  beforeEach(() => {
    vi.spyOn(clipboard, 'copyText').mockResolvedValue(true)
  })

  it('lista linhas do cronograma e totais no rodapé', () => {
    const result = resultWithInstallments(6)
    render(<MonthlyScheduleTable result={result} />)

    expect(screen.getByTestId('monthly-schedule-table')).toBeInTheDocument()
    expect(screen.getByTestId('schedule-row-0')).toBeInTheDocument()
    expect(screen.getByTestId('schedule-row-1')).toBeInTheDocument()
    expect(screen.getByTestId('schedule-row-6')).toBeInTheDocument()

    const totals = screen.getByTestId('schedule-totals')
    expect(within(totals).getByText(/Totais/i)).toBeInTheDocument()
  })

  it('recolhe planos longos e permite expandir todos os meses', async () => {
    const user = userEvent.setup()
    const result = resultWithInstallments(24)
    render(<MonthlyScheduleTable result={result} />)

    expect(screen.getByTestId('schedule-row-12')).toBeInTheDocument()
    expect(screen.queryByTestId('schedule-row-13')).not.toBeInTheDocument()

    const toggle = screen.getByTestId('schedule-expand-toggle')
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(toggle).toHaveTextContent(/Mostrar todos os 24 meses/)

    await user.click(toggle)

    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByTestId('schedule-row-24')).toBeInTheDocument()
    expect(toggle).toHaveTextContent(/Recolher/)
  })

  it('copia CSV com separador ; e feedback Copiado!', async () => {
    const user = userEvent.setup()
    const result = resultWithInstallments(3)
    render(<MonthlyScheduleTable result={result} />)

    await user.click(screen.getByTestId('copy-csv-button'))

    expect(clipboard.copyText).toHaveBeenCalledTimes(1)
    expect(clipboard.copyText).toHaveBeenCalledWith(
      buildScheduleCsv(result.monthlySchedule, result.rewardSummary),
    )
    expect(await screen.findByText('Copiado!')).toBeInTheDocument()
  })

  it('oculta coluna IOF quando totalIofPaid é zero', () => {
    const result = resultWithInstallments(6)
    expect(result.totalIofPaid).toBe(0)
    render(<MonthlyScheduleTable result={result} />)
    expect(screen.queryByTestId('schedule-iof-header')).not.toBeInTheDocument()
  })

  it('mostra coluna e badge IOF quando a 1ª fatura é antes do dia 30', () => {
    const state = {
      ...createDefaultFormState(),
      installments: 3,
      firstInstallmentDays: 15,
      applyIof: true,
    }
    const result = calculate({
      purchase: formToPurchase(state),
      investment: formToInvestment(state),
      cashback: formToCashback(state),
      options: formToOptions(state),
    })
    expect(result.totalIofPaid).toBeGreaterThan(0)
    render(<MonthlyScheduleTable result={result} />)

    expect(screen.getByTestId('schedule-iof-header')).toBeInTheDocument()
    expect(
      within(screen.getByTestId('schedule-row-1')).getByText('IOF'),
    ).toBeInTheDocument()
  })
})
