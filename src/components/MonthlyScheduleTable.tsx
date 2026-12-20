import { useMemo, useState } from 'react'
import {
  formatCurrency,
  formatPercent,
  type CalculationResult,
  type MonthBreakdown,
} from '../engine'
import { copyText } from '../lib/clipboard'
import {
  formatScheduleRewardCell,
  rewardMetricLabel,
} from '../lib/rewardLabels'
import { buildScheduleCsv } from '../lib/scheduleCsv'

type MonthlyScheduleTableProps = {
  result: CalculationResult
  className?: string
}

const COLLAPSED_VISIBLE = 12

function monthLabel(month: MonthBreakdown): string {
  if (month.month === 0) return 'Mês 0 · início'
  return `Mês ${month.month} · ${month.periodDays}d`
}

export function MonthlyScheduleTable({
  result,
  className = '',
}: MonthlyScheduleTableProps) {
  const schedule = result.monthlySchedule
  const installmentRows = schedule.filter((row) => row.month > 0)
  const needsCollapse = installmentRows.length > COLLAPSED_VISIBLE
  const [expanded, setExpanded] = useState(false)
  const [copyFeedback, setCopyFeedback] = useState<'idle' | 'copied' | 'error'>(
    'idle',
  )

  const visibleRows = useMemo(() => {
    if (!needsCollapse || expanded) return schedule
    const monthZero = schedule.filter((row) => row.month === 0)
    return [...monthZero, ...installmentRows.slice(0, COLLAPSED_VISIBLE)]
  }, [expanded, installmentRows, needsCollapse, schedule])

  const totals = useMemo(() => {
    return installmentRows.reduce(
      (acc, row) => ({
        grossYield: acc.grossYield + row.grossYield,
        iofPaid: acc.iofPaid + row.iofPaid,
        irPaid: acc.irPaid + row.irPaid,
        installmentDue: acc.installmentDue + row.installmentDue,
        cashback: acc.cashback + row.cashback,
        netWithdrawal: acc.netWithdrawal + row.netWithdrawal,
        deficit: acc.deficit + row.outOfPocketDeficit,
      }),
      {
        grossYield: 0,
        iofPaid: 0,
        irPaid: 0,
        installmentDue: 0,
        cashback: 0,
        netWithdrawal: 0,
        deficit: 0,
      },
    )
  }, [installmentRows])

  const hasAnyDeficit = schedule.some((row) => row.outOfPocketDeficit > 0)
  const hasAnyIof = schedule.some((row) => row.iofPaid > 0)

  const rewardLabel = rewardMetricLabel(result.rewardSummary)
  const pointsMode = result.rewardSummary.mode === 'points'

  async function handleCopyCsv() {
    const csv = buildScheduleCsv(schedule, result.rewardSummary)
    const ok = await copyText(csv)
    setCopyFeedback(ok ? 'copied' : 'error')
    window.setTimeout(() => setCopyFeedback('idle'), 2000)
  }

  return (
    <section
      className={`rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5 ${className}`}
      aria-labelledby="schedule-heading"
      data-testid="monthly-schedule-table"
    >
      <header className="mb-3 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3
            id="schedule-heading"
            className="m-0 text-base font-semibold tracking-tight text-ink"
          >
            Cronograma mês a mês
          </h3>
          <p className="mt-1 mb-0 text-sm text-muted">
            Cada real de rendimento, IOF, IR, cashback e saldo ao longo do tempo.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void handleCopyCsv()}
          className="min-h-10 rounded-xl border border-border bg-canvas/60 px-3 py-1.5 text-sm font-medium text-ink transition hover:border-accent/40"
          data-testid="copy-csv-button"
        >
          {copyFeedback === 'copied'
            ? 'Copiado!'
            : copyFeedback === 'error'
              ? 'Falha ao copiar'
              : 'Copiar CSV'}
        </button>
      </header>

      <div
        tabIndex={0}
        role="region"
        aria-labelledby="schedule-heading"
        className="max-h-[min(28rem,70vh)] overflow-auto rounded-xl border border-border/80"
        data-testid="schedule-scroll"
      >
        <table
          className={`border-separate border-spacing-0 text-sm ${hasAnyIof ? 'min-w-[60rem]' : 'min-w-[52rem]'}`}
        >
          <caption className="sr-only">
            Cronograma mensal de saldo, rendimento, IOF, IR, parcelas e cashback
          </caption>
          <thead className="sticky top-0 z-[2]">
            <tr className="bg-surface text-left text-xs font-semibold tracking-wide text-muted uppercase">
              <th
                scope="col"
                className="sticky left-0 z-[3] border-b border-border bg-surface px-3 py-2.5"
              >
                Mês
              </th>
              <th scope="col" className="border-b border-border px-3 py-2.5 text-right">
                Saldo inicial
              </th>
              <th scope="col" className="border-b border-border px-3 py-2.5 text-right">
                Rend. bruto
              </th>
              {hasAnyIof ? (
                <th
                  scope="col"
                  className="border-b border-border px-3 py-2.5 text-right"
                  data-testid="schedule-iof-header"
                >
                  IOF
                </th>
              ) : null}
              <th scope="col" className="border-b border-border px-3 py-2.5 text-right">
                Alíquota / IR
              </th>
              <th scope="col" className="border-b border-border px-3 py-2.5 text-right">
                Parcela
              </th>
              <th
                scope="col"
                className="border-b border-border px-3 py-2.5 text-right"
                data-testid="schedule-reward-header"
              >
                {rewardLabel}
              </th>
              <th scope="col" className="border-b border-border px-3 py-2.5 text-right">
                Resgate líq.
              </th>
              {hasAnyDeficit ? (
                <th scope="col" className="border-b border-border px-3 py-2.5 text-right">
                  Déficit
                </th>
              ) : null}
              <th scope="col" className="border-b border-border px-3 py-2.5 text-right">
                Saldo final
              </th>
            </tr>
          </thead>
          <tbody>
            {visibleRows.map((row) => {
              const deficit = row.outOfPocketDeficit > 0
              const rowHasIof = row.iofPaid > 0
              return (
                <tr
                  key={row.month}
                  data-testid={`schedule-row-${row.month}`}
                  className={deficit ? 'bg-warn-soft/40' : undefined}
                >
                  <th
                    scope="row"
                    className="sticky left-0 z-[1] border-b border-border/70 bg-surface px-3 py-2 text-left font-medium text-ink whitespace-nowrap"
                  >
                    {monthLabel(row)}
                    {deficit ? (
                      <span className="ml-2 inline-flex rounded-md bg-warn-soft px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-warn uppercase">
                        Déficit
                      </span>
                    ) : null}
                    {rowHasIof ? (
                      <span className="ml-2 inline-flex rounded-md bg-accent-soft px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-accent uppercase">
                        IOF
                      </span>
                    ) : null}
                  </th>
                  <td className="border-b border-border/70 px-3 py-2 text-right text-ink tabular-nums">
                    {formatCurrency(row.openingBalanceGross)}
                  </td>
                  <td className="border-b border-border/70 px-3 py-2 text-right text-ink tabular-nums">
                    {formatCurrency(row.grossYield)}
                  </td>
                  {hasAnyIof ? (
                    <td className="border-b border-border/70 px-3 py-2 text-right text-ink tabular-nums">
                      {rowHasIof ? (
                        <>
                          <span className="text-muted">
                            {formatPercent(row.iofRate * 100, 0)}
                          </span>
                          <span className="mx-1 text-muted">·</span>
                          {formatCurrency(row.iofPaid)}
                        </>
                      ) : (
                        '—'
                      )}
                    </td>
                  ) : null}
                  <td className="border-b border-border/70 px-3 py-2 text-right text-ink tabular-nums">
                    <span className="text-muted">
                      {formatPercent(row.irRate * 100, 1)}
                    </span>
                    <span className="mx-1 text-muted">·</span>
                    {formatCurrency(row.irPaid)}
                  </td>
                  <td className="border-b border-border/70 px-3 py-2 text-right text-ink tabular-nums">
                    {formatCurrency(row.installmentDue)}
                  </td>
                  <td className="border-b border-border/70 px-3 py-2 text-right text-ink tabular-nums">
                    {formatScheduleRewardCell(
                      row.cashback,
                      result.rewardSummary.pointsPerBrl,
                      row.installmentDue,
                      result.rewardSummary.mode,
                    )}
                  </td>
                  <td className="border-b border-border/70 px-3 py-2 text-right text-ink tabular-nums">
                    {formatCurrency(row.netWithdrawal)}
                  </td>
                  {hasAnyDeficit ? (
                    <td className="border-b border-border/70 px-3 py-2 text-right text-ink tabular-nums">
                      {deficit ? formatCurrency(row.outOfPocketDeficit) : '—'}
                    </td>
                  ) : null}
                  <td className="border-b border-border/70 px-3 py-2 text-right font-medium text-ink tabular-nums">
                    {formatCurrency(row.closingBalanceGross)}
                  </td>
                </tr>
              )
            })}
          </tbody>
          <tfoot>
            <tr
              className="bg-accent-soft/40 text-sm font-semibold text-ink"
              data-testid="schedule-totals"
            >
              <th
                scope="row"
                className="sticky left-0 z-[1] border-t border-border bg-accent-soft/40 px-3 py-2.5 text-left"
              >
                Totais (parcelas)
              </th>
              <td className="border-t border-border px-3 py-2.5 text-right tabular-nums">
                —
              </td>
              <td className="border-t border-border px-3 py-2.5 text-right tabular-nums">
                {formatCurrency(totals.grossYield)}
              </td>
              {hasAnyIof ? (
                <td className="border-t border-border px-3 py-2.5 text-right tabular-nums">
                  {formatCurrency(totals.iofPaid)}
                </td>
              ) : null}
              <td className="border-t border-border px-3 py-2.5 text-right tabular-nums">
                {formatCurrency(totals.irPaid)}
              </td>
              <td className="border-t border-border px-3 py-2.5 text-right tabular-nums">
                {formatCurrency(totals.installmentDue)}
              </td>
              <td className="border-t border-border px-3 py-2.5 text-right tabular-nums">
                {pointsMode
                  ? formatScheduleRewardCell(
                      totals.cashback,
                      result.rewardSummary.pointsPerBrl,
                      totals.installmentDue,
                      result.rewardSummary.mode,
                    )
                  : formatCurrency(totals.cashback)}
              </td>
              <td className="border-t border-border px-3 py-2.5 text-right tabular-nums">
                {formatCurrency(totals.netWithdrawal)}
              </td>
              {hasAnyDeficit ? (
                <td className="border-t border-border px-3 py-2.5 text-right tabular-nums">
                  {formatCurrency(totals.deficit)}
                </td>
              ) : null}
              <td className="border-t border-border px-3 py-2.5 text-right tabular-nums">
                {formatCurrency(
                  schedule[schedule.length - 1]?.closingBalanceGross ?? 0,
                )}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      {needsCollapse ? (
        <div className="mt-3">
          <button
            type="button"
            onClick={() => setExpanded((value) => !value)}
            className="min-h-10 rounded-xl border border-border bg-canvas/60 px-3 py-1.5 text-sm font-medium text-ink transition hover:border-accent/40"
            data-testid="schedule-expand-toggle"
            aria-expanded={expanded}
          >
            {expanded
              ? 'Recolher'
              : `Mostrar todos os ${installmentRows.length} meses`}
          </button>
        </div>
      ) : null}
    </section>
  )
}
