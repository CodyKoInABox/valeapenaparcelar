import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { calculate } from '../engine'
import {
  createDefaultFormState,
  formToCashback,
  formToInvestment,
  formToOptions,
  formToPurchase,
} from '../lib/calculatorDefaults'
import { InstallmentSensitivity } from './InstallmentSensitivity'

describe('InstallmentSensitivity', () => {
  it('mostra chips/linhas para parcelas-chave e a atual', () => {
    const state = createDefaultFormState()
    const result = calculate({
      purchase: formToPurchase(state),
      investment: formToInvestment(state),
      cashback: formToCashback(state),
      options: formToOptions(state),
    })

    render(
      <InstallmentSensitivity
        state={state}
        currentResult={result}
        onSelectInstallments={vi.fn()}
      />,
    )

    expect(screen.getByTestId('installment-sensitivity')).toBeInTheDocument()
    for (const n of [2, 3, 6, 10, 12, 18, 24]) {
      expect(screen.getByTestId(`sensitivity-${n}`)).toBeInTheDocument()
    }
    expect(screen.getByTestId('sensitivity-12')).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  it('chama onSelectInstallments ao clicar numa opção', async () => {
    const user = userEvent.setup()
    const onSelect = vi.fn()
    const state = createDefaultFormState()
    const result = calculate({
      purchase: formToPurchase(state),
      investment: formToInvestment(state),
      cashback: formToCashback(state),
      options: formToOptions(state),
    })

    render(
      <InstallmentSensitivity
        state={state}
        currentResult={result}
        onSelectInstallments={onSelect}
      />,
    )

    await user.click(screen.getByTestId('sensitivity-6'))
    expect(onSelect).toHaveBeenCalledWith(6)
  })
})
