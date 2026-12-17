import { describe, expect, it } from 'vitest'
import {
  formatCurrency,
  formatDays,
  formatMonths,
  formatNumber,
  formatPercent,
  formatSignedCurrency,
  parseBrazilianNumber,
} from '../format'

describe('pt-BR formatters', () => {
  it('formats currency', () => {
    expect(formatCurrency(1234.56)).toMatch(/R\$\s*1\.234,56/)
    expect(formatCurrency(0)).toMatch(/R\$\s*0,00/)
  })

  it('formats percentages', () => {
    expect(formatPercent(10.5)).toBe('10,50%')
    expect(formatPercent(100, 0)).toBe('100%')
  })

  it('formats days and months labels', () => {
    expect(formatDays(1)).toBe('1 dia')
    expect(formatDays(30)).toBe('30 dias')
    expect(formatMonths(1)).toBe('1 mês')
    expect(formatMonths(12)).toBe('12 meses')
  })

  it('formats signed currency', () => {
    expect(formatSignedCurrency(12.34)).toMatch(/^\+R\$/)
    expect(formatSignedCurrency(-5)).toMatch(/^-R\$/)
  })

  it('parses Brazilian decimal and currency strings', () => {
    expect(parseBrazilianNumber('1.234,56')).toBeCloseTo(1234.56, 8)
    expect(parseBrazilianNumber('R$ 1.234,56')).toBeCloseTo(1234.56, 8)
    expect(parseBrazilianNumber('1234,56')).toBeCloseTo(1234.56, 8)
    expect(parseBrazilianNumber('10%')).toBeCloseTo(10, 8)
    expect(parseBrazilianNumber('1234.56')).toBeCloseTo(1234.56, 8)
    expect(parseBrazilianNumber('')).toBeNaN()
    expect(parseBrazilianNumber('abc')).toBeNaN()
  })

  it('handles non-finite inputs safely', () => {
    expect(formatCurrency(Number.NaN)).toBe('—')
    expect(formatPercent(Number.POSITIVE_INFINITY)).toBe('—')
    expect(formatNumber(Number.NaN)).toBe('—')
  })
})
