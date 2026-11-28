# Calendario académico ISW

App personal de calendario académico para el grado de Ingeniería de Software. Un solo usuario, cuenta Google personal, uso en 2 PCs + móvil, editable desde Claude.

## Documentación (leer antes de trabajar)

- [docs/requisitos.md](docs/requisitos.md) — alcance, historias de usuario, RNF, **convención de datos en Google Calendar**, stack
- [docs/backlog.md](docs/backlog.md) — sprints con estado de cada tarea
- [docs/decisiones.md](docs/decisiones.md) — decisiones tomadas y por qué

## Estado actual

- **CAMBIO DE RUMBO (2026-11-28):** pasar a app de escritorio (Electron) con los datos en un archivo local `calendario.json` (portátil / OneDrive / Google Drive). Se hará como **proyecto nuevo desde cero, en otra carpeta**, con el encargo autocontenido `docs/prompt-app-escritorio.md`. Este repo queda como la versión web anterior (Google Calendar); lo de abajo describe su estado.

- Sprint 0 terminado.
- Repo: https://github.com/Scit00/calendario-isw (público) · App: https://scit00.github.io/calendario-isw/
- Sprint 1 terminado (T-05 a T-08). La app conecta con Google, crea `ISW · Periodos` y tiene la pantalla "Fechas del curso" (C1/C2: clases, ordinarios, extraordinarios). Falta que el usuario meta sus fechas reales. Permisos: `calendar.app.created` + `calendar.calendarlist.readonly`. App OAuth en modo Prueba con el usuario como tester; falta página de privacidad para publicarla.
- Siguiente: Sprint 2 (asignaturas y vista de calendario).
- Pendiente del usuario: ajustes de email en GitHub, y decidir si se recrea el repo para borrar 2 commits antiguos con su nombre (cfcdcf8, 8e26209) que GitHub aún sirve por SHA.

## Reglas de trabajo

- **El usuario es el cliente, no técnico.** Hablarle en lenguaje llano, sin jerga (nada de commit, OAuth, CI… sin explicarlo en una frase). Claude decide todo lo técnico por su cuenta y solo le pide lo que únicamente él puede hacer (iniciar sesión, aprobar algo en sus cuentas, decisiones de producto o irreversibles), con pasos de clic en clic.
- Responder en español, breve y con listas.
- Al terminar una tarea: marcarla en `docs/backlog.md`, actualizar "Estado actual" aquí, y **hacer commit + push a `main` sin preguntar** (autorizado por el usuario el 2026-11-28), con lint, formato y tests en verde. Después comprobar que el CI pasa. Nunca forzar push ni borrar nada en GitHub sin preguntar.
- Toda decisión nueva o cambio de requisitos → añadir entrada en `docs/decisiones.md` y reflejarlo en `docs/requisitos.md`.
- No reabrir decisiones registradas salvo que el usuario lo pida.
- Google Calendar es la única fuente de datos; respetar siempre la convención de `docs/requisitos.md` §4, también al crear eventos desde el chat.
- Nunca modificar eventos a partir de correos sin confirmación explícita del usuario.
- La configuración de Google Cloud (OAuth, credenciales) la hace el usuario; Claude solo guía.
- Al acabar cada entrega, enseñar el resultado de forma visible (qué puede hacer ya en la app), no el código.

## Notas

- El proyecto tiene su propio repo git (rama `main`), con identidad anónima `Scit00` + email noreply en la config local. No usar el nombre ni el email personales. `C:\Users\HP` también es un repo git (probablemente accidental); no tocarlo.
- Node y gh están en `C:\Program Files\nodejs` y `C:\Program Files\GitHub CLI`; si no aparecen en el PATH de la shell, añadirlos.
- `npm audit`: 4 avisos moderados en `workbox-build` (solo build, vía vite-plugin-pwa). Revisar cuando salga versión corregida.
- Conector de Calendar de Claude: sin `extendedProperties` y sin crear calendarios (ver decisiones).
