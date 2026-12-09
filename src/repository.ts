import { config } from './config'
import { parseCSV } from './utils/csvParser'
import { resolveImageUrl } from './utils/imageUtils'

async function request(payload?: unknown) {
  const api = config.source === 'api'
  const endpoint = api ? config.apiUrl : config.scriptUrl
  if (!endpoint) throw new Error('Configure o endereço da fonte em src/config.ts.')
  const response = await fetch(endpoint, payload === undefined ? { cache: 'no-store' } : {
    method: 'POST',
    headers: { 'Content-Type': api ? 'application/json' : 'text/plain;charset=utf-8' },
    body: JSON.stringify(payload),
  })
  if (!response.ok) throw new Error('HTTP ' + response.status)
  return response.json()
}

export async function loadCatalog() {
  if (config.source !== 'csv') return request()
  const response = await fetch(config.sheetsUrl, { cache: 'no-store' })
  if (!response.ok) throw new Error('HTTP ' + response.status)
  const produtos = parseCSV(await response.text()).map(p => ({
    ...p, descricao: p.nome, tipo: p.categoria, tema: '',
    imagem_url: resolveImageUrl(p.imagemUrl), link_modelo: p.linkModelo,
  }))
  return { status: 'success', produtos, tipos: [...new Set(produtos.map(p => p.tipo))], temas: [], vendas: [] }
}

export function saveChange(payload: unknown) {
  if (config.source === 'csv') throw new Error('O CSV é somente leitura.')
  return request(payload)
}
