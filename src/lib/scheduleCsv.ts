import { formatNumber, type MonthBreakdown } from '../engine'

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

export function buildScheduleCsv(schedule: readonly MonthBreakdown[]): string {
  const rows = schedule.map((row) =>
    [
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
    ].join(';'),
  )
  return [CSV_HEADERS_BASE.join(';'), ...rows].join('\n')
}
