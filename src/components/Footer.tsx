import { ExternalLink } from 'lucide-react'

const REPO_URL = 'https://github.com/CodyKoInABox/valeapenaparcelar'

export function Footer() {
  return (
    <footer className="border-t border-border/80 bg-surface/60">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-3 px-4 py-5 text-sm text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p className="m-0">
          Código aberto sob licença{' '}
          <a
            href={`${REPO_URL}/blob/main/LICENSE`}
            className="font-medium text-ink underline-offset-2 hover:text-accent hover:underline"
          >
            GPL-3.0
          </a>
          .
        </p>
        <a
          href={REPO_URL}
          className="inline-flex items-center gap-2 font-medium text-ink no-underline underline-offset-2 hover:text-accent hover:underline"
          rel="noreferrer"
          target="_blank"
        >
          <ExternalLink className="size-4" aria-hidden="true" />
          Ver no GitHub
        </a>
      </div>
    </footer>
  )
}
