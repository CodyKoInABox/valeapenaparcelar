import { RefreshCw } from 'lucide-react'
import { formatNumber } from '../../engine'
import type { BcbRates } from '../../lib/bcbRates'
import type { BcbRatesUiStatus } from '../../hooks/useBcbRates'

type BcbRatesStatusProps = {
  rates: BcbRates | null
  status: BcbRatesUiStatus
  onRefresh: () => void
  /** When set, show a subtle control to apply the official reference rate. */
  applyLabel?: string | null
  onApply?: () => void
}

function statusDate(rates: BcbRates): string {
  // Prefer the CDI observation date; fall back to Selic when derived.
  return rates.cdiDate || rates.selicDate
}

export function BcbRatesStatus({
  rates,
  status,
  onRefresh,
  applyLabel,
  onApply,
}: BcbRatesStatusProps) {
  const busy = status === 'loading'

  return (
    <div
      className="mt-2 flex flex-col gap-1.5"
      data-testid="bcb-rates-status"
      data-status={status}
    >
      {status === 'loading' && !rates ? (
        <p
          className="m-0 text-xs text-muted"
          data-testid="bcb-rates-loading"
          aria-live="polite"
        >
          Buscando CDI no Banco Central…
        </p>
      ) : null}

      {rates && (status === 'ready' || status === 'loading') ? (
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
          <p className="m-0" data-testid="bcb-rates-live">
            Taxa oficial BCB: CDI {formatNumber(rates.cdiAnnualPercent, 2)}% ·
            Selic {formatNumber(rates.selicAnnualPercent, 2)}% (
            {statusDate(rates)})
          </p>
          <button
            type="button"
            onClick={onRefresh}
            disabled={busy}
            aria-label="Atualizar taxas do BCB"
            title="Atualizar taxas do BCB"
            data-testid="bcb-rates-refresh"
            className="inline-flex size-7 items-center justify-center rounded-lg border border-transparent text-muted transition hover:border-border hover:bg-canvas/80 hover:text-ink disabled:opacity-50"
          >
            <RefreshCw
              className={`size-3.5 ${busy ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
          </button>
        </div>
      ) : null}

      {status === 'error' && !rates ? (
        <div
          className="flex flex-wrap items-center gap-2 text-xs text-muted"
          data-testid="bcb-rates-error"
        >
          <p className="m-0">Usando taxa de referência padrão</p>
          <button
            type="button"
            onClick={onRefresh}
            data-testid="bcb-rates-retry"
            className="rounded-lg border border-border bg-canvas/50 px-2 py-1 font-medium text-ink transition hover:border-accent/40 hover:bg-accent-soft"
          >
            Tentar novamente
          </button>
        </div>
      ) : null}

      {applyLabel && onApply ? (
        <div>
          <button
            type="button"
            onClick={onApply}
            data-testid="bcb-rates-apply"
            className="rounded-lg border border-border/80 bg-canvas/40 px-2.5 py-1 text-xs font-medium text-muted transition hover:border-accent/40 hover:bg-accent-soft hover:text-ink"
          >
            {applyLabel}
          </button>
        </div>
      ) : null}
    </div>
  )
}
