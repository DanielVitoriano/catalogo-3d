import { loadMoreProducts, onAvailabilityFilterChange, scrollFilterTrack, resetFilters, renderCatalog } from "../features/catalog.js";

export function Catalog() {
  return (<>
    <section id="view-catalogo" className="w-full">
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm mb-5 space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <i className="fa-solid fa-magnifying-glass absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"></i>
            <input
              type="text"
              id="search-input"
              onInput={() => renderCatalog()}
              placeholder="Buscar por descrição, universo, material ou código..."
              className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition"
            />
          </div>
          <label className="inline-flex items-center gap-2 px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 cursor-pointer select-none">
            <input type="checkbox" id="filter-available" onChange={() => onAvailabilityFilterChange()} defaultChecked className="rounded text-indigo-600 focus:ring-indigo-500" />
            Apenas disponíveis
          </label>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              <i className="fa-solid fa-shapes mr-1 text-indigo-500"></i> Filtrar por Tipo de Peça
            </span>
            <button onClick={() => resetFilters()} className="text-[11px] text-indigo-600 hover:underline font-medium">Limpar filtros</button>
          </div>
          <div className="flex items-center gap-1.5">
            <div id="filter-tipos-fixed" className="shrink-0"></div>
            <button
              type="button"
              onClick={() => scrollFilterTrack('tipos', -1)}
              className="w-7 h-7 rounded-full border border-slate-200 bg-slate-50 hover:bg-slate-200 text-slate-600 flex items-center justify-center shrink-0 transition"
              title="Passar tipos para a esquerda"
            >
              <i className="fa-solid fa-chevron-left text-[10px]"></i>
            </button>
            <div id="filter-tipos-container" className="flex items-center gap-2 overflow-x-auto no-scrollbar scroll-smooth py-0.5 flex-1 min-w-0"></div>
            <button
              type="button"
              onClick={() => scrollFilterTrack('tipos', 1)}
              className="w-7 h-7 rounded-full border border-slate-200 bg-slate-50 hover:bg-slate-200 text-slate-600 flex items-center justify-center shrink-0 transition"
              title="Passar tipos para a direita"
            >
              <i className="fa-solid fa-chevron-right text-[10px]"></i>
            </button>
          </div>
        </div>

        <div>
          <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
            <i className="fa-solid fa-sparkles mr-1 text-violet-500"></i> Filtrar por Tema / Universo
          </span>
          <div className="flex items-center gap-1.5">
            <div id="filter-temas-fixed" className="shrink-0"></div>
            <button
              type="button"
              onClick={() => scrollFilterTrack('temas', -1)}
              className="w-7 h-7 rounded-full border border-slate-200 bg-slate-50 hover:bg-slate-200 text-slate-600 flex items-center justify-center shrink-0 transition"
              title="Passar temas para a esquerda"
            >
              <i className="fa-solid fa-chevron-left text-[10px]"></i>
            </button>
            <div id="filter-temas-container" className="flex items-center gap-2 overflow-x-auto no-scrollbar scroll-smooth py-0.5 flex-1 min-w-0"></div>
            <button
              type="button"
              onClick={() => scrollFilterTrack('temas', 1)}
              className="w-7 h-7 rounded-full border border-slate-200 bg-slate-50 hover:bg-slate-200 text-slate-600 flex items-center justify-center shrink-0 transition"
              title="Passar temas para a direita"
            >
              <i className="fa-solid fa-chevron-right text-[10px]"></i>
            </button>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between mb-4 px-1">
        <p id="catalog-count" className="text-xs font-semibold text-slate-500">Carregando catálogo...</p>
      </div>

      <div id="products-grid" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5"></div>
      <button id="catalog-more" hidden onClick={loadMoreProducts} className="w-full py-4 text-sm font-semibold text-indigo-600">Mostrar mais produtos</button>
    </section>
  </>);
}
