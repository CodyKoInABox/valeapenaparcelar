import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { createDefaultFormState } from '../../lib/calculatorDefaults'
import { CashbackSection } from './CashbackSection'

describe('CashbackSection', () => {
  it('starts in cashback mode with percent chips', () => {
    const onChange = vi.fn()
    render(
      <CashbackSection state={createDefaultFormState()} onChange={onChange} />,
    )

    expect(screen.getByTestId('card-reward-mode-cashback')).toHaveAttribute(
      'aria-selected',
      'true',
    )
    expect(screen.getByRole('textbox', { name: /cashback do cartão/i })).toBeInTheDocument()
    expect(screen.queryByTestId('points-reward-controls')).not.toBeInTheDocument()
  })

  it('switches to pontos/milhas and shows live equivalence', async () => {
    const user = userEvent.setup()
    let state = createDefaultFormState()
    const onChange = vi.fn((patch: Partial<typeof state>) => {
      state = { ...state, ...patch }
    })

    const { rerender } = render(
      <CashbackSection state={state} onChange={onChange} />,
    )

    await user.click(screen.getByTestId('card-reward-mode-points'))
    expect(onChange).toHaveBeenCalledWith({ cardRewardMode: 'points' })

    rerender(
      <CashbackSection
        state={{ ...state, cardRewardMode: 'points' }}
        onChange={onChange}
      />,
    )

    expect(screen.getByTestId('points-reward-controls')).toBeInTheDocument()
    expect(screen.getByTestId('points-equivalence-summary')).toHaveTextContent(
      /1,00%/,
    )
    expect(
      screen.getByRole('checkbox', {
        name: /também ganho pontos\/milhas à vista/i,
      }),
    ).toBeInTheDocument()
  })

  it('toggles accrual base between US$ and R$', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(
      <CashbackSection
        state={{ ...createDefaultFormState(), cardRewardMode: 'points' }}
        onChange={onChange}
      />,
    )

    await user.click(screen.getByTestId('points-unit-per-brl'))
    expect(onChange).toHaveBeenCalledWith({ pointsUnit: 'per-brl' })
  })
})
