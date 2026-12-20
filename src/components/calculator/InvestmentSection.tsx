import {
  annualPercentToMonthlyRate,
  formatPercent,
  INVESTMENT_PRESETS,
  resolveAnnualRatePercent,
  type TaxRegime,
} from '../../engine'
import {
  TAX_REGIME_OPTIONS,
  applyInvestmentPreset,
  formToInvestment,
  type CalculatorFormState,
} from '../../lib/calculatorDefaults'
import type { BcbRates } from '../../lib/bcbRates'
import type { BcbRatesUiStatus } from '../../hooks/useBcbRates'
import { BcbRatesStatus } from './BcbRatesStatus'
import { NumericField } from './ui/NumericField'
import { SectionCard } from './ui/SectionCard'
import { ToggleField } from './ui/ToggleField'

type InvestmentSectionProps = {
  state: CalculatorFormState
  onChange: (patch: Partial<CalculatorFormState>) => void
  onReplace: (next: CalculatorFormState) => void
  bcbRates?: BcbRates | null
  bcbStatus?: BcbRatesUiStatus
  onRefreshBcbRates?: () => void
  bcbApplyLabel?: string | null
  onApplyBcbRates?: () => void
  /** Called when the user manually edits the CDI / annual rate fields. */
  onManualRateEdit?: () => void
}

export function InvestmentSection({
  state,
  onChange,
  onReplace,
  bcbRates = null,
  bcbStatus = 'idle',
  onRefreshBcbRates,
  bcbApplyLabel = null,
  onApplyBcbRates,
  onManualRateEdit,
}: InvestmentSectionProps) {
  const investment = formToInvestment(state)
  const grossAnnual = resolveAnnualRatePercent(investment)
  const grossMonthly = annualPercentToMonthlyRate(grossAnnual) * 100
  const taxHelp =
    TAX_REGIME_OPTIONS.find((option) => option.id === state.taxRegime)?.help ??
    ''
  const iofExempt = state.taxRegime === 'exempt'

  return (
    <SectionCard
      id="investimento-heading"
      title="Investimento & IR"
      description="Onde o dinheiro rende enquanto as parcelas vencem — e como o IR afeta o resultado."
    >
      <div
        role="listbox"
        aria-label="Presets de investimento"
        className="grid gap-2 sm:grid-cols-2"
      >
        {INVESTMENT_PRESETS.map((preset) => {
          const selected = preset.id === state.investmentPresetId
          return (
            <button
              key={preset.id}
              type="button"
              role="option"
              aria-selected={selected}
              title={preset.description}
              onClick={() => onReplace(applyInvestmentPreset(state, preset.id))}
              className={`rounded-xl border px-3 py-3 text-left transition ${
                selected
                  ? 'border-accent bg-accent-soft shadow-sm'
                  : 'border-border bg-canvas/50 hover:border-accent/35'
              }`}
            >
              <span className="block text-sm font-semibold text-ink">
                {preset.shortLabel}
              </span>
              <span className="mt-0.5 block text-xs text-muted">
                {preset.name}
              </span>
            </button>
          )
        })}
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {state.useCdiLink ? (
          <>
            <NumericField
              name="cdiAnnualPercent"
              label="CDI de referência"
              suffix="% a.a."
              value={state.cdiAnnualPercent}
              min={0}
              hint="Taxa anual de referência do CDI/Selic."
              onChange={(cdiAnnualPercent) => {
                onManualRateEdit?.()
                onChange({
                  cdiAnnualPercent,
                  investmentPresetId:
                    state.investmentPresetId === 'custom'
                      ? 'custom'
                      : state.investmentPresetId,
                })
              }}
            />
            <NumericField
              name="cdiPercent"
              label="% do CDI"
              suffix="%"
              value={state.cdiPercent}
              min={0}
              onChange={(cdiPercent) =>
                onChange({
                  cdiPercent,
                  investmentPresetId: 'custom',
                  useCdiLink: true,
                })
              }
            />
          </>
        ) : (
          <NumericField
            name="annualRatePercent"
            label="Taxa anual bruta"
            suffix="% a.a."
            value={state.annualRatePercent}
            min={0}
            className="sm:col-span-2"
            onChange={(annualRatePercent) => {
              onManualRateEdit?.()
              onChange({
                annualRatePercent,
                investmentPresetId: 'custom',
                useCdiLink: false,
              })
            }}
          />
        )}
      </div>

      {onRefreshBcbRates ? (
        <BcbRatesStatus
          rates={bcbRates}
          status={bcbStatus}
          onRefresh={onRefreshBcbRates}
          applyLabel={bcbApplyLabel}
          onApply={onApplyBcbRates}
        />
      ) : null}

      <p
        className="mt-3 mb-0 rounded-xl border border-border bg-canvas/50 px-3 py-2 text-sm text-ink tabular-nums"
        data-testid="investment-effective-rate"
      >
        Taxa efetiva bruta:{' '}
        <strong>{formatPercent(grossAnnual, 2)} a.a.</strong>
        {' · '}
        <strong>{formatPercent(grossMonthly, 3)} a.m.</strong>
      </p>

      <fieldset className="mt-4 m-0 border-0 p-0">
        <legend className="mb-2 text-sm font-medium text-ink">Regime de IR</legend>
        <div className="grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Regime de IR">
          {TAX_REGIME_OPTIONS.map((option) => {
            const selected = option.id === state.taxRegime
            return (
              <label
                key={option.id}
                className={`flex min-h-12 cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-sm transition ${
                  selected
                    ? 'border-accent bg-accent-soft text-ink'
                    : 'border-border bg-canvas/50 text-muted hover:border-accent/35 hover:text-ink'
                }`}
              >
                <input
                  type="radio"
                  name="taxRegime"
                  value={option.id}
                  checked={selected}
                  className="accent-[var(--vap-accent)]"
                  onChange={() =>
                    onChange({
                      taxRegime: option.id as TaxRegime,
                      investmentPresetId: 'custom',
                    })
                  }
                />
                <span className="font-medium">{option.label}</span>
              </label>
            )
          })}
        </div>
        <p className="mt-2 mb-0 text-xs leading-relaxed text-muted">{taxHelp}</p>
      </fieldset>

      {state.taxRegime === 'fixed' ? (
        <div className="mt-3 max-w-xs">
          <NumericField
            name="fixedIrPercent"
            label="Alíquota fixa de IR"
            suffix="%"
            value={state.fixedIrPercent}
            min={0}
            max={100}
            onChange={(fixedIrPercent) => onChange({ fixedIrPercent })}
          />
        </div>
      ) : null}

      <div className="mt-4">
        <ToggleField
          name="applyIof"
          data-testid="apply-iof-toggle"
          label="Considerar IOF nos primeiros 30 dias"
          checked={iofExempt ? false : state.applyIof}
          disabled={iofExempt}
          onChange={(applyIof) => onChange({ applyIof })}
          description={
            iofExempt
              ? 'IOF não se aplica a investimentos isentos (LCI/LCA e Poupança).'
              : 'Tabela regressiva oficial (96% → 3%). Só afeta resgates antes do dia 30 — por exemplo, quando a 1ª fatura vence em menos de 30 dias. O IR incide depois do IOF.'
          }
        />
      </div>
    </SectionCard>
  )
}
