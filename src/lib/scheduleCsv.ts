import {
  formatNumber,
  type MonthBreakdown,
  type RewardSummary,
} from '../engine'

const CSV_HEADERS_BASE = [
  'Mês',
  'Dias corridos',
  'Saldo inicial',
  'Rendimento bruto',
  'Alíquota IOF',
  'IOF pago',
  'Alíquota IR',
  'IR pago',
  'Parcela',
  'Cashback',
  'Resgate líquido',
  'Déficit',
  'Saldo final',
] as const

function csvNumber(value: number): string {
  if (!Number.isFinite(value)) return ''
  return formatNumber(value, 2)
}

function rewardHeader(summary?: RewardSummary): string {
  return summary?.mode === 'points' ? 'Pontos/milhas (R$)' : 'Cashback'
}

export function buildScheduleCsv(
  schedule: readonly MonthBreakdown[],
  rewardSummary?: RewardSummary,
): string {
  const headers = CSV_HEADERS_BASE.map((header) =>
    header === 'Cashback' ? rewardHeader(rewardSummary) : header,
  )
  const rows = schedule.map((row) => {
    const cells = [
      String(row.month),
      String(row.elapsedDays),
      csvNumber(row.openingBalanceGross),
      csvNumber(row.grossYield),
      csvNumber(row.iofRate * 100),
      csvNumber(row.iofPaid),
      csvNumber(row.irRate * 100),
      csvNumber(row.irPaid),
      csvNumber(row.installmentDue),
      csvNumber(row.cashback),
      csvNumber(row.netWithdrawal),
      csvNumber(row.outOfPocketDeficit),
      csvNumber(row.closingBalanceGross),
    ]
    if (rewardSummary?.mode === 'points') {
      const pts =
        rewardSummary.pointsPerBrl > 0 && row.installmentDue > 0
          ? row.installmentDue * rewardSummary.pointsPerBrl
          : 0
      // Insert estimated points right after the R$ reward column.
      cells.splice(10, 0, csvNumber(pts))
    }
    return cells.join(';')
  })

  if (rewardSummary?.mode === 'points') {
    const cashbackIdx = headers.indexOf(rewardHeader(rewardSummary))
    if (cashbackIdx >= 0) {
      headers.splice(cashbackIdx + 1, 0, 'Pontos estimados')
    }
  }

  return [headers.join(';'), ...rows].join('\n')
}
