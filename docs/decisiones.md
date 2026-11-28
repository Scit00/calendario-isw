# Registro de decisiones (ADR resumido)

Formato: fecha · decisión · motivo · alternativa descartada

- **2026-11-28 · Sin cuentas propias en la app.** Uso privado de 1 usuario. Solo login con Google una vez por dispositivo, necesario para sincronizar. Descartado: registro/login propio.
- **2026-11-28 · Google Calendar como única fuente de datos.** Da sync entre 2 PCs + móvil, recordatorios nativos y edición desde Claude sin desarrollo extra; coste 0 y sin backend. Descartado: Supabase + servidor MCP propio (sobreingeniería para 1 usuario).
- **2026-11-28 · Cuenta Google personal, no la de la uni.** La de la uni se pierde al terminar el grado, el admin puede bloquear integraciones y tiene acceso a los datos. Descartado: cuenta de la uni.
- **2026-11-28 · Correo de la uni reenviado al Gmail personal.** La uni usa Gmail y permite reenvío. Se reenvía todo (no por remitente) con copia en origen; en el personal, filtro `deliveredto:<correo-uni>` → etiqueta "Uni".
- **2026-11-28 · Claude nunca modifica eventos a partir de correos sin confirmación.** Los correos pueden ser ambiguos, de otro grupo o maliciosos.
- **2026-11-28 · Permiso OAuth `calendar.app.created`.** Mínimo privilegio: la app solo ve los calendarios `ISW · …`. Consecuencia: eventos creados en otros calendarios no aparecen en la app.
- **2026-11-28 · App OAuth publicada "En producción" sin verificar.** Evita que el refresh token caduque cada 7 días (modo prueba). Se acepta el aviso de "app no verificada".
- **2026-11-28 · PWA (React + TS + Vite) en GitHub Pages.** Al sincronizar vía Google ya no hace falta app nativa (Capacitor/Tauri) para notificaciones.
- **2026-11-28 · Cuatrimestres C1/C2 sin asignaturas anuales.** Confirmado por el usuario. Cada cuatrimestre: Docencia, Ordinaria, Extraordinaria.
- **2026-11-28 · Conflictos de sync: gana la última edición.** Suficiente para 1 usuario.
- **2026-11-28 · Metadatos solo en la descripción (línea `isw:`).** SPK-01: el conector de Google Calendar de Claude no admite `extendedProperties`; usar una sola fuente evita que app y Claude diverjan. Descartado: `extendedProperties` + descripción a la vez.
- **2026-11-28 · La app crea los calendarios `ISW · …`.** SPK-01: el conector de Claude no puede crear calendarios, solo eventos. El conector está vinculado al Gmail personal (zona Europe/Madrid).
- **2026-11-28 · oxlint en vez de ESLint.** Es el linter que trae la plantilla actual de Vite; más rápido y sin configuración extra. Descartado: ESLint.
- **2026-11-28 · Repo GitHub `calendario-isw`, app en `/calendario-isw/`.** GitHub Pages gratis exige repo público; no hay secretos en el código (el Client ID de OAuth es público por diseño).
- **2026-11-28 · Identidad anónima en Git.** Repo público: commits como `Scit00 <87876580+Scit00@users.noreply.github.com>` (config local del repo). Historial reescrito para quitar nombre y email personales. No poner datos personales en código, docs ni commits.
- **2026-11-28 · Permiso extra `calendar.calendarlist.readonly`.** Probado con la cuenta real: `calendar.app.created` no permite listar calendarios (`calendarList.list` → 403 "insufficient authentication scopes"), y sin lista otro dispositivo no encuentra los calendarios `ISW · …`. Este permiso solo da nombre y color de los calendarios, no eventos. Descartado: guardar los IDs en Google Drive (más permisos y complejidad).
- **2026-11-28 · App OAuth en modo "Prueba" con el usuario como tester (provisional).** Publicar en producción pide página de inicio y política de privacidad. Consecuencia: Google puede volver a pedir el permiso cada ~7 días. Pendiente: crear esa página y publicar.
- **2026-11-28 · Periodos por curso académico.** Título `[FASE CX] 2026-27`: el nombre es el curso (de septiembre a agosto), así los periodos de cursos distintos conviven en `ISW · Periodos`. Eventos de día completo y "transparentes" (no marcan ocupado), sin recordatorios. Fases solapadas: aviso, no error.
- **2026-11-28 · CAMBIO DE RUMBO: app de escritorio con archivo local.** El cliente quiere una app solo para su portátil y sin Google Calendar: los datos en un archivo `calendario.json` guardado donde él elija (portátil, OneDrive o Google Drive para escritorio). Sustituye a: Google Calendar como fuente de datos, PWA en GitHub Pages, permisos OAuth y conector de Calendar. Aceptado: sin avisos en el móvil; Claude edita el archivo desde Claude Code en el portátil. Se construye como proyecto nuevo desde cero en otra carpeta (repo privado); encargo autocontenido en `docs/prompt-app-escritorio.md`.
