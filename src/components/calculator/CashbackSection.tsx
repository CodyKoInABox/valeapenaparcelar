import { useMemo, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import {
  computePrepaidAmount,
  formatCurrency,
  formatNumber,
  formatPercent,
  normalizePurchase,
  pointsPerBrl,
  pointsToEffectiveCashbackPercent,
} from '../../engine'
import {
  CASHBACK_CHIPS,
  FIRST_INSTALLMENT_DAY_CHIPS,
  MILHEIRO_CHIPS,
  POINTS_PER_BRL_CHIPS,
  POINTS_PER_USD_CHIPS,
  PREPAYMENT_DISCOUNT_CHIPS,
  formToPurchase,
  type CalculatorFormState,
} from '../../lib/calculatorDefaults'
import { ChipGroup } from './ui/ChipGroup'
import { NumericField } from './ui/NumericField'
import { SectionCard } from './ui/SectionCard'
import { ToggleField } from './ui/ToggleField'

type CashbackSectionProps = {
  state: CalculatorFormState
  onChange: (patch: Partial<CalculatorFormState>) => void
}

const REWARD_MODES = [
  {
    id: 'cashback' as const,
    label: 'Cashback (%)',
  },
  {
    id: 'points' as const,
    label: 'Pontos / Milhas',
  },
]

export function CashbackSection({ state, onChange }: CashbackSectionProps) {
  const [invoiceOpen, setInvoiceOpen] = useState(false)
  const pointsMode = state.cardRewardMode === 'points'

  const prepaymentHint = useMemo(() => {
    if (!state.prepaymentEnabled) return null
    try {
      const purchase = normalizePurchase(formToPurchase(state))
      const prepaid = computePrepaidAmount(
        purchase.installmentAmount,
        purchase.installments,
        state.prepaymentAnnualDiscountPercent,
      )
      const discount = purchase.totalInstallmentPrice - prepaid
      return {
        prepaid,
        discount,
      }
    } catch {
      return null
    }
  }, [state])

  const pointsSummary = useMemo(() => {
    if (!pointsMode) return null
    const perBrl = pointsPerBrl({
      pointsUnit: state.pointsUnit,
      pointsRate: state.pointsRate,
      usdToBrl: state.usdToBrl,
    })
    const effective = pointsToEffectiveCashbackPercent({
      pointsUnit: state.pointsUnit,
      pointsRate: state.pointsRate,
      usdToBrl: state.usdToBrl,
      valuePerThousandPoints: state.valuePerThousandPoints,
    })
    let spendBase: number
    try {
      spendBase = normalizePurchase(formToPurchase(state)).totalInstallmentPrice
    } catch {
      spendBase = 0
    }
    const estimatedPoints = spendBase > 0 && perBrl > 0 ? spendBase * perBrl : 0
    const estimatedReais =
      estimatedPoints > 0
        ? (estimatedPoints / 1000) * state.valuePerThousandPoints
        : 0
    return { effective, estimatedPoints, estimatedReais }
  }, [pointsMode, state])

  return (
    <SectionCard
      id="cartao-heading"
      title="Cartão & Recompensas"
      description={
        pointsMode
          ? 'Pontos/milhas são convertidos em cashback equivalente e creditados conforme cada parcela.'
          : 'Cashback é creditado conforme cada parcela é paga na fatura.'
      }
    >
      <div
        role="tablist"
        aria-label="Tipo de recompensa do cartão"
        className="grid grid-cols-2 gap-2"
        data-testid="card-reward-mode-tabs"
      >
        {REWARD_MODES.map((option) => {
          const selected = option.id === state.cardRewardMode
          return (
            <button
              key={option.id}
              type="button"
              role="tab"
              aria-selected={selected}
              data-testid={`card-reward-mode-${option.id}`}
              onClick={() => onChange({ cardRewardMode: option.id })}
              className={`min-h-11 rounded-xl border px-3 py-2 text-sm font-semibold transition ${
                selected
                  ? 'border-accent bg-accent-soft text-ink shadow-sm'
                  : 'border-border bg-canvas/50 text-muted hover:border-accent/35 hover:text-ink'
              }`}
            >
              {option.label}
            </button>
          )
        })}
      </div>

      {pointsMode ? (
        <div className="mt-4 space-y-4" data-testid="points-reward-controls">
          <div
            role="group"
            aria-label="Base da pontuação"
            className="grid grid-cols-1 gap-2 sm:grid-cols-2"
            data-testid="points-unit-tabs"
          >
            {(
              [
                { id: 'per-usd' as const, label: 'Pontos por dólar (US$)' },
                { id: 'per-brl' as const, label: 'Pontos por real (R$)' },
              ] as const
            ).map((option) => {
              const selected = option.id === state.pointsUnit
              return (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={selected}
                  data-testid={`points-unit-${option.id}`}
                  onClick={() => onChange({ pointsUnit: option.id })}
                  className={`min-h-11 rounded-xl border px-3 py-2 text-left text-sm font-medium transition ${
                    selected
                      ? 'border-accent bg-accent-soft text-ink'
                      : 'border-border bg-canvas/50 text-muted hover:border-accent/35 hover:text-ink'
                  }`}
                >
                  {option.label}
                </button>
              )
            })}
          </div>

          <ChipGroup
            label="Pontuação rápida"
            value={state.pointsRate}
            options={(state.pointsUnit === 'per-usd'
              ? POINTS_PER_USD_CHIPS
              : POINTS_PER_BRL_CHIPS
            ).map((n) => ({
              value: n,
              label:
                state.pointsUnit === 'per-usd'
                  ? `${String(n).replace('.', ',')} pts/US$`
                  : `${String(n).replace('.', ',')} pt${n === 1 ? '' : 's'}/R$`,
            }))}
            onChange={(pointsRate) => onChange({ pointsRate })}
          />

          <div className="max-w-xs">
            <NumericField
              name="pointsRate"
              label="Pontuação"
              suffix={state.pointsUnit === 'per-usd' ? 'pts/US$' : 'pts/R$'}
              value={state.pointsRate}
              min={0}
              max={100}
              hint={
                state.pointsUnit === 'per-usd'
                  ? 'Quantos pontos/milhas o cartão acumula por US$ 1 gasto.'
                  : 'Quantos pontos/milhas o cartão acumula por R$ 1 gasto.'
              }
              onChange={(pointsRate) => onChange({ pointsRate })}
            />
          </div>

          {state.pointsUnit === 'per-usd' ? (
            <div className="max-w-xs">
              <NumericField
                name="usdToBrl"
                label="Cotação do dólar"
                suffix="R$"
                value={state.usdToBrl}
                min={0}
                max={100}
                hint="Usada para converter pts/US$ em pontos por real."
                onChange={(usdToBrl) => onChange({ usdToBrl })}
              />
            </div>
          ) : null}

          <ChipGroup
            label="Valor do milheiro"
            value={state.valuePerThousandPoints}
            options={MILHEIRO_CHIPS.map((n) => ({
              value: n,
              label: `R$ ${n}`,
            }))}
            onChange={(valuePerThousandPoints) =>
              onChange({ valuePerThousandPoints })
            }
          />

          <div className="max-w-xs">
            <NumericField
              name="valuePerThousandPoints"
              label="Valor do milheiro"
              suffix="R$ / 1.000 pts"
              value={state.valuePerThousandPoints}
              min={0}
              max={10_000}
              hint="Quanto vale 1.000 pontos/milhas em reais (milheiro)."
              onChange={(valuePerThousandPoints) =>
                onChange({ valuePerThousandPoints })
              }
            />
          </div>

          {pointsSummary ? (
            <p
              className="m-0 rounded-xl border border-accent/25 bg-accent-soft/50 px-3 py-2 text-xs leading-relaxed text-ink"
              data-testid="points-equivalence-summary"
            >
              Equivale a{' '}
              <span className="font-semibold tabular-nums">
                {formatPercent(pointsSummary.effective, 2)}
              </span>{' '}
              de cashback
              {pointsSummary.estimatedPoints > 0 ? (
                <>
                  {' · ~'}
                  <span className="font-semibold tabular-nums">
                    {formatNumber(pointsSummary.estimatedPoints, 0)} pts
                  </span>
                  {' ('}
                  <span className="tabular-nums">
                    {formatCurrency(pointsSummary.estimatedReais)}
                  </span>
                  {')'}
                </>
              ) : null}
            </p>
          ) : null}
        </div>
      ) : (
        <>
          <div className="mt-4">
            <ChipGroup
              label="Cashback rápido"
              value={state.cashbackPercent}
              options={CASHBACK_CHIPS.map((n) => ({
                value: n,
                label: n === 0 ? '0%' : `${String(n).replace('.', ',')}%`,
              }))}
              onChange={(cashbackPercent) => onChange({ cashbackPercent })}
            />
          </div>

          <div className="mt-3 max-w-xs">
            <NumericField
              name="cashbackPercent"
              label="Cashback do cartão"
              suffix="%"
              value={state.cashbackPercent}
              min={0}
              max={100}
              hint="Percentual sobre cada parcela paga (e sobre o à vista, se ativado abaixo)."
              onChange={(cashbackPercent) => onChange({ cashbackPercent })}
            />
          </div>
        </>
      )}

      <div className="mt-4">
        <ToggleField
          name="applyCashbackOnCash"
          label={
            pointsMode
              ? 'Também ganho pontos/milhas à vista (1x no cartão)'
              : 'Também ganho cashback pagando à vista (ex: cartão 1x)'
          }
          description={
            pointsMode
              ? 'Desative se o à vista for Pix/boleto sem pontos/milhas.'
              : 'Desative se o à vista for Pix/boleto sem cashback.'
          }
          checked={state.applyCashbackOnCash}
          onChange={(applyCashbackOnCash) => onChange({ applyCashbackOnCash })}
        />
      </div>

      <div className="mt-4" data-testid="prepayment-controls">
        <ToggleField
          name="prepaymentEnabled"
          label="Simular antecipação de parcelas (ex: Nubank / Inter)"
          description="Compara pagar à vista, parcelar normal e parcelar + antecipar na 1ª fatura com o desconto do banco."
          checked={state.prepaymentEnabled}
          onChange={(prepaymentEnabled) => onChange({ prepaymentEnabled })}
          data-testid="prepayment-toggle"
        />

        {state.prepaymentEnabled ? (
          <div
            className="mt-3 space-y-3 rounded-xl border border-prepay/25 bg-prepay-soft/40 px-3 py-3"
            data-testid="prepayment-settings"
          >
            <ChipGroup
              label="Desconto anual rápido"
              value={state.prepaymentAnnualDiscountPercent}
              options={PREPAYMENT_DISCOUNT_CHIPS.map((n) => ({
                value: n,
                label: `${n}%`,
              }))}
              onChange={(prepaymentAnnualDiscountPercent) =>
                onChange({ prepaymentAnnualDiscountPercent })
              }
            />
            <div className="max-w-xs">
              <NumericField
                name="prepaymentAnnualDiscountPercent"
                label="Desconto anual da antecipação (% a.a.)"
                suffix="% a.a."
                value={state.prepaymentAnnualDiscountPercent}
                min={0}
                max={100}
                hint="Taxa anual que o banco usa para descontar parcelas futuras (ex.: 5%–12% a.a.)."
                onChange={(prepaymentAnnualDiscountPercent) =>
                  onChange({ prepaymentAnnualDiscountPercent })
                }
              />
            </div>
            {prepaymentHint ? (
              <p
                className="m-0 text-xs leading-relaxed text-muted"
                data-testid="prepayment-hint"
              >
                Total antecipado:{' '}
                <span className="font-medium text-ink tabular-nums">
                  {formatCurrency(prepaymentHint.prepaid)}
                </span>
                {' · '}
                Desconto de{' '}
                <span className="font-medium text-prepay tabular-nums">
                  {formatCurrency(prepaymentHint.discount)}
                </span>
              </p>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="mt-4 border-t border-border/80 pt-3">
        <button
          type="button"
          className="inline-flex min-h-10 w-full items-center justify-between gap-2 rounded-xl px-1 text-sm font-medium text-ink transition hover:text-accent"
          aria-expanded={invoiceOpen}
          aria-controls="invoice-options"
          onClick={() => setInvoiceOpen((open) => !open)}
        >
          <span>Opções da fatura</span>
          <ChevronDown
            className={`size-4 text-muted transition ${invoiceOpen ? 'rotate-180' : ''}`}
            aria-hidden="true"
          />
        </button>

        {invoiceOpen ? (
          <div id="invoice-options" className="mt-3 space-y-3">
            <p className="m-0 text-xs leading-relaxed text-muted">
              Dias até a primeira parcela na fatura. O padrão de 30 dias espelha
              um ciclo típico de cartão.
            </p>
            <ChipGroup
              label="Prazo da 1ª parcela"
              value={state.firstInstallmentDays}
              options={FIRST_INSTALLMENT_DAY_CHIPS.map((n) => ({
                value: n,
                label: `${n}d`,
              }))}
              onChange={(firstInstallmentDays) =>
                onChange({ firstInstallmentDays })
              }
            />
            <div className="max-w-xs">
              <NumericField
                name="firstInstallmentDays"
                label="Dias até a 1ª parcela"
                suffix="dias"
                value={state.firstInstallmentDays}
                integer
                digits={0}
                min={0}
                max={90}
                onChange={(firstInstallmentDays) =>
                  onChange({ firstInstallmentDays })
                }
              />
            </div>
          </div>
        ) : null}
      </div>
    </SectionCard>
  )
}
