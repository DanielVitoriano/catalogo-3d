import { parseNumberBR, formatBRL, state, escapeHtmlAttr, closeModal, INSTAGRAM_DM_URL } from "./common.js";
import { addToCart } from "./cart.js";

export function getSortedFilterCounts() {
  const onlyAvailable = document.getElementById('filter-available')?.checked ?? true;
  const baseProducts = onlyAvailable
    ? state.produtos.filter(p => Boolean(p.disponivel))
    : state.produtos;

  const tipoCounts = new Map();
  const temaCounts = new Map();

  state.tipos.forEach(t => { if (t) tipoCounts.set(String(t).trim(), 0); });
  state.temas.forEach(t => { if (t) temaCounts.set(String(t).trim(), 0); });

  baseProducts.forEach(p => {
    const tipo = String(p.tipo || '').trim();
    const tema = String(p.tema || '').trim();
    if (tipo) tipoCounts.set(tipo, (tipoCounts.get(tipo) || 0) + 1);
    if (tema) temaCounts.set(tema, (temaCounts.get(tema) || 0) + 1);
  });

  const sortDesc = (entries) => entries
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => (b.count - a.count) || a.name.localeCompare(b.name, 'pt-BR'));

  return {
    totalCount: baseProducts.length,
    tipos: sortDesc(Array.from(tipoCounts.entries())),
    temas: sortDesc(Array.from(temaCounts.entries()))
  };
}

export function buildFilterChipHTML(category, value, label, count, isSelected, accent = 'indigo') {
  const activeStyles = accent === 'violet'
    ? 'bg-violet-600 text-white border-violet-600 shadow-sm shadow-violet-200/70'
    : 'bg-indigo-600 text-white border-indigo-600 shadow-sm shadow-indigo-200/70';

  const inactiveStyles = accent === 'violet'
    ? 'bg-white text-slate-700 border-slate-200/90 hover:border-violet-300 hover:bg-violet-50/40 hover:text-slate-900'
    : 'bg-white text-slate-700 border-slate-200/90 hover:border-indigo-300 hover:bg-indigo-50/40 hover:text-slate-900';

  const badgeStyles = isSelected
    ? 'bg-white/20 text-white'
    : 'bg-slate-100 text-slate-500 group-hover:bg-slate-200/80 group-hover:text-slate-700';

  const zeroOpacity = count === 0 && !isSelected ? 'opacity-50' : '';

  return `
    <button
      type="button"
      data-filter-cat="${category}"
      data-filter-val="${escapeHtmlAttr(value)}"
      data-action="selectFilterFromBtn" data-arg0="this"
      class="group inline-flex items-center gap-2 pl-3.5 pr-2 py-1.5 rounded-full border text-xs font-semibold whitespace-nowrap transition-all duration-150 active:scale-95 ${isSelected ? activeStyles : inactiveStyles} ${zeroOpacity}"
    >
      <span>${escapeHtmlAttr(label)}</span>
      <span class="min-w-[1.35rem] h-5 px-1.5 rounded-full text-[10px] font-bold tabular-nums inline-flex items-center justify-center transition-colors ${badgeStyles}">
        ${count}
      </span>
    </button>
  `;
}

export function renderFilters() {
  const tiposFixed = document.getElementById('filter-tipos-fixed');
  const temasFixed = document.getElementById('filter-temas-fixed');
  const tiposContainer = document.getElementById('filter-tipos-container');
  const temasContainer = document.getElementById('filter-temas-container');

  const { totalCount, tipos, temas } = getSortedFilterCounts();

  tiposFixed.innerHTML = buildFilterChipHTML('tipo', 'Todos', 'Todos', totalCount, state.selectedTipo === 'Todos', 'indigo');
  temasFixed.innerHTML = buildFilterChipHTML('tema', 'Todos', 'Todos', totalCount, state.selectedTema === 'Todos', 'violet');

  tiposContainer.innerHTML = tipos
    .map(({ name, count }) => buildFilterChipHTML('tipo', name, name, count, state.selectedTipo === name, 'indigo'))
    .join('');

  temasContainer.innerHTML = temas
    .map(({ name, count }) => buildFilterChipHTML('tema', name, name, count, state.selectedTema === name, 'violet'))
    .join('');
}

export function selectFilterFromBtn(btn) {
  const category = btn.getAttribute('data-filter-cat');
  const value = btn.getAttribute('data-filter-val');
  if (category === 'tipo') state.selectedTipo = value;
  if (category === 'tema') state.selectedTema = value;
  renderFilters();
  renderCatalog();
}

export function onAvailabilityFilterChange() {
  renderFilters();
  renderCatalog();
}

export function scrollFilterTrack(group, direction) {
  const containerId = group === 'tipos' ? 'filter-tipos-container' : 'filter-temas-container';
  const track = document.getElementById(containerId);
  if (!track) return;
  const step = Math.max(140, Math.round(track.clientWidth * 0.65));
  track.scrollBy({ left: direction * step, behavior: 'smooth' });
}

export function resetFilters() {
  state.selectedTipo = 'Todos';
  state.selectedTema = 'Todos';
  document.getElementById('search-input').value = '';
  renderFilters();
  renderCatalog();
}

export function getProductTitle(p) {
  return String(p.descricao || p.nome || p.id || 'Produto 3D').trim();
}

const batchSize = 12;
let results = [];
let shown = 0;
let observer;

export function loadMoreProducts() {
  appendProducts(batchSize);
}

function appendProducts(size) {
  const more = document.getElementById('catalog-more');
  observer?.disconnect();
  const batch = results.slice(shown, shown + size);
  document.getElementById('products-grid').insertAdjacentHTML('beforeend', batch.map(productCard).join(''));
  shown += batch.length;
  more.hidden = shown >= results.length;
  if (!more.hidden && window.IntersectionObserver) {
    observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) loadMoreProducts();
    }, { rootMargin: '400px' });
    observer.observe(more);
  }
}

export function renderCatalog(keepPosition = false) {
  observer?.disconnect();
  const count = document.getElementById('catalog-count');
  if (state.catalogStatus !== 'ready') {
    count.textContent = state.catalogStatus === 'loading' ? 'Carregando catálogo…' : 'Falha ao carregar o catálogo. Tente sincronizar novamente.';
    return;
  }
  const query = document.getElementById('search-input').value.toLowerCase().trim();
  const onlyAvailable = document.getElementById('filter-available').checked;

  const filtered = state.produtos.filter(p => {
    if (onlyAvailable && !p.disponivel) return false;
    if (state.selectedTipo !== 'Todos' && String(p.tipo || '').trim() !== state.selectedTipo) return false;
    if (state.selectedTema !== 'Todos' && String(p.tema || '').trim() !== state.selectedTema) return false;
    if (query) {
      const hay = `${p.descricao || ''} ${p.nome || ''} ${p.id || ''} ${p.tipo || ''} ${p.tema || ''} ${p.material || ''}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });

  count.textContent = `${filtered.length} ${filtered.length === 1 ? 'peça encontrada' : 'peças encontradas'}`;

  const grid = document.getElementById('products-grid');
  results = filtered;
  const previousCount = keepPosition ? shown : 0;
  shown = 0;
  document.getElementById('catalog-more').hidden = true;
  if (filtered.length === 0) {
    grid.innerHTML = `
      <div class="col-span-full bg-white rounded-2xl border border-slate-200 p-12 text-center">
        <i class="fa-solid fa-box-open text-3xl text-slate-300 mb-3"></i>
        <p class="text-sm font-bold text-slate-700">Nenhum produto encontrado com esses filtros.</p>
        <button data-action="resetFilters"  class="mt-3 text-xs font-bold text-indigo-600 hover:underline">Limpar todos os filtros</button>
      </div>
    `;
    return;
  }

  // A sincronização após uma venda mantém os lotes já abertos.
  grid.replaceChildren();
  appendProducts(Math.max(batchSize, previousCount));
}

function productCard(p) {
  const tituloCard = getProductTitle(p);
  const precoNum = parseNumberBR(p.preco);
  const imgUrl = p.imagem_url || 'https://placehold.co/600x450/e2e8f0/64748b?text=Impressao+3D';

  return `
    <article class="bg-white rounded-2xl border border-slate-200 overflow-hidden flex flex-col card-hover">
      <div class="relative aspect-[4/3] bg-slate-100 overflow-hidden cursor-pointer group" data-action="openDetailsModal" data-arg0="${escapeHtmlAttr(p.id)}">
        <img loading="lazy" decoding="async" src="${escapeHtmlAttr(imgUrl)}" alt="${escapeHtmlAttr(tituloCard)}" class="w-full h-full object-cover group-hover:scale-105 transition duration-300" />
        <div class="absolute top-2.5 left-2.5 flex flex-wrap gap-1.5">
          <span class="px-2.5 py-0.5 rounded-md text-[10px] font-bold bg-indigo-600/90 text-white backdrop-blur-sm">${escapeHtmlAttr(p.tipo)}</span>
          <span class="px-2.5 py-0.5 rounded-md text-[10px] font-bold bg-indigo-600/90 text-white backdrop-blur-sm">${escapeHtmlAttr(p.tema)}</span>
          <span class="px-2.5 py-0.5 rounded-md text-[10px] font-bold bg-indigo-600/90 text-white backdrop-blur-sm">${escapeHtmlAttr(p.material)}</span>
        </div>
        ${!p.disponivel ? `<span class="absolute bottom-2.5 right-2.5 px-2.5 py-0.5 rounded-md text-[10px] font-bold bg-rose-600 text-white">Sob Encomenda</span>` : ''}
      </div>

      <div class="p-4 flex-1 flex flex-col">
        <h3 data-action="openDetailsModal" data-arg0="${escapeHtmlAttr(p.id)}" class="font-bold text-sm text-slate-900 hover:text-indigo-600 cursor-pointer leading-snug flex-1">
          ${escapeHtmlAttr(tituloCard)}
        </h3>

        ${state.dealer ? '<p class="mt-2 text-xs font-semibold text-indigo-700">Repasse '+formatBRL(p.revenda)+' · '+p.estoque+' em estoque</p>' : ''}
        <div class="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
          <div>
            <span class="block text-[10px] text-slate-400 font-semibold uppercase">${state.dealer ? 'Sugerido' : 'Valor'}</span>
            <span class="text-base font-extrabold text-slate-900">${formatBRL(precoNum)}</span>
          </div>

          ${state.ready ? `
            <button data-action="addToCart" data-arg0="${escapeHtmlAttr(p.id)}" class="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm flex items-center gap-1.5 transition">
              <i class="fa-solid fa-cart-plus"></i> Vender
            </button>
          ` : `
            <a href="${INSTAGRAM_DM_URL}" target="_blank" rel="noopener noreferrer" class="px-3.5 py-2 rounded-xl bg-gradient-to-r from-pink-600 via-rose-500 to-amber-500 hover:opacity-95 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition">
              <i class="fa-brands fa-instagram text-sm"></i> Faça seu pedido
            </a>
          `}
        </div>
      </div>
    </article>
  `;
}

export function openDetailsModal(id) {
  const p = state.produtos.find(item => String(item.id) === String(id));
  if (!p) return;
  const tituloCard = getProductTitle(p);
  const precoNum = parseNumberBR(p.preco);
  const imgUrl = p.imagem_url || 'https://placehold.co/600x450/e2e8f0/64748b?text=Impressao+3D';

  document.getElementById('modal-details-content').innerHTML = `
    <div class="relative aspect-video bg-slate-100">
      <img src="${escapeHtmlAttr(imgUrl)}" alt="${escapeHtmlAttr(tituloCard)}" class="w-full h-full object-cover" />
      <button data-action="closeModal" data-arg0="modal-details" class="absolute top-3 right-3 w-8 h-8 rounded-full bg-slate-900/70 text-white flex items-center justify-center hover:bg-slate-900">
        <i class="fa-solid fa-xmark"></i>
      </button>
    </div>
    <div class="p-6 space-y-4">
      <div class="flex flex-wrap gap-2">
        <span class="px-2.5 py-1 rounded-lg text-xs font-bold bg-indigo-50 text-indigo-700">${escapeHtmlAttr(p.tipo)}</span>
        <span class="px-2.5 py-1 rounded-lg text-xs font-bold bg-indigo-50 text-indigo-700">${escapeHtmlAttr(p.tema)}</span>
        <span class="px-2.5 py-1 rounded-lg text-xs font-bold bg-indigo-50 text-indigo-700">${escapeHtmlAttr(p.material)}</span>
      </div>
      <h3 class="text-xl font-extrabold text-slate-900">${escapeHtmlAttr(tituloCard)}</h3>
      ${/^https?:\/\//i.test(p.link_modelo) ? `<a href="${escapeHtmlAttr(p.link_modelo)}" target="_blank" class="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 hover:underline"><i class="fa-solid fa-cube"></i> Ver referência do modelo 3D</a>` : ''}
      <div class="pt-4 border-t border-slate-200 flex items-center justify-between gap-2">
        <div>
          <span class="text-xs text-slate-400 block">Preço unitário</span>
          <span class="text-2xl font-extrabold text-slate-900">${formatBRL(precoNum)}</span>
        </div>
        <a href="${INSTAGRAM_DM_URL}" target="_blank" rel="noopener noreferrer" class="px-4 py-3 rounded-xl bg-gradient-to-r from-pink-600 via-rose-500 to-amber-500 hover:opacity-95 text-white text-xs sm:text-sm font-bold flex items-center gap-2 shadow-sm">
          <i class="fa-brands fa-instagram text-base"></i> Faça seu pedido
        </a>
      </div>
    </div>
  `;
  document.getElementById('modal-details').classList.remove('hidden');
}
