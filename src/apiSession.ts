import { config } from './config'

// A sessão fica em memória até sair, recarregar a página ou expirar.
let token = ''
export function hasSession() { return Boolean(token) }
export async function apiRequest(path: string, payload?: unknown) {
  const headers = new Headers()
  if (token) headers.set('Authorization', 'Bearer ' + token)
  if (payload !== undefined) headers.set('Content-Type', 'application/json')
  const response = await fetch(path, {
    method: payload === undefined ? 'GET' : 'POST',
    cache: 'no-store', headers,
    body: payload === undefined ? undefined : JSON.stringify(payload),
  })
  if (!response.ok) {
    if (response.status === 401 && token) {
      token = ''
      window.dispatchEvent(new Event('catalogo-session-ended'))
    }
    const data = await response.json().catch(() => ({}))
    throw new Error(data?.message || 'HTTP ' + response.status)
  }
  return response.json()
}

function authUrl(action: string) {
  return new URL(action, new URL(config.apiUrl, location.href)).href
}

export async function login(username: string, password: string) {
  const data = await apiRequest(authUrl('login'), { username, password })
  if (typeof data?.token !== 'string' || !data.token) throw new Error('Resposta de login inválida.')
  token = data.token
}
export async function logout() {
  try {
    await apiRequest(authUrl('logout'), {})
  } finally {
    token = ''
    window.dispatchEvent(new Event('catalogo-session-ended'))
  }
}
