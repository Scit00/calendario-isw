// Títulos de evento según la convención de docs/requisitos.md §4.
// El parser es tolerante (mayúsculas, acentos, separadores) porque los eventos
// también los crean Claude o el usuario a mano desde Google Calendar.

export type TipoClase = 'T' | 'P' | 'L'
export type Convocatoria = 'ORD' | 'EXT'
export type Cuatrimestre = 'C1' | 'C2'
export type FasePeriodo = 'DOCENCIA' | 'ORD' | 'EXT'

export type TituloEvento =
  | { tipo: 'CLASE'; clase: TipoClase; nombre: string }
  | { tipo: 'EXAMEN'; convocatoria: Convocatoria; nombre: string }
  | { tipo: 'ENTREGA' | 'PARCIAL' | 'FESTIVO'; nombre: string }
  | { tipo: 'PERIODO'; fase: FasePeriodo; cuatrimestre: Cuatrimestre; nombre: string }
  | { tipo: 'SIN_CLASIFICAR'; nombre: string }

const CLASES: Record<string, TipoClase> = {
  T: 'T',
  TEORIA: 'T',
  P: 'P',
  PRACTICA: 'P',
  PRACTICAS: 'P',
  L: 'L',
  LAB: 'L',
  LABORATORIO: 'L',
}

const CONVOCATORIAS: Record<string, Convocatoria> = {
  ORD: 'ORD',
  ORDINARIA: 'ORD',
  EXT: 'EXT',
  EXTRAORDINARIA: 'EXT',
}

const FASES: Record<string, FasePeriodo> = {
  DOCENCIA: 'DOCENCIA',
  ORD: 'ORD',
  ORDINARIA: 'ORD',
  EXT: 'EXT',
  EXTRAORDINARIA: 'EXT',
}

const SIMPLES = ['ENTREGA', 'PARCIAL', 'FESTIVO'] as const

/** "Examen·ord" → ["EXAMEN", "ORD"] */
function tokens(etiqueta: string): string[] {
  return etiqueta
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toUpperCase()
    .replace(/[·\-_.:/|,]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
}

export function parseTitulo(summary: string | undefined | null): TituloEvento {
  const original = (summary ?? '').trim()
  const m = /^\[([^\]]+)\]\s*(.*)$/.exec(original)
  if (!m) return { tipo: 'SIN_CLASIFICAR', nombre: original }

  const t = tokens(m[1])
  const nombre = m[2].trim()

  if (t.length === 1) {
    const clase = CLASES[t[0]]
    if (clase) return { tipo: 'CLASE', clase, nombre }
    const simple = SIMPLES.find((s) => s === t[0])
    if (simple) return { tipo: simple, nombre }
  }

  if (t.length === 2) {
    if (t[0] === 'EXAMEN' && CONVOCATORIAS[t[1]]) {
      return { tipo: 'EXAMEN', convocatoria: CONVOCATORIAS[t[1]], nombre }
    }
    const fase = FASES[t[0]]
    if (fase && (t[1] === 'C1' || t[1] === 'C2')) {
      return { tipo: 'PERIODO', fase, cuatrimestre: t[1], nombre }
    }
  }

  return { tipo: 'SIN_CLASIFICAR', nombre: original }
}

export function formatTitulo(t: TituloEvento): string {
  const conNombre = (etiqueta: string) => (t.nombre ? `[${etiqueta}] ${t.nombre}` : `[${etiqueta}]`)
  switch (t.tipo) {
    case 'CLASE':
      return conNombre(t.clase)
    case 'EXAMEN':
      return conNombre(`EXAMEN·${t.convocatoria}`)
    case 'ENTREGA':
    case 'PARCIAL':
    case 'FESTIVO':
      return conNombre(t.tipo)
    case 'PERIODO':
      return conNombre(`${t.fase} ${t.cuatrimestre}`)
    case 'SIN_CLASIFICAR':
      return t.nombre
  }
}
