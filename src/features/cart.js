import { displayMoney, moneyValue } from "./money.js";
import { showPix } from './pix.js';
import { parseNumberBR, formatBRL, state, escapeHtmlAttr } from "./common.js";
import { minimizeFloatingPDV } from "./navigation.js";
import { getProductTitle } from "./catalog.js";
import { syncFromGoogleSheet, postToSheet } from "./sync.js";

let pendingSale;
let saving = false;

export function previewCustomItem() {
  const descricao = document.getElementById('custom-description').value.trim();
  const qtd = document.getElementById('custom-qty').valueAsNumber;
  const cents = readAmount('custom-price');
  const valid = Number.isInteger(qtd) && qtd >= 1 && qtd <= 10000 &&
    Number.isSafeInteger(cents) && cents > 0 && cents * qtd <= 1e14;
  document.getElementById('custom-total').textContent = valid ? formatBRL(cents * qtd / 100) : '—';
  document.getElementById('custom-submit').disabled = !descricao || !valid;
  const custo = moneyValue(document.getElementById('custom-cost').value);
  return valid && descricao ? { ...(state.expenses && custo ? {custo} : {}), descricao, qtd, preco: cents / 100, origem: 'avulso' } : null;
}

export function openCustomItem() {
  const dialog = document.getElementById('custom-dialog');
  dialog.querySelector('form').reset();
  previewCustomItem();
  dialog.showModal();
}

export function submitCustomItem(event) {
  event.preventDefault();
  const item = previewCustomItem();
  if (!item || saving || !state.isAdmin) return;
  state.cart.push({ ...item, id: 'avulso:' + crypto.randomUUID() });
  document.getElementById('custom-dialog').close();
  renderCart();
}

export function addToCart(id) {
  const prod = state.produtos.find(p => String(p.id) === String(id));
  if (!prod || !state.ready || saving) return;
  const tituloCard = getProductTitle(prod);
  const precoNum = parseNumberBR(prod.preco);
  const existing = state.cart.find(c => String(c.id) === String(id));
  if (existing) {
    return updateCartQty(id, 1);
  } else {
    state.cart.push({ ...(state.dealer ? {revenda:prod.revenda} : {}), id: prod.id, nome: prod.nome || prod.id, descricao: tituloCard, preco: precoNum, qtd: 1 });
  }
  renderCart();
}

export function updateCartQty(id, delta) {
  const idx = state.cart.findIndex(c => String(c.id) === String(id));
  if (idx === -1 || saving) return;
  if (state.dealer && delta > 0 && state.cart[idx].qtd + delta > (state.produtos.find(p=>p.id===id)?.estoque || 0))
    return alert('Quantidade acima do estoque disponível.');
  if (state.cart[idx].qtd + delta > 10000) return;
  state.cart[idx].qtd += delta;
  if (state.cart[idx].qtd <= 0) state.cart.splice(idx, 1);
  renderCart();
}

export function changePrice(id) {
  const item = state.cart.find(i=>i.id===id);
  if (!state.dealer || !item || saving) return;
  const dialog=document.getElementById('price-dialog');
  dialog.querySelector('form').reset();
  dialog.dataset.id=id;
  document.getElementById('cart-price').value=displayMoney(item.preco);
  dialog.showModal();
}

export function saveCartPrice(event) {
  event.preventDefault();
  const dialog=event.currentTarget.closest('dialog');
  const item=state.cart.find(i=>String(i.id)===dialog.dataset.id);
  if (!state.dealer || !item || saving) return;
  item.preco=Number(moneyValue(document.getElementById('cart-price').value));
  dialog.close();
  renderCart();
}

export function clearCart() {
  document.getElementById('price-dialog').close();
  document.getElementById('custom-dialog').close();
  pendingSale = undefined;
  state.cart = [];
  document.getElementById('cart-discount').value = '';
  document.getElementById('cash-received').value = '';
  document.getElementById('cart-obs').value = '';
  renderCart();
}

export function renderCart() {
  const totalQtd = state.cart.reduce((sum, item) => sum + (parseInt(item.qtd, 10) || 0), 0);
  document.getElementById('floating-cart-badge').textContent = totalQtd;
  document.getElementById('panel-cart-badge').textContent = `${totalQtd} ${totalQtd === 1 ? 'item' : 'itens'}`;

  const container = document.getElementById('cart-items-container');
  if (state.cart.length === 0) {
    container.innerHTML = `<p class="text-center text-xs text-slate-400 py-6">Adicione itens ao pedido.</p>`;
    updateCartTotals();
    return;
  }

  container.innerHTML = state.cart.map(item => `
    <div class="py-2.5 flex items-center justify-between gap-2">
      <div class="flex-1 min-w-0">
        <p class="text-xs font-bold text-slate-800 truncate">${escapeHtmlAttr(item.descricao || item.nome)}</p>
        ${state.dealer ? '<button class="text-indigo-700 text-xs underline" data-action="changePrice" data-arg0="'+escapeHtmlAttr(item.id)+'">Alterar preço</button>' : ''}
        <p class="text-[11px] text-slate-500">${item.origem === 'avulso' ? 'Avulso · ' : ''}${formatBRL(item.preco)} un.</p>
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

function readAmount(id) {
  const el=document.getElementById(id);
  if (!el.validity.valid && el.value) return NaN;
  const raw=el.value.trim();
  const value=id==='cart-discount' && document.getElementById('discount-unit').value==='percent' ? raw : moneyValue(raw);
  if (!value) return 0;
  if (!/^\d+([.,]\d{0,2})?$/.test(value)) return NaN;
  return Math.round(parseNumberBR(value) * 100);
}

export function updateCartTotals() {
  const cents = state.cart.reduce((sum, item) => sum + Math.round(item.preco * 100) * item.qtd, 0);
  const subtotal = cents / 100;
  const discount = readAmount('cart-discount');
  const percent = document.getElementById('discount-unit').value === 'percent';
  const cash = document.getElementById('cart-payment').value === 'Dinheiro';
  let error = '';
  if (!Number.isSafeInteger(discount)) error = 'Informe um desconto válido com até duas casas decimais.';
  else if (percent && discount > 10000) error = 'O desconto máximo é 100%.';
  else if (!percent && discount > cents) error = 'O desconto não pode ultrapassar o subtotal.';

  const deducted = error ? 0 : percent ? Math.round(cents * discount / 10000) : discount;
  const discountAmount = deducted / 100;
  const due = cents - deducted;
  const total = due / 100;
  const summary = document.getElementById('cart-resale');
  summary.hidden = !state.dealer;
  if (state.dealer) {
    const cost = state.cart.reduce((s,i)=>s+Math.round(i.revenda*100)*i.qtd,0);
    summary.textContent = 'Repasse '+formatBRL(cost/100)+' · Margem '+formatBRL((due-cost)/100);
    summary.classList.toggle('text-rose-700', due < cost);
    for (const item of state.cart) {
      const p = state.produtos.find(p=>p.id===item.id);
      if (!p || p.estoque < item.qtd || p.revenda !== item.revenda) error ||= 'Estoque ou repasse alterado. Revise o carrinho.';
    }
  } else summary.textContent = '';
  document.getElementById('cash-fields').hidden = !cash;
  let change = 0;
  if (cash) {
    const received = document.getElementById('cash-received').value.trim() ? readAmount('cash-received') : due;
    const output = document.getElementById('cash-change');
    if (!Number.isSafeInteger(received)) error ||= 'Informe um valor recebido válido.';
    change = (received - due) / 100;
    output.textContent = error ? '' : change < 0 ? 'Faltam ' + formatBRL(-change) : 'Troco ' + formatBRL(change);
    output.classList.toggle('text-rose-700', change < 0);
    if (change < 0) error ||= 'O valor recebido é insuficiente.';
  }
  const message = document.getElementById('cart-error');
  message.textContent = error;
  message.hidden = !error;
  const finish = document.getElementById('btn-finish-sale');
  const pix = document.getElementById('cart-payment').value === 'PIX' && total > 0;
  finish.disabled = Boolean(error) || saving;
  if (!saving) finish.textContent = pix ? 'Gerar QR Code Pix' : 'Registrar venda';
  const dialog = document.getElementById('pix-dialog');
  if (dialog.open && (!pix || error || dialog.dataset.amount !== String(total))) dialog.close();
  document.getElementById('cart-subtotal').textContent = formatBRL(subtotal);
  document.getElementById('cart-discount-value').textContent = `- ${formatBRL(discountAmount)}`;
  document.getElementById('cart-total').textContent = formatBRL(total);
  return { subtotal, discountAmount, total, change, error };
}

export async function finalizeSale(confirmed = false) {
  if (state.cart.length === 0) {
    alert('Adicione pelo menos um produto ao carrinho.');
    return;
  }

  const { subtotal, discountAmount, total, change, error } = updateCartTotals();
  if (error || saving || !state.ready) return;
  const pagamento = document.getElementById('cart-payment').value;
  const dialog = document.getElementById('pix-dialog');
  if (confirmed && !dialog.open) return;
  if (pagamento === 'PIX' && total > 0 && !confirmed) {
    showPix(total);
    return;
  }
  dialog.close();
  saving = true;
  const observacoes = document.getElementById('cart-obs').value.trim();

  const btn = document.getElementById('btn-finish-sale');
  btn.disabled = true;
  btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Registrando...`;

  const payload = {
    action: 'register_sale',
    sale: {
      itens: state.cart.map(item => item.origem === 'avulso' ? { ...item, id: null } : item),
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

  saving = false;
  updateCartTotals();


  if (res) {
    const receipt = pagamento === 'Dinheiro' ? '\nTroco de ' + formatBRL(change) : '';
    alert(`Venda ${res.id_venda} registrada com sucesso!${receipt}`);
    clearCart();
    minimizeFloatingPDV();
    syncFromGoogleSheet();
  }
}
