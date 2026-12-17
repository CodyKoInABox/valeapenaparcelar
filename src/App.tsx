import { Header } from './components/Header'
import { Footer } from './components/Footer'
import { Calculator } from './components/calculator/Calculator'
import { useTheme } from './hooks/useTheme'

export default function App() {
  const { theme, toggleTheme } = useTheme()

  return (
    <div className="flex min-h-dvh flex-col">
      <Header theme={theme} onToggleTheme={toggleTheme} />

      <main
        id="conteudo"
        className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-8 sm:px-6 sm:py-10"
      >
        <Calculator />
      </main>

      <Footer />
    </div>
  )
}
