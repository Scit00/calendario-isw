# Backlog por sprints

Supuestos: sprints de 2 semanas, 1 desarrollador a tiempo parcial, story points Fibonacci, velocidad ~15 pts. Riesgo primero.
Estado: `[ ]` pendiente · `[~]` en curso · `[x]` hecho

## Sprint 0 — Preparación y validación técnica (~1 semana)

- [x] T-01 Repo, Vite + React + TS, oxlint/Prettier, Vitest, Playwright (2)
- [x] T-02 CI GitHub Actions (lint, tests, build) + despliegue GitHub Pages (2) → https://scit00.github.io/calendario-isw/
- [x] T-03 PWA: manifest + service worker básico (1)
- [x] T-04 Google Cloud: proyecto, OAuth client, permiso `calendar.app.created`, app "En producción" — **lo hace el usuario con guía** (2) → guía en `docs/guia-google-cloud.md`. Client ID en `.env.local` y en la variable `VITE_GOOGLE_CLIENT_ID` del repo
- [x] SPK-01 Prueba: qué campos escribe el conector de Claude (metadatos ocultos o solo descripción) (2) → solo descripción; el conector no crea calendarios

Entregable: app vacía desplegada + convención validada con Claude.

## Sprint 1 — Autenticación y datos en Google

- [x] T-05 Login Google Identity Services + renovación silenciosa del token (3) → `src/google/auth.ts`; probado con la cuenta real
- [x] T-06 Cliente Google Calendar API: calendarios y eventos CRUD (5) → `src/google/calendarApi.ts`
- [x] T-07 Módulo de convención: leer/escribir prefijos y línea `isw:` de la descripción (5) → `src/convencion/`, 23 tests
- [x] T-08 Crear (desde la app) `ISW · Periodos` y definir C1/C2 con fases Docencia, ORD, EXT (3) → `src/periodos/`; pantalla "Fechas del curso"; falta que el usuario meta sus fechas reales

Entregable: periodos creados y visibles en Google Calendar.

## Sprint 2 — Asignaturas y vista de calendario

- [ ] HU-01 CRUD + archivar asignaturas (5)
- [ ] HU-05a Vistas mes/semana/día con colores e iconos (8)
- [ ] T-09 Layout responsive y navegación (2)

## Sprint 3 — Horario semanal

- [ ] HU-02a Clases recurrentes T/P/L limitadas a Docencia (5)
- [ ] HU-02b Cancelar/mover una sesión concreta (3)
- [ ] HU-02c Aviso de solapes (2)
- [ ] HU-05b Filtros + vista "próximos 7 días" (3)

## Sprint 4 — Exámenes, entregas y recordatorios → v0.1 utilizable

- [ ] HU-03 Exámenes con convocatoria y validación de fase (5)
- [ ] HU-03b Asignatura aprobada → ocultar extraordinaria (2)
- [ ] HU-04 Entregas: fecha límite, peso, completada, vencidas (5)
- [ ] T-10 Recordatorios por defecto según tipo (2)

## Sprint 5 — Sincronización y offline

- [ ] HU-06a Caché IndexedDB (Dexie) (5)
- [ ] HU-06b Sync incremental (syncToken) al abrir, al volver y cada minuto (5)
- [ ] HU-06c Cola offline, reintentos, conflicto = última edición (5)

## Sprint 6 — Claude y v1.0

- [ ] HU-07 Documentar convención para Claude y probar eventos creados por Claude (3)
- [ ] HU-08 Filtros Gmail, etiqueta "Uni", tarea programada de revisión (2)
- [ ] T-11 Eventos "sin clasificar" y opción para corregirlos (3)
- [ ] T-12 Auditoría WCAG 2.1 AA (3)
- [ ] T-13 Rendimiento (< 1 s) + E2E de flujos principales (3)

## Definition of Done

- Lint y CI en verde
- Tests unitarios del módulo de convención y validaciones
- Test E2E del flujo principal de la historia
- Probado en móvil y PC
- Desplegado en GitHub Pages

## Riesgos

- ~~Conector de Claude sin metadatos ocultos~~ → confirmado en SPK-01; metadatos en la descripción
- Zonas horarias y cambio de hora en recurrencias (Sprint 3)
- Casos límite de sync offline (Sprint 5)
- Configuración OAuth (URLs de redirección, pantalla de consentimiento)
