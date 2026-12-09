import { apiRequest, hasSession } from './apiSession'
import { config } from './config'

export async function loadCatalog() {
  if (!config.apiUrl) throw new Error('Configure VITE_PDV_API_URL com o endpoint /api/catalogo.')
  return apiRequest(config.apiUrl)
}

export function saveChange(payload: unknown) {
  if (!hasSession()) throw new Error('Entre no Modo Feira para gravar.')
  return apiRequest(config.apiUrl, payload)
}
