import { useId, useState } from 'react'
import {
  formatCurrency,
  formatSignedCurrency,
  type CalculationResult,
} from '../../engine'
import { clamp, niceCeil } from './chartUtils'

type ComparisonBreakdownChartProps = {
  result: CalculationResult
  className?: string
}

type MetricKey =
  | 'effectiveCost'
  | 'grossYield'
  | 'iofPaid'
  | 'irPaid'
  | 'cashback'
  | 'netAdvantage'

type MetricRow = {
  key: MetricKey
  label: string
  cash: number
  installments: number
}

const VIEW_W = 640
const ROW_H = 52
const PAD = { top: 8, right: 20, bottom: 8, left: 132 }
const BAR_GAP = 6
const BAR_H = 14

function buildMetrics(result: CalculationResult): MetricRow[] {
  const rows: MetricRow[] = [
    {
      key: 'effectiveCost',
      label: 'Custo líquido efetivo',
      cash: result.effectiveCostCash,
      installments: result.effectiveCostInstallments,
    },
    {
      key: 'grossYield',
      label: 'Rendimento bruto',
      cash: 0,
      installments: result.totalGrossYield,
    },
  ]

  if (result.totalIofPaid > 0) {
    rows.push({
      key: 'iofPaid',
      label: 'IOF pago',
      cash: 0,
      installments: result.totalIofPaid,
    })
  }

  rows.push(
    {
      key: 'irPaid',
      label: 'IR pago',
      cash: 0,
      installments: result.totalIrPaid,
    },
    {
      key: 'cashback',
      label: result.rewardSummary.mode === 'points' ? 'Pontos/milhas' : 'Cashback',
      cash: result.totalCashbackCash,
      installments: result.totalCashbackInstallments,
    },
    {
      key: 'netAdvantage',
      label: 'Vantagem líquida',
      cash:
        result.verdict === 'cash' ? Math.abs(result.advantageAmount) : 0,
      installments:
        result.verdict === 'installments'
          ? result.advantageAmount
          : result.verdict === 'prepayment' && result.prepaymentSummary
            ? Math.max(0, result.prepaymentSummary.advantageVsInstallments)
            : 0,
    },
  )

  return rows
}

export function ComparisonBreakdownChart({
  result,
  className = '',
}: ComparisonBreakdownChartProps) {
  const clipId = useId()
  const [activeKey, setActiveKey] = useState<MetricKey | null>(null)
  const metrics = buildMetrics(result)
  const maxAbs = Math.max(
    1,
    ...metrics.flatMap((m) => [Math.abs(m.cash), Math.abs(m.installments)]),
  )
  const xMax = niceCeil(maxAbs)
  const plotW = VIEW_W - PAD.left - PAD.right
  const viewH = PAD.top + PAD.bottom + metrics.length * ROW_H

  const active = metrics.find((m) => m.key === activeKey) ?? null

  return (
    <section
      className={`rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5 ${className}`}
      aria-labelledby="comparison-chart-heading"
      data-testid="comparison-breakdown-chart"
    >
      <header className="mb-3 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h3
            id="comparison-chart-heading"
            className="m-0 text-base font-semibold tracking-tight text-ink"
          >
            Custo & benefício: à vista vs parcelado
          </h3>
          <p className="mt-1 mb-0 text-sm text-muted">
            Barras agrupadas mostram por que uma opção venceu.
          </p>
        </div>
        <div className="flex flex-wrap gap-3 text-xs text-muted">
          <span className="inline-flex items-center gap-1.5">
            <span
              className="inline-block size-2.5 rounded-sm bg-neutral"
              aria-hidden
            />
            À vista
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="inline-block size-2.5 rounded-sm bg-accent"
              aria-hidden
            />
            Parcelado
          </span>
        </div>
      </header>

      <div className="relative">
        <svg
          viewBox={`0 0 ${VIEW_W} ${viewH}`}
          role="img"
          aria-labelledby="comparison-chart-heading comparison-chart-desc"
          className="h-auto w-full"
          data-testid="comparison-breakdown-svg"
        >
          <title>Comparativo de custo e benefício</title>
          <desc id="comparison-chart-desc">
            Gráfico de barras horizontais comparando custo líquido, rendimento,
            IR, cashback e vantagem líquida entre à vista e parcelado.
          </desc>

          <defs>
            <clipPath id={clipId}>
              <rect
                x={PAD.left}
                y={0}
                width={plotW}
                height={viewH}
                rx={4}
              />
            </clipPath>
          </defs>

          {metrics.map((metric, rowIndex) => {
            const y0 = PAD.top + rowIndex * ROW_H
            const cashW = clamp((Math.abs(metric.cash) / xMax) * plotW, 0, plotW)
            const instW = clamp(
              (Math.abs(metric.installments) / xMax) * plotW,
              0,
              plotW,
            )
            const selected = activeKey === metric.key
            const label = `${metric.label}. À vista ${formatCurrency(metric.cash)}. Parcelado ${formatCurrency(metric.installments)}.`

            return (
              <g key={metric.key} data-testid={`comparison-row-${metric.key}`}>
                <rect
                  x={0}
                  y={y0}
                  width={VIEW_W}
                  height={ROW_H - 4}
                  rx={10}
                  fill={
                    selected
                      ? 'color-mix(in oklab, var(--vap-accent-soft) 70%, transparent)'
                      : 'transparent'
                  }
                />
                <text
                  x={PAD.left - 12}
                  y={y0 + ROW_H / 2 - 2}
                  textAnchor="end"
                  dominantBaseline="middle"
                  className="fill-ink text-[11px] font-medium"
                >
                  {metric.label}
                </text>

                <g clipPath={`url(#${clipId})`}>
                  <rect
                    x={PAD.left}
                    y={y0 + 8}
                    width={cashW}
                    height={BAR_H}
                    rx={4}
                    fill="var(--vap-neutral)"
                    opacity={0.85}
                  />
                  <rect
                    x={PAD.left}
                    y={y0 + 8 + BAR_H + BAR_GAP}
                    width={instW}
                    height={BAR_H}
                    rx={4}
                    fill="var(--vap-accent)"
                    opacity={0.95}
                  />
                </g>

                <text
                  x={PAD.left + cashW + 6}
                  y={y0 + 8 + BAR_H / 2 + 1}
                  dominantBaseline="middle"
                  className="fill-muted text-[10px] tabular-nums"
                >
                  {formatCurrency(metric.cash)}
                </text>
                <text
                  x={PAD.left + instW + 6}
                  y={y0 + 8 + BAR_H + BAR_GAP + BAR_H / 2 + 1}
                  dominantBaseline="middle"
                  className="fill-muted text-[10px] tabular-nums"
                >
                  {formatCurrency(metric.installments)}
                </text>

                <rect
                  x={0}
                  y={y0}
                  width={VIEW_W}
                  height={ROW_H - 4}
                  fill="transparent"
                  tabIndex={0}
                  role="button"
                  aria-label={label}
                  aria-pressed={selected}
                  data-testid={`comparison-focus-${metric.key}`}
                  className="cursor-pointer outline-none"
                  onMouseEnter={() => setActiveKey(metric.key)}
                  onMouseLeave={() => setActiveKey(null)}
                  onFocus={() => setActiveKey(metric.key)}
                  onBlur={() => setActiveKey(null)}
                  onClick={() => setActiveKey(metric.key)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault()
                      setActiveKey(metric.key)
                    }
                    if (event.key === 'Escape') setActiveKey(null)
                  }}
                />
              </g>
            )
          })}
        </svg>

        {active ? (
          <div
            role="tooltip"
            data-testid="comparison-chart-tooltip"
            className="pointer-events-none absolute top-2 right-2 z-10 max-w-[16rem] rounded-xl border border-border bg-canvas/95 px-3 py-2 text-xs shadow-md backdrop-blur-sm"
          >
            <p className="m-0 font-semibold text-ink">{active.label}</p>
            <dl className="mt-2 mb-0 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-muted">
              <dt>À vista</dt>
              <dd className="m-0 text-right text-ink tabular-nums">
                {formatCurrency(active.cash)}
              </dd>
              <dt>Parcelado</dt>
              <dd className="m-0 text-right text-ink tabular-nums">
                {formatCurrency(active.installments)}
              </dd>
              {active.key === 'netAdvantage' ? (
                <>
                  <dt>Diferença</dt>
                  <dd className="m-0 text-right text-ink tabular-nums">
                    {formatSignedCurrency(result.advantageAmount)}
                  </dd>
                </>
              ) : null}
            </dl>
          </div>
        ) : null}
      </div>

      <p className="sr-only" aria-live="polite">
        {active
          ? `${active.label}. À vista ${formatCurrency(active.cash)}. Parcelado ${formatCurrency(active.installments)}.`
          : ''}
      </p>
    </section>
  )
}
