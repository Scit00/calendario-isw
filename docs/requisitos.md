# Requisitos — Calendario académico ISW (v1.0)

Contexto: uso personal (1 usuario), cuenta Google personal, 2 PCs + móvil, editable desde Claude. Grado por cuatrimestres (C1/C2, sin anuales) con convocatoria ordinaria y extraordinaria.

## 1. Alcance

**MVP**

- Login Google una vez por dispositivo (sin registro)
- Sincronización automática entre dispositivos (vía Google Calendar)
- Periodos C1/C2, cada uno con fases: Docencia, Ordinaria, Extraordinaria
- Asignaturas por cuatrimestre: código, ECTS, grupo, color
- Horario semanal recurrente limitado a la fase de Docencia
- Eventos: examen (con convocatoria), entrega, parcial, festivo
- Vistas mes / semana / día / próximos 7 días; filtros por asignatura, tipo y convocatoria
- Recordatorios nativos de Google
- Edición desde Claude (conector Google Calendar)
- Detección de cambios de fecha en correos de la uni (Claude + conector Gmail)

**Futuro**

- Importar ICS del campus virtual
- Notas y media ponderada por ECTS
- Planificador de estudio y gráfica de carga semanal
- Migrar a backend propio si se abandona Google

## 2. Historias de usuario

**HU-01 Gestionar asignaturas**

- CA1: Crear, editar y archivar asignatura con cuatrimestre `C1` | `C2`
- CA2: Código único por curso académico
- CA3: Archivar oculta sus eventos sin borrarlos

**HU-02 Horario semanal**

- CA1: Día, hora inicio/fin, aula, tipo (T/P/L)
- CA2: Recurrencia limitada a la fase de Docencia de su cuatrimestre
- CA3: Cancelar o mover una sesión concreta sin afectar a la serie
- CA4: Aviso de solapes

**HU-03 Exámenes por convocatoria**

- CA1: Obligatorio: asignatura, convocatoria (ORD/EXT), fecha y hora. Opcional: peso %
- CA2: Aviso si la fecha cae fuera de la fase de esa convocatoria y cuatrimestre
- CA3: Marcar asignatura aprobada en ordinaria → se oculta su examen extraordinario

**HU-04 Entregas**

- CA1: Asignatura, fecha límite, peso %, enlace
- CA2: Marcar como completada
- CA3: Resaltar vencidas no completadas

**HU-05 Visualizar calendario**

- CA1: Vistas mes / semana / día / próximos
- CA2: Color de la asignatura + icono por tipo
- CA3: Filtros por asignatura, tipo y convocatoria

**HU-06 Sincronización**

- CA1: Un cambio aparece en los demás dispositivos en < 1 min
- CA2: Sin red, muestra datos en caché y sube cambios pendientes al reconectar
- CA3: Conflicto en el mismo evento → gana la última edición

**HU-07 Actualizar desde Claude**

- CA1: Un evento creado por Claude aparece en la app con asignatura, tipo y convocatoria correctos
- CA2: Nombres de calendario y prefijos siguen la convención (sección 4)

**HU-08 Cambios detectados en el correo**

- CA1: Claude enlaza cada cambio propuesto con el correo de origen (remitente, fecha, asunto)
- CA2: Ningún evento se modifica sin confirmación del usuario
- CA3: La app no accede al correo; lo hace Claude con el conector de Gmail

## 3. Requisitos no funcionales

- **Rendimiento:** caché local; arranque < 1 s, también sin red
- **Seguridad:** OAuth2 con permisos `calendar.app.created` (solo calendarios creados por la app) y `calendar.calendarlist.readonly` (ver la lista de calendarios, sin eventos); sin servidor propio
- **UX:** mobile-first, WCAG 2.1 AA, crear evento en ≤ 3 toques

## 4. Convención de datos en Google Calendar

| Entidad                     | Representación                                                                                                                                                                                                                    |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Asignatura                  | Calendario secundario `ISW · <Nombre>`. Color = color del calendario. Código, ECTS, grupo, cuatrimestre y aprobada en metadatos                                                                                                   |
| PeriodoAcadémico            | Calendario `ISW · Periodos` con eventos de día completo (no marcan "ocupado"): `[DOCENCIA C1] 2026-27`, `[ORD C1] 2026-27`, `[EXT C1] 2026-27` (ídem C2). El texto tras la etiqueta es el curso académico (empieza en septiembre) |
| SesiónClase                 | Evento recurrente `[T]` / `[P]` / `[L]` + nombre; fin de la recurrencia = fin de Docencia                                                                                                                                         |
| ExcepciónSesión             | Excepción nativa de Google                                                                                                                                                                                                        |
| Examen                      | `[EXAMEN·ORD]` / `[EXAMEN·EXT]` + nombre; peso en metadatos                                                                                                                                                                       |
| Entrega / Parcial / Festivo | `[ENTREGA]` / `[PARCIAL]` / `[FESTIVO]`; peso y estado en metadatos                                                                                                                                                               |
| Recordatorio                | Nativos. Por defecto: examen 7 d y 1 d antes; entrega 2 d y 2 h antes                                                                                                                                                             |
| Configuración               | Solo local: tema, vista por defecto                                                                                                                                                                                               |

**Metadatos** (validado en SPK-01): una única línea al final de la descripción, con formato
`isw: clave=valor; clave=valor`. Ejemplos:

- Examen: `isw: peso=40`
- Entrega: `isw: peso=15; estado=pendiente` (`pendiente` | `completada`)
- Asignatura (en la descripción del calendario): `isw: codigo=ISW201; ects=6; grupo=A1; cuatri=C1; aprobada=no`

No se usa `extendedProperties`: el conector de Claude no puede escribirlas. Al editar una descripción, conservar siempre la línea `isw:`.

**Quién crea qué:** los calendarios `ISW · …` los crea la app (el conector de Claude solo crea eventos, no calendarios). Claude crea y edita eventos dentro de ellos usando su `calendarId`. Zona horaria: `Europe/Madrid`.

Eventos que no siguen la convención → la app los muestra como "sin clasificar". La app tolera variantes al leer (mayúsculas, acentos, `-` o espacio en vez de `·`, `ORDINARIA`/`EXTRAORDINARIA`, `TEORIA`/`PRACTICAS`/`LAB`), pero siempre escribe el formato canónico. `[EXAMEN]` sin convocatoria = sin clasificar. Implementado en `src/convencion/`.

## 5. Stack

- React + TypeScript + Vite, PWA instalable; FullCalendar
- Google Calendar API + caché IndexedDB (Dexie.js)
- Google Identity Services; app OAuth en modo "Prueba" con el usuario como tester (provisional; objetivo: "En producción" sin verificar)
- Claude: conectores Google Calendar y Gmail
- Hosting: GitHub Pages (estático)
- Calidad: Vitest, Playwright, oxlint + Prettier, GitHub Actions
