// Fases de cada cuatrimestre (T-08): Docencia, convocatoria ordinaria y extraordinaria.
// Se guardan en el calendario `ISW · Periodos` como eventos de día completo
// con título `[DOCENCIA C1] 2026-27` (el nombre es el curso académico).

import { formatTitulo, parseTitulo, type Cuatrimestre, type FasePeriodo } from '../convencion'
import type { Evento, EventoNuevo } from '../google/calendarApi'

export const FASES: readonly FasePeriodo[] = ['DOCENCIA', 'ORD', 'EXT']
export const CUATRIMESTRES: readonly Cuatrimestre[] = ['C1', 'C2']

export const NOMBRE_FASE: Record<FasePeriodo, string> = {
  DOCENCIA: 'Clases',
  ORD: 'Exámenes ordinarios',
  EXT: 'Exámenes extraordinarios',
}

export type Clave = `${FasePeriodo} ${Cuatrimestre}`
export const clave = (fase: FasePeriodo, c: Cuatrimestre): Clave => `${fase} ${c}`
export const CLAVES: readonly Clave[] = CUATRIMESTRES.flatMap((c) => FASES.map((f) => clave(f, c)))

/** Fechas AAAA-MM-DD, ambas incluidas. '' = sin rellenar. */
export interface Rango {
  inicio: string
  fin: string
}
export type Formulario = Record<Clave, Rango>

export interface PeriodoGuardado {
  clave: Clave
  rango: Rango
  eventoId: string
}

const VACIO: Rango = { inicio: '', fin: '' }
export const formularioVacio = (): Formulario =>
  Object.fromEntries(CLAVES.map((k) => [k, { ...VACIO }])) as Formulario

const nombre = (k: Clave) => {
  const [fase, c] = k.split(' ') as [FasePeriodo, Cuatrimestre]
  return `${NOMBRE_FASE[fase]} (${c})`
}

// ---- Fechas (sin horas ni zonas horarias) ----

export function sumarDias(fecha: string, dias: number): string {
  const [a, m, d] = fecha.split('-').map(Number)
  return new Date(Date.UTC(a, m - 1, d + dias)).toISOString().slice(0, 10)
}

/** Curso académico que empieza en septiembre: 28/11/2026 → "2026-27". */
export function cursoAcademico(hoy = new Date()): string {
  const inicio = hoy.getMonth() >= 8 ? hoy.getFullYear() : hoy.getFullYear() - 1
  return `${inicio}-${String((inicio + 1) % 100).padStart(2, '0')}`
}

export function formatoFecha(fecha: string): string {
  const [a, m, d] = fecha.split('-')
  return `${d}/${m}/${a}`
}

// ---- Google Calendar ↔ app ----

/** En Google, los eventos de día completo terminan el día SIGUIENTE al último (fin exclusivo). */
export function leerPeriodos(eventos: Evento[], curso: string): PeriodoGuardado[] {
  const res: PeriodoGuardado[] = []
  for (const e of eventos) {
    if (e.status === 'cancelled' || !e.start?.date || !e.end?.date) continue
    const t = parseTitulo(e.summary)
    if (t.tipo !== 'PERIODO' || t.nombre !== curso) continue
    const k = clave(t.fase, t.cuatrimestre)
    if (res.some((p) => p.clave === k)) continue // duplicado: manda el primero
    res.push({
      clave: k,
      rango: { inicio: e.start.date, fin: sumarDias(e.end.date, -1) },
      eventoId: e.id,
    })
  }
  return res
}

export function aFormulario(guardados: PeriodoGuardado[]): Formulario {
  const f = formularioVacio()
  for (const p of guardados) f[p.clave] = { ...p.rango }
  return f
}

export function periodoAEvento(k: Clave, r: Rango, curso: string): EventoNuevo {
  const [fase, cuatrimestre] = k.split(' ') as [FasePeriodo, Cuatrimestre]
  return {
    summary: formatTitulo({ tipo: 'PERIODO', fase, cuatrimestre, nombre: curso }),
    start: { date: r.inicio },
    end: { date: sumarDias(r.fin, 1) },
    transparency: 'transparent',
    reminders: { useDefault: false },
  }
}

// ---- Validación ----

export interface Revision {
  errores: string[]
  avisos: string[]
}

export function revisar(f: Formulario): Revision {
  const errores: string[] = []
  const avisos: string[] = []

  for (const k of CLAVES) {
    const { inicio, fin } = f[k]
    if (!inicio && !fin) continue
    if (!inicio) errores.push(`${nombre(k)}: falta la fecha de inicio`)
    else if (!fin) errores.push(`${nombre(k)}: falta la fecha de fin`)
    else if (inicio > fin) errores.push(`${nombre(k)}: la fecha de inicio es posterior a la de fin`)
  }

  const completo = (k: Clave) => (f[k].inicio && f[k].fin ? f[k] : null)
  const antesDe = (a: Clave, b: Clave, texto: string) => {
    const ra = completo(a)
    const rb = completo(b)
    if (ra && rb && ra.inicio <= ra.fin && rb.inicio <= ra.fin) avisos.push(texto)
  }
  for (const c of CUATRIMESTRES) {
    antesDe(
      clave('DOCENCIA', c),
      clave('ORD', c),
      `${c}: los exámenes ordinarios empiezan antes de que acaben las clases`,
    )
    antesDe(
      clave('ORD', c),
      clave('EXT', c),
      `${c}: los extraordinarios empiezan antes de que acaben los ordinarios`,
    )
  }
  antesDe('DOCENCIA C1', 'DOCENCIA C2', 'Las clases de C2 empiezan antes de que acaben las de C1')

  return { errores, avisos }
}

// ---- Qué hay que cambiar en Google ----

export type Cambio =
  | { tipo: 'crear'; clave: Clave; rango: Rango }
  | { tipo: 'actualizar'; clave: Clave; rango: Rango; eventoId: string }
  | { tipo: 'borrar'; clave: Clave; eventoId: string }

export function planificar(f: Formulario, guardados: PeriodoGuardado[]): Cambio[] {
  const cambios: Cambio[] = []
  for (const k of CLAVES) {
    const rango = f[k]
    const previo = guardados.find((p) => p.clave === k)
    const relleno = Boolean(rango.inicio && rango.fin)
    if (relleno && !previo) cambios.push({ tipo: 'crear', clave: k, rango })
    else if (
      relleno &&
      previo &&
      (previo.rango.inicio !== rango.inicio || previo.rango.fin !== rango.fin)
    )
      cambios.push({ tipo: 'actualizar', clave: k, rango, eventoId: previo.eventoId })
    else if (!rango.inicio && !rango.fin && previo)
      cambios.push({ tipo: 'borrar', clave: k, eventoId: previo.eventoId })
  }
  return cambios
}
