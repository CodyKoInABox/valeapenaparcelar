import { useMemo, useState } from 'react'
import { calculate } from '../engine'
import type { CalculationResult } from '../engine'
import {
  createDefaultFormState,
  formToCashback,
  formToInvestment,
  formToOptions,
  formToPurchase,
  type CalculatorFormState,
} from '../lib/calculatorDefaults'

export type CalculatorComputation =
  | { ok: true; result: CalculationResult }
  | { ok: false; error: string }

export function useCalculatorState(
  initial: CalculatorFormState = createDefaultFormState(),
) {
  const [state, setState] = useState<CalculatorFormState>(initial)

  function patch(partial: Partial<CalculatorFormState>) {
    setState((current) => ({ ...current, ...partial }))
  }

  function replace(next: CalculatorFormState) {
    setState(next)
  }

  function reset() {
    setState(createDefaultFormState())
  }

  const computation = useMemo<CalculatorComputation>(() => {
    try {
      const result = calculate({
        purchase: formToPurchase(state),
        investment: formToInvestment(state),
        cashback: formToCashback(state),
        options: formToOptions(state),
      })
      return { ok: true, result }
    } catch (error) {
      return {
        ok: false,
        error:
          error instanceof Error
            ? error.message
            : 'Não foi possível calcular com os valores atuais.',
      }
    }
  }, [state])

  return {
    state,
    patch,
    replace,
    reset,
    computation,
  }
}
