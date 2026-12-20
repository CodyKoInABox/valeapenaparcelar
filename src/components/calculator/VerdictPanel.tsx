import { useId } from 'react'
import {
  formatCurrency,
  formatPercent,
  formatSignedCurrency,
} from '../../engine'
import type { CalculationResult } from '../../engine'
import type { CalculatorFormState } from '../../lib/calculatorDefaults'
import {
  toneClasses,
  verdictExplanation,
  verdictLabel,
  verdictTone,
} from '../../lib/verdictCopy'
import { ShareSimulationButton } from './ShareSimulationButton'

type VerdictPanelProps = {
  result: CalculationResult
  state?: CalculatorFormState
  compact?: boolean
  className?: string
}

function MetricRow({
  label,
  cash,
  installments,
}: {
  label: string
  cash: string
  installments: string
}) {
  return (
    <div className="grid grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1fr)] gap-2 border-b border-border/70 py-2 text-sm last:border-b-0">
      <span className="text-muted">{label}</span>
      <span className="text-right text-ink tabular-nums">{cash}</span>
      <span className="text-right text-ink tabular-nums">{installments}</span>
    </div>
  )
}

export function VerdictHero({
  result,
  state,
  compact = false,
}: {
  result: CalculationResult
  state?: CalculatorFormState
  compact?: boolean
}) {
  const headingId = useId()
  const tone = verdictTone(result.verdict)
  const classes = toneClasses(tone)
  const label = verdictLabel(result.verdict)
  const advantage =
    result.verdict === 'cash'
      ? Math.abs(result.advantageAmount)
      : result.verdict === 'installments'
        ? result.advantageAmount
        : result.advantageAmount

  const liveSummary =
    result.verdict === 'tie'
      ? `Veredito: empate. Diferença de ${formatSignedCurrency(result.advantageAmount)}.`
      : `Veredito: ${label}. Vantagem líquida de ${formatCurrency(Math.abs(advantage))}.`

  return (
    <div
      className={`rounded-2xl border ${classes.border} ${classes.softBg} ${compact ? 'p-3' : 'p-4 sm:p-5'}`}
      data-testid="verdict-hero"
      data-verdict={result.verdict}
      aria-labelledby={headingId}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="m-0 text-xs font-semibold tracking-wide text-muted uppercase">
            Veredito
          </p>
          <p
            id={headingId}
            className={`mt-1 mb-0 font-display font-semibold tracking-tight ${classes.text} ${compact ? 'text-xl' : 'text-2xl sm:text-3xl'}`}
          >
            {label}
          </p>
        </div>
        {state ? (
          <ShareSimulationButton
            state={state}
            compact={compact}
            className="shrink-0"
          />
        ) : null}
      </div>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {liveSummary}
      </p>
      <p
        className={`mt-2 mb-0 font-semibold text-ink tabular-nums ${compact ? 'text-lg' : 'text-2xl sm:text-3xl'}`}
        data-testid="verdict-advantage"
      >
        {result.verdict === 'tie'
          ? formatSignedCurrency(result.advantageAmount)
          : formatCurrency(Math.abs(advantage))}
        {result.verdict !== 'tie' ? (
          <span className="ml-2 text-sm font-medium text-muted">
            de vantagem líquida
          </span>
        ) : (
          <span className="ml-2 text-sm font-medium text-muted">de diferença</span>
        )}
      </p>
      {!compact ? (
        <>
          <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
            <div>
              <dt className="text-muted">VPL (hoje)</dt>
              <dd className="m-0 font-medium text-ink tabular-nums">
                {formatSignedCurrency(result.advantagePresentValue)}
              </dd>
            </div>
            <div>
              <dt className="text-muted">% do preço à vista</dt>
              <dd className="m-0 font-medium text-ink tabular-nums">
                {formatPercent(result.advantagePercentOfCash, 2)}
              </dd>
            </div>
          </dl>
          <p className="mt-3 mb-0 text-sm leading-relaxed text-ink/90">
            {verdictExplanation(result)}
          </p>
        </>
      ) : (
        <p className="mt-1 mb-0 text-xs text-muted tabular-nums">
          VPL {formatSignedCurrency(result.advantagePresentValue)} ·{' '}
          {formatPercent(result.advantagePercentOfCash, 1)} do à vista
        </p>
      )}
    </div>
  )
}

export function ComparisonSummary({ result }: { result: CalculationResult }) {
  const cashTotalPaid = result.purchase.cashPrice
  const installmentTotalPaid = result.purchase.totalInstallmentPrice
  const cashRemaining = result.cashCashbackFinalNet
  const installmentRemaining =
    result.finalRemainingBalanceNet - result.totalOutOfPocketDeficit

  return (
    <section
      aria-labelledby="comparison-heading"
      className="rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5"
      data-testid="comparison-summary"
    >
      <h3
        id="comparison-heading"
        className="m-0 text-base font-semibold tracking-tight text-ink"
      >
        Comparativo lado a lado
      </h3>
      <div className="mt-3">
        <div className="grid grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1fr)] gap-2 border-b border-border pb-2 text-xs font-semibold tracking-wide text-muted uppercase">
          <span>Métrica</span>
          <span className="text-right">À Vista</span>
          <span className="text-right">Parcelar</span>
        </div>
        <MetricRow
          label="Custo líquido efetivo"
          cash={formatCurrency(result.effectiveCostCash)}
          installments={formatCurrency(result.effectiveCostInstallments)}
        />
        <MetricRow
          label="Total pago"
          cash={formatCurrency(cashTotalPaid)}
          installments={formatCurrency(installmentTotalPaid)}
        />
        <MetricRow
          label="Rendimento bruto"
          cash="—"
          installments={formatCurrency(result.totalGrossYield)}
        />
        {result.totalIofPaid > 0 ? (
          <div data-testid="comparison-iof-row">
            <MetricRow
              label="IOF pago"
              cash="—"
              installments={formatCurrency(result.totalIofPaid)}
            />
          </div>
        ) : null}
        <MetricRow
          label="IR pago"
          cash="—"
          installments={formatCurrency(result.totalIrPaid)}
        />
        <MetricRow
          label="Rendimento líquido"
          cash="—"
          installments={formatCurrency(result.totalNetYield)}
        />
        <MetricRow
          label="Cashback recebido"
          cash={formatCurrency(result.totalCashbackCash)}
          installments={formatCurrency(result.totalCashbackInstallments)}
        />
        <MetricRow
          label="Saldo final / déficit"
          cash={formatCurrency(cashRemaining)}
          installments={formatCurrency(installmentRemaining)}
        />
      </div>
    </section>
  )
}

export function BreakEvenCallout({ result }: { result: CalculationResult }) {
  const rateText =
    result.breakEvenAnnualRatePercent === null
      ? 'Parcelar já vence mesmo com rendimento de 0% a.a. (ex.: cashback ou preço parcelado menor).'
      : `Para o parcelado empatar/vencer, o investimento precisa render pelo menos ${formatPercent(result.breakEvenAnnualRatePercent, 2)} a.a. brutos.`

  return (
    <section
      aria-labelledby="breakeven-heading"
      className="rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5"
      data-testid="breakeven-callout"
    >
      <h3
        id="breakeven-heading"
        className="m-0 text-base font-semibold tracking-tight text-ink"
      >
        Ponto de equilíbrio
      </h3>
      <ul className="mt-3 mb-0 list-none space-y-3 p-0 text-sm leading-relaxed text-ink">
        <li className="rounded-xl border border-border/80 bg-canvas/50 px-3 py-3">
          <p className="m-0 text-xs font-semibold tracking-wide text-muted uppercase">
            Desconto mínimo à vista
          </p>
          <p className="mt-1 mb-0 font-medium tabular-nums">
            {formatPercent(result.breakEvenCashDiscountPercent, 2)}
          </p>
          <p className="mt-1 mb-0 text-xs text-muted">
            Desconto à vista necessário para o pagamento à vista empatar com o
            parcelado, mantendo os preços de tabela/parcelas.
          </p>
        </li>
        <li className="rounded-xl border border-border/80 bg-canvas/50 px-3 py-3">
          <p className="m-0 text-xs font-semibold tracking-wide text-muted uppercase">
            Rendimento mínimo para parcelar
          </p>
          <p className="mt-1 mb-0 font-medium tabular-nums">
            {result.breakEvenAnnualRatePercent === null
              ? 'Já vale a 0%'
              : formatPercent(result.breakEvenAnnualRatePercent, 2) + ' a.a.'}
          </p>
          <p className="mt-1 mb-0 text-xs text-muted">{rateText}</p>
        </li>
      </ul>
    </section>
  )
}

export function VerdictPanel({
  result,
  state,
  compact = false,
  className = '',
}: VerdictPanelProps) {
  if (compact) {
    return (
      <div className={className}>
        <VerdictHero result={result} state={state} compact />
      </div>
    )
  }

  return (
    <div className={`space-y-4 ${className}`}>
      <VerdictHero result={result} state={state} />
      <ComparisonSummary result={result} />
      <BreakEvenCallout result={result} />
    </div>
  )
}
