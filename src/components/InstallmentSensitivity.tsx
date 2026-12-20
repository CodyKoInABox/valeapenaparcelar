import { useMemo } from 'react'
import {
  calculate,
  formatCurrency,
  formatSignedCurrency,
  type CalculationResult,
  type Verdict,
} from '../engine'
import {
  formToCashback,
  formToInvestment,
  formToOptions,
  formToPrepayment,
  formToPurchase,
  INSTALLMENT_CHIPS,
  type CalculatorFormState,
} from '../lib/calculatorDefaults'
import { toneClasses, verdictLabel, verdictTone } from '../lib/verdictCopy'

type InstallmentSensitivityProps = {
  state: CalculatorFormState
  currentResult: CalculationResult
  onSelectInstallments: (installments: number) => void
  className?: string
}

type SensitivityRow = {
  installments: number
  result: CalculationResult
  error?: string
}

function verdictShort(verdict: Verdict): string {
  if (verdict === 'installments') return 'Parcelar'
  if (verdict === 'cash') return 'À vista'
  if (verdict === 'prepayment') return 'Antecipar'
  return 'Empate'
}

export function InstallmentSensitivity({
  state,
  currentResult,
  onSelectInstallments,
  className = '',
}: InstallmentSensitivityProps) {
  const counts = useMemo(() => {
    const set = new Set<number>([...INSTALLMENT_CHIPS, state.installments])
    return [...set].sort((a, b) => a - b)
  }, [state.installments])

  const rows = useMemo<SensitivityRow[]>(() => {
    return counts.map((installments) => {
      try {
        const nextState = { ...state, installments }
        const result = calculate({
          purchase: formToPurchase(nextState),
          investment: formToInvestment(nextState),
          cashback: formToCashback(nextState),
          prepayment: formToPrepayment(nextState),
          options: formToOptions(nextState),
        })
        return { installments, result }
      } catch (error) {
        return {
          installments,
          result: currentResult,
          error:
            error instanceof Error
              ? error.message
              : 'Não foi possível calcular este cenário.',
        }
      }
    })
  }, [counts, currentResult, state])

  return (
    <section
      className={`rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5 ${className}`}
      aria-labelledby="sensitivity-heading"
      data-testid="installment-sensitivity"
    >
      <header className="mb-3">
        <h3
          id="sensitivity-heading"
          className="m-0 text-base font-semibold tracking-tight text-ink"
        >
          E se mudar o nº de parcelas?
        </h3>
        <p className="mt-1 mb-0 text-sm text-muted">
          Compare opções comuns com as mesmas configurações de compra, cashback
          e investimento. Toque para aplicar no calculador.
        </p>
      </header>

      <div
        role="list"
        className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3"
        data-testid="sensitivity-list"
      >
        {rows.map((row) => {
          const selected = row.installments === state.installments
          const tone = verdictTone(row.result.verdict)
          const classes = toneClasses(tone)
          const advantage =
            row.result.verdict === 'tie'
              ? formatSignedCurrency(row.result.advantageAmount)
              : row.result.verdict === 'prepayment' &&
                  row.result.prepaymentSummary
                ? formatCurrency(
                    Math.max(
                      0,
                      Math.min(
                        row.result.prepaymentSummary.advantageVsCash,
                        row.result.prepaymentSummary.advantageVsInstallments,
                      ),
                    ),
                  )
                : formatCurrency(Math.abs(row.result.advantageAmount))

          return (
            <button
              key={row.installments}
              type="button"
              role="listitem"
              aria-pressed={selected}
              disabled={Boolean(row.error)}
              onClick={() => onSelectInstallments(row.installments)}
              data-testid={`sensitivity-${row.installments}`}
              className={`rounded-xl border px-3 py-3 text-left transition disabled:cursor-not-allowed disabled:opacity-50 ${
                selected
                  ? 'border-accent bg-accent-soft shadow-sm'
                  : 'border-border bg-canvas/50 hover:border-accent/40'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-ink tabular-nums">
                  {row.installments}x
                </span>
                <span
                  className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold tracking-wide uppercase ${classes.softBg} ${classes.text}`}
                >
                  {row.error ? 'Erro' : verdictShort(row.result.verdict)}
                </span>
              </div>
              {row.error ? (
                <p className="mt-2 mb-0 text-xs text-muted">{row.error}</p>
              ) : (
                <>
                  <p className="mt-2 mb-0 text-base font-semibold text-ink tabular-nums">
                    {advantage}
                  </p>
                  <p className="mt-1 mb-0 text-xs text-muted">
                    {verdictLabel(row.result.verdict)} · custo líq.{' '}
                    {formatCurrency(row.result.effectiveCostInstallments)}
                  </p>
                </>
              )}
            </button>
          )
        })}
      </div>
    </section>
  )
}
