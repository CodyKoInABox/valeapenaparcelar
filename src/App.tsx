import { Header } from './components/Header'
import { Footer } from './components/Footer'
import { useTheme } from './hooks/useTheme'

export default function App() {
  const { theme, toggleTheme } = useTheme()

  return (
    <div className="flex min-h-dvh flex-col">
      <Header theme={theme} onToggleTheme={toggleTheme} />

      <main
        id="conteudo"
        className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 py-10 sm:px-6 sm:py-14"
      >
        <section className="max-w-2xl" aria-labelledby="shell-heading">
          <p className="mb-3 text-sm font-semibold tracking-wide text-accent uppercase">
            Calculadora financeira
          </p>
          <h1
            id="shell-heading"
            className="font-display m-0 text-3xl leading-tight font-semibold tracking-tight text-ink sm:text-4xl"
          >
            Compare à vista e parcelado com clareza.
          </h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
            Em breve: uma ferramenta rápida e transparente para decidir se vale a
            pena parcelar, considerando juros, inflação e o rendimento do dinheiro
            parado.
          </p>

          <div className="mt-8 rounded-2xl border border-dashed border-border bg-surface/70 px-5 py-8 sm:px-6">
            <p className="m-0 text-sm text-muted">
              Espaço reservado para a calculadora, presets e resultados — chegando
              nos próximos PRs.
            </p>
            <p className="mt-3 mb-0 font-medium text-ink tabular-nums">
              Exemplo de tipografia numérica: R$&nbsp;1.234,56
            </p>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  )
}
