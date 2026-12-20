import { describe, expect, it } from 'vitest'
import { calculate } from '../engine'
import {
  createDefaultFormState,
  formToCashback,
  formToInvestment,
  formToOptions,
  formToPurchase,
} from './calculatorDefaults'
import { buildScheduleCsv } from './scheduleCsv'

describe('buildScheduleCsv', () => {
  it('usa separador ; e decimais pt-BR', () => {
    const state = { ...createDefaultFormState(), installments: 2 }
    const result = calculate({
      purchase: formToPurchase(state),
      investment: formToInvestment(state),
      cashback: formToCashback(state),
      options: formToOptions(state),
    })
    const csv = buildScheduleCsv(result.monthlySchedule)
    expect(csv.startsWith('Mês;Dias corridos;')).toBe(true)
    expect(csv).toContain('Alíquota IOF;IOF pago;Alíquota IR;IR pago')
    expect(csv).toMatch(/\d+,\d{2}/)
    expect(csv.split('\n').length).toBe(result.monthlySchedule.length + 1)
  })

  it('inclui IOF não-zero quando a 1ª fatura é antes do dia 30', () => {
    const state = {
      ...createDefaultFormState(),
      installments: 2,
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
    const csv = buildScheduleCsv(result.monthlySchedule)
    const month1 = csv.split('\n')[2]!
    // Month 1 row should carry a positive IOF paid column (after rendimento bruto)
    expect(month1).toMatch(/;50,00;[1-9]/)
  })

  it('renomeia a coluna e inclui pontos estimados no modo pontos/milhas', () => {
    const state = {
      ...createDefaultFormState(),
      cardRewardMode: 'points' as const,
      installments: 2,
    }
    const result = calculate({
      purchase: formToPurchase(state),
      investment: formToInvestment(state),
      cashback: formToCashback(state),
      options: formToOptions(state),
    })
    const csv = buildScheduleCsv(result.monthlySchedule, result.rewardSummary)
    expect(csv).toContain('Pontos/milhas (R$)')
    expect(csv).toContain('Pontos estimados')
    expect(csv).not.toMatch(/^Mês;.*Cashback;/m)
  })
})
