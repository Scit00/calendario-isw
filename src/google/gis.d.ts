// Tipos mínimos de Google Identity Services (token model) que usa la app.
// https://developers.google.com/identity/oauth2/web/reference/js-reference

declare namespace google.accounts.oauth2 {
  interface TokenResponse {
    access_token?: string
    expires_in?: string | number
    scope?: string
    error?: string
    error_description?: string
  }

  interface ClientConfigError {
    type: 'popup_failed_to_open' | 'popup_closed' | 'unknown'
    message?: string
  }

  interface TokenClientConfig {
    client_id: string
    scope: string
    callback: (respuesta: TokenResponse) => void
    error_callback?: (error: ClientConfigError) => void
    prompt?: '' | 'none' | 'consent' | 'select_account'
  }

  interface TokenClient {
    requestAccessToken(opciones?: { prompt?: TokenClientConfig['prompt'] }): void
  }

  function initTokenClient(config: TokenClientConfig): TokenClient
  function hasGrantedAllScopes(respuesta: TokenResponse, ...scopes: string[]): boolean
  function revoke(token: string, hecho?: () => void): void
}

interface Window {
  google?: { accounts?: { oauth2?: typeof google.accounts.oauth2 } }
}
