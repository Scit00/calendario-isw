// Metadatos en una línea `isw: clave=valor; clave=valor` al final de la descripción
// (docs/requisitos.md §4). El conector de Claude no admite extendedProperties.

import type { Cuatrimestre } from './titulo'

export type Metadatos = Record<string, string>

export interface Descripcion {
  /** Texto libre del usuario, sin la línea `isw:` */
  texto: string
  meta: Metadatos
}

const SALTO = /\r?\n|<br\s*\/?>/i
const LINEA_ISW = /^isw\s*:(.*)$/i

const sinHtml = (s: string) =>
  s
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .trim()

export function parseDescripcion(descripcion: string | undefined | null): Descripcion {
  const lineas = (descripcion ?? '').split(SALTO)
  let meta: Metadatos = {}
  let indice = -1

  // Si hubiera varias, manda la última.
  for (let i = lineas.length - 1; i >= 0; i--) {
    const m = LINEA_ISW.exec(sinHtml(lineas[i]))
    if (m) {
      meta = parsePares(m[1])
      indice = i
      break
    }
  }

  const resto = indice === -1 ? lineas : lineas.filter((_, i) => i !== indice)
  return { texto: resto.join('\n').trim(), meta }
}

function parsePares(cuerpo: string): Metadatos {
  const meta: Metadatos = {}
  for (const par of cuerpo.split(';')) {
    const pos = par.indexOf('=')
    if (pos === -1) continue
    const clave = par.slice(0, pos).trim().toLowerCase()
    const valor = par.slice(pos + 1).trim()
    if (clave && valor) meta[clave] = valor
  }
  return meta
}

const limpiar = (v: string) =>
  v
    .replace(/[;=\r\n]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

export function formatDescripcion({ texto, meta }: Descripcion): string {
  const pares = Object.entries(meta)
    .map(([k, v]) => [limpiar(k).toLowerCase(), limpiar(v)] as const)
    .filter(([k, v]) => k && v)
    .map(([k, v]) => `${k}=${v}`)
  const cuerpo = texto.trim()
  if (pares.length === 0) return cuerpo
  const linea = `isw: ${pares.join('; ')}`
  return cuerpo ? `${cuerpo}\n\n${linea}` : linea
}

// ---- Metadatos tipados ----

export type EstadoEntrega = 'pendiente' | 'completada'

export interface MetaEvento {
  /** Peso en la nota final, 0–100 */
  peso?: number
  estado?: EstadoEntrega
}

export interface MetaAsignatura {
  codigo?: string
  ects?: number
  grupo?: string
  cuatri?: Cuatrimestre
  aprobada: boolean
}

function numero(v: string | undefined, min: number, max: number): number | undefined {
  if (!v) return undefined
  const n = Number(v.replace('%', '').replace(',', '.').trim())
  return Number.isFinite(n) && n >= min && n <= max ? n : undefined
}

const SI = new Set(['si', 'sí', 'true', '1', 'yes'])

export function leerMetaEvento(meta: Metadatos): MetaEvento {
  const estado = meta.estado?.toLowerCase()
  return {
    peso: numero(meta.peso, 0, 100),
    estado: estado === 'pendiente' || estado === 'completada' ? estado : undefined,
  }
}

export function escribirMetaEvento(m: MetaEvento): Metadatos {
  const meta: Metadatos = {}
  if (m.peso !== undefined) meta.peso = String(m.peso)
  if (m.estado) meta.estado = m.estado
  return meta
}

export function leerMetaAsignatura(meta: Metadatos): MetaAsignatura {
  const cuatri = meta.cuatri?.toUpperCase()
  return {
    codigo: meta.codigo,
    ects: numero(meta.ects, 0, 60),
    grupo: meta.grupo,
    cuatri: cuatri === 'C1' || cuatri === 'C2' ? cuatri : undefined,
    aprobada: SI.has((meta.aprobada ?? '').toLowerCase()),
  }
}

export function escribirMetaAsignatura(m: MetaAsignatura): Metadatos {
  const meta: Metadatos = {}
  if (m.codigo) meta.codigo = m.codigo
  if (m.ects !== undefined) meta.ects = String(m.ects)
  if (m.grupo) meta.grupo = m.grupo
  if (m.cuatri) meta.cuatri = m.cuatri
  meta.aprobada = m.aprobada ? 'si' : 'no'
  return meta
}
