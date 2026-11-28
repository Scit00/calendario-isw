# Guía T-04: configurar Google Cloud

Lo hace el usuario (unos 20 min). Al final solo hace falta copiar el **Client ID** a `.env.local`.
No crees ni compartas un _client secret_: la app es estática y no lo usa.

## 1. Proyecto

- Entra en https://console.cloud.google.com con tu **cuenta personal**.
- Selector de proyectos → **Nuevo proyecto** → nombre `calendario-isw` → Crear.

## 2. Activar la API

- **APIs y servicios → Biblioteca** → busca **Google Calendar API** → **Habilitar**.

## 3. Pantalla de consentimiento (Google Auth Platform)

- **Google Auth Platform → Branding** (o "Pantalla de consentimiento de OAuth"):
  - Nombre de la app: `Calendario ISW`
  - Correo de asistencia y de contacto del desarrollador: tu Gmail personal
- **Público (Audience)**: tipo **Externo**.
- **Acceso a datos (Data access) → Añadir o quitar permisos**: añade a mano
  `https://www.googleapis.com/auth/calendar.app.created` y `https://www.googleapis.com/auth/calendar.calendarlist.readonly`
- **Público → Publicar aplicación** → estado **En producción**.
  - No pidas la verificación. Al iniciar sesión verás "Google no ha verificado esta app": pulsa _Configuración avanzada → Ir a Calendario ISW_. Es normal porque solo la usas tú.

## 4. Cliente OAuth

- **Google Auth Platform → Clientes → Crear cliente**
  - Tipo: **Aplicación web**, nombre `calendario-isw-web`
  - **Orígenes de JavaScript autorizados**:
    - `http://localhost:5173` (desarrollo)
    - `http://localhost:4173` (preview y tests)
    - `https://<tu-usuario-github>.github.io` (producción)
  - **URIs de redirección**: déjalo vacío (la app usa el flujo de token de Google Identity Services).
- Copia el **ID de cliente** (`xxxx.apps.googleusercontent.com`).

## 5. En el proyecto

- Copia `.env.example` a `.env.local` y pega el ID en `VITE_GOOGLE_CLIENT_ID`.
- Para GitHub Pages: el ID está en la variable `VITE_GOOGLE_CLIENT_ID` del repositorio (ya configurada) y el CI la usa al compilar.

## Problemas típicos

- `redirect_uri_mismatch` / `origin_mismatch`: el origen no coincide exactamente (http vs https, puerto, barra final).
- `access_denied`: la app sigue en modo "Prueba" y tu cuenta no está como usuario de prueba → publícala en producción.
