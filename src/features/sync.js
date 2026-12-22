import { updateCartTotals } from './cart.js';
import { state } from "./common.js";
import { setSyncStatus, updateAdminUI } from "./navigation.js";
import { renderFilters, renderCatalog } from "./catalog.js";
import { renderAdminProductsTable } from "./inventory.js";
import { renderSalesTable } from "./sales.js";
import { loadCatalog, saveChange } from '../repository';

let revision = 0;
export async function syncFromGoogleSheet() {
  const current = ++revision;
  if (state.catalogStatus === 'error') {
    state.catalogStatus = 'loading';
    renderCatalog();
  }
  setSyncStatus('loading', 'Sincronizando os dados...');
  try {
    const data = await loadCatalog();
    if (current !== revision) return;
    if (data.status === 'success') {
      state.ready = state.isAdmin;
      state.consign = state.ready && ['admin','revendedor'].includes(data.perfil);
      state.partner = data.perfil === 'socio';
      state.ledger = data.financeiro ?? null;
      state.expenses = (state.partner || data.perfil === 'admin') && Array.isArray(data.despesas) ? data.despesas : null;
      state.points = data.revendedores || [];
      state.dealer = data.perfil === 'revendedor' ? state.points[0] : null;
      if (data.perfil === 'revendedor' && !state.dealer?.chave) throw new Error('Conta de revenda incompleta.');
      state.catalogStatus = 'ready';
      document.getElementById('add-custom').hidden = !data.aceita_avulsos;
      state.produtos = data.produtos || [];
      if (Array.isArray(data.tipos)) state.tipos = data.tipos;
      if (Array.isArray(data.temas)) state.temas = data.temas;
      state.vendas = Array.isArray(data.vendas) ? data.vendas : [];

      window.dispatchEvent(new Event('points'));
      updateAdminUI(false);
      updateCartTotals();
      renderFilters();
      renderCatalog(true);
      if (!document.getElementById('view-estoque').classList.contains('hidden')) renderAdminProductsTable();
      renderSalesTable();
      setSyncStatus('connected', `Conectado à fonte de dados (${state.produtos.length} produtos | ${state.vendas.length} vendas)`);
    } else {
      throw new Error(data.message || 'Falha ao carregar o catálogo');
    }
  } catch (err) {
    if (current !== revision) return;
    if (state.catalogStatus !== 'ready') {
      state.catalogStatus = 'error';
      renderCatalog();
    }
    console.error(err);
    setSyncStatus('error', `Erro: ${err.message}`);
  }
}

export async function postToSheet(payload) {
  setSyncStatus('loading', 'Salvando os dados...');
  try {
    const res = await saveChange(payload);
    if (res.status === 'success') {
      setSyncStatus('connected', 'Dados salvos com sucesso!');
      return res;
    }
    throw new Error(res.message || 'Falha ao salvar');
  } catch (err) {
    setSyncStatus('error', `Erro ao gravar: ${err.message}`);
    alert('Erro ao comunicar com a fonte de dados: ' + err.message);
    return null;
  }
}
