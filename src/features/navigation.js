import { state, escapeHtmlAttr } from "./common.js";
import { renderCatalog } from "./catalog.js";
import { renderAdminProductsTable } from "./inventory.js";
import { renderSalesTable } from "./sales.js";
import { logout } from '../apiSession';
import { syncFromGoogleSheet } from './sync';
import { clearCart } from './cart';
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

export function enterApiMode() {
  state.isAdmin = true;
  updateAdminUI();
  syncFromGoogleSheet();
}

export function leaveApiMode() {
  state.isAdmin = false;
  state.ready = state.consign = false;
  state.dealer = null;
  state.partner = false;
  state.ledger = null;
  state.expenses = null;
  state.points = [];
  state.produtos = [];
  window.dispatchEvent(new Event('points'));
  document.getElementById('product-form').reset();
  document.getElementById('admin-products-table').replaceChildren();
  document.getElementById('sales-from').value = '';
  document.getElementById('sales-to').value = '';
  document.getElementById('pix-code').value = '';
  document.getElementById('pix-image').removeAttribute('src');
  document.getElementById('pix-recipient').textContent = '';
  state.pdvExpanded = false;
  state.vendas = [];
  clearCart();
  renderSalesTable();
  switchTab('catalogo');
  updateAdminUI();
  for (const id of ['modal-product-form', 'modal-categories', 'modal-details']) {
    document.getElementById(id).classList.add('hidden');
  }
  syncFromGoogleSheet();
}

export async function toggleAdminMode() {
  if (!config.apiUrl) return;
  if (!state.isAdmin) return document.getElementById('api-login').showModal();
  try { await logout(); } catch (err) { alert(err.message); }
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

export function updateAdminUI(refresh = true) {
  const adminEls = document.querySelectorAll('.admin-only:not(#floating-cart-btn):not(#pdv-floating-panel)');
  adminEls.forEach(el => el.classList.toggle('hidden', !state.isAdmin));

  document.querySelectorAll('.finance-tab').forEach(el => el.hidden = !state.ledger);
  document.querySelectorAll('[data-management]').forEach(el => el.hidden = !state.ready || !!state.dealer || state.partner);
  document.querySelectorAll('.dealer-tab').forEach(el => {
    el.hidden = !state.consign;
    el.textContent = state.dealer ? 'Meu ponto' : 'Revendedores';
  });
  for (const id of ['prod-cost','custom-cost']) document.getElementById(id).closest('label').hidden = !state.expenses;
  document.getElementById('prod-revenda').closest('label').hidden = !state.consign;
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
  if (refresh) renderCatalog();
}

export function switchTab(tabName) {
  if (tabName !== 'catalogo' && (!state.ready || (state.dealer && tabName === 'estoque'))) return;
  if (state.partner && ['estoque','revendas'].includes(tabName)) return;
  if (tabName === 'financeiro' && !state.ledger) return;
  ['catalogo', 'vendas', 'estoque', 'revendas','financeiro'].forEach(t => {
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
