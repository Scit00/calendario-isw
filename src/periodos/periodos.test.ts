import { describe, expect, it } from 'vitest'
import type { Evento } from '../google/calendarApi'
import {
  aFormulario,
  cursoAcademico,
  formularioVacio,
  leerPeriodos,
  periodoAEvento,
  planificar,
  revisar,
  sumarDias,
  type Formulario,
} from './periodos'

const evento = (id: string, summary: string, inicio: string, finExclusivo: string): Evento => ({
  id,
  summary,
  start: { date: inicio },
  end: { date: finExclusivo },
})

describe('fechas', () => {
  it('suma días cruzando meses, años y bisiestos', () => {
    expect(sumarDias('2026-12-31', 1)).toBe('2027-01-01')
    expect(sumarDias('2028-03-01', -1)).toBe('2028-02-29')
    expect(sumarDias('2026-10-25', 1)).toBe('2026-10-26') // cambio de hora: sin efecto
  })

  it('curso académico empieza en septiembre', () => {
    expect(cursoAcademico(new Date(2026, 10, 28))).toBe('2026-27')
    expect(cursoAcademico(new Date(2027, 5, 1))).toBe('2026-27')
    expect(cursoAcademico(new Date(2027, 8, 1))).toBe('2027-28')
    expect(cursoAcademico(new Date(2099, 9, 1))).toBe('2099-00')
  })
})

describe('Google ↔ formulario', () => {
  it('convierte el fin exclusivo de Google en fin incluido, solo del curso pedido', () => {
    const eventos = [
      evento('a', '[DOCENCIA C1] 2026-27', '2026-09-14', '2026-12-23'),
      evento('b', '[ORD C1] 2026-27', '2027-01-08', '2027-01-30'),
      evento('c', '[DOCENCIA C1] 2025-26', '2025-09-15', '2025-12-20'),
      evento('d', 'Algo sin convención', '2026-10-01', '2026-10-02'),
      {
        ...evento('e', '[EXT C1] 2026-27', '2027-06-20', '2027-07-10'),
        status: 'cancelled' as const,
      },
    ]
    expect(leerPeriodos(eventos, '2026-27')).toEqual([
      { clave: 'DOCENCIA C1', rango: { inicio: '2026-09-14', fin: '2026-12-22' }, eventoId: 'a' },
      { clave: 'ORD C1', rango: { inicio: '2027-01-08', fin: '2027-01-29' }, eventoId: 'b' },
    ])
  })

  it('genera un evento de día completo que no marca como ocupado', () => {
    expect(
      periodoAEvento('EXT C2', { inicio: '2027-06-21', fin: '2027-07-09' }, '2026-27'),
    ).toEqual({
      summary: '[EXT C2] 2026-27',
      start: { date: '2027-06-21' },
      end: { date: '2027-07-10' },
      transparency: 'transparent',
      reminders: { useDefault: false },
    })
  })

  it('ida y vuelta: lo que se escribe se lee igual', () => {
    const rango = { inicio: '2027-02-01', fin: '2027-05-28' }
    const e = { id: 'x', ...periodoAEvento('DOCENCIA C2', rango, '2026-27') }
    expect(aFormulario(leerPeriodos([e], '2026-27'))['DOCENCIA C2']).toEqual(rango)
  })
})

describe('revisar', () => {
  const con = (cambios: Partial<Formulario>): Formulario => ({ ...formularioVacio(), ...cambios })

  it('un formulario vacío es válido', () => {
    expect(revisar(formularioVacio())).toEqual({ errores: [], avisos: [] })
  })

  it('detecta fechas incompletas o al revés', () => {
    const { errores } = revisar(
      con({
        'DOCENCIA C1': { inicio: '2026-09-14', fin: '' },
        'ORD C1': { inicio: '', fin: '2027-01-30' },
        'EXT C1': { inicio: '2027-07-10', fin: '2027-06-20' },
      }),
    )
    expect(errores).toEqual([
      'Clases (C1): falta la fecha de fin',
      'Exámenes ordinarios (C1): falta la fecha de inicio',
      'Exámenes extraordinarios (C1): la fecha de inicio es posterior a la de fin',
    ])
  })

  it('avisa (sin bloquear) de fases solapadas', () => {
    const r = revisar(
      con({
        'DOCENCIA C1': { inicio: '2026-09-14', fin: '2027-01-15' },
        'ORD C1': { inicio: '2027-01-10', fin: '2027-01-30' },
        'DOCENCIA C2': { inicio: '2027-01-12', fin: '2027-05-28' },
      }),
    )
    expect(r.errores).toEqual([])
    expect(r.avisos).toEqual([
      'C1: los exámenes ordinarios empiezan antes de que acaben las clases',
      'Las clases de C2 empiezan antes de que acaben las de C1',
    ])
  })
})

describe('planificar', () => {
  const guardados = leerPeriodos(
    [
      evento('a', '[DOCENCIA C1] 2026-27', '2026-09-14', '2026-12-23'),
      evento('b', '[ORD C1] 2026-27', '2027-01-08', '2027-01-30'),
    ],
    '2026-27',
  )

  it('sin cambios no hace nada', () => {
    expect(planificar(aFormulario(guardados), guardados)).toEqual([])
  })

  it('crea, actualiza y borra lo necesario', () => {
    const f = aFormulario(guardados)
    f['DOCENCIA C1'].fin = '2026-12-20'
    f['ORD C1'] = { inicio: '', fin: '' }
    f['EXT C1'] = { inicio: '2027-06-21', fin: '2027-07-09' }
    expect(planificar(f, guardados)).toEqual([
      {
        tipo: 'actualizar',
        clave: 'DOCENCIA C1',
        rango: { inicio: '2026-09-14', fin: '2026-12-20' },
        eventoId: 'a',
      },
      { tipo: 'borrar', clave: 'ORD C1', eventoId: 'b' },
      { tipo: 'crear', clave: 'EXT C1', rango: { inicio: '2027-06-21', fin: '2027-07-09' } },
    ])
  })
})
