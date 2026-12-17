import type { CalculationResult } from '../engine'
import type { CalculatorFormState } from '../lib/calculatorDefaults'
import {
  BalanceEvolutionChart,
  ComparisonBreakdownChart,
} from './charts'
import { InstallmentSensitivity } from './InstallmentSensitivity'
import { MethodologyAccordion } from './MethodologyAccordion'
import { MonthlyScheduleTable } from './MonthlyScheduleTable'

type BreakdownSectionProps = {
  result: CalculationResult
  state: CalculatorFormState
  onSelectInstallments: (installments: number) => void
}

export function BreakdownSection({
  result,
  state,
  onSelectInstallments,
}: BreakdownSectionProps) {
  return (
    <section
      className="mt-10 space-y-6"
      aria-labelledby="breakdown-heading"
      data-testid="breakdown-section"
    >
      <header className="max-w-3xl">
        <p className="mb-2 text-sm font-semibold tracking-wide text-accent uppercase">
          Detalhamento
        </p>
        <h2
          id="breakdown-heading"
          className="font-display m-0 text-2xl font-semibold tracking-tight text-ink sm:text-3xl"
        >
          Cada real, mês a mês.
        </h2>
        <p className="mt-2 mb-0 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
          Gráficos, cronograma, sensibilidade de parcelas e a metodologia
          completa — para inspecionar rendimento, IR, cashback e saldo.
        </p>
      </header>

      <div className="grid gap-4 lg:grid-cols-2">
        <BalanceEvolutionChart result={result} />
        <ComparisonBreakdownChart result={result} />
      </div>

      <MonthlyScheduleTable result={result} />

      <InstallmentSensitivity
        state={state}
        currentResult={result}
        onSelectInstallments={onSelectInstallments}
      />

      <MethodologyAccordion />
    </section>
  )
}
