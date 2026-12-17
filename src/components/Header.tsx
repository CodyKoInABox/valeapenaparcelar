import { Calculator } from 'lucide-react'
import type { Theme } from '../lib/theme'
import { ThemeToggle } from './ThemeToggle'

type HeaderProps = {
  theme: Theme
  onToggleTheme: () => void
}

export function Header({ theme, onToggleTheme }: HeaderProps) {
  return (
    <header className="border-b border-border/80 bg-surface/80 backdrop-blur-md">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-4 sm:gap-4 sm:px-6">
        <a
          href="#conteudo"
          className="group flex min-w-0 items-center gap-3 rounded-xl no-underline"
        >
          <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-ink shadow-sm transition group-hover:scale-[1.03]">
            <Calculator className="size-5" aria-hidden="true" />
          </span>
          <span className="min-w-0">
            <span className="font-display block truncate text-lg font-semibold tracking-tight text-ink sm:text-xl">
              Vale a Pena Parcelar?
            </span>
            <span className="block truncate text-xs text-muted sm:text-sm">
              À vista vs. parcelado
            </span>
          </span>
        </a>

        <ThemeToggle theme={theme} onToggle={onToggleTheme} />
      </div>
    </header>
  )
}
