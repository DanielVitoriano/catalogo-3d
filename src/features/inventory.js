import { displayMoney, moneyValue } from "./money.js";
import { parseNumberBR, formatBRL, state, escapeHtmlAttr, closeModal } from "./common.js";
import { renderFilters, getProductTitle } from "./catalog.js";
import { syncFromGoogleSheet, postToSheet } from "./sync.js";

function categoryFilter(field, label) {
  const select = document.getElementById('inventory-' + field);
  const selected = select.value;
  const values = new Set(state.produtos.map(product => product[field]).filter(Boolean));
  select.replaceChildren(new Option(label, ''), ...Array.from(values).sort((a, b) => a.localeCompare(b, 'pt-BR')).map(value => new Option(value, value)));
  if (values.has(selected)) select.value = selected;
  return select.value;
}

export function renderAdminProductsTable() {
  const tipo = categoryFilter('tipo', 'Todos os tipos');
  const tema = categoryFilter('tema', 'Todos os temas');
  const status = document.getElementById('inventory-status').value;
  const query = document.getElementById('inventory-search').value.trim().toLowerCase();
  const products = state.produtos.filter(p => {
    if (tipo && p.tipo !== tipo) return false;
    if (tema && p.tema !== tema) return false;
    if (status && Boolean(p.disponivel) !== (status === 'yes')) return false;
    return [p.nome, p.id, p.descricao, p.material, p.tipo, p.tema].join(' ').toLowerCase().includes(query);
  });
  const tbody = document.getElementById('admin-products-table');
  tbody.innerHTML = products.map(p => {
    const tituloCard = getProductTitle(p);
    return `
      <tr class="hover:bg-slate-50">
        <td class="py-3 px-4">
          <span class="text-[10px] font-mono text-slate-400 block">${escapeHtmlAttr(p.nome || p.id || '')}</span>
          <span class="font-bold text-slate-900">${escapeHtmlAttr(tituloCard)}</span>
        </td>
        <td class="py-3 px-4">
          <span class="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-semibold">${escapeHtmlAttr(p.tipo)}</span>
          <span class="px-2 py-0.5 rounded bg-violet-50 text-violet-700 font-semibold ml-1">${escapeHtmlAttr(p.tema)}</span>
        </td>
        <td class="py-3 px-4 text-slate-600">${escapeHtmlAttr(p.material || '-')}</td>
        <td class="py-3 px-4 font-bold text-slate-900">${formatBRL(parseNumberBR(p.preco))}${p.custo != null ? '<small class="block text-slate-500">Custo '+formatBRL(p.custo)+'</small>' : ''}${p.revenda ? '<small class="block text-indigo-700">Repasse '+formatBRL(p.revenda)+'</small>' : ''}</td>
        <td class="py-3 px-4">
          ${p.disponivel
            ? '<span class="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-bold">Disponível</span>'
            : '<span class="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 font-bold">Indisponível</span>'}
        </td>
        <td class="py-3 px-4 text-right space-x-2">
          <button data-action="openProductFormModal" data-arg0="${escapeHtmlAttr(p.id)}" class="text-indigo-600 hover:text-indigo-800 font-bold" title="Editar">
            <i class="fa-solid fa-pen-to-square"></i>
          </button>
          <button data-action="deleteProduct" data-arg0="${escapeHtmlAttr(p.id)}" data-arg1="${escapeHtmlAttr(tituloCard)}" class="text-rose-600 hover:text-rose-800 font-bold" title="Excluir">
            <i class="fa-solid fa-trash"></i>
          </button>
        </td>
      </tr>
    `;
  }).join('') || '<tr><td colspan="6" class="p-4 text-center">Nenhum produto encontrado.</td></tr>';
}

export function refreshProductCategorySelects(selectedTipo = null, selectedTema = null) {
  const tipoSel = document.getElementById('prod-tipo');
  const temaSel = document.getElementById('prod-tema');
  const currentTipo = selectedTipo || tipoSel.value;
  const currentTema = selectedTema || temaSel.value;

  tipoSel.innerHTML = state.tipos.map(t => `<option value="${escapeHtmlAttr(t)}">${escapeHtmlAttr(t)}</option>`).join('');
  temaSel.innerHTML = state.temas.map(t => `<option value="${escapeHtmlAttr(t)}">${escapeHtmlAttr(t)}</option>`).join('');

  if (currentTipo && state.tipos.includes(currentTipo)) tipoSel.value = currentTipo;
  if (currentTema && state.temas.includes(currentTema)) temaSel.value = currentTema;
}

export async function quickAddInlineCategory(kind) {
  const isTipo = kind === 'tipo';
  const input = document.getElementById(isTipo ? 'inline-new-tipo' : 'inline-new-tema');
  const val = input.value.trim();
  if (!val) return;

  if (isTipo) {
    if (!state.tipos.includes(val)) state.tipos.push(val);
    refreshProductCategorySelects(val, null);
  } else {
    if (!state.temas.includes(val)) state.temas.push(val);
    refreshProductCategorySelects(null, val);
  }

  input.value = '';
  renderFilters();

  const res = await postToSheet({
    action: 'save_categories',
    tipos: state.tipos,
    temas: state.temas
  });

  if (res) {
    if (Array.isArray(res.tipos) && res.tipos.length) state.tipos = res.tipos;
    if (Array.isArray(res.temas) && res.temas.length) state.temas = res.temas;
    refreshProductCategorySelects(isTipo ? val : null, !isTipo ? val : null);
    renderFilters();
  }
}

export function openProductFormModal(id = null) {
  document.getElementById('product-form').reset();
  document.getElementById('inline-new-tipo').value = '';
  document.getElementById('inline-new-tema').value = '';

  if (id) {
    const p = state.produtos.find(item => String(item.id) === String(id));
    refreshProductCategorySelects(p.tipo, p.tema);
    document.getElementById('modal-product-title').textContent = 'Editar Produto';
    document.getElementById('prod-id').value = p.id;
    document.getElementById('prod-nome').value = getProductTitle(p);
    document.getElementById('prod-tipo').value = p.tipo;
    document.getElementById('prod-tema').value = p.tema;
    document.getElementById('prod-material').value = p.material || 'PLA';
    document.getElementById('prod-cost').value = displayMoney(p.custo);
    document.getElementById('prod-revenda').value = displayMoney(p.revenda);
    document.getElementById('prod-preco').value = displayMoney(p.preco);
    document.getElementById('prod-disponivel').value = String(p.disponivel);
    document.getElementById('prod-imagem').value = p.imagem_url || '';
    document.getElementById('prod-link-modelo').value = p.link_modelo || '';
  } else {
    refreshProductCategorySelects();
    document.getElementById('modal-product-title').textContent = 'Novo Produto 3D';
    document.getElementById('prod-id').value = '';
  }
  document.getElementById('modal-product-form').classList.remove('hidden');
}

export async function saveProductForm(e) {
  e.preventDefault();
  const inlineTipo = document.getElementById('inline-new-tipo').value.trim();
  const inlineTema = document.getElementById('inline-new-tema').value.trim();

  const tipoEscolhido = inlineTipo || document.getElementById('prod-tipo').value;
  const temaEscolhido = inlineTema || document.getElementById('prod-tema').value;

  if (inlineTipo && !state.tipos.includes(inlineTipo)) state.tipos.push(inlineTipo);
  if (inlineTema && !state.temas.includes(inlineTema)) state.temas.push(inlineTema);

  const nomeDigitado = document.getElementById('prod-nome').value.trim();
  const idExistente = document.getElementById('prod-id').value || null;

  const product = {
    id: idExistente,
    nome: idExistente || ('PROD-' + new Date().getTime()),
    descricao: nomeDigitado,
    tipo: tipoEscolhido,
    tema: temaEscolhido,
    material: document.getElementById('prod-material').value.trim(),
    ...(state.expenses ? { custo: moneyValue(document.getElementById('prod-cost').value) || null } : {}),
    ...(state.consign ? { revenda: moneyValue(document.getElementById('prod-revenda').value) || null } : {}),
    preco: parseNumberBR(document.getElementById('prod-preco').value),
    disponivel: document.getElementById('prod-disponivel').value === 'true',
    imagem_url: document.getElementById('prod-imagem').value.trim(),
    link_modelo: document.getElementById('prod-link-modelo').value.trim()
  };

  const btn = document.getElementById('btn-save-product');
  btn.disabled = true;
  btn.textContent = 'Salvando...';

  const res = await postToSheet({ action: 'save_product', product });

  btn.disabled = false;
  btn.textContent = 'Salvar';

  if (res) {
    if (Array.isArray(res.tipos) && res.tipos.length) state.tipos = res.tipos;
    if (Array.isArray(res.temas) && res.temas.length) state.temas = res.temas;
    closeModal('modal-product-form');
    syncFromGoogleSheet();
  }
}

export async function deleteProduct(id, nome) {
  if (!confirm(`Tem certeza que deseja excluir "${nome}"?`)) return;
  const res = await postToSheet({ action: 'delete_product', id });
  if (res) syncFromGoogleSheet();
}

export function openCategoriesModal() {
  renderCategoriesEditor();
  document.getElementById('modal-categories').classList.remove('hidden');
}

export function renderCategoriesEditor() {
  document.getElementById('edit-tipos-list').innerHTML = state.tipos.map((t, i) => `
    <li class="flex items-center justify-between bg-white px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold">
      <span>${escapeHtmlAttr(t)}</span>
      <button data-action="removeCategoryItem" data-arg0="tipo" data-arg1="${escapeHtmlAttr(i)}" class="text-rose-500 hover:text-rose-700"><i class="fa-solid fa-trash"></i></button>
    </li>
  `).join('');

  document.getElementById('edit-temas-list').innerHTML = state.temas.map((t, i) => `
    <li class="flex items-center justify-between bg-white px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold">
      <span>${escapeHtmlAttr(t)}</span>
      <button data-action="removeCategoryItem" data-arg0="tema" data-arg1="${escapeHtmlAttr(i)}" class="text-rose-500 hover:text-rose-700"><i class="fa-solid fa-trash"></i></button>
    </li>
  `).join('');
}

export function addCategoryItem(kind) {
  const input = document.getElementById(kind === 'tipo' ? 'new-tipo-input' : 'new-tema-input');
  const val = input.value.trim();
  if (!val) return;
  if (kind === 'tipo' && !state.tipos.includes(val)) state.tipos.push(val);
  if (kind === 'tema' && !state.temas.includes(val)) state.temas.push(val);
  input.value = '';
  renderCategoriesEditor();
}

export function removeCategoryItem(kind, index) {
  if (kind === 'tipo') state.tipos.splice(index, 1);
  if (kind === 'tema') state.temas.splice(index, 1);
  renderCategoriesEditor();
}

export async function saveCategoriesToSheet() {
  const res = await postToSheet({
    action: 'save_categories',
    tipos: state.tipos,
    temas: state.temas
  });
  if (res) {
    if (Array.isArray(res.tipos) && res.tipos.length) state.tipos = res.tipos;
    if (Array.isArray(res.temas) && res.temas.length) state.temas = res.temas;
    renderFilters();
    closeModal('modal-categories');
  }
}
