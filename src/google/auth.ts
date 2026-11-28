// Inicio de sesión con Google Identity Services (token model, sin backend).
// El token de acceso dura ~1 h; se guarda en localStorage para no pedirlo en cada recarga
// y se renueva con prompt '' (si ya diste permiso, Google no vuelve a preguntar).

import { CLIENT_ID, SCOPES } from '../config'

const GIS_URL = 'https://accounts.google.com/gsi/client'
const CLAVE = 'isw.token'
/** Se renueva 1 min antes de caducar para no hacer llamadas con un token a punto de expirar. */
const MARGEN_MS = 60_000

export class ErrorAuth extends Error {
  readonly codigo: string
  constructor(codigo: string, mensaje?: string) {
    super(mensaje ?? codigo)
    this.name = 'ErrorAuth'
    this.codigo = codigo
  }
}

interface TokenGuardado {
  token: string
  expira: number
  /** Permisos concedidos, separados por espacios (como los devuelve Google) */
  scopes: string
}

// ---- Almacenamiento del token ----

/** Token guardado si sigue vigente y tiene todos los permisos que la app necesita ahora.
 *  Si en una versión nueva se añade un permiso, los tokens antiguos dejan de valer solos. */
export function leerToken(ahora = Date.now()): string | null {
  try {
    const t = JSON.parse(localStorage.getItem(CLAVE) ?? 'null') as TokenGuardado | null
    if (!t || typeof t.token !== 'string' || t.expira - MARGEN_MS <= ahora) return null
    const concedidos = (t.scopes ?? '').split(' ')
    return SCOPES.every((s) => concedidos.includes(s)) ? t.token : null
  } catch {
    return null
  }
}

export function guardarToken(
  token: string,
  expiraEnSeg: number,
  scopes: string,
  ahora = Date.now(),
): void {
  const guardado: TokenGuardado = { token, expira: ahora + expiraEnSeg * 1000, scopes }
  localStorage.setItem(CLAVE, JSON.stringify(guardado))
}

export function borrarToken(): void {
  localStorage.removeItem(CLAVE)
}

// ---- Google Identity Services ----

let cargaGis: Promise<typeof google.accounts.oauth2> | null = null

/** Carga el script de Google una sola vez. Conviene llamarlo al arrancar para que el
 *  popup de inicio de sesión se abra dentro del clic del usuario (si no, el navegador lo bloquea). */
export function cargarGis(): Promise<typeof google.accounts.oauth2> {
  const ya = window.google?.accounts?.oauth2
  if (ya) return Promise.resolve(ya)
  cargaGis ??= new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = GIS_URL
    script.async = true
    script.onload = () => {
      const oauth2 = window.google?.accounts?.oauth2
      if (oauth2) resolve(oauth2)
      else reject(new ErrorAuth('gis_no_disponible', 'Google no respondió como se esperaba'))
    }
    script.onerror = () => {
      cargaGis = null
      reject(new ErrorAuth('gis_no_cargado', 'No se pudo contactar con Google. ¿Hay conexión?'))
    }
    document.head.appendChild(script)
  })
  return cargaGis
}

/** Pide un token nuevo a Google. Debe llamarse desde un clic del usuario la primera vez. */
export async function pedirToken(): Promise<string> {
  if (!CLIENT_ID) throw new ErrorAuth('sin_client_id', 'Falta configurar la conexión con Google')
  const oauth2 = await cargarGis()
  return new Promise((resolve, reject) => {
    const cliente = oauth2.initTokenClient({
      client_id: CLIENT_ID,
      scope: SCOPES.join(' '),
      callback: (r) => {
        if (r.error || !r.access_token) {
          reject(new ErrorAuth(r.error ?? 'sin_token', r.error_description))
        } else if (!oauth2.hasGrantedAllScopes(r, ...SCOPES)) {
          reject(
            new ErrorAuth(
              'permiso_denegado',
              'Hace falta marcar todas las casillas de permisos para que la app funcione',
            ),
          )
        } else {
          guardarToken(r.access_token, Number(r.expires_in ?? 3600), r.scope ?? SCOPES.join(' '))
          resolve(r.access_token)
        }
      },
      error_callback: (e) =>
        reject(
          new ErrorAuth(
            e.type,
            e.type === 'popup_failed_to_open'
              ? 'El navegador bloqueó la ventana de Google. Permite las ventanas emergentes.'
              : 'Se cerró la ventana de Google antes de terminar',
          ),
        ),
    })
    cliente.requestAccessToken({ prompt: '' })
  })
}

/** Token válido: el guardado si sigue vigente, o uno nuevo. */
export async function obtenerToken(): Promise<string> {
  return leerToken() ?? pedirToken()
}

export async function cerrarSesion(): Promise<void> {
  const token = leerToken()
  borrarToken()
  if (!token) return
  try {
    const oauth2 = await cargarGis()
    oauth2.revoke(token)
  } catch {
    // Sin conexión: el token caduca solo en menos de 1 h.
  }
}
