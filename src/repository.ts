import { apiRequest, hasSession } from './apiSession'
import { config } from './config'

export async function loadCatalog() {
  if (hasSession()) return apiRequest(config.apiUrl)
  if (!config.dataApi) throw new Error('Configure VITE_NEON_DATA_API_URL para consultar o catálogo.')
  const res = await fetch(config.dataApi + '/catalogo_publico?select=produtos,tipos,temas', {
    cache: 'no-store', credentials: 'omit',
  })
  if (!res.ok) throw new Error('Consulta ao catálogo público falhou (HTTP ' + res.status + ').')
  const rows = await res.json()
  const catalog = Array.isArray(rows) && rows.length === 1 ? rows[0] : null
  if (!Array.isArray(catalog?.produtos) || !Array.isArray(catalog.tipos) || !Array.isArray(catalog.temas)) throw new Error('Resposta inválida da consulta ao catálogo.')
  return { ...catalog, vendas: [], status: 'success' }
}

export function saveChange(payload: unknown) {
  if (!hasSession()) throw new Error('Entre no Modo Feira para gravar.')
  return apiRequest(config.apiUrl, payload)
}
