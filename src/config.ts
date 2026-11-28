export const CLIENT_ID: string = import.meta.env.VITE_GOOGLE_CLIENT_ID ?? ''

// Mínimo privilegio: solo los calendarios que crea la app (docs/decisiones.md).
export const SCOPE_CALENDARIO = 'https://www.googleapis.com/auth/calendar.app.created'
