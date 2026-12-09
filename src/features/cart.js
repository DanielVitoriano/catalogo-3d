import { parseNumberBR, formatBRL, state, escapeHtmlAttr } from "./common.js";
import { minimizeFloatingPDV } from "./navigation.js";
import { getProductTitle } from "./catalog.js";
import { syncFromGoogleSheet, postToSheet } from "./sync.js";

let pendingSale;

export function addToCart(id) {
  const prod = state.produtos.find(p => String(p.id) === String(id));
  if (!prod) return;
  const tituloCard = getProductTitle(prod);
  const precoNum = parseNumberBR(prod.preco);
  const existing = state.cart.find(c => String(c.id) === String(id));
  if (existing) {
    existing.qtd += 1;
  } else {
    state.cart.push({ id: prod.id, nome: prod.nome || prod.id, descricao: tituloCard, preco: precoNum, qtd: 1 });
  }
  renderCart();
}

export function updateCartQty(id, delta) {
  const idx = state.cart.findIndex(c => String(c.id) === String(id));
  if (idx === -1) return;
  state.cart[idx].qtd += delta;
  if (state.cart[idx].qtd <= 0) state.cart.splice(idx, 1);
  renderCart();
}

export function clearCart() {
  pendingSale = undefined;
  state.cart = [];
  document.getElementById('cart-discount').value = 0;
  document.getElementById('cart-obs').value = '';
  renderCart();
}

export function renderCart() {
  const totalQtd = state.cart.reduce((sum, item) => sum + (parseInt(item.qtd, 10) || 0), 0);
  document.getElementById('floating-cart-badge').textContent = totalQtd;
  document.getElementById('panel-cart-badge').textContent = `${totalQtd} ${totalQtd === 1 ? 'item' : 'itens'}`;

  const container = document.getElementById('cart-items-container');
  if (state.cart.length === 0) {
    container.innerHTML = `<p class="text-center text-xs text-slate-400 py-6">Clique em "+ Vender" nos produtos para montar o pedido.</p>`;
    updateCartTotals();
    return;
  }

  container.innerHTML = state.cart.map(item => `
    <div class="py-2.5 flex items-center justify-between gap-2">
      <div class="flex-1 min-w-0">
        <p class="text-xs font-bold text-slate-800 truncate">${escapeHtmlAttr(item.descricao || item.nome)}</p>
        <p class="text-[11px] text-slate-500">${formatBRL(item.preco)} un.</p>
      </div>
      <div class="flex items-center gap-1.5">
        <button data-action="updateCartQty" data-arg0="${escapeHtmlAttr(item.id)}" data-arg1="-1" class="w-6 h-6 rounded-md bg-slate-100 hover:bg-slate-200 text-xs font-bold">-</button>
        <span class="w-5 text-center text-xs font-bold">${item.qtd}</span>
        <button data-action="updateCartQty" data-arg0="${escapeHtmlAttr(item.id)}" data-arg1="1" class="w-6 h-6 rounded-md bg-slate-100 hover:bg-slate-200 text-xs font-bold">+</button>
      </div>
      <span class="text-xs font-extrabold text-slate-900 w-16 text-right">${formatBRL(item.preco * item.qtd)}</span>
    </div>
  `).join('');

  updateCartTotals();
}

export function getDiscountCalculation(subtotal) {
  let rawPercent = parseNumberBR(document.getElementById('cart-discount')?.value || 0);
  rawPercent = Math.min(100, Math.max(0, rawPercent));
  const discountAmount = Math.round(Math.round(subtotal * 100) * rawPercent / 100) / 100;
  const total = Math.max(0, subtotal - discountAmount);
  return { discountAmount, total };
}

export function updateCartTotals() {
  const subtotal = state.cart.reduce((sum, i) => sum + (i.preco * i.qtd), 0);
  const { discountAmount, total } = getDiscountCalculation(subtotal);

  document.getElementById('cart-subtotal').textContent = formatBRL(subtotal);
  document.getElementById('cart-discount-value').textContent = `- ${formatBRL(discountAmount)}`;
  document.getElementById('cart-total').textContent = formatBRL(total);
}

export async function finalizeSale() {
  if (state.cart.length === 0) {
    alert('Adicione pelo menos um produto ao carrinho.');
    return;
  }

  const subtotal = state.cart.reduce((sum, i) => sum + (i.preco * i.qtd), 0);
  const { discountAmount, total } = getDiscountCalculation(subtotal);
  const pagamento = document.getElementById('cart-payment').value;
  const observacoes = document.getElementById('cart-obs').value.trim();

  const btn = document.getElementById('btn-finish-sale');
  btn.disabled = true;
  btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Registrando...`;

  const payload = {
    action: 'register_sale',
    sale: {
      itens: state.cart,
      subtotal,
      desconto: discountAmount,
      total,
      pagamento,
      observacoes
    }
  };
  {
    const signature = JSON.stringify(payload);
    if (pendingSale?.signature !== signature) {
      pendingSale = { signature, id: crypto.randomUUID() };
    }
    payload.request_id = pendingSale.id;
  }
  const res = await postToSheet(payload);

  btn.disabled = false;
  btn.innerHTML = `<i class="fa-solid fa-check-circle"></i> Registrar venda`;

  if (res) {
    alert(`Venda ${res.id_venda} registrada com sucesso!`);
    clearCart();
    minimizeFloatingPDV();
    syncFromGoogleSheet();
  }
}
