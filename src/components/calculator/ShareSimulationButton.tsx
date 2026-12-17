import { useEffect, useRef, useState } from 'react'
import { Link2 } from 'lucide-react'
import { copyText } from '../../lib/clipboard'
import { buildShareUrl } from '../../lib/urlState'
import type { CalculatorFormState } from '../../lib/calculatorDefaults'

type ShareSimulationButtonProps = {
  state: CalculatorFormState
  className?: string
  compact?: boolean
}

type Feedback = 'idle' | 'copied' | 'error'

export function ShareSimulationButton({
  state,
  className = '',
  compact = false,
}: ShareSimulationButtonProps) {
  const [feedback, setFeedback] = useState<Feedback>('idle')
  const timerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    }
  }, [])

  async function handleShare() {
    const url = buildShareUrl(state)
    const ok = await copyText(url)
    setFeedback(ok ? 'copied' : 'error')
    if (timerRef.current !== null) window.clearTimeout(timerRef.current)
    timerRef.current = window.setTimeout(() => setFeedback('idle'), 2000)
  }

  const label =
    feedback === 'copied'
      ? 'Link copiado!'
      : feedback === 'error'
        ? 'Não foi possível copiar'
        : compact
          ? 'Compartilhar'
          : 'Compartilhar simulação'

  return (
    <button
      type="button"
      onClick={() => void handleShare()}
      className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-border bg-surface px-3 py-1.5 text-sm font-medium text-ink transition hover:border-accent/40 hover:bg-accent-soft/60 ${className}`}
      aria-label="Compartilhar simulação"
      data-testid="share-simulation-button"
      data-feedback={feedback}
    >
      <Link2 className="size-4 shrink-0" aria-hidden="true" />
      <span>{label}</span>
      <span className="sr-only" aria-live="polite">
        {feedback === 'copied'
          ? 'Link da simulação copiado para a área de transferência.'
          : feedback === 'error'
            ? 'Falha ao copiar o link da simulação.'
            : ''}
      </span>
    </button>
  )
}
