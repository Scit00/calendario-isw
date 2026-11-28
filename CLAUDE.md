# Calendario académico ISW

App personal de calendario académico para el grado de Ingeniería de Software. Un solo usuario, cuenta Google personal, uso en 2 PCs + móvil, editable desde Claude.

## Documentación (leer antes de trabajar)

- [docs/requisitos.md](docs/requisitos.md) — alcance, historias de usuario, RNF, **convención de datos en Google Calendar**, stack
- [docs/backlog.md](docs/backlog.md) — sprints con estado de cada tarea
- [docs/decisiones.md](docs/decisiones.md) — decisiones tomadas y por qué

## Estado actual

- Fase: Sprint 0 casi terminado. Hecho: T-01, T-02, T-03, SPK-01.
- Repo: https://github.com/Scit00/calendario-isw (público) · App: https://scit00.github.io/calendario-isw/
- Pendiente Sprint 0: T-04 (el usuario sigue `docs/guia-google-cloud.md` y pega el Client ID en `.env.local`).
- Siguiente: Sprint 1.

## Reglas de trabajo

- Responder en español, breve y con listas.
- Al terminar una tarea: marcarla en `docs/backlog.md` y actualizar "Estado actual" aquí.
- Toda decisión nueva o cambio de requisitos → añadir entrada en `docs/decisiones.md` y reflejarlo en `docs/requisitos.md`.
- No reabrir decisiones registradas salvo que el usuario lo pida.
- Google Calendar es la única fuente de datos; respetar siempre la convención de `docs/requisitos.md` §4, también al crear eventos desde el chat.
- Nunca modificar eventos a partir de correos sin confirmación explícita del usuario.
- La configuración de Google Cloud (OAuth, credenciales) la hace el usuario; Claude solo guía.
- El usuario quiere revisar el código de cada sprint (sobre todo Sprint 3 y 5): explicar las partes no obvias.

## Notas

- El proyecto tiene su propio repo git (rama `main`), con identidad anónima `Scit00` + email noreply en la config local. No usar el nombre ni el email personales. `C:\Users\HP` también es un repo git (probablemente accidental); no tocarlo.
- Node y gh están en `C:\Program Files\nodejs` y `C:\Program Files\GitHub CLI`; si no aparecen en el PATH de la shell, añadirlos.
- `npm audit`: 4 avisos moderados en `workbox-build` (solo build, vía vite-plugin-pwa). Revisar cuando salga versión corregida.
- Conector de Calendar de Claude: sin `extendedProperties` y sin crear calendarios (ver decisiones).
