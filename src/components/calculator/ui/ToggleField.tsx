import { useId } from 'react'

type ToggleFieldProps = {
  label: string
  checked: boolean
  onChange: (checked: boolean) => void
  description?: string
  name?: string
}

export function ToggleField({
  label,
  checked,
  onChange,
  description,
  name,
}: ToggleFieldProps) {
  const id = useId()
  const descId = description ? `${id}-desc` : undefined

  return (
    <div className="flex items-start gap-3 rounded-xl border border-border bg-canvas/40 px-3 py-3">
      <input
        id={id}
        name={name}
        type="checkbox"
        checked={checked}
        aria-describedby={descId}
        onChange={(event) => onChange(event.target.checked)}
        className="mt-1 size-4 shrink-0 accent-[var(--vap-accent)]"
      />
      <div className="min-w-0">
        <label htmlFor={id} className="text-sm font-medium text-ink">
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
