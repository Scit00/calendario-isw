import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('./auth', async (original) => ({
  ...(await original<typeof import('./auth')>()),
  obtenerToken: vi.fn(),
}))

import { SCOPES } from '../config'
import { borrarToken, guardarToken, leerToken, obtenerToken } from './auth'
import { ErrorApi, listarCalendarios, llamar } from './calendarApi'

describe('token guardado', () => {
  const TODOS = SCOPES.join(' ')
  beforeEach(() => localStorage.clear())

  it('devuelve el token mientras no caduque, con 1 min de margen', () => {
    const ahora = 1_000_000
    guardarToken('abc', 3600, TODOS, ahora)
    expect(leerToken(ahora)).toBe('abc')
    expect(leerToken(ahora + 3600_000 - 61_000)).toBe('abc')
    expect(leerToken(ahora + 3600_000 - 59_000)).toBeNull()
  })

  it('descarta tokens sin todos los permisos (p. ej. de una versión anterior)', () => {
    guardarToken('viejo', 3600, SCOPES[0])
    expect(leerToken()).toBeNull()
    localStorage.setItem('isw.token', JSON.stringify({ token: 'x', expira: Date.now() + 3600_000 }))
    expect(leerToken()).toBeNull()
  })

  it('ignora datos corruptos y permite borrar', () => {
    localStorage.setItem('isw.token', '{no es json')
    expect(leerToken()).toBeNull()
    guardarToken('abc', 3600, TODOS)
    borrarToken()
    expect(leerToken()).toBeNull()
  })
})

describe('llamadas a Google Calendar', () => {
  const fetchMock = vi.fn<typeof fetch>()
  const token = vi.mocked(obtenerToken)
  const respuesta = (estado: number, cuerpo?: unknown) =>
    new Response(cuerpo === undefined ? null : JSON.stringify(cuerpo), { status: estado })

  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock)
    token.mockResolvedValue('t1')
  })
  afterEach(() => {
    vi.unstubAllGlobals()
    fetchMock.mockReset()
    token.mockReset()
  })

  it('envía el token y devuelve el JSON', async () => {
    fetchMock.mockResolvedValueOnce(respuesta(200, { id: 'x' }))
    await expect(llamar('/calendars/x', { query: { a: 1, b: undefined } })).resolves.toEqual({
      id: 'x',
    })
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('https://www.googleapis.com/calendar/v3/calendars/x?a=1')
    expect(new Headers(init?.headers).get('Authorization')).toBe('Bearer t1')
  })

  it('si el token caducó (401) pide otro y reintenta una vez', async () => {
    token.mockResolvedValueOnce('viejo').mockResolvedValueOnce('nuevo')
    fetchMock.mockResolvedValueOnce(respuesta(401)).mockResolvedValueOnce(respuesta(200, {}))
    await llamar('/x')
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(new Headers(fetchMock.mock.calls[1][1]?.headers).get('Authorization')).toBe(
      'Bearer nuevo',
    )
  })

  it('traduce los errores de Google', async () => {
    fetchMock.mockResolvedValue(respuesta(404, { error: { message: 'Not Found' } }))
    const error = await llamar('/x').catch((e: unknown) => e)
    expect(error).toBeInstanceOf(ErrorApi)
    expect(error).toMatchObject({ estado: 404, message: 'Not Found' })
  })

  it('si falta un permiso, descarta el token y lo explica en español', async () => {
    localStorage.setItem('isw.token', '{}')
    fetchMock.mockResolvedValue(
      respuesta(403, { error: { message: 'Request had insufficient authentication scopes.' } }),
    )
    await expect(llamar('/x')).rejects.toThrow(/Falta un permiso de Google/)
    expect(localStorage.getItem('isw.token')).toBeNull()
  })

  it('204 sin cuerpo devuelve undefined', async () => {
    fetchMock.mockResolvedValueOnce(respuesta(204))
    await expect(llamar('/x', { metodo: 'DELETE' })).resolves.toBeUndefined()
  })

  it('recorre todas las páginas de un listado', async () => {
    fetchMock
      .mockResolvedValueOnce(respuesta(200, { items: [{ id: 'a' }], nextPageToken: 'p2' }))
      .mockResolvedValueOnce(respuesta(200, { items: [{ id: 'b' }] }))
    await expect(listarCalendarios()).resolves.toEqual([{ id: 'a' }, { id: 'b' }])
    expect(String(fetchMock.mock.calls[1][0])).toContain('pageToken=p2')
  })
})
