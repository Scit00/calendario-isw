import { useEffect, useMemo, useState } from 'react'
import { actualizarEvento, borrarEvento, crearEvento, listarEventos } from '../google/calendarApi'
import {
  aFormulario,
  clave,
  CUATRIMESTRES,
  cursoAcademico,
  FASES,
  formularioVacio,
  leerPeriodos,
  NOMBRE_FASE,
  periodoAEvento,
  planificar,
  revisar,
  type Clave,
  type Formulario,
  type PeriodoGuardado,
} from './periodos'

interface Props {
  calendarioId: string
  onError: (mensaje: string) => void
}

const mensajeDe = (e: unknown) => (e instanceof Error ? e.message : 'Algo ha fallado')

export function FormularioPeriodos({ calendarioId, onError }: Props) {
  const curso = useMemo(() => cursoAcademico(), [])
  const [guardados, setGuardados] = useState<PeriodoGuardado[] | null>(null)
  const [form, setForm] = useState<Formulario>(formularioVacio)
  const [guardando, setGuardando] = useState(false)
  const [aviso, setAviso] = useState('')
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let vigente = true
    listarEventos(calendarioId)
      .then((eventos) => {
        if (!vigente) return
        const g = leerPeriodos(eventos, curso)
        setGuardados(g)
        setForm(aFormulario(g))
      })
      .catch((e: unknown) => {
        if (vigente) onError(mensajeDe(e))
      })
    return () => {
      vigente = false
    }
  }, [calendarioId, curso, onError, version])

  const revision = revisar(form)
  const cambios = guardados ? planificar(form, guardados) : []

  const cambiar = (k: Clave, campo: 'inicio' | 'fin', valor: string) => {
    setAviso('')
    setForm((f) => ({ ...f, [k]: { ...f[k], [campo]: valor } }))
  }

  const guardar = async () => {
    setGuardando(true)
    try {
      for (const c of cambios) {
        if (c.tipo === 'crear')
          await crearEvento(calendarioId, periodoAEvento(c.clave, c.rango, curso))
        else if (c.tipo === 'actualizar')
          await actualizarEvento(calendarioId, c.eventoId, periodoAEvento(c.clave, c.rango, curso))
        else await borrarEvento(calendarioId, c.eventoId)
      }
      setAviso('✅ Fechas guardadas en tu Google Calendar')
      setVersion((v) => v + 1)
    } catch (e) {
      onError(mensajeDe(e))
    } finally {
      setGuardando(false)
    }
  }

  if (!guardados) return <p>Cargando fechas…</p>

  return (
    <section className="tarjeta">
      <h2>Fechas del curso {curso}</h2>
      <p className="ayuda">
        Indica cuándo empiezan y terminan las clases y los exámenes de cada cuatrimestre. Puedes
        dejar en blanco lo que aún no sepas.
      </p>

      {CUATRIMESTRES.map((c) => (
        <fieldset key={c} className="cuatrimestre">
          <legend>{c === 'C1' ? 'Primer cuatrimestre (C1)' : 'Segundo cuatrimestre (C2)'}</legend>
          {FASES.map((fase) => {
            const k = clave(fase, c)
            return (
              <div key={k} className="fila-fase">
                <span className="nombre-fase">{NOMBRE_FASE[fase]}</span>
                <label>
                  Desde
                  <input
                    type="date"
                    value={form[k].inicio}
                    onChange={(e) => cambiar(k, 'inicio', e.target.value)}
                  />
                </label>
                <label>
                  Hasta
                  <input
                    type="date"
                    value={form[k].fin}
                    min={form[k].inicio || undefined}
                    onChange={(e) => cambiar(k, 'fin', e.target.value)}
                  />
                </label>
              </div>
            )
          })}
        </fieldset>
      ))}

      {revision.errores.length > 0 && (
        <ul role="alert">
          {revision.errores.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      )}
      {revision.avisos.length > 0 && (
        <ul className="avisos">
          {revision.avisos.map((a) => (
            <li key={a}>⚠️ {a}</li>
          ))}
        </ul>
      )}

      <div className="acciones">
        <button
          type="button"
          onClick={guardar}
          disabled={guardando || cambios.length === 0 || revision.errores.length > 0}
        >
          {guardando ? 'Guardando…' : 'Guardar fechas'}
        </button>
        {aviso && <span role="status">{aviso}</span>}
      </div>
    </section>
  )
}
