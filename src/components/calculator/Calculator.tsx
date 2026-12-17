import { BreakdownSection } from '../BreakdownSection'
import { PurchaseSection } from './PurchaseSection'
import { CashbackSection } from './CashbackSection'
import { InvestmentSection } from './InvestmentSection'
import { ScenarioBar } from './ScenarioBar'
import {
  BreakEvenCallout,
  ComparisonSummary,
  VerdictPanel,
} from './VerdictPanel'
import { useCalculatorState } from '../../hooks/useCalculatorState'

export function Calculator() {
  const { state, patch, replace, reset, computation } = useCalculatorState()

  return (
    <div className="w-full" data-testid="calculator">
      <header className="mb-6 max-w-3xl">
        <p className="mb-2 text-sm font-semibold tracking-wide text-accent uppercase">
          Calculadora financeira
        </p>
        <h1 className="font-display m-0 text-3xl leading-tight font-semibold tracking-tight text-ink sm:text-4xl">
          Compare à vista e parcelado com clareza.
        </h1>
        <p className="mt-3 mb-0 max-w-2xl text-base leading-relaxed text-muted sm:text-lg">
          Ajuste a oferta da loja, o cashback do cartão e onde o dinheiro rende.
          O veredito atualiza na hora — sem planilha.
        </p>
      </header>

      <ScenarioBar state={state} onApplyScenario={replace} onReset={reset} />

      {computation.ok ? (
        <div className="sticky top-0 z-20 -mx-4 mt-5 border-b border-border/80 bg-canvas/95 px-4 py-3 backdrop-blur-md lg:hidden">
          <VerdictPanel result={computation.result} state={state} compact />
        </div>
      ) : (
        <div
          className="mt-5 rounded-xl border border-warn/40 bg-warn-soft px-3 py-2 text-sm text-ink lg:hidden"
          role="alert"
        >
          {computation.error}
        </div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(20rem,0.85fr)]">
        <form
          className="space-y-4"
          aria-labelledby="compra-heading"
          onSubmit={(event) => event.preventDefault()}
        >
          <PurchaseSection state={state} onChange={patch} />
          <CashbackSection state={state} onChange={patch} />
          <InvestmentSection
            state={state}
            onChange={patch}
            onReplace={replace}
          />
        </form>

        <aside className="hidden min-h-0 lg:block">
          <div className="sticky top-6 space-y-4">
            {computation.ok ? (
              <VerdictPanel result={computation.result} state={state} />
            ) : (
              <div
                className="rounded-2xl border border-warn/40 bg-warn-soft p-4 text-sm text-ink"
                role="alert"
              >
                {computation.error}
              </div>
            )}
          </div>
        </aside>
      </div>

      {computation.ok ? (
        <div className="mt-6 space-y-4 lg:hidden">
          <ComparisonSummary result={computation.result} />
          <BreakEvenCallout result={computation.result} />
        </div>
      ) : null}

      {computation.ok ? (
        <BreakdownSection
          result={computation.result}
          state={state}
          onSelectInstallments={(installments) => patch({ installments })}
        />
      ) : null}
    </div>
  )
}
