import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createDefaultFormState } from '../../lib/calculatorDefaults'
import * as clipboard from '../../lib/clipboard'
import { ShareSimulationButton } from './ShareSimulationButton'

describe('ShareSimulationButton', () => {
  beforeEach(() => {
    vi.spyOn(clipboard, 'copyText').mockResolvedValue(true)
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('copia o link compartilhável e mostra feedback "Link copiado!"', async () => {
    const user = userEvent.setup()
    const state = {
      ...createDefaultFormState(),
      cashbackPercent: 1,
      installments: 12,
    }

    render(<ShareSimulationButton state={state} />)

    const button = screen.getByTestId('share-simulation-button')
    expect(button).toHaveAccessibleName('Compartilhar simulação')
    expect(button).toHaveTextContent('Compartilhar simulação')

    await user.click(button)

    expect(clipboard.copyText).toHaveBeenCalledTimes(1)
    const copied = vi.mocked(clipboard.copyText).mock.calls[0]![0]
    expect(copied).toContain('cb=1')
    expect(button).toHaveTextContent('Link copiado!')
    expect(button).toHaveAttribute('data-feedback', 'copied')
  })

  it('mostra erro amigável quando a cópia falha', async () => {
    vi.mocked(clipboard.copyText).mockResolvedValue(false)
    const user = userEvent.setup()

    render(<ShareSimulationButton state={createDefaultFormState()} />)

    await user.click(screen.getByTestId('share-simulation-button'))

    expect(screen.getByTestId('share-simulation-button')).toHaveTextContent(
      'Não foi possível copiar',
    )
    expect(screen.getByTestId('share-simulation-button')).toHaveAttribute(
      'data-feedback',
      'error',
    )
  })
})
