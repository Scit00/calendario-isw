export const CLIENT_ID: string = import.meta.env.VITE_GOOGLE_CLIENT_ID ?? ''

// Mínimo privilegio (docs/decisiones.md):
// - calendar.app.created: crear calendarios y gestionar solo los eventos de los calendarios de la app.
// - calendar.calendarlist.readonly: ver la lista de calendarios (nombre y color, no eventos) para
//   encontrar los calendarios de la app desde otro dispositivo. calendar.app.created no lo permite.
export const SCOPE_CALENDARIO = 'https://www.googleapis.com/auth/calendar.app.created'
export const SCOPE_LISTA = 'https://www.googleapis.com/auth/calendar.calendarlist.readonly'
export const SCOPES = [SCOPE_CALENDARIO, SCOPE_LISTA] as const
