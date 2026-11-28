import { useCallback, useEffect, useState } from 'react'
import { CLIENT_ID } from './config'
import { NOMBRE_PERIODOS, parseNombreCalendario } from './convencion'
import { cargarGis, cerrarSesion, ErrorAuth, leerToken, pedirToken } from './google/auth'
import { crearCalendario, listarCalendarios, type Calendario } from './google/calendarApi'
import { FormularioPeriodos } from './periodos/FormularioPeriodos'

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

/** Tras conectar: busca el calendario de periodos (o lo crea) y muestra las fechas del curso. */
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

  const periodos = calendarios.find((c) => parseNombreCalendario(c.summary)?.tipo === 'PERIODOS')

  if (periodos) return <FormularioPeriodos calendarioId={periodos.id} onError={onError} />

  return (
    <section className="tarjeta">
      <p>✅ Conectado con Google.</p>
      <p>
        Para empezar, la app creará en tu Google Calendar el calendario "{NOMBRE_PERIODOS}", donde
        se guardan las fechas de cada cuatrimestre.
      </p>
      <button type="button" onClick={crearPeriodos} disabled={creando}>
        {creando ? 'Creando…' : 'Empezar'}
      </button>
    </section>
  )
}

export default App
