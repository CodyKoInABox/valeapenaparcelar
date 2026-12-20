import { useId, useState } from 'react'
import {
  formatCurrency,
  formatDays,
  formatPercent,
  type CalculationResult,
  type MonthBreakdown,
  type RewardSummary,
} from '../../engine'
import {
  formatScheduleRewardCell,
  rewardMetricLabel,
} from '../../lib/rewardLabels'
import { buildAreaPath, buildLinePath, clamp, niceCeil } from './chartUtils'

type BalanceEvolutionChartProps = {
  result: CalculationResult
  className?: string
}

type ChartPoint = {
  month: MonthBreakdown
  x: number
  y: number
  balance: number
  isDeficit: boolean
}

const VIEW_W = 640
const VIEW_H = 260
const PAD = { top: 20, right: 16, bottom: 36, left: 56 }

function tooltipCopy(
  month: MonthBreakdown,
  rewardSummary: RewardSummary,
): string {
  const label =
    month.month === 0
      ? 'Mês 0 · início'
      : `Mês ${month.month} · ${formatDays(month.periodDays)}`
  const rewardLabel = rewardMetricLabel(rewardSummary)
  const rewardValue = formatScheduleRewardCell(
    month.cashback,
    rewardSummary.pointsPerBrl,
    month.installmentDue,
    rewardSummary.mode,
  )
  return [
    label,
    `Saldo: ${formatCurrency(month.closingBalanceGross)}`,
    `Rendimento bruto: ${formatCurrency(month.grossYield)}`,
    `IR: ${formatCurrency(month.irPaid)} (${formatPercent(month.irRate * 100, 1)})`,
    `${rewardLabel}: ${rewardValue}`,
    `Parcela: ${formatCurrency(month.installmentDue)}`,
  ].join('. ')
}

export function BalanceEvolutionChart({
  result,
  className = '',
}: BalanceEvolutionChartProps) {
  const gradientId = useId()
  const deficitGradientId = useId()
  const [activeIndex, setActiveIndex] = useState<number | null>(null)

  const schedule = result.monthlySchedule
  const balances = schedule.map((m) => m.closingBalanceGross)
  const maxBalance = Math.max(0, ...balances, result.purchase.cashPrice)
  const minBalance = Math.min(0, ...balances)
  const yMax = niceCeil(Math.max(maxBalance, Math.abs(minBalance) * 1.05, 1))
  const yMin = minBalance < 0 ? -niceCeil(Math.abs(minBalance)) : 0

  const plotW = VIEW_W - PAD.left - PAD.right
  const plotH = VIEW_H - PAD.top - PAD.bottom
  const yZero =
    yMax === yMin
      ? PAD.top + plotH
      : PAD.top + ((yMax - 0) / (yMax - yMin)) * plotH

  const points: ChartPoint[] = schedule.map((month, index) => {
    const x =
      schedule.length <= 1
        ? PAD.left + plotW / 2
        : PAD.left + (index / (schedule.length - 1)) * plotW
    const balance = month.closingBalanceGross
    const y =
      yMax === yMin
        ? yZero
        : PAD.top + ((yMax - balance) / (yMax - yMin)) * plotH
    return {
      month,
      x,
      y: clamp(y, PAD.top, PAD.top + plotH),
      balance,
      isDeficit: balance < 0 || month.outOfPocketDeficit > 0,
    }
  })

  const positivePoints = points.map((p) => ({
    x: p.x,
    y: Math.min(p.y, yZero),
  }))
  const negativePoints = points.map((p) => ({
    x: p.x,
    y: Math.max(p.y, yZero),
  }))

  const active = activeIndex === null ? null : points[activeIndex]
  const hasDeficit = points.some((p) => p.balance < 0)

  const yTicks = [yMax, yMax / 2, 0, ...(yMin < 0 ? [yMin / 2, yMin] : [])]
    .filter((v, i, arr) => arr.indexOf(v) === i)
    .sort((a, b) => b - a)

  return (
    <section
      className={`rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5 ${className}`}
      aria-labelledby="balance-chart-heading"
      data-testid="balance-evolution-chart"
    >
      <header className="mb-3">
        <h3
          id="balance-chart-heading"
          className="m-0 text-base font-semibold tracking-tight text-ink"
        >
          Evolução do saldo investido
        </h3>
        <p className="mt-1 mb-0 text-sm text-muted">
          Do mês 0 (à vista investido) até a última parcela. Passe o mouse ou
          foque um ponto para ver o detalhe.
        </p>
      </header>

      <div className="relative">
        <svg
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          role="img"
          aria-labelledby="balance-chart-heading balance-chart-desc"
          className="h-auto w-full"
          data-testid="balance-evolution-svg"
        >
          <title>Evolução do saldo investido</title>
          <desc id="balance-chart-desc">
            Gráfico de área com o saldo bruto mês a mês. Pontos interativos
            mostram rendimento, IR, cashback e parcela.
          </desc>

          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop
                offset="0%"
                stopColor="var(--vap-good)"
                stopOpacity="0.35"
              />
              <stop
                offset="100%"
                stopColor="var(--vap-good)"
                stopOpacity="0.02"
              />
            </linearGradient>
            <linearGradient id={deficitGradientId} x1="0" y1="0" x2="0" y2="1">
              <stop
                offset="0%"
                stopColor="var(--vap-warn)"
                stopOpacity="0.05"
              />
              <stop
                offset="100%"
                stopColor="var(--vap-warn)"
                stopOpacity="0.35"
              />
            </linearGradient>
          </defs>

          {yTicks.map((tick) => {
            const y =
              yMax === yMin
                ? yZero
                : PAD.top + ((yMax - tick) / (yMax - yMin)) * plotH
            return (
              <g key={tick}>
                <line
                  x1={PAD.left}
                  x2={VIEW_W - PAD.right}
                  y1={y}
                  y2={y}
                  stroke="var(--vap-border)"
                  strokeDasharray={tick === 0 ? undefined : '4 4'}
                  strokeWidth={tick === 0 ? 1.25 : 1}
                />
                <text
                  x={PAD.left - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-muted text-[10px] tabular-nums"
                >
                  {formatCurrency(tick)}
                </text>
              </g>
            )
          })}

          {hasDeficit ? (
            <path
              d={buildAreaPath(negativePoints, yZero)}
              fill={`url(#${deficitGradientId})`}
              data-testid="balance-deficit-area"
            />
          ) : null}

          <path
            d={buildAreaPath(positivePoints, yZero)}
            fill={`url(#${gradientId})`}
            data-testid="balance-positive-area"
          />

          <path
            d={buildLinePath(points)}
            fill="none"
            stroke="var(--vap-good)"
            strokeWidth={2.25}
            strokeLinejoin="round"
            strokeLinecap="round"
          />

          {points.map((point, index) => {
            const selected = activeIndex === index
            const fill = point.isDeficit
              ? 'var(--vap-warn)'
              : 'var(--vap-good)'
            return (
              <g key={point.month.month}>
                <circle
                  cx={point.x}
                  cy={point.y}
                  r={selected ? 7 : 5}
                  fill={fill}
                  stroke="var(--vap-surface)"
                  strokeWidth={2}
                  tabIndex={0}
                  role="button"
                  aria-label={tooltipCopy(point.month, result.rewardSummary)}
                  aria-pressed={selected}
                  data-testid={`balance-point-${point.month.month}`}
                  className="cursor-pointer outline-none focus-visible:stroke-accent"
                  onMouseEnter={() => setActiveIndex(index)}
                  onMouseLeave={() => setActiveIndex(null)}
                  onFocus={() => setActiveIndex(index)}
                  onBlur={() => setActiveIndex(null)}
                  onClick={() => setActiveIndex(index)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault()
                      setActiveIndex(index)
                    }
                    if (event.key === 'Escape') setActiveIndex(null)
                  }}
                />
              </g>
            )
          })}

          {points
            .filter(
              (_, index) =>
                index === 0 ||
                index === points.length - 1 ||
                points.length <= 8 ||
                index % Math.ceil(points.length / 6) === 0,
            )
            .map((point) => (
              <text
                key={`label-${point.month.month}`}
                x={point.x}
                y={VIEW_H - 10}
                textAnchor="middle"
                className="fill-muted text-[10px] tabular-nums"
              >
                {point.month.month === 0 ? '0' : `M${point.month.month}`}
              </text>
            ))}
        </svg>

        {active ? (
          <div
            role="tooltip"
            data-testid="balance-chart-tooltip"
            className="pointer-events-none absolute top-2 right-2 z-10 max-w-[16rem] rounded-xl border border-border bg-canvas/95 px-3 py-2 text-xs shadow-md backdrop-blur-sm"
          >
            <p className="m-0 font-semibold text-ink">
              {active.month.month === 0
                ? 'Mês 0 · início'
                : `Mês ${active.month.month} · ${formatDays(active.month.periodDays)}`}
            </p>
            <dl className="mt-2 mb-0 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-muted">
              <dt>Saldo</dt>
              <dd className="m-0 text-right text-ink tabular-nums">
                {formatCurrency(active.month.closingBalanceGross)}
              </dd>
              <dt>Rend. bruto</dt>
              <dd className="m-0 text-right text-ink tabular-nums">
                {formatCurrency(active.month.grossYield)}
              </dd>
              <dt>IR</dt>
              <dd className="m-0 text-right text-ink tabular-nums">
                {formatCurrency(active.month.irPaid)}
              </dd>
              <dt>{rewardMetricLabel(result.rewardSummary)}</dt>
              <dd className="m-0 text-right text-ink tabular-nums">
                {formatScheduleRewardCell(
                  active.month.cashback,
                  result.rewardSummary.pointsPerBrl,
                  active.month.installmentDue,
                  result.rewardSummary.mode,
                )}
              </dd>
              <dt>Parcela</dt>
              <dd className="m-0 text-right text-ink tabular-nums">
                {formatCurrency(active.month.installmentDue)}
              </dd>
            </dl>
          </div>
        ) : null}
      </div>

      <p className="sr-only" aria-live="polite">
        {active ? tooltipCopy(active.month, result.rewardSummary) : ''}
      </p>
    </section>
  )
}
