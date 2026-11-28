import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../google/calendarApi', () => ({
  listarEventos: vi.fn(),
  crearEvento: vi.fn(),
  actualizarEvento: vi.fn(),
  borrarEvento: vi.fn(),
}))

import { crearEvento, listarEventos } from '../google/calendarApi'
import { FormularioPeriodos } from './FormularioPeriodos'
import { cursoAcademico } from './periodos'

const curso = cursoAcademico()

describe('FormularioPeriodos', () => {
  beforeEach(() => {
    vi.mocked(listarEventos).mockReset()
    vi.mocked(crearEvento).mockReset()
  })

  it('carga las fechas guardadas en Google', async () => {
    vi.mocked(listarEventos).mockResolvedValue([
      {
        id: 'a',
        summary: `[DOCENCIA C1] ${curso}`,
        start: { date: '2026-09-14' },
        end: { date: '2026-12-23' },
      },
    ])
    render(<FormularioPeriodos calendarioId="cal" onError={() => {}} />)
    const desde = await screen.findAllByLabelText('Desde')
    const hasta = screen.getAllByLabelText('Hasta')
    expect(desde[0]).toHaveValue('2026-09-14')
    expect(hasta[0]).toHaveValue('2026-12-22')
    // Sin cambios, no se puede guardar
    expect(screen.getByRole('button', { name: 'Guardar fechas' })).toBeDisabled()
  })

  it('guarda una fase nueva en Google', async () => {
    vi.mocked(listarEventos).mockResolvedValue([])
    vi.mocked(crearEvento).mockResolvedValue({
      id: 'n',
      start: { date: '2027-01-08' },
      end: { date: '2027-01-31' },
    })
    render(<FormularioPeriodos calendarioId="cal" onError={() => {}} />)
    const desde = await screen.findAllByLabelText('Desde')
    const hasta = screen.getAllByLabelText('Hasta')
    // Fila 2 = Exámenes ordinarios C1
    fireEvent.change(desde[1], { target: { value: '2027-01-08' } })
    fireEvent.change(hasta[1], { target: { value: '2027-01-30' } })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar fechas' }))

    await waitFor(() =>
      expect(crearEvento).toHaveBeenCalledWith('cal', {
        summary: `[ORD C1] ${curso}`,
        start: { date: '2027-01-08' },
        end: { date: '2027-01-31' },
        transparency: 'transparent',
        reminders: { useDefault: false },
      }),
    )
    expect(await screen.findByRole('status')).toHaveTextContent('Fechas guardadas')
  })

  it('no deja guardar con errores y los explica', async () => {
    vi.mocked(listarEventos).mockResolvedValue([])
    render(<FormularioPeriodos calendarioId="cal" onError={() => {}} />)
    const desde = await screen.findAllByLabelText('Desde')
    fireEvent.change(desde[0], { target: { value: '2026-09-14' } })
    expect(screen.getByRole('alert')).toHaveTextContent('Clases (C1): falta la fecha de fin')
    expect(screen.getByRole('button', { name: 'Guardar fechas' })).toBeDisabled()
  })
})
