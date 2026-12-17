import {
  formatCurrency,
  formatPercent,
  formatSignedCurrency,
} from '../engine'
import type { CalculationResult, Verdict } from '../engine'

export function verdictLabel(verdict: Verdict): string {
  switch (verdict) {
    case 'installments':
      return 'Parcelar'
    case 'cash':
      return 'À Vista'
    case 'tie':
      return 'Empate'
  }
}

export function verdictTone(
  verdict: Verdict,
): 'good' | 'warn' | 'neutral' {
  switch (verdict) {
    case 'installments':
      return 'good'
    case 'cash':
      return 'warn'
    case 'tie':
      return 'neutral'
  }
}

/** One-sentence human explanation in pt-BR. */
export function verdictExplanation(result: CalculationResult): string {
  const absAdvantage = formatCurrency(Math.abs(result.advantageAmount))
  const pct = formatPercent(Math.abs(result.advantagePercentOfCash), 1)

  switch (result.verdict) {
    case 'installments':
      return `Parcelar sai cerca de ${absAdvantage} à frente (${pct} do preço à vista), considerando o rendimento do dinheiro enquanto as parcelas vencem.`
    case 'cash':
      return `Pagar à vista fica cerca de ${absAdvantage} mais vantajoso (${pct} do preço à vista) — o desconto (ou juros do parcelado) supera o rendimento.`
    case 'tie':
      return `À vista e parcelado ficam praticamente iguais (diferença de ${formatSignedCurrency(result.advantageAmount)}). Escolha pelo conforto de caixa.`
  }
}

export function toneClasses(tone: 'good' | 'warn' | 'neutral'): {
  border: string
  bg: string
  text: string
  softBg: string
} {
  switch (tone) {
    case 'good':
      return {
        border: 'border-good/35',
        bg: 'bg-good',
        text: 'text-good',
        softBg: 'bg-good-soft',
      }
    case 'warn':
      return {
        border: 'border-warn/35',
        bg: 'bg-warn',
        text: 'text-warn',
        softBg: 'bg-warn-soft',
      }
    case 'neutral':
      return {
        border: 'border-neutral/35',
        bg: 'bg-neutral',
        text: 'text-neutral',
        softBg: 'bg-neutral-soft',
      }
  }
}
