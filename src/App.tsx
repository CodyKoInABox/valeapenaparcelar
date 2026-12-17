import { Header } from './components/Header'
import { Footer } from './components/Footer'
import { Calculator } from './components/calculator/Calculator'
import { useTheme } from './hooks/useTheme'

export default function App() {
  const { theme, toggleTheme } = useTheme()

  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip">
      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:rounded-xl focus:bg-surface focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-ink focus:shadow-md"
      >
        Ir para o conteúdo
      </a>
      <Header theme={theme} onToggleTheme={toggleTheme} />

      <main
        id="conteudo"
        className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-8 sm:px-6 sm:py-10"
        tabIndex={-1}
      >
        <Calculator />
      </main>

      <Footer />
    </div>
  )
}
