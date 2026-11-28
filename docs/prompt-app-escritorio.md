# Encargo: Calendario ISW, app de escritorio desde cero

> Prompt autocontenido para una sesión **nueva** de Claude Code. Es un **proyecto nuevo, desde cero**,
> en una carpeta vacía. No dependas de ningún otro proyecto ni repositorio anterior.

## 1. El cliente y cómo trabajar con él

- El usuario es **el cliente y no es técnico**. Háblale en **español**, breve, con listas y en lenguaje llano. Si usas un término técnico, explícalo en una frase.
- **Tú decides todo lo técnico.** Solo le preguntas lo que únicamente él puede hacer o decidir: aprobar algo en sus cuentas, decisiones de producto o cosas irreversibles. Las instrucciones, paso a paso y de clic en clic.
- Al terminar cada entrega, enséñale **qué puede hacer ya** (capturas o pasos para probarlo), no el código.
- **Privacidad:** no escribas nunca su nombre real ni su email personal en código, documentos ni commits.

## 2. Qué quiere

Una **app de escritorio para Windows, solo para su portátil**, que sea su **calendario académico** del grado de **Ingeniería de Software**.

- Se instala con un instalador (`Calendario ISW Setup.exe`) y funciona **sin internet**.
- **Sin cuentas ni servicios externos.** Todos los datos van en **un único archivo que es la base de datos**: `calendario.json`.
- **El archivo puede estar donde él elija.** La app lo pregunta la primera vez que se abre:
  1. **Este portátil** (`Documentos\Calendario ISW\`)
  2. **OneDrive** (copia automática en la nube de Microsoft)
  3. **Google Drive**, en la carpeta local que crea **"Google Drive para escritorio"** (normalmente `G:\Mi unidad\Calendario ISW\`). La app **no** usa ninguna API de Google: solo escribe en esa carpeta y Drive la sube.
  4. **Otra carpeta…**
  - Se puede **cambiar más tarde** desde Ajustes, moviendo el archivo.
- **Avisos** de exámenes y entregas como **notificaciones de Windows**.
- **Claude** (la app de Claude en el portátil) puede **leer y editar el archivo** para añadir o cambiar cosas cuando el cliente se lo pida en el chat. Con el conector de Gmail, también puede revisar los correos de la uni en busca de cambios de fecha y, **solo con su confirmación**, escribirlos en el archivo.

### Datos del grado

- Por **cuatrimestres C1 y C2**, sin asignaturas anuales.
- Exámenes en **convocatoria ordinaria y extraordinaria**.
- **Curso académico** de septiembre a agosto, con nombre del tipo `2026-27`. Fechas y horas en hora de España.

## 3. Requisitos

### Alcance del MVP

- Ubicación del archivo, elegida la primera vez y modificable.
- **Fechas del curso:** para C1 y C2, cuándo empiezan y terminan las **clases**, los **exámenes ordinarios** y los **extraordinarios**.
- **Asignaturas por cuatrimestre:** código, nombre, créditos ECTS, grupo y color.
- **Horario semanal** que se repite solo durante las clases de su cuatrimestre.
- **Eventos:** examen (con convocatoria), entrega, parcial, festivo y otro.
- **Vistas** de mes, semana, día y "próximos 7 días", con filtros por asignatura, tipo y convocatoria.
- **Recordatorios** con notificaciones de Windows.
- Edición desde Claude y revisión de correos con confirmación.

**Futuro (no en el MVP):** importar y exportar ICS, notas y media ponderada por ECTS, planificador de estudio y gráfica de carga semanal.

### Historias de usuario

- **HU-01 Asignaturas:** crear, editar y archivar (archivar oculta sus eventos sin borrarlos). El código no se repite dentro de un curso. Cada asignatura tiene color.
- **HU-02 Horario semanal:** día, hora de inicio y fin, aula y tipo (T teoría / P prácticas / L laboratorio). Solo se repite dentro de las clases de su cuatrimestre. Se puede **cancelar o mover una sesión concreta** sin tocar el resto. **Aviso de solapes.**
- **HU-03 Exámenes:** asignatura, convocatoria, fecha y hora, y peso en la nota (%) opcional. **Avisa** si la fecha cae fuera de la fase de su convocatoria. Marcar una asignatura como **aprobada en ordinaria** oculta su examen extraordinario.
- **HU-04 Entregas:** asignatura, fecha límite, peso y enlace. Se marcan como **completadas**, y las vencidas sin completar se **resaltan**.
- **HU-05 Vistas:** mes / semana / día / próximos, con el color de la asignatura e icono por tipo, y filtros.
- **HU-06 Almacenamiento seguro:**
  - CA1: Pantalla de primera vez con las 4 opciones de ubicación. Detecta sola OneDrive y Google Drive para escritorio; si alguno no está instalado, lo muestra desactivado con una línea que explica cómo instalarlo.
  - CA2: Cada cambio se guarda al instante y de forma segura: escribe un archivo temporal y lo renombra, para que un corte de luz nunca deje el archivo a medias.
  - CA3: Copias de seguridad automáticas en `copias\` junto al archivo: una al día y antes de cada cambio de formato; se conservan las 30 últimas.
  - CA4: Si el archivo cambia desde fuera (porque lo edita Claude o porque OneDrive o Drive bajan una versión nueva), la app lo **recarga sola** y lo indica.
  - CA5: Si el archivo está dañado o no cumple el formato, **no lo sobrescribe**: avisa y ofrece restaurar la última copia válida.
  - CA6: Si OneDrive o Drive crean una copia en conflicto (`calendario (1).json`, `…conflict…`), avisa y deja elegir cuál conservar.
- **HU-07 Claude edita el archivo:**
  - Hay un documento `docs/formato-datos.md` y un esquema `calendario.schema.json` para que Claude lo edite sin romperlo.
  - Hay un comando `npm run validar -- "<ruta>"` que comprueba un archivo y explica los errores en español.
  - Los eventos creados por Claude llevan `"origen": "claude"`, y los que vienen de un correo `"origen": "correo"`.
- **HU-08 Correos de la uni:** el cliente reenvía el correo de la uni a su Gmail personal, con la etiqueta "Uni". Claude lo revisa con el conector de Gmail, propone cada cambio enlazándolo al correo de origen (remitente, fecha y asunto) y **nunca modifica nada sin confirmación**.
- **HU-09 Recordatorios:**
  - Notificación de Windows a la hora de cada recordatorio. Por defecto: exámenes 7 días y 1 día antes; entregas 2 días y 2 horas antes.
  - La app **arranca con Windows** y se queda **en la bandeja**, junto al reloj, aunque se cierre la ventana (desactivable en Ajustes).
  - Si el portátil estuvo apagado, al arrancar muestra los avisos perdidos de las últimas 24 h, agrupados en una sola notificación.

### Requisitos no funcionales

- **Rendimiento:** arranque en menos de 1 s y respuesta inmediata con cientos de eventos.
- **Seguridad:** sin red, `contextIsolation` activado, sin `nodeIntegration` y CSP estricta. Solo el proceso principal toca el disco.
- **UX:** clara y accesible (WCAG 2.1 AA), crear un evento en 3 clics o menos, tema claro y oscuro según Windows.

## 4. Formato del archivo `calendario.json`

Propuesta de partida. Ajústala si hace falta, pero incluye siempre `version` y migraciones.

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

- Fechas `AAAA-MM-DD` y horas `HH:MM` en **hora local**, sin zona horaria. Así se evitan los fallos del cambio de hora.
- Valida con **zod** al leer y antes de escribir. Genera `calendario.schema.json` desde zod.
- La **ubicación elegida** va en la configuración de la app (`app.getPath('userData')/config.json`), no dentro de `calendario.json`.

## 5. Arquitectura recomendada

- **Electron + Vite + React + TypeScript** (por ejemplo `electron-vite`). Se elige Electron porque solo necesita Node, que ya está instalado, y no Rust ni Visual Studio Build Tools.
- **Proceso principal** (main): es el **único que toca el archivo**. Se encarga de leer, validar, la escritura segura, las copias, vigilar cambios externos (con espera de unos 500 ms para agrupar cambios), los recordatorios (`Notification`), la bandeja (`Tray`), el arranque con Windows (`app.setLoginItemSettings`) y de que solo haya **una instancia** abierta.
- **Interfaz** (React): se comunica por `preload` + `contextBridge`, con `sandbox: true`.
- **Calendario visual:** FullCalendar.
- **Detectar OneDrive:** variables de entorno `OneDrive` / `OneDriveConsumer`. **Detectar Google Drive para escritorio:** buscar en las unidades una carpeta `Mi unidad` o `My Drive`.
- **Instalador:** `electron-builder` con NSIS para Windows x64, sin firma de código. Avisa al cliente de que Windows SmartScreen mostrará "Windows protegió su PC" → _Más información → Ejecutar de todas formas_, y que es normal en una app personal.
- **Calidad:** oxlint, Prettier, Vitest (almacenamiento con carpetas temporales, migraciones, recurrencias, recordatorios) y Playwright con `_electron` para el E2E. Guarda los archivos con `.gitattributes` `* text=auto eol=lf`.
- **CI (GitHub Actions):** lint, formato y tests; build del instalador en `windows-latest`; al crear una etiqueta `v*`, publicar el `.exe` en **GitHub Releases**.

## 6. Entorno del portátil

- Windows 11. Node.js en `C:\Program Files\nodejs` y GitHub CLI en `C:\Program Files\GitHub CLI`. Si la shell no los encuentra, añádelos al PATH.
- `gh` ya tiene la sesión iniciada con la cuenta de GitHub **Scit00**.
- `C:\Users\HP` es un repositorio git creado por accidente. Haz `git init` en la carpeta del proyecto y no toques ese otro.

### Git y GitHub

- **Identidad anónima en la config local del repo:** `git config user.name "Scit00"` y `git config user.email "87876580+Scit00@users.noreply.github.com"`. Hazlo **antes del primer commit**.
- **Repositorio:** propón al cliente crear en GitHub un repo **privado** (como no hay web pública, no hace falta que sea público) y créalo **solo cuando diga que sí**.
- Pregúntale **una vez** si puedes guardar y subir los avances tú solo al terminar cada tarea. Si dice que sí, anótalo en `CLAUDE.md` y hazlo así a partir de entonces, con lint, formato y tests en verde. **Nunca** fuerces un push ni borres nada en GitHub sin preguntar.

## 7. Documentación del proyecto

Créala al principio y mantenla al día:

- `CLAUDE.md`: resumen, **estado actual**, reglas de trabajo (las de la sección 1), ruta del archivo de datos elegida y notas del entorno.
- `docs/requisitos.md` (de la sección 3), `docs/backlog.md` (sprints con casillas), `docs/decisiones.md` (registro de decisiones con su motivo) y `docs/formato-datos.md`.

## 8. Plan de sprints

1. **Sprint A, base:**
   - Proyecto Electron, repositorio, CI e instalador.
   - Pantalla de primera vez para elegir la ubicación (Portátil / OneDrive / Google Drive / otra carpeta).
   - Módulo de almacenamiento: esquema, escritura segura, copias, recarga ante cambios externos, conflictos y archivo dañado.
   - `npm run validar`.
   - **Entregable:** el cliente instala el `.exe`, elige dónde guardar y ve que se crea `calendario.json`.
2. **Sprint B, curso y asignaturas:** fechas del curso (C1/C2: clases, ordinarios y extraordinarios, con errores que bloquean y avisos de fases solapadas) y asignaturas con color.
3. **Sprint C, horario y vistas:** clases recurrentes, excepciones, aviso de solapes y vistas con filtros.
4. **Sprint D, exámenes, entregas y avisos:** convocatorias, aprobada → ocultar extraordinaria, entregas, recordatorios, bandeja y arranque con Windows. **Versión 1.0 utilizable.**
5. **Sprint E, Claude y pulido:** formato y esquema para Claude, flujo de correos con confirmación, accesibilidad, rendimiento y E2E de los flujos principales.

## 9. Primer paso

1. Pregunta al cliente **en qué carpeta** crear el proyecto. Sugiere `C:\Users\HP\Documents\CalendarioISW-Escritorio`.
2. Cuéntale en 3 o 4 líneas qué harás en el Sprint A y qué podrá probar al final.
3. Crea la documentación y empieza.
