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
    expect(csv).toMatch(/\d+,\d{2}/)
    expect(csv.split('\n').length).toBe(result.monthlySchedule.length + 1)
  })
})
