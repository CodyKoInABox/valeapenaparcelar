import type { ReactNode } from 'react'

type SectionCardProps = {
  id: string
  title: string
  description?: string
  children: ReactNode
  className?: string
}

export function SectionCard({
  id,
  title,
  description,
  children,
  className = '',
}: SectionCardProps) {
  return (
    <section
      aria-labelledby={id}
      className={`rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5 ${className}`}
    >
      <header className="mb-4">
        <h2 id={id} className="m-0 text-base font-semibold tracking-tight text-ink">
          {title}
        </h2>
        {description ? (
          <p className="mt-1 mb-0 text-sm leading-relaxed text-muted">{description}</p>
        ) : null}
      </header>
      {children}
    </section>
  )
}
