import { useCallback, useEffect, useState } from 'react'
import { CLIENT_ID } from './config'
import { NOMBRE_PERIODOS, parseNombreCalendario } from './convencion'
import { cargarGis, cerrarSesion, ErrorAuth, leerToken, pedirToken } from './google/auth'
import { crearCalendario, listarCalendarios, type Calendario } from './google/calendarApi'

type Estado =
  | { fase: 'desconectado' }
  | { fase: 'conectando' }
  | { fase: 'conectado' }
  | { fase: 'error'; mensaje: string }

const mensajeDe = (e: unknown) =>
  e instanceof ErrorAuth || e instanceof Error ? e.message : 'Algo ha fallado'

function App() {
  const [estado, setEstado] = useState<Estado>(() =>
    leerToken() ? { fase: 'conectado' } : { fase: 'desconectado' },
  )

  // Cargar el script de Google al arrancar, para que el popup se abra en el mismo clic.
  useEffect(() => {
    if (CLIENT_ID) cargarGis().catch(() => {})
  }, [])

  const conectar = async () => {
    setEstado({ fase: 'conectando' })
    try {
      await pedirToken()
      setEstado({ fase: 'conectado' })
    } catch (e) {
      setEstado({ fase: 'error', mensaje: mensajeDe(e) })
    }
  }

  const alFallar = useCallback((mensaje: string) => setEstado({ fase: 'error', mensaje }), [])

  const desconectar = async () => {
    await cerrarSesion()
    setEstado({ fase: 'desconectado' })
  }

  return (
    <main className="app">
      <header className="cabecera">
        <h1>Calendario ISW</h1>
        {estado.fase === 'conectado' && (
          <button type="button" className="secundario" onClick={desconectar}>
            Desconectar
          </button>
        )}
      </header>

      {!CLIENT_ID ? (
        <p role="alert">Falta configurar la conexión con Google.</p>
      ) : estado.fase === 'conectado' ? (
        <Conexion onError={alFallar} />
      ) : (
        <section className="tarjeta">
          <p>Conecta tu cuenta de Google para guardar y sincronizar tu calendario.</p>
          {estado.fase === 'error' && <p role="alert">{estado.mensaje}</p>}
          <button type="button" onClick={conectar} disabled={estado.fase === 'conectando'}>
            {estado.fase === 'conectando' ? 'Conectando…' : 'Conectar con Google'}
          </button>
        </section>
      )}
    </main>
  )
}

/** Pantalla provisional (Sprint 1): comprueba que la app lee y crea calendarios en Google. */
function Conexion({ onError }: { onError: (mensaje: string) => void }) {
  const [calendarios, setCalendarios] = useState<Calendario[] | null>(null)
  const [creando, setCreando] = useState(false)
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let vigente = true // evita actualizar el estado si la pantalla ya se cerró
    listarCalendarios()
      .then((todos) => {
        if (vigente) setCalendarios(todos.filter((c) => parseNombreCalendario(c.summary)))
      })
      .catch((e: unknown) => {
        if (vigente) onError(mensajeDe(e))
      })
    return () => {
      vigente = false
    }
  }, [onError, version])

  const crearPeriodos = async () => {
    setCreando(true)
    try {
      await crearCalendario(NOMBRE_PERIODOS, 'Fases de cada cuatrimestre (Calendario ISW)')
      setVersion((v) => v + 1)
    } catch (e) {
      onError(mensajeDe(e))
    } finally {
      setCreando(false)
    }
  }

  if (!calendarios) return <p>Comprobando tu calendario…</p>

  const tienePeriodos = calendarios.some(
    (c) => parseNombreCalendario(c.summary)?.tipo === 'PERIODOS',
  )

  return (
    <section className="tarjeta">
      <p>✅ Conectado con Google.</p>
      {calendarios.length === 0 ? (
        <p>Todavía no hay calendarios de la app.</p>
      ) : (
        <>
          <p>Calendarios de la app en tu Google Calendar:</p>
          <ul>
            {calendarios.map((c) => (
              <li key={c.id}>
                <span className="muestra" style={{ background: c.backgroundColor }} />
                {c.summary}
              </li>
            ))}
          </ul>
        </>
      )}
      {!tienePeriodos && (
        <button type="button" onClick={crearPeriodos} disabled={creando}>
          {creando ? 'Creando…' : `Crear calendario "${NOMBRE_PERIODOS}"`}
        </button>
      )}
    </section>
  )
}

export default App
