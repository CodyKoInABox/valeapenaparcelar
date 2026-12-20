import { useId } from 'react'

type ToggleFieldProps = {
  label: string
  checked: boolean
  onChange: (checked: boolean) => void
  description?: string
  name?: string
  disabled?: boolean
  'data-testid'?: string
}

export function ToggleField({
  label,
  checked,
  onChange,
  description,
  name,
  disabled = false,
  'data-testid': testId,
}: ToggleFieldProps) {
  const id = useId()
  const descId = description ? `${id}-desc` : undefined

  return (
    <div
      className={`flex items-start gap-3 rounded-xl border border-border bg-canvas/40 px-3 py-3 ${
        disabled ? 'opacity-60' : ''
      }`}
      data-testid={testId}
    >
      <input
        id={id}
        name={name}
        type="checkbox"
        checked={checked}
        disabled={disabled}
        aria-describedby={descId}
        onChange={(event) => onChange(event.target.checked)}
        className="mt-1 size-4 shrink-0 accent-[var(--vap-accent)] disabled:cursor-not-allowed"
      />
      <div className="min-w-0">
        <label
          htmlFor={id}
          className={`text-sm font-medium text-ink ${disabled ? 'cursor-not-allowed' : ''}`}
        >
          {label}
        </label>
        {description ? (
          <p id={descId} className="mt-1 mb-0 text-xs leading-relaxed text-muted">
            {description}
          </p>
        ) : null}
      </div>
    </div>
  )
}
