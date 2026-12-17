const currencyFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

/** Format a number as Brazilian Real currency, e.g. `R$ 1.234,56`. */
export function formatCurrency(value: number): string {
  if (!Number.isFinite(value)) return '—'
  return currencyFormatter.format(value)
}

/**
 * Format a percentage value already in percent units (10.5 → `10,50%`).
 * Pass `digits` to override fraction digits (default 2).
 */
export function formatPercent(value: number, digits = 2): string {
  if (!Number.isFinite(value)) return '—'
  const fmt = new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })
  return `${fmt.format(value)}%`
}

/** Format a plain number with pt-BR separators. */
export function formatNumber(value: number, digits = 2): string {
  if (!Number.isFinite(value)) return '—'
  return new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value)
}

/** Label for a day count: `1 dia` / `30 dias`. */
export function formatDays(days: number): string {
  const n = Math.round(days)
  return n === 1 ? '1 dia' : `${n} dias`
}

/** Label for a month count: `1 mês` / `12 meses`. */
export function formatMonths(months: number): string {
  const n = Math.round(months)
  return n === 1 ? '1 mês' : `${n} meses`
}

/**
 * Parse Brazilian decimal / currency strings into a number.
 * Accepts `1.234,56`, `1234,56`, `R$ 1.234,56`, `10%`, plain `1234.56`.
 * Returns `NaN` when the input cannot be parsed.
 */
export function parseBrazilianNumber(raw: string): number {
  if (typeof raw !== 'string') return Number.NaN
  let s = raw.trim()
  if (!s) return Number.NaN

  s = s.replace(/\s/g, '')
  s = s.replace(/^R\$\s?/i, '')
  s = s.replace(/%$/, '')

  // If both `.` and `,` appear, assume `.` = thousands and `,` = decimal
  if (s.includes(',') && s.includes('.')) {
    s = s.replace(/\./g, '').replace(',', '.')
  } else if (s.includes(',')) {
    s = s.replace(',', '.')
  }

  const n = Number(s)
  return Number.isFinite(n) ? n : Number.NaN
}

/** Compact signed currency for advantages, e.g. `+R$ 12,34` / `-R$ 5,00`. */
export function formatSignedCurrency(value: number): string {
  if (!Number.isFinite(value)) return '—'
  if (Math.abs(value) < 5e-3) return formatCurrency(0)
  const abs = formatCurrency(Math.abs(value))
  return value > 0 ? `+${abs}` : `-${abs}`
}
