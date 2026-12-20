import { useEffect, useMemo, useState } from 'react'
import { calculate } from '../engine'
import type { CalculationResult } from '../engine'
import {
  createDefaultFormState,
  formToCashback,
  formToInvestment,
  formToOptions,
  formToPrepayment,
  formToPurchase,
  type CalculatorFormState,
} from '../lib/calculatorDefaults'
import {
  hasSimulationQuery,
  persistSimulation,
  resolveInitialFormState,
} from '../lib/urlState'

export type CalculatorComputation =
  | { ok: true; result: CalculationResult }
  | { ok: false; error: string }

function getInitialState(): CalculatorFormState {
  if (typeof window === 'undefined') return createDefaultFormState()
  return resolveInitialFormState(window.location.search)
}

export function useCalculatorState(
  initial?: CalculatorFormState,
) {
  const [state, setState] = useState<CalculatorFormState>(
    () => initial ?? getInitialState(),
  )

  useEffect(() => {
    // Only persist when the address bar has no simulation query — shared links
    // must keep opening with the exact shared numbers, not the last local edit.
    if (typeof window === 'undefined') return
    if (hasSimulationQuery(window.location.search)) return
    persistSimulation(state)
  }, [state])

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
        prepayment: formToPrepayment(state),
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
