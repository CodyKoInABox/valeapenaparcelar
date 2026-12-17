import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from './App'

describe('App shell', () => {
  it('renderiza a marca, a calculadora e o rodapé em pt-BR', () => {
    render(<App />)

    expect(
      screen.getByRole('link', { name: /vale a pena parcelar/i }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', {
        name: /compare à vista e parcelado com clareza/i,
      }),
    ).toBeInTheDocument()
    expect(screen.getByTestId('calculator')).toBeInTheDocument()
    expect(screen.getAllByTestId('verdict-hero').length).toBeGreaterThan(0)
    expect(screen.getByText(/gpl-3\.0/i)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /ver no github/i })).toHaveAttribute(
      'href',
      'https://github.com/CodyKoInABox/valeapenaparcelar',
    )
  })
})
