import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from './App'

describe('App', () => {
  it('muestra el título y, sin sesión, la opción de conectar con Google', () => {
    localStorage.clear()
    render(<App />)
    expect(screen.getByRole('heading', { name: 'Calendario ISW' })).toBeInTheDocument()
    // Con Client ID: botón de conectar. Sin él: aviso de configuración.
    expect(
      screen.queryByRole('button', { name: 'Conectar con Google' }) ?? screen.getByRole('alert'),
    ).toBeInTheDocument()
  })
})
