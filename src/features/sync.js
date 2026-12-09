import { state } from "./common.js";
import { setSyncStatus } from "./navigation.js";
import { renderFilters, renderCatalog } from "./catalog.js";
import { renderAdminProductsTable } from "./inventory.js";
import { renderSalesTable } from "./sales.js";
import { loadCatalog, saveChange } from '../repository';

export async function syncFromGoogleSheet() {
  setSyncStatus('loading', 'Sincronizando os dados...');
  try {
    const data = await loadCatalog();
    if (data.status === 'success') {
      state.produtos = data.produtos || [];
      if (Array.isArray(data.tipos)) state.tipos = data.tipos;
      if (Array.isArray(data.temas)) state.temas = data.temas;
      state.vendas = Array.isArray(data.vendas) ? data.vendas : [];

      renderFilters();
      renderCatalog();
      renderAdminProductsTable();
      renderSalesTable();
      setSyncStatus('connected', `Conectado à fonte de dados (${state.produtos.length} produtos | ${state.vendas.length} vendas)`);
    } else {
      throw new Error(data.message || 'Erro retornado pelo Apps Script');
    }
  } catch (err) {
    console.error(err);
    setSyncStatus('error', `Erro: ${err.message}`);
  }
}

export async function postToSheet(payload) {
  setSyncStatus('loading', 'Salvando na planilha do Google Drive...');
  try {
    const res = await saveChange(payload);
    if (res.status === 'success') {
      setSyncStatus('connected', 'Dados salvos na planilha com sucesso!');
      return res;
    }
    throw new Error(res.message || 'Falha ao salvar');
  } catch (err) {
    setSyncStatus('error', `Erro ao gravar: ${err.message}`);
    alert('Erro ao comunicar com a planilha: ' + err.message);
    return null;
  }
}
