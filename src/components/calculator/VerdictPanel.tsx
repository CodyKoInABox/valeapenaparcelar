import { useId } from 'react'
import {
  formatCurrency,
  formatPercent,
  formatSignedCurrency,
} from '../../engine'
import type { CalculationResult } from '../../engine'
import type { CalculatorFormState } from '../../lib/calculatorDefaults'
import {
  formatRewardCell,
  rewardReceivedLabel,
} from '../../lib/rewardLabels'
import {
  toneClasses,
  verdictExplanation,
  verdictHeroLabel,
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
  prepayment,
  threeWay,
}: {
  label: string
  cash: string
  installments: string
  prepayment?: string
  threeWay: boolean
}) {
  const gridClass = threeWay
    ? 'grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)]'
    : 'grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1fr)]'

  return (
    <div
      className={`grid ${gridClass} gap-2 border-b border-border/70 py-2 text-sm last:border-b-0`}
    >
      <span className="text-muted">{label}</span>
      <span className="text-right text-ink tabular-nums">{cash}</span>
      <span className="text-right text-ink tabular-nums">{installments}</span>
      {threeWay ? (
        <span className="text-right text-ink tabular-nums">
          {prepayment ?? '—'}
        </span>
      ) : null}
    </div>
  )
}

function heroAdvantageAmount(result: CalculationResult): number {
  if (result.verdict === 'prepayment' && result.prepaymentSummary) {
    // Margin over the second-best strategy (smaller of the two advantages).
    return Math.min(
      result.prepaymentSummary.advantageVsCash,
      result.prepaymentSummary.advantageVsInstallments,
    )
  }
  if (result.verdict === 'cash') return Math.abs(result.advantageAmount)
  if (result.verdict === 'installments') return result.advantageAmount
  return result.advantageAmount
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
  const label = verdictHeroLabel(result.verdict)
  const advantage = heroAdvantageAmount(result)
  const summary = result.prepaymentSummary

  const liveSummary =
    result.verdict === 'tie'
      ? `Veredito: empate. Diferença de ${formatSignedCurrency(result.advantageAmount)}.`
      : result.verdict === 'prepayment' && summary
        ? `Veredito: parcelar e antecipar. Vantagem de ${formatCurrency(Math.max(0, summary.advantageVsCash))} vs à vista e ${formatCurrency(Math.max(0, summary.advantageVsInstallments))} vs parcelar.`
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
          <div className="flex flex-wrap items-center gap-2">
            <p className="m-0 text-xs font-semibold tracking-wide text-muted uppercase">
              Veredito
            </p>
            {result.verdict === 'prepayment' ? (
              <span
                className="rounded-md bg-prepay px-2 py-0.5 text-[10px] font-semibold tracking-wide text-white uppercase"
                data-testid="prepayment-badge"
              >
                Antecipar
              </span>
            ) : null}
          </div>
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
      {result.verdict === 'prepayment' && summary && !compact ? (
        <dl
          className="mt-3 grid grid-cols-2 gap-3 text-sm"
          data-testid="prepayment-vs-both"
        >
          <div>
            <dt className="text-muted">vs. À vista</dt>
            <dd className="m-0 font-medium text-prepay tabular-nums">
              {formatCurrency(Math.max(0, summary.advantageVsCash))}
            </dd>
          </div>
          <div>
            <dt className="text-muted">vs. Parcelar</dt>
            <dd className="m-0 font-medium text-prepay tabular-nums">
              {formatCurrency(Math.max(0, summary.advantageVsInstallments))}
            </dd>
          </div>
        </dl>
      ) : null}
      {!compact ? (
        <>
          {result.verdict !== 'prepayment' ? (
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
          ) : null}
          <p className="mt-3 mb-0 text-sm leading-relaxed text-ink/90">
            {verdictExplanation(result)}
          </p>
        </>
      ) : (
        <p className="mt-1 mb-0 text-xs text-muted tabular-nums">
          {result.verdict === 'prepayment' && summary
            ? `vs à vista ${formatCurrency(Math.max(0, summary.advantageVsCash))} · vs parcelar ${formatCurrency(Math.max(0, summary.advantageVsInstallments))}`
            : `VPL ${formatSignedCurrency(result.advantagePresentValue)} · ${formatPercent(result.advantagePercentOfCash, 1)} do à vista`}
        </p>
      )}
    </div>
  )
}

export function ComparisonSummary({ result }: { result: CalculationResult }) {
  const threeWay = Boolean(result.prepaymentSummary)
  const summary = result.prepaymentSummary
  const cashTotalPaid = result.purchase.cashPrice
  const installmentTotalPaid = result.purchase.totalInstallmentPrice
  const cashRemaining = result.cashCashbackFinalNet
  const installmentRemaining =
    result.finalRemainingBalanceNet - result.totalOutOfPocketDeficit
  const prepaymentRemaining = summary
    ? summary.finalNetBalance - summary.outOfPocketDeficit
    : undefined

  const winner = result.verdict
  const headerGrid = threeWay
    ? 'grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)]'
    : 'grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1fr)]'

  const colHighlight = (strategy: 'cash' | 'installments' | 'prepayment') =>
    winner === strategy
      ? strategy === 'prepayment'
        ? 'rounded-md bg-prepay-soft px-1 font-semibold text-prepay'
        : strategy === 'cash'
          ? 'rounded-md bg-warn-soft px-1 font-semibold text-warn'
          : 'rounded-md bg-good-soft px-1 font-semibold text-good'
      : ''

  return (
    <section
      aria-labelledby="comparison-heading"
      className="rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5"
      data-testid="comparison-summary"
      data-columns={threeWay ? '3' : '2'}
    >
      <h3
        id="comparison-heading"
        className="m-0 text-base font-semibold tracking-tight text-ink"
      >
        Comparativo lado a lado
      </h3>
      <div className="mt-3 overflow-x-auto">
        <div className="min-w-[18rem]">
          <div
            className={`grid ${headerGrid} gap-2 border-b border-border pb-2 text-xs font-semibold tracking-wide text-muted uppercase`}
          >
            <span>Métrica</span>
            <span className={`text-right ${colHighlight('cash')}`}>À Vista</span>
            <span className={`text-right ${colHighlight('installments')}`}>
              Parcelar
            </span>
            {threeWay ? (
              <span className={`text-right ${colHighlight('prepayment')}`}>
                Parcelar + Antecipar
              </span>
            ) : null}
          </div>
          <MetricRow
            threeWay={threeWay}
            label="Custo líquido efetivo"
            cash={formatCurrency(result.effectiveCostCash)}
            installments={formatCurrency(result.effectiveCostInstallments)}
            prepayment={
              summary ? formatCurrency(summary.effectiveCost) : undefined
            }
          />
          <MetricRow
            threeWay={threeWay}
            label="Total pago"
            cash={formatCurrency(cashTotalPaid)}
            installments={formatCurrency(installmentTotalPaid)}
            prepayment={
              summary ? formatCurrency(summary.prepaidAmount) : undefined
            }
          />
          <MetricRow
            threeWay={threeWay}
            label="Rendimento bruto"
            cash="—"
            installments={formatCurrency(result.totalGrossYield)}
            prepayment={
              summary ? formatCurrency(summary.grossYield) : undefined
            }
          />
          {result.totalIofPaid > 0 || (summary && summary.iofPaid > 0) ? (
            <div data-testid="comparison-iof-row">
              <MetricRow
                threeWay={threeWay}
                label="IOF pago"
                cash="—"
                installments={formatCurrency(result.totalIofPaid)}
                prepayment={
                  summary ? formatCurrency(summary.iofPaid) : undefined
                }
              />
            </div>
          ) : null}
          <MetricRow
            threeWay={threeWay}
            label="IR pago"
            cash="—"
            installments={formatCurrency(result.totalIrPaid)}
            prepayment={summary ? formatCurrency(summary.irPaid) : undefined}
          />
          <MetricRow
            threeWay={threeWay}
            label="Rendimento líquido"
            cash="—"
            installments={formatCurrency(result.totalNetYield)}
            prepayment={summary ? formatCurrency(summary.netYield) : undefined}
          />
          <MetricRow
            threeWay={threeWay}
            label={rewardReceivedLabel(result.rewardSummary)}
            cash={formatRewardCell(
              result.totalCashbackCash,
              result.rewardSummary.cashPoints,
              result.rewardSummary,
            )}
            installments={formatRewardCell(
              result.totalCashbackInstallments,
              result.rewardSummary.installmentsPoints,
              result.rewardSummary,
            )}
            prepayment={
              summary
                ? formatRewardCell(
                    summary.cashbackEarned,
                    result.rewardSummary.prepaymentPoints,
                    result.rewardSummary,
                  )
                : undefined
            }
          />
          <MetricRow
            threeWay={threeWay}
            label="Saldo final / déficit"
            cash={formatCurrency(cashRemaining)}
            installments={formatCurrency(installmentRemaining)}
            prepayment={
              prepaymentRemaining !== undefined
                ? formatCurrency(prepaymentRemaining)
                : undefined
            }
          />
        </div>
      </div>
    </section>
  )
}

export function BreakEvenCallout({ result }: { result: CalculationResult }) {
  const rateText =
    result.breakEvenAnnualRatePercent === null
      ? 'Parcelar já vence mesmo com rendimento de 0% a.a. (ex.: cashback/pontos ou preço parcelado menor).'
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
