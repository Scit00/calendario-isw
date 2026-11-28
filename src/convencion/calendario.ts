// Nombres de los calendarios de la app en Google Calendar (docs/requisitos.md §4).

export const ZONA_HORARIA = 'Europe/Madrid'
export const PREFIJO = 'ISW · '
export const NOMBRE_PERIODOS = `${PREFIJO}Periodos`

export type CalendarioIsw = { tipo: 'PERIODOS' } | { tipo: 'ASIGNATURA'; nombre: string }

export function nombreCalendarioAsignatura(nombre: string): string {
  return `${PREFIJO}${nombre.trim()}`
}

/** Devuelve null si el calendario no es de la app. */
export function parseNombreCalendario(summary: string | undefined | null): CalendarioIsw | null {
  const m = /^\s*ISW\s*[·\-–|:]\s*(.+?)\s*$/i.exec(summary ?? '')
  if (!m) return null
  if (m[1].toLowerCase() === 'periodos') return { tipo: 'PERIODOS' }
  return { tipo: 'ASIGNATURA', nombre: m[1] }
}
