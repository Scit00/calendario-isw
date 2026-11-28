# Encargo: Calendario ISW como app de escritorio con archivo local

> Prompt para una sesión nueva de Claude Code, abierta en `C:\Users\HP\Documents\Calendario`.
> Léelo entero antes de empezar. Lee también `CLAUDE.md` y `docs/`.

## 1. Quién es el cliente y cómo trabajar con él

- El usuario es **el cliente y no es técnico**. Háblale en **español**, breve, con listas y en lenguaje llano. Si usas un término técnico, explícalo en una frase.
- **Tú decides todo lo técnico.** Solo le preguntas lo que únicamente él puede hacer o decidir: aprobar algo en sus cuentas, decisiones de producto o cosas irreversibles. Las instrucciones, paso a paso y de clic en clic.
- Al terminar cada entrega, enséñale **qué puede hacer ya** (capturas o pasos para probarlo), no el código.
- **Git:** el repo tiene identidad anónima en la config local (`Scit00` + email noreply de GitHub). **Nunca** uses ni escribas su nombre real ni su email personal en código, docs ni commits.
- Está **autorizado a hacer commit + push a `main` sin preguntar** al terminar cada tarea, con lint, formato y tests en verde, y a comprobar después que el CI pasa. **Nunca** fuerces un push ni borres nada en GitHub sin preguntar.
- Mantén al día `CLAUDE.md` (estado actual), `docs/backlog.md`, `docs/requisitos.md` y `docs/decisiones.md`.

## 2. El cambio de rumbo (decidido por el cliente)

Hasta ahora la app era una PWA web que guardaba los datos en Google Calendar (Sprints 0 y 1 hechos, publicada en GitHub Pages). **El cliente ya no quiere eso.** Quiere:

- **Una app de escritorio para Windows, solo para su portátil**, con instalador (`Calendario ISW Setup.exe`).
- **Sin Google Calendar.** Los datos van en **un único archivo que es la base de datos**: `calendario.json`.
- **El archivo puede estar donde él elija**, entre tres opciones que la app ofrece la primera vez que se abre:
  1. **Este portátil** (`Documentos\Calendario ISW\`)
  2. **OneDrive** (copia automática en la nube de Microsoft)
  3. **Google Drive**, en la carpeta local que crea **"Google Drive para escritorio"** (por ejemplo `G:\Mi unidad\Calendario ISW\`). La app **no** usa la API de Google: solo lee y escribe en esa carpeta, y Drive se encarga de subirla.
  - Además: **"Elegir otra carpeta…"**, y la posibilidad de **cambiar la ubicación más tarde** desde Ajustes, moviendo el archivo.

Lo que esto implica, y el cliente ya lo ha aceptado:

- Los avisos son **notificaciones de Windows en el portátil**. Ya no llegan al móvil.
- Claude edita el calendario **escribiendo en el archivo desde la app de Claude en el portátil** (Claude Code). Ya no se usa el conector de Google Calendar.
- La revisión de correos de la uni sigue igual: Claude lee su Gmail con el conector, propone cambios y, **solo con su confirmación**, los escribe en el archivo.

## 3. Requisitos

### Lo que se mantiene de `docs/requisitos.md`

- Grado de Ingeniería de Software por **cuatrimestres C1 y C2, sin asignaturas anuales**, con **convocatoria ordinaria y extraordinaria**.
- **Curso académico** de septiembre a agosto, con nombre del tipo `2026-27`.
- HU-01 Asignaturas · HU-02 Horario semanal (recurrencia limitada a las clases de su cuatrimestre, cancelar o mover una sesión concreta, aviso de solapes) · HU-03 Exámenes por convocatoria (aviso si caen fuera de su fase; marcar una asignatura aprobada en ordinaria oculta su extraordinaria) · HU-04 Entregas (peso, completada, resaltar las vencidas) · HU-05 Vistas mes / semana / día / próximos 7 días con filtros · HU-08 Cambios detectados en el correo, siempre con confirmación.
- UX: claro, accesible (WCAG 2.1 AA), crear un evento en 3 clics o menos, tema claro y oscuro según Windows.

### Lo que cambia

- **HU-06 (antes: sincronización) → Almacenamiento en archivo**
  - CA1: La primera vez que se abre, la app pregunta dónde guardar el archivo (las 3 opciones + otra carpeta). Detecta sola si OneDrive y Google Drive para escritorio están instalados; si alguno no lo está, lo muestra desactivado con una línea que explica cómo instalarlo.
  - CA2: Cada cambio se guarda al instante y de forma **segura**: escribe un archivo temporal y lo renombra, para que un corte de luz nunca deje el archivo a medias.
  - CA3: **Copias de seguridad automáticas** en `copias\` junto al archivo: una al día y antes de cada migración de formato; se conservan las últimas 30.
  - CA4: Si el archivo cambia desde fuera (porque lo edita Claude o porque OneDrive o Drive bajan una versión nueva), la app lo **recarga sola** y lo indica.
  - CA5: Si el archivo está dañado o no cumple el formato, la app **no lo sobrescribe**: avisa y ofrece restaurar la última copia válida.
  - CA6: Si OneDrive o Drive crean una copia en conflicto (`calendario (1).json`, `calendario-conflict…`), la app avisa y deja elegir cuál conservar.
- **HU-07 (antes: actualizar desde Claude por Google) → Claude edita el archivo**
  - CA1: Hay un documento `docs/formato-datos.md` y un esquema `calendario.schema.json` que explican el formato para que Claude lo edite sin romperlo.
  - CA2: Hay un comando `npm run validar -- "<ruta>"` que comprueba un archivo y explica los errores en español. Claude lo ejecuta después de cada edición.
  - CA3: Los eventos creados por Claude llevan `"origen": "claude"` y los que vienen de un correo `"origen": "correo"`.
  - CA4: En `CLAUDE.md` se anota la ruta del archivo de datos que haya elegido el cliente (no es un dato personal).
- **Recordatorios (nuevo T-10)**
  - CA1: Notificación de Windows a la hora de cada recordatorio. Por defecto: exámenes 7 días y 1 día antes; entregas 2 días y 2 horas antes.
  - CA2: La app puede **arrancar con Windows** y quedarse **en la bandeja**, junto al reloj, para que los avisos lleguen aunque se cierre la ventana (activado por defecto y desactivable en Ajustes).
  - CA3: Si el portátil estuvo apagado, al arrancar muestra los avisos que se perdieron en las últimas 24 h, agrupados en una sola notificación.
- **Fuera:** Google Calendar, inicio de sesión con Google, PWA, GitHub Pages y conector de Google Calendar.

## 4. Formato del archivo `calendario.json`

Propuesta de partida. Ajústala si hace falta, pero mantén `version` y las migraciones.

```jsonc
{
  "version": 1,
  "actualizado": "2026-11-28T18:30:00+01:00",
  "cursos": [
    {
      "id": "2026-27",
      "periodos": {
        "C1": {
          "docencia": { "inicio": "2026-09-14", "fin": "2026-12-22" },
          "ordinaria": { "inicio": "2027-01-08", "fin": "2027-01-30" },
          "extraordinaria": { "inicio": "2027-06-21", "fin": "2027-07-09" },
        },
        "C2": { "docencia": null, "ordinaria": null, "extraordinaria": null },
      },
    },
  ],
  "asignaturas": [
    {
      "id": "uuid",
      "curso": "2026-27",
      "cuatrimestre": "C1",
      "codigo": "ISW201",
      "nombre": "Sistemas Operativos",
      "ects": 6,
      "grupo": "A1",
      "color": "#2563eb",
      "archivada": false,
      "aprobadaOrdinaria": false,
    },
  ],
  "clases": [
    {
      "id": "uuid",
      "asignaturaId": "uuid",
      "tipo": "T", // T teoría · P prácticas · L laboratorio
      "diaSemana": 1, // 1 = lunes … 7 = domingo
      "horaInicio": "09:00",
      "horaFin": "11:00",
      "aula": "2.1",
    },
  ],
  "excepciones": [
    {
      "id": "uuid",
      "claseId": "uuid",
      "fecha": "2026-10-12",
      "accion": "cancelar", // o "mover"
      "nuevaFecha": null,
      "nuevaHoraInicio": null,
      "nuevaHoraFin": null,
    },
  ],
  "eventos": [
    {
      "id": "uuid",
      "tipo": "examen", // examen · entrega · parcial · festivo · otro
      "asignaturaId": "uuid", // null en festivos
      "titulo": "Examen final",
      "convocatoria": "ordinaria", // solo exámenes: ordinaria · extraordinaria
      "fecha": "2027-01-15",
      "horaInicio": "10:00", // null = todo el día
      "horaFin": "13:00",
      "peso": 40, // % de la nota, opcional
      "estado": "pendiente", // solo entregas: pendiente · completada
      "enlace": null,
      "notas": "",
      "recordatorios": [10080, 1440], // minutos antes
      "origen": "app", // app · claude · correo
    },
  ],
  "ajustes": {
    "recordatoriosPorDefecto": {
      "examen": [10080, 1440],
      "entrega": [2880, 120],
      "parcial": [1440],
      "otro": [60],
    },
    "arrancarConWindows": true,
    "tema": "sistema",
  },
}
```

- Fechas `AAAA-MM-DD` y horas `HH:MM` en **hora local de España**, sin zona horaria. Así se evitan los fallos del cambio de hora.
- Valida con **zod** al leer y antes de escribir. Genera `calendario.schema.json` desde el esquema de zod.
- La ubicación elegida se guarda en la configuración de la app (`app.getPath('userData')/config.json`), **no** en el propio `calendario.json`.

## 5. Arquitectura recomendada

- **Electron + Vite + React + TypeScript** (por ejemplo con `electron-vite`). Se elige Electron y no Tauri porque en el portátil ya hay Node y no hace falta instalar Rust ni Visual Studio Build Tools.
- **Proceso principal** (main): es el **único que toca el archivo**. Se encarga de leer, validar, escribir de forma segura, las copias, vigilar cambios externos (con espera de unos 500 ms para agrupar cambios), los recordatorios (`Notification`), la bandeja (`Tray`) y el arranque con Windows (`app.setLoginItemSettings`). Debe permitir **una sola instancia**.
- **Renderer** (React): se comunica por un `preload` con `contextBridge`. `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true` y una CSP estricta.
- **Detectar OneDrive:** variables de entorno `OneDrive` / `OneDriveConsumer`. **Detectar Google Drive para escritorio:** recorrer las unidades buscando `Mi unidad` o `My Drive` (normalmente `G:\`); si no está, explicar cómo instalarlo.
- **Instalador:** `electron-builder` con NSIS para Windows x64, sin firma de código. Avisa al cliente de que Windows SmartScreen mostrará "Windows protegió su PC" → _Más información → Ejecutar de todas formas_, y que es normal en una app personal.
- **CI (GitHub Actions):** lint, formato y tests en `ubuntu-latest`; build del instalador en `windows-latest`. Al crear una etiqueta `v*`, publicar el `.exe` en **GitHub Releases**. Quitar el despliegue a GitHub Pages y desactivar Pages en el repo (`gh api -X DELETE repos/Scit00/calendario-isw/pages`) cuando la app de escritorio funcione.
- **Tests:** Vitest para la lógica (almacenamiento con carpetas temporales, migraciones, recurrencias, recordatorios) y Playwright con `_electron` para el E2E de la app arrancada.

## 6. Qué aprovechar del repo actual

- **Se reutiliza:** la configuración de Vite, React y TS, oxlint, Prettier, Vitest y Playwright; `.gitattributes`; los iconos de `public/` (sirven para el icono de la app); la lógica de fechas de `src/periodos/periodos.ts` (`sumarDias`, `cursoAcademico`, `revisar` y los textos de aviso) y la pantalla `FormularioPeriodos.tsx`, adaptada al almacenamiento local. Mantén sus tests.
- **Se elimina:** `src/google/`, `src/config.ts`, `src/vite-env.d.ts` (la parte del Client ID), `src/convencion/` (era la convención de títulos para Google), `vite-plugin-pwa` y `@vite-pwa/assets-generator` (salvo para generar iconos), `.env.example`, `docs/guia-google-cloud.md` y la variable `VITE_GOOGLE_CLIENT_ID` del repo (`gh variable delete`).
- **Docs:** reescribe `docs/requisitos.md` y `docs/backlog.md` para el nuevo enfoque. En `docs/decisiones.md`, **añade** entradas nuevas en vez de borrar las antiguas, y marca las anteriores como sustituidas.

## 7. Plan de sprints

1. **Sprint A, base de escritorio:** pasar el proyecto a Electron, pantalla de primera vez para elegir la ubicación (Portátil / OneDrive / Google Drive / otra carpeta), módulo de almacenamiento (esquema, escritura segura, copias, recarga ante cambios externos, conflictos, archivo dañado), `npm run validar`, instalador en el CI y limpieza de todo lo de Google. **Entregable:** el cliente instala el `.exe`, elige dónde guardar y ve que se crea `calendario.json`.
2. **Sprint B, curso y asignaturas:** fechas del curso (reutilizando la pantalla de periodos) y alta, edición y archivado de asignaturas con color.
3. **Sprint C, horario y vistas:** clases recurrentes, excepciones, aviso de solapes y vistas mes / semana / día / próximos con filtros (FullCalendar).
4. **Sprint D, exámenes, entregas y avisos:** convocatorias con validación de fase, aprobada → ocultar extraordinaria, entregas, recordatorios, bandeja y arranque con Windows. **Versión 1.0 utilizable.**
5. **Sprint E, Claude y pulido:** `docs/formato-datos.md` y el esquema para Claude, flujo de correos de la uni con confirmación, accesibilidad, rendimiento (arranque en menos de 1 s) y E2E de los flujos principales.

## 8. Pendientes del cliente (recuérdaselos con calma, sin bloquear el trabajo)

- **Limpieza de Google (opcional), con pasos de clic en clic:**
  - Borrar el calendario "ISW · Periodos" en Google Calendar: _Configuración → ISW · Periodos → Eliminar calendario_.
  - Borrar el proyecto `calendario-isw` en Google Cloud Console.
  - Quitar el acceso de la app en https://myaccount.google.com/permissions.
- **GitHub, privacidad:** en _Settings → Emails_, activar "Keep my email addresses private" y "Block command line pushes that expose my email".
- **GitHub, commits antiguos:** GitHub aún sirve 2 commits antiguos (`cfcdcf8`, `8e26209`) con su nombre y email. Solo desaparecen del todo borrando el repo y volviendo a crearlo. Es irreversible: solo con su "sí" explícito y después de que ejecute `gh auth refresh -h github.com -s delete_repo`.

## 9. Primer paso

Haz un chapter "Sprint A", crea la lista de tareas y empieza. Antes de escribir código, cuéntale al cliente en 3 o 4 líneas qué vas a hacer y qué va a poder probar al final del Sprint A.
