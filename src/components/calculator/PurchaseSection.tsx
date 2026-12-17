import {
  formatCurrency,
  formatPercent,
  normalizePurchase,
} from '../../engine'
import {
  INSTALLMENT_CHIPS,
  MODE_OPTIONS,
  type CalculatorFormState,
} from '../../lib/calculatorDefaults'
import { formToPurchase } from '../../lib/calculatorDefaults'
import { ChipGroup } from './ui/ChipGroup'
import { ModeTabs } from './ui/ModeTabs'
import { NumericField } from './ui/NumericField'
import { SectionCard } from './ui/SectionCard'
import type { PurchaseInputMode } from '../../engine'

type PurchaseSectionProps = {
  state: CalculatorFormState
  onChange: (patch: Partial<CalculatorFormState>) => void
}

function liveSummary(state: CalculatorFormState): string | null {
  try {
    const purchase = normalizePurchase(formToPurchase(state))
    const juros =
      Math.abs(purchase.impliedMonthlyInterestPercent) < 0.005
        ? 'sem juros implícitos'
        : `Juros implícitos: ${formatPercent(purchase.impliedMonthlyInterestPercent, 2)} a.m.`
    return `${purchase.installments}x de ${formatCurrency(purchase.installmentAmount)} · À vista ${formatCurrency(purchase.cashPrice)} · ${juros}`
  } catch {
    return null
  }
}

export function PurchaseSection({ state, onChange }: PurchaseSectionProps) {
  const modeMeta = MODE_OPTIONS.find((m) => m.id === state.mode)
  const summary = liveSummary(state)

  function setMode(mode: PurchaseInputMode) {
    onChange({ mode })
  }

  return (
    <SectionCard
      id="compra-heading"
      title="Compra"
      description={
        modeMeta?.description ??
        'Escolha como a loja descreve o preço à vista e o parcelado.'
      }
    >
      <ModeTabs value={state.mode} onChange={setMode} />

      <div
        id="purchase-mode-panel"
        role="tabpanel"
        aria-labelledby={`mode-tab-${state.mode}`}
        className="mt-4 grid gap-4 sm:grid-cols-2"
      >
        {state.mode === 'list-plus-discount' ? (
          <>
            <NumericField
              name="listPrice"
              label="Preço de tabela"
              prefix="R$"
              value={state.listPrice}
              min={0}
              onChange={(listPrice) => onChange({ listPrice })}
            />
            <NumericField
              name="cashDiscountPercent"
              label="Desconto à vista"
              suffix="%"
              value={state.cashDiscountPercent}
              min={0}
              max={100}
              onChange={(cashDiscountPercent) =>
                onChange({ cashDiscountPercent })
              }
            />
          </>
        ) : null}

        {state.mode === 'cash-vs-total' ? (
          <>
            <NumericField
              name="cashPrice"
              label="Preço à vista"
              prefix="R$"
              value={state.cashPrice}
              min={0}
              onChange={(cashPrice) => onChange({ cashPrice })}
            />
            <NumericField
              name="totalInstallmentPrice"
              label="Total parcelado"
              prefix="R$"
              value={state.totalInstallmentPrice}
              min={0}
              onChange={(totalInstallmentPrice) =>
                onChange({ totalInstallmentPrice })
              }
            />
          </>
        ) : null}

        {state.mode === 'cash-plus-installment' ? (
          <>
            <NumericField
              name="cashPrice"
              label="Preço à vista"
              prefix="R$"
              value={state.cashPrice}
              min={0}
              onChange={(cashPrice) => onChange({ cashPrice })}
            />
            <NumericField
              name="installmentAmount"
              label="Valor da parcela"
              prefix="R$"
              value={state.installmentAmount}
              min={0}
              onChange={(installmentAmount) => onChange({ installmentAmount })}
            />
          </>
        ) : null}

        {state.mode === 'cash-plus-interest' ? (
          <>
            <NumericField
              name="cashPrice"
              label="Preço à vista"
              prefix="R$"
              value={state.cashPrice}
              min={0}
              onChange={(cashPrice) => onChange({ cashPrice })}
            />
            <NumericField
              name="monthlyInterestRate"
              label="Juros ao mês"
              suffix="% a.m."
              value={state.monthlyInterestRate}
              min={0}
              onChange={(monthlyInterestRate) =>
                onChange({ monthlyInterestRate })
              }
            />
          </>
        ) : null}

        <div className="sm:col-span-2">
          <ChipGroup
            label="Parcelas rápidas"
            value={state.installments}
            options={INSTALLMENT_CHIPS.map((n) => ({
              value: n,
              label: `${n}x`,
            }))}
            onChange={(installments) => onChange({ installments })}
          />
          <div className="mt-3 max-w-xs">
            <NumericField
              name="installments"
              label="Número de parcelas"
              value={state.installments}
              integer
              digits={0}
              min={1}
              max={72}
              hint="Entre 1 e 72 parcelas."
              onChange={(installments) => onChange({ installments })}
            />
          </div>
        </div>
      </div>

      {summary ? (
        <p
          className="mt-4 mb-0 inline-flex max-w-full flex-wrap items-center gap-x-2 rounded-full border border-border bg-accent-soft/70 px-3 py-1.5 text-xs font-medium text-ink tabular-nums sm:text-sm"
          data-testid="purchase-live-summary"
        >
          {summary}
        </p>
      ) : (
        <p className="mt-4 mb-0 text-sm text-muted">
          Ajuste os valores para ver o resumo da compra.
        </p>
      )}
    </SectionCard>
  )
}
