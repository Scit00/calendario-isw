# Calendario ISW

Calendario académico personal (Ingeniería de Software). PWA sobre Google Calendar.

- Requisitos: [docs/requisitos.md](docs/requisitos.md)
- Backlog: [docs/backlog.md](docs/backlog.md)
- Decisiones: [docs/decisiones.md](docs/decisiones.md)
- Configurar Google Cloud: [docs/guia-google-cloud.md](docs/guia-google-cloud.md)

## Comandos

| Comando                           | Qué hace                                                |
| --------------------------------- | ------------------------------------------------------- |
| `npm run dev`                     | Servidor de desarrollo en http://localhost:5173         |
| `npm run build`                   | Compila a `dist/` (ruta base `/calendario-isw/`)        |
| `npm run preview`                 | Sirve el build en http://localhost:4173/calendario-isw/ |
| `npm run lint`                    | oxlint                                                  |
| `npm run format` / `format:check` | Prettier                                                |
| `npm test`                        | Tests unitarios (Vitest)                                |
| `npm run test:e2e`                | Tests E2E en escritorio y móvil (Playwright)            |
| `npm run icons`                   | Regenera los iconos PWA desde `public/icon.svg`         |
