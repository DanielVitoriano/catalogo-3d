import { config } from './config'

const sessionKey = 'catalogo3d:session:' + config.apiUrl
let token = ''
try {
  token = localStorage.getItem(sessionKey) || ''
} catch {
  // Navegadores com armazenamento bloqueado ainda podem usar a sessão em memória.
}

function saveToken(value: string) {
  token = value
  try {
    if (value) localStorage.setItem(sessionKey, value)
    else localStorage.removeItem(sessionKey)
  } catch {
    // A sessão em memória continua disponível.
  }
}

function endSession(requestToken: string) {
  if (!requestToken || requestToken !== token) return
  saveToken('')
  window.dispatchEvent(new Event('catalogo-session-ended'))
}

export function hasSession() { return Boolean(token) }
export async function apiRequest(path: string, payload?: unknown, signal?: AbortSignal) {
  const headers = new Headers()
  const requestToken = token
  if (requestToken) headers.set('Authorization', 'Bearer ' + requestToken)
  if (payload !== undefined) headers.set('Content-Type', 'application/json')
  const response = await fetch(path, {
    method: payload === undefined ? 'GET' : 'POST',
    cache: 'no-store', headers, signal,
    body: payload === undefined ? undefined : JSON.stringify(payload),
  })
  if (!response.ok) {
    if (response.status === 401) endSession(requestToken)
    const data = await response.json().catch(() => ({}))
    throw new Error(data?.message || 'HTTP ' + response.status)
  }
  return response.json()
}

function authUrl(action: string) {
  return new URL(action, new URL(config.apiUrl, location.href)).href
}

export async function login(username: string, password: string, signal?: AbortSignal) {
  const data = await apiRequest(authUrl('login'), { username, password, consignacao: true }, signal)
  if (signal?.aborted) return
  if (typeof data?.token !== 'string' || !data.token) throw new Error('Resposta de login inválida.')
  saveToken(data.token)
}
export async function logout() {
  const requestToken = token
  try {
    await apiRequest(authUrl('logout'), {})
  } finally {
    endSession(requestToken)
  }
}
