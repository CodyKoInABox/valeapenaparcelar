type ChipOption<T extends string | number> = {
  value: T
  label: string
  disabled?: boolean
}

type ChipGroupProps<T extends string | number> = {
  label: string
  options: ReadonlyArray<ChipOption<T>>
  value: T
  onChange: (value: T) => void
  /** Hide the visible group label (still announced via aria-label). */
  hideLabel?: boolean
  className?: string
}

export function ChipGroup<T extends string | number>({
  label,
  options,
  value,
  onChange,
  hideLabel = false,
  className = '',
}: ChipGroupProps<T>) {
  return (
    <div className={className} role="group" aria-label={label}>
      {!hideLabel ? (
        <p className="mb-2 text-xs font-medium tracking-wide text-muted uppercase">
          {label}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const selected = option.value === value
          return (
            <button
              key={String(option.value)}
              type="button"
              disabled={option.disabled}
              aria-pressed={selected}
              onClick={() => onChange(option.value)}
              className={`min-h-10 rounded-xl border px-3 py-1.5 text-sm font-medium tabular-nums transition disabled:cursor-not-allowed disabled:opacity-50 ${
                selected
                  ? 'border-accent bg-accent-soft text-ink'
                  : 'border-border bg-canvas/60 text-muted hover:border-accent/40 hover:text-ink'
              }`}
            >
              {option.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}
