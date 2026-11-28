import { describe, expect, it } from 'vitest'
import {
  escribirMetaAsignatura,
  escribirMetaEvento,
  formatDescripcion,
  formatTitulo,
  leerMetaAsignatura,
  leerMetaEvento,
  nombreCalendarioAsignatura,
  parseDescripcion,
  parseNombreCalendario,
  parseTitulo,
  type TituloEvento,
} from '.'

describe('parseTitulo', () => {
  it.each<[string, TituloEvento]>([
    ['[T] Sistemas Operativos', { tipo: 'CLASE', clase: 'T', nombre: 'Sistemas Operativos' }],
    ['[L] Redes', { tipo: 'CLASE', clase: 'L', nombre: 'Redes' }],
    ['[EXAMEN·ORD] Cálculo', { tipo: 'EXAMEN', convocatoria: 'ORD', nombre: 'Cálculo' }],
    ['[EXAMEN·EXT] Cálculo', { tipo: 'EXAMEN', convocatoria: 'EXT', nombre: 'Cálculo' }],
    ['[ENTREGA] Práctica 2', { tipo: 'ENTREGA', nombre: 'Práctica 2' }],
    ['[PARCIAL] Álgebra', { tipo: 'PARCIAL', nombre: 'Álgebra' }],
    ['[FESTIVO] Día de la Constitución', { tipo: 'FESTIVO', nombre: 'Día de la Constitución' }],
    ['[DOCENCIA C1]', { tipo: 'PERIODO', fase: 'DOCENCIA', cuatrimestre: 'C1', nombre: '' }],
    ['[EXT C2]', { tipo: 'PERIODO', fase: 'EXT', cuatrimestre: 'C2', nombre: '' }],
  ])('%s', (titulo, esperado) => {
    expect(parseTitulo(titulo)).toEqual(esperado)
  })

  it('tolera variantes escritas a mano o por Claude', () => {
    expect(parseTitulo('[examen - extraordinaria] Física')).toEqual({
      tipo: 'EXAMEN',
      convocatoria: 'EXT',
      nombre: 'Física',
    })
    expect(parseTitulo('  [Teoría]   Bases de Datos ')).toEqual({
      tipo: 'CLASE',
      clase: 'T',
      nombre: 'Bases de Datos',
    })
    expect(parseTitulo('[Examen ORD] Cálculo')).toMatchObject({ tipo: 'EXAMEN' })
    expect(parseTitulo('[ordinaria c1]')).toMatchObject({ tipo: 'PERIODO', fase: 'ORD' })
  })

  it('marca como sin clasificar lo que no sigue la convención', () => {
    expect(parseTitulo('Examen de Cálculo')).toEqual({
      tipo: 'SIN_CLASIFICAR',
      nombre: 'Examen de Cálculo',
    })
    // Sin convocatoria no se adivina: mejor que el usuario lo corrija.
    expect(parseTitulo('[EXAMEN] Cálculo')).toMatchObject({ tipo: 'SIN_CLASIFICAR' })
    expect(parseTitulo('[DOCENCIA C3]')).toMatchObject({ tipo: 'SIN_CLASIFICAR' })
    expect(parseTitulo(undefined)).toEqual({ tipo: 'SIN_CLASIFICAR', nombre: '' })
  })
})

describe('formatTitulo', () => {
  it('genera el formato canónico y es reversible', () => {
    const casos: TituloEvento[] = [
      { tipo: 'CLASE', clase: 'P', nombre: 'Redes' },
      { tipo: 'EXAMEN', convocatoria: 'EXT', nombre: 'Cálculo' },
      { tipo: 'ENTREGA', nombre: 'Práctica 1' },
      { tipo: 'PERIODO', fase: 'ORD', cuatrimestre: 'C1', nombre: '' },
    ]
    for (const t of casos) expect(parseTitulo(formatTitulo(t))).toEqual(t)
    expect(formatTitulo(casos[1])).toBe('[EXAMEN·EXT] Cálculo')
    expect(formatTitulo(casos[3])).toBe('[ORD C1]')
  })

  it('normaliza variantes al formato canónico', () => {
    expect(formatTitulo(parseTitulo('[examen-ordinaria] Física'))).toBe('[EXAMEN·ORD] Física')
  })
})

describe('descripción y línea isw:', () => {
  it('separa el texto libre de los metadatos', () => {
    const d = parseDescripcion('Aula 2.1\nTraer calculadora\n\nisw: peso=40; estado=pendiente')
    expect(d).toEqual({
      texto: 'Aula 2.1\nTraer calculadora',
      meta: { peso: '40', estado: 'pendiente' },
    })
  })

  it('lee la línea aunque Google Calendar haya guardado HTML', () => {
    const d = parseDescripcion('<b>Aula 2.1</b><br>ISW : Peso = 30 ;estado=completada<br/>')
    expect(d.meta).toEqual({ peso: '30', estado: 'completada' })
    expect(d.texto).toBe('<b>Aula 2.1</b>')
  })

  it('sin línea isw: devuelve el texto tal cual', () => {
    expect(parseDescripcion('Solo texto')).toEqual({ texto: 'Solo texto', meta: {} })
    expect(parseDescripcion(undefined)).toEqual({ texto: '', meta: {} })
  })

  it('escribe una sola línea al final y conserva el texto', () => {
    const texto = 'Aula 2.1'
    const desc = formatDescripcion({ texto, meta: { peso: '40' } })
    expect(desc).toBe('Aula 2.1\n\nisw: peso=40')
    expect(parseDescripcion(desc)).toEqual({ texto, meta: { peso: '40' } })
  })

  it('reemplaza la línea anterior en vez de duplicarla', () => {
    const antes = parseDescripcion('Notas\n\nisw: peso=40; estado=pendiente')
    const despues = formatDescripcion({ ...antes, meta: { ...antes.meta, estado: 'completada' } })
    expect(despues).toBe('Notas\n\nisw: peso=40; estado=completada')
    expect(despues.match(/isw:/g)).toHaveLength(1)
  })

  it('no deja que un valor rompa el formato', () => {
    expect(formatDescripcion({ texto: '', meta: { grupo: 'A1; peso=99' } })).toBe(
      'isw: grupo=A1 peso 99',
    )
    expect(formatDescripcion({ texto: 'x', meta: {} })).toBe('x')
  })
})

describe('metadatos tipados', () => {
  it('evento: peso y estado', () => {
    expect(leerMetaEvento({ peso: '40%', estado: 'Completada' })).toEqual({
      peso: 40,
      estado: 'completada',
    })
    expect(leerMetaEvento({ peso: '12,5' }).peso).toBe(12.5)
    expect(leerMetaEvento({ peso: '150', estado: 'quizá' })).toEqual({
      peso: undefined,
      estado: undefined,
    })
    expect(escribirMetaEvento({ peso: 40, estado: 'pendiente' })).toEqual({
      peso: '40',
      estado: 'pendiente',
    })
  })

  it('asignatura: ida y vuelta', () => {
    const m = { codigo: 'ISW201', ects: 6, grupo: 'A1', cuatri: 'C1' as const, aprobada: false }
    expect(leerMetaAsignatura(escribirMetaAsignatura(m))).toEqual(m)
    expect(leerMetaAsignatura({ aprobada: 'Sí', cuatri: 'c2' })).toMatchObject({
      aprobada: true,
      cuatri: 'C2',
    })
  })
})

describe('nombres de calendario', () => {
  it('asignaturas y periodos', () => {
    expect(nombreCalendarioAsignatura(' Redes ')).toBe('ISW · Redes')
    expect(parseNombreCalendario('ISW · Redes')).toEqual({ tipo: 'ASIGNATURA', nombre: 'Redes' })
    expect(parseNombreCalendario('isw - Sistemas Operativos')).toEqual({
      tipo: 'ASIGNATURA',
      nombre: 'Sistemas Operativos',
    })
    expect(parseNombreCalendario('ISW · Periodos')).toEqual({ tipo: 'PERIODOS' })
  })

  it('ignora calendarios que no son de la app', () => {
    expect(parseNombreCalendario('Tutoría')).toBeNull()
    expect(parseNombreCalendario('ISWE · algo')).toBeNull()
    expect(parseNombreCalendario(undefined)).toBeNull()
  })
})
