// Cliente mínimo de la Google Calendar API v3 (REST + fetch).
// https://developers.google.com/calendar/api/v3/reference

import { ZONA_HORARIA } from '../convencion'
import { borrarToken, obtenerToken } from './auth'

const BASE = 'https://www.googleapis.com/calendar/v3'

export class ErrorApi extends Error {
  readonly estado: number
  constructor(estado: number, mensaje: string) {
    super(mensaje)
    this.name = 'ErrorApi'
    this.estado = estado
  }
}

type Query = Record<string, string | number | boolean | undefined>

interface Opciones {
  metodo?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE'
  query?: Query
  cuerpo?: unknown
}

function url(ruta: string, query: Query = {}): string {
  const u = new URL(BASE + ruta)
  for (const [k, v] of Object.entries(query)) if (v !== undefined) u.searchParams.set(k, String(v))
  return u.toString()
}

export async function llamar<T>(ruta: string, { metodo = 'GET', query, cuerpo }: Opciones = {}) {
  const enviar = async (token: string) =>
    fetch(url(ruta, query), {
      method: metodo,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(cuerpo === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
    })

  let r = await enviar(await obtenerToken())
  if (r.status === 401) {
    // Token caducado o revocado: se pide otro una vez.
    borrarToken()
    r = await enviar(await obtenerToken())
  }
  if (!r.ok) {
    let mensaje = `Error ${r.status} de Google Calendar`
    try {
      const datos = (await r.json()) as { error?: { message?: string } }
      if (datos.error?.message) mensaje = datos.error.message
    } catch {
      // cuerpo vacío o no JSON
    }
    if (r.status === 403 && /insufficient.*scope|insufficient permission/i.test(mensaje)) {
      // El token no tiene algún permiso: se descarta para que el siguiente intento lo pida.
      borrarToken()
      mensaje =
        'Falta un permiso de Google. Pulsa "Conectar con Google" y marca todas las casillas.'
    }
    throw new ErrorApi(r.status, mensaje)
  }
  if (r.status === 204) return undefined as T
  return (await r.json()) as T
}

/** Recorre todas las páginas de un listado. */
async function todas<T>(ruta: string, query: Query = {}): Promise<T[]> {
  const items: T[] = []
  let pageToken: string | undefined
  do {
    const pagina = await llamar<{ items?: T[]; nextPageToken?: string }>(ruta, {
      query: { ...query, pageToken },
    })
    items.push(...(pagina.items ?? []))
    pageToken = pagina.nextPageToken
  } while (pageToken)
  return items
}

// ---- Tipos (solo los campos que usa la app) ----

export interface Calendario {
  id: string
  summary: string
  description?: string
  backgroundColor?: string
  timeZone?: string
}

export interface Momento {
  date?: string // eventos de día completo: AAAA-MM-DD
  dateTime?: string // ISO 8601
  timeZone?: string
}

export interface Evento {
  id: string
  summary?: string
  description?: string
  location?: string
  start: Momento
  end: Momento
  recurrence?: string[]
  recurringEventId?: string
  status?: 'confirmed' | 'tentative' | 'cancelled'
  updated?: string
  reminders?: { useDefault: boolean; overrides?: { method: 'popup' | 'email'; minutes: number }[] }
  /** 'transparent' = no aparece como "ocupado" */
  transparency?: 'opaque' | 'transparent'
}

export type EventoNuevo = Omit<Evento, 'id' | 'updated' | 'recurringEventId' | 'status'>

const cal = (id: string) => `/calendars/${encodeURIComponent(id)}`

// ---- Calendarios ----

export const listarCalendarios = () =>
  todas<Calendario>('/users/me/calendarList', { minAccessRole: 'owner' })

export const crearCalendario = (summary: string, description?: string) =>
  llamar<Calendario>('/calendars', {
    metodo: 'POST',
    cuerpo: { summary, description, timeZone: ZONA_HORARIA },
  })

export const actualizarCalendario = (id: string, cambios: Partial<Omit<Calendario, 'id'>>) =>
  llamar<Calendario>(cal(id), { metodo: 'PATCH', cuerpo: cambios })

export const borrarCalendario = (id: string) => llamar<void>(cal(id), { metodo: 'DELETE' })

// ---- Eventos ----

export const listarEventos = (calendarioId: string, query: Query = {}) =>
  todas<Evento>(`${cal(calendarioId)}/events`, { maxResults: 2500, ...query })

export const crearEvento = (calendarioId: string, evento: EventoNuevo) =>
  llamar<Evento>(`${cal(calendarioId)}/events`, { metodo: 'POST', cuerpo: evento })

export const actualizarEvento = (calendarioId: string, id: string, cambios: Partial<EventoNuevo>) =>
  llamar<Evento>(`${cal(calendarioId)}/events/${encodeURIComponent(id)}`, {
    metodo: 'PATCH',
    cuerpo: cambios,
  })

export const borrarEvento = (calendarioId: string, id: string) =>
  llamar<void>(`${cal(calendarioId)}/events/${encodeURIComponent(id)}`, { metodo: 'DELETE' })
