import { useMemo, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import {
  computePrepaidAmount,
  formatCurrency,
  normalizePurchase,
} from '../../engine'
import {
  CASHBACK_CHIPS,
  FIRST_INSTALLMENT_DAY_CHIPS,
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

export function CashbackSection({ state, onChange }: CashbackSectionProps) {
  const [invoiceOpen, setInvoiceOpen] = useState(false)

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

  return (
    <SectionCard
      id="cartao-heading"
      title="Cartão & Cashback"
      description="Cashback é creditado conforme cada parcela é paga na fatura."
    >
      <ChipGroup
        label="Cashback rápido"
        value={state.cashbackPercent}
        options={CASHBACK_CHIPS.map((n) => ({
          value: n,
          label: n === 0 ? '0%' : `${String(n).replace('.', ',')}%`,
        }))}
        onChange={(cashbackPercent) => onChange({ cashbackPercent })}
      />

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

      <div className="mt-4">
        <ToggleField
          name="applyCashbackOnCash"
          label="Também ganho cashback pagando à vista (ex: cartão 1x)"
          description="Desative se o à vista for Pix/boleto sem cashback."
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
