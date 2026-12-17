import { RotateCcw } from 'lucide-react'
import {
  EXAMPLE_SCENARIOS,
  type CalculatorFormState,
} from '../../lib/calculatorDefaults'

type ScenarioBarProps = {
  onApplyScenario: (next: CalculatorFormState) => void
  onReset: () => void
  state: CalculatorFormState
}

export function ScenarioBar({
  onApplyScenario,
  onReset,
  state,
}: ScenarioBarProps) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0 flex-1">
        <p className="mb-2 text-xs font-semibold tracking-wide text-muted uppercase">
          Exemplos rápidos
        </p>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Cenários de exemplo">
          {EXAMPLE_SCENARIOS.map((scenario) => (
            <button
              key={scenario.id}
              type="button"
              title={scenario.description}
              onClick={() => onApplyScenario(scenario.apply(state))}
              className="min-h-10 rounded-xl border border-border bg-surface px-3 py-2 text-left text-sm font-medium text-ink transition hover:border-accent/40 hover:bg-accent-soft"
            >
              {scenario.label}
            </button>
          ))}
        </div>
      </div>
      <button
        type="button"
        onClick={onReset}
        className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-xl border border-border bg-surface px-3 py-2 text-sm font-medium text-muted transition hover:border-accent/40 hover:text-ink"
      >
        <RotateCcw className="size-4" aria-hidden="true" />
        Restaurar padrão
      </button>
    </div>
  )
}
