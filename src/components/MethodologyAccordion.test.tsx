import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { MethodologyAccordion } from './MethodologyAccordion'

describe('MethodologyAccordion', () => {
  it('renderiza seções colapsáveis da metodologia', () => {
    render(<MethodologyAccordion />)

    expect(screen.getByTestId('methodology-accordion')).toBeInTheDocument()
    expect(screen.getByTestId('method-opportunity')).not.toHaveAttribute('open')
    expect(screen.getByTestId('method-ir')).not.toHaveAttribute('open')
    expect(screen.getByTestId('method-iof')).not.toHaveAttribute('open')
    expect(screen.getByTestId('method-cashback')).not.toHaveAttribute('open')
    expect(screen.getByTestId('method-points')).not.toHaveAttribute('open')
    expect(screen.getByTestId('method-prepayment')).not.toHaveAttribute('open')
    expect(screen.getByTestId('method-vpl')).not.toHaveAttribute('open')
  })

  it('explica conversão de pontos/milhas em cashback equivalente', async () => {
    const user = userEvent.setup()
    render(<MethodologyAccordion />)

    await user.click(
      screen.getByTestId('method-points').querySelector('summary')!,
    )

    expect(screen.getByText(/cashback equivalente/i)).toBeInTheDocument()
    expect(screen.getByText(/2,2 pts\/US\$/i)).toBeInTheDocument()
    expect(screen.getByText(/1,00% de cashback/i)).toBeInTheDocument()
  })

  it('abre e fecha um painel ao ativar o summary', async () => {
    const user = userEvent.setup()
    render(<MethodologyAccordion />)

    const ir = screen.getByTestId('method-ir')
    const summary = ir.querySelector('summary')
    expect(summary).toBeTruthy()

    await user.click(summary!)
    expect(ir).toHaveAttribute('open')

    await user.click(summary!)
    expect(ir).not.toHaveAttribute('open')
  })

  it('mostra a tabela de IR regressivo ao abrir', async () => {
    const user = userEvent.setup()
    render(<MethodologyAccordion />)

    await user.click(screen.getByTestId('method-ir').querySelector('summary')!)

    expect(screen.getByText('22,5%')).toBeInTheDocument()
    expect(screen.getByText('20%')).toBeInTheDocument()
    expect(screen.getByText('17,5%')).toBeInTheDocument()
    expect(screen.getByText('15%')).toBeInTheDocument()
  })

  it('explica IOF regressivo e ordem IOF → IR', async () => {
    const user = userEvent.setup()
    render(<MethodologyAccordion />)

    await user.click(screen.getByTestId('method-iof').querySelector('summary')!)

    expect(screen.getByText(/96% no dia 1/i)).toBeInTheDocument()
    expect(screen.getByText(/primeiro o IOF, depois o IR/i)).toBeInTheDocument()
  })

  it('explica antecipação de parcelas no mesmo horizonte', async () => {
    const user = userEvent.setup()
    render(<MethodologyAccordion />)

    await user.click(
      screen.getByTestId('method-prepayment').querySelector('summary')!,
    )

    expect(screen.getByText(/Nubank, Inter e Itaú/i)).toBeInTheDocument()
    expect(screen.getByText(/mesmo horizonte \(mês N\)/i)).toBeInTheDocument()
  })
})
