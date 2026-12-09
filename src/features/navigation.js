import { writeSessionFlag, state, escapeHtmlAttr } from "./common.js";
import { renderCatalog } from "./catalog.js";
import { renderAdminProductsTable } from "./inventory.js";
import { renderSalesTable } from "./sales.js";
import { config } from '../config';

export function setSyncStatus(type, text) {
  const dot = document.getElementById('sync-dot');
  const label = document.getElementById('sync-text');
  label.textContent = text;
  dot.className = 'w-2 h-2 rounded-full shrink-0 ' + (
    type === 'connected' ? 'bg-emerald-400' :
    type === 'loading' ? 'bg-sky-400 animate-ping' :
    type === 'error' ? 'bg-rose-500' : 'bg-amber-400'
  );
}

export function toggleAdminMode() {
  if (state.isAdmin) {
    state.isAdmin = false;
    state.pdvExpanded = false;
    writeSessionFlag('catalogo3d_admin', false);
    switchTab('catalogo');
    updateAdminUI();
  } else {
    if (config.source === 'csv') return alert('O CSV permite apenas consulta. Configure o Apps Script ou a API para administrar.');
    const pin = prompt('Digite o PIN');
    if (pin === config.adminPin) {
      state.isAdmin = true;
      state.pdvExpanded = false;
      writeSessionFlag('catalogo3d_admin', true);
      updateAdminUI();
      renderAdminProductsTable();
      renderSalesTable();
    } else if (pin !== null) {
      alert('PIN incorreto.');
    }
  }
}

export function expandFloatingPDV() {
  if (!state.isAdmin) return;
  state.pdvExpanded = true;
  updateFloatingPDVVisibility();
}

export function minimizeFloatingPDV() {
  state.pdvExpanded = false;
  updateFloatingPDVVisibility();
}

export function updateFloatingPDVVisibility() {
  const btn = document.getElementById('floating-cart-btn');
  const panel = document.getElementById('pdv-floating-panel');

  if (!state.isAdmin) {
    btn.classList.add('hidden');
    panel.classList.add('hidden');
    return;
  }

  if (state.pdvExpanded) {
    panel.classList.remove('hidden');
    btn.classList.add('hidden');
  } else {
    panel.classList.add('hidden');
    btn.classList.remove('hidden');
  }
}

export function updateAdminUI() {
  const adminEls = document.querySelectorAll('.admin-only:not(#floating-cart-btn):not(#pdv-floating-panel)');
  adminEls.forEach(el => el.classList.toggle('hidden', !state.isAdmin));

  const icon = document.getElementById('admin-lock-icon');
  const text = document.getElementById('admin-btn-text');
  const btn = document.getElementById('btn-toggle-admin');

  if (state.isAdmin) {
    icon.className = 'fa-solid fa-lock-open text-emerald-600';
    text.textContent = 'Sair do Modo Feira';
    btn.classList.add('border-emerald-300', 'bg-emerald-50', 'text-emerald-800');
  } else {
    icon.className = 'fa-solid fa-lock text-slate-500';
    text.textContent = 'Modo Feira (PDV)';
    btn.classList.remove('border-emerald-300', 'bg-emerald-50', 'text-emerald-800');
  }

  updateFloatingPDVVisibility();
  renderCatalog();
}

export function switchTab(tabName) {
  ['catalogo', 'vendas', 'estoque'].forEach(t => {
    document.getElementById(`view-${escapeHtmlAttr(t)}`).classList.add('hidden');
    const btn = document.getElementById(`tab-btn-${escapeHtmlAttr(t)}`);
    if (btn) {
      btn.classList.remove('bg-white', 'text-indigo-600', 'shadow-sm');
      btn.classList.add('text-slate-600');
    }
  });
  document.getElementById(`view-${tabName}`).classList.remove('hidden');
  const activeBtn = document.getElementById(`tab-btn-${tabName}`);
  if (activeBtn) {
    activeBtn.classList.add('bg-white', 'text-indigo-600', 'shadow-sm');
    activeBtn.classList.remove('text-slate-600');
  }
  if (tabName === 'vendas') renderSalesTable();
  else if (tabName === 'estoque') renderAdminProductsTable();
}
