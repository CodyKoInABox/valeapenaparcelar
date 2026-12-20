import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { Calculator } from './Calculator'
import { calculate, formatCurrency } from '../../engine'
import {
  createDefaultFormState,
  formToCashback,
  formToInvestment,
  formToOptions,
  formToPurchase,
} from '../../lib/calculatorDefaults'

function defaultResult() {
  const state = createDefaultFormState()
  return calculate({
    purchase: formToPurchase(state),
    investment: formToInvestment(state),
    cashback: formToCashback(state),
    options: formToOptions(state),
  })
}

describe('Calculator', () => {
  it('renderiza um veredito válido com os valores padrão', () => {
    render(<Calculator />)

    const expected = defaultResult()
    const heroes = screen.getAllByTestId('verdict-hero')
    expect(heroes.length).toBeGreaterThan(0)
    expect(heroes[0]).toHaveAttribute('data-verdict', expected.verdict)

    const advantage = within(heroes[0]!).getByTestId('verdict-advantage')
    expect(advantage.textContent ?? '').toContain(
      formatCurrency(Math.abs(expected.advantageAmount)),
    )

    // Responsive desktop/mobile panels both exist in jsdom (no media queries).
    expect(screen.getAllByTestId('comparison-summary').length).toBeGreaterThan(0)
    expect(screen.getAllByTestId('breakeven-callout').length).toBeGreaterThan(0)
    expect(screen.getByTestId('purchase-live-summary')).toBeInTheDocument()
  })

  it('troca o modo de entrada e atualiza campos e veredito', async () => {
    const user = userEvent.setup()
    render(<Calculator />)

    expect(screen.getByRole('textbox', { name: /preço de tabela/i })).toBeInTheDocument()
    expect(
      screen.queryByRole('textbox', { name: /^total parcelado$/i }),
    ).not.toBeInTheDocument()

    await user.click(
      screen.getByRole('tab', { name: /à vista vs\. total/i }),
    )

    expect(screen.getByRole('textbox', { name: /^preço à vista$/i })).toBeInTheDocument()
    expect(
      screen.getByRole('textbox', { name: /^total parcelado$/i }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('textbox', { name: /preço de tabela/i }),
    ).not.toBeInTheDocument()

    const heroes = screen.getAllByTestId('verdict-hero')
    expect(heroes[0]!.getAttribute('data-verdict')).toMatch(
      /installments|cash|tie/,
    )
  })

  it('ao escolher preset LCI/LCA atualiza IR isento e recalcula', async () => {
    const user = userEvent.setup()
    render(<Calculator />)

    const before = screen.getAllByTestId('verdict-advantage')[0]!.textContent

    await user.click(screen.getByRole('option', { name: /lci\/lca 90%/i }))

    expect(screen.getByRole('radio', { name: /isento/i })).toBeChecked()
    expect(screen.getByTestId('investment-effective-rate')).toHaveTextContent(
      /a\.a\./i,
    )

    const after = screen.getAllByTestId('verdict-advantage')[0]!.textContent
    expect(after).toBeTruthy()
    expect(after).not.toEqual(before)
  })

  it('ativar cashback altera o resultado', async () => {
    const user = userEvent.setup()
    render(<Calculator />)

    const before = screen.getAllByTestId('verdict-advantage')[0]!.textContent

    await user.click(screen.getByRole('button', { name: '1%' }))

    const after = screen.getAllByTestId('verdict-advantage')[0]!.textContent
    expect(after).not.toEqual(before)
  })

  it('alterna para pontos/milhas, mostra equivalência e rotula o comparativo', async () => {
    const user = userEvent.setup()
    render(<Calculator />)

    await user.click(screen.getByTestId('card-reward-mode-points'))

    expect(screen.getByTestId('points-reward-controls')).toBeInTheDocument()
    const summary = screen.getByTestId('points-equivalence-summary')
    expect(summary).toHaveTextContent(/Equivale a 1,00%/i)
    expect(summary).toHaveTextContent(/1\.200 pts/i)

    expect(
      screen.getByRole('checkbox', {
        name: /também ganho pontos\/milhas à vista/i,
      }),
    ).toBeInTheDocument()

    const comparisons = screen.getAllByTestId('comparison-summary')
    expect(comparisons[0]).toHaveTextContent(/Pontos\/milhas recebidos/i)
    expect(comparisons[0]).toHaveTextContent(/~1\.200 pts/i)
  })

  it('mostra toggle de IOF e oculta IOF pago com 1ª fatura em 30 dias', () => {
    render(<Calculator />)

    expect(screen.getByTestId('apply-iof-toggle')).toBeInTheDocument()
    expect(
      screen.getByRole('checkbox', {
        name: /considerar iof nos primeiros 30 dias/i,
      }),
    ).toBeChecked()
    expect(screen.queryByTestId('comparison-iof-row')).not.toBeInTheDocument()
    expect(screen.queryByTestId('schedule-iof-header')).not.toBeInTheDocument()
  })

  it('com 1ª fatura em 15 dias, exibe IOF no comparativo e no cronograma', async () => {
    const user = userEvent.setup()
    render(<Calculator />)

    await user.click(screen.getByRole('button', { name: /opções da fatura/i }))
    await user.click(screen.getByRole('button', { name: /^15d$/i }))

    expect(screen.getAllByTestId('comparison-iof-row').length).toBeGreaterThan(0)
    expect(screen.getByTestId('schedule-iof-header')).toBeInTheDocument()
    expect(screen.getByTestId('comparison-row-iofPaid')).toBeInTheDocument()
  })

  it('desabilita IOF no preset LCI/LCA isento', async () => {
    const user = userEvent.setup()
    render(<Calculator />)

    await user.click(screen.getByRole('option', { name: /lci\/lca 90%/i }))

    const iofToggle = screen.getByRole('checkbox', {
      name: /considerar iof nos primeiros 30 dias/i,
    })
    expect(iofToggle).toBeDisabled()
    expect(iofToggle).not.toBeChecked()
  })

  it('mantém labels acessíveis e navegação por teclado nos modos', async () => {
    const user = userEvent.setup()
    render(<Calculator />)

    expect(
      screen.getByRole('tablist', { name: /modo de entrada da compra/i }),
    ).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: /preço de tabela/i })).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: /desconto à vista/i })).toBeInTheDocument()
    expect(
      screen.getByRole('textbox', { name: /número de parcelas/i }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('textbox', { name: /cashback do cartão/i }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('checkbox', {
        name: /também ganho cashback pagando à vista/i,
      }),
    ).toBeInTheDocument()

    const parcelTab = screen.getByRole('tab', { name: /valor da parcela/i })
    parcelTab.focus()
    expect(parcelTab).toHaveFocus()
    await user.keyboard('{Enter}')
    expect(parcelTab).toHaveAttribute('aria-selected', 'true')
    expect(
      screen.getByRole('textbox', { name: /valor da parcela/i }),
    ).toBeInTheDocument()
  })

  it('mostra o detalhamento e aplica parcelas pela sensibilidade', async () => {
    const user = userEvent.setup()
    render(<Calculator />)

    expect(screen.getByTestId('breakdown-section')).toBeInTheDocument()
    expect(screen.getByTestId('balance-evolution-chart')).toBeInTheDocument()
    expect(screen.getByTestId('comparison-breakdown-chart')).toBeInTheDocument()
    expect(screen.getByTestId('monthly-schedule-table')).toBeInTheDocument()
    expect(screen.getByTestId('methodology-accordion')).toBeInTheDocument()

    const installmentsField = screen.getByRole('textbox', {
      name: /número de parcelas/i,
    })
    expect(installmentsField).toHaveValue('12')

    await user.click(screen.getByTestId('sensitivity-6'))

    expect(installmentsField).toHaveValue('6')
    expect(screen.getByTestId('sensitivity-6')).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  it('toggle de antecipação revela 3 colunas e esconde ao desligar', async () => {
    const user = userEvent.setup()
    render(<Calculator />)

    const comparisons = screen.getAllByTestId('comparison-summary')
    expect(comparisons[0]).toHaveAttribute('data-columns', '2')
    expect(
      screen.queryByTestId('prepayment-settings'),
    ).not.toBeInTheDocument()

    await user.click(
      screen.getByRole('checkbox', {
        name: /simular antecipação de parcelas/i,
      }),
    )

    expect(screen.getByTestId('prepayment-settings')).toBeInTheDocument()
    expect(screen.getByTestId('prepayment-hint')).toHaveTextContent(
      /total antecipado/i,
    )
    expect(
      screen.getByRole('textbox', {
        name: /desconto anual da antecipação/i,
      }),
    ).toBeInTheDocument()

    const threeWay = screen.getAllByTestId('comparison-summary')
    expect(threeWay[0]).toHaveAttribute('data-columns', '3')
    expect(threeWay[0]!.textContent).toMatch(/Parcelar \+ Antecipar/i)

    await user.click(screen.getByRole('button', { name: '8%' }))
    expect(
      screen.getByRole('textbox', {
        name: /desconto anual da antecipação/i,
      }),
    ).toHaveValue('8,00')

    await user.click(
      screen.getByRole('checkbox', {
        name: /simular antecipação de parcelas/i,
      }),
    )
    expect(
      screen.queryByTestId('prepayment-settings'),
    ).not.toBeInTheDocument()
    expect(screen.getAllByTestId('comparison-summary')[0]).toHaveAttribute(
      'data-columns',
      '2',
    )
  })

  it('com poupança + 10% a.a. o veredito destaca parcelar e antecipar', async () => {
    const user = userEvent.setup()
    render(<Calculator />)

    // Equal cash/installment prices so the bank discount can win vs poupança.
    await user.click(
      screen.getByRole('tab', { name: /à vista vs\. total/i }),
    )
    const cashField = screen.getByRole('textbox', { name: /^preço à vista$/i })
    const totalField = screen.getByRole('textbox', {
      name: /^total parcelado$/i,
    })
    await user.clear(cashField)
    await user.type(cashField, '1200')
    await user.clear(totalField)
    await user.type(totalField, '1200')

    await user.click(screen.getByRole('option', { name: /poupança/i }))
    await user.click(
      screen.getByRole('checkbox', {
        name: /simular antecipação de parcelas/i,
      }),
    )
    await user.click(screen.getByRole('button', { name: '10%' }))

    const heroes = screen.getAllByTestId('verdict-hero')
    expect(heroes[0]).toHaveAttribute('data-verdict', 'prepayment')
    expect(heroes[0]!.textContent).toMatch(/PARCELAR E ANTECIPAR/i)
    expect(screen.getAllByTestId('prepayment-badge').length).toBeGreaterThan(0)
    expect(screen.getAllByTestId('prepayment-vs-both').length).toBeGreaterThan(
      0,
    )
  })
})
