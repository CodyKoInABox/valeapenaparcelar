import { MODE_OPTIONS } from '../../../lib/calculatorDefaults'
import type { PurchaseInputMode } from '../../../engine'

type ModeTabsProps = {
  value: PurchaseInputMode
  onChange: (mode: PurchaseInputMode) => void
}

export function ModeTabs({ value, onChange }: ModeTabsProps) {
  return (
    <div
      role="tablist"
      aria-label="Modo de entrada da compra"
      className="grid grid-cols-2 gap-2 lg:grid-cols-4"
    >
      {MODE_OPTIONS.map((option) => {
        const selected = option.id === value
        return (
          <button
            key={option.id}
            type="button"
            role="tab"
            id={`mode-tab-${option.id}`}
            aria-selected={selected}
            aria-controls="purchase-mode-panel"
            title={option.description}
            onClick={() => onChange(option.id)}
            className={`min-h-12 rounded-xl border px-3 py-2 text-left transition ${
              selected
                ? 'border-accent bg-accent-soft text-ink shadow-sm'
                : 'border-border bg-canvas/50 text-muted hover:border-accent/35 hover:text-ink'
            }`}
          >
            <span className="block text-sm font-semibold leading-snug">
              {option.label}
            </span>
          </button>
        )
      })}
    </div>
  )
}
