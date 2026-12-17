import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import {
  CASHBACK_CHIPS,
  FIRST_INSTALLMENT_DAY_CHIPS,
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
