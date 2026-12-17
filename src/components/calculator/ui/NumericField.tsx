import { useId, useState } from 'react'
import { formatNumber, parseBrazilianNumber } from '../../../engine'

type NumericFieldProps = {
  id?: string
  label: string
  value: number
  onChange: (value: number) => void
  prefix?: string
  suffix?: string
  hint?: string
  min?: number
  max?: number
  step?: number
  /** Fraction digits when formatting on blur (default 2). */
  digits?: number
  /** Integer-only field (installment counts, days). */
  integer?: boolean
  name?: string
  className?: string
}

function draftFromValue(value: number, digits: number, integer: boolean): string {
  if (!Number.isFinite(value)) return ''
  if (integer) return String(Math.round(value))
  return formatNumber(value, digits)
}

function clamp(n: number, min?: number, max?: number): number {
  let out = n
  if (min !== undefined) out = Math.max(min, out)
  if (max !== undefined) out = Math.min(max, out)
  return out
}

/**
 * Brazilian-friendly numeric input that keeps a local draft while focused
 * so formatting never fights the cursor mid-keystroke.
 */
export function NumericField({
  id: idProp,
  label,
  value,
  onChange,
  prefix,
  suffix,
  hint,
  min,
  max,
  step,
  digits = 2,
  integer = false,
  name,
  className = '',
}: NumericFieldProps) {
  const autoId = useId()
  const id = idProp ?? autoId
  const hintId = hint ? `${id}-hint` : undefined

  const [focused, setFocused] = useState(false)
  const [draft, setDraft] = useState(() => draftFromValue(value, digits, integer))

  const display = focused ? draft : draftFromValue(value, digits, integer)

  function commitRaw(raw: string, announce: boolean) {
    const parsed = parseBrazilianNumber(raw)
    if (!Number.isFinite(parsed)) {
      if (announce) setDraft(draftFromValue(value, digits, integer))
      return
    }
    let next = integer ? Math.round(parsed) : parsed
    next = clamp(next, min, max)
    onChange(next)
    if (announce) setDraft(draftFromValue(next, digits, integer))
  }

  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={id} className="text-sm font-medium text-ink">
        {label}
      </label>
      <div className="flex min-h-12 items-stretch overflow-hidden rounded-xl border border-border bg-canvas/40 transition focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/25">
        {prefix ? (
          <span
            className="inline-flex items-center border-r border-border bg-surface/80 px-3 text-sm font-medium text-muted tabular-nums"
            aria-hidden="true"
          >
            {prefix}
          </span>
        ) : null}
        <input
          id={id}
          name={name}
          type="text"
          inputMode={integer ? 'numeric' : 'decimal'}
          enterKeyHint="next"
          autoComplete="off"
          spellCheck={false}
          value={display}
          aria-describedby={hintId}
          step={step}
          className="min-w-0 flex-1 border-0 bg-transparent px-3 py-2.5 text-base text-ink tabular-nums outline-none"
          onFocus={() => {
            setFocused(true)
            setDraft(draftFromValue(value, digits, integer))
          }}
          onChange={(event) => {
            const next = event.target.value
            setDraft(next)
            const parsed = parseBrazilianNumber(next)
            if (!Number.isFinite(parsed)) return
            let n = integer ? Math.round(parsed) : parsed
            n = clamp(n, min, max)
            onChange(n)
          }}
          onBlur={() => {
            setFocused(false)
            commitRaw(draft, true)
          }}
        />
        {suffix ? (
          <span
            className="inline-flex items-center border-l border-border bg-surface/80 px-3 text-sm font-medium text-muted tabular-nums"
            aria-hidden="true"
          >
            {suffix}
          </span>
        ) : null}
      </div>
      {hint ? (
        <p id={hintId} className="m-0 text-xs leading-relaxed text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  )
}
