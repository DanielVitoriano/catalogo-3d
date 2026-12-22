import { config } from '../config';
import { INSTAGRAM_DM_URL } from "../features/common.js";
import { toggleAdminMode, switchTab } from "../features/navigation.js";
import { syncFromGoogleSheet } from "../features/sync.js";

export function Header() {
  return (<>
    <div id="sync-banner" className="bg-slate-900 text-slate-300 text-xs py-1.5 px-4 flex items-center justify-between gap-2">
      <div className="flex items-center gap-2 min-w-0">
        <span id="sync-dot" className="w-2 h-2 rounded-full bg-amber-400 shrink-0"></span>
        <span id="sync-text" className="truncate">Carregando catálogo...</span>
      </div>
      <button onClick={() => syncFromGoogleSheet()} className="text-indigo-400 hover:text-indigo-300 font-medium flex items-center gap-1 shrink-0">
        <i className="fa-solid fa-rotate"></i> Atualizar
      </button>
    </div>

    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <a href="#view-catalogo" onClick={() => switchTab('catalogo')} className="flex items-center gap-2.5 min-w-0 shrink-0">
            <img
              src="logo.png"
              alt="Logo Cascavel 3D Maker"
              className="w-10 h-10 rounded-xl object-cover"
            />
          </a>
          <div className="min-w-0">
            <h1 className="font-extrabold text-lg sm:text-xl tracking-tight text-slate-900 leading-none truncate">
              Cascavel <span className="text-indigo-600">3D Maker</span>
            </h1>
            <p className="text-[11px] text-slate-500 font-medium mt-0.5 truncate">Impressões 3D Personalizadas</p>
          </div>
        </div>

        <nav className="hidden md:flex flex-wrap items-center bg-slate-100 p-1 rounded-xl">
          <button onClick={() => switchTab('catalogo')} id="tab-btn-catalogo" className="tab-btn px-4 py-1.5 rounded-lg text-sm font-semibold bg-white text-indigo-600 shadow-sm transition">
            <i className="fa-solid fa-store mr-1.5"></i>Catálogo
          </button>
          <button onClick={() => switchTab('vendas')} id="tab-btn-vendas" className="admin-only hidden tab-btn px-4 py-1.5 rounded-lg text-sm font-semibold text-slate-600 hover:text-slate-900 transition">
            <i className="fa-solid fa-receipt mr-1.5"></i>Vendas
          </button>
          <button data-management onClick={() => switchTab('estoque')} id="tab-btn-estoque" className="admin-only hidden tab-btn px-4 py-1.5 rounded-lg text-sm font-semibold text-slate-600 hover:text-slate-900 transition">
            <i className="fa-solid fa-boxes-stacked mr-1.5"></i>Produtos & Categorias
          </button>
          <button hidden onClick={() => switchTab('financeiro')} id="tab-btn-financeiro" className="finance-tab px-3 py-1.5 rounded-lg text-sm font-semibold text-slate-600">Financeiro</button>
          <button hidden onClick={() => switchTab('revendas')} id="tab-btn-revendas" className="dealer-tab px-3 py-1.5 rounded-lg text-sm font-semibold text-slate-600">Revendas</button>
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <a
            href={INSTAGRAM_DM_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-gradient-to-r from-pink-600 via-rose-500 to-amber-500 hover:opacity-95 text-white shadow-sm flex items-center gap-1.5 transition"
            title="Abrir Instagram @cascavel3dmaker"
          >
            <i className="fa-brands fa-instagram text-sm"></i>
            <span className="hidden sm:inline">Instagram</span>
          </a>

          <button style={config.apiUrl ? undefined : { display: 'none' }} id="btn-toggle-admin" onClick={() => toggleAdminMode()} className="px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 flex items-center gap-2 transition">
            <i id="admin-lock-icon" className="fa-solid fa-lock text-slate-500"></i>
            <span id="admin-btn-text">Modo Feira (PDV)</span>
          </button>
        </div>
      </div>

      <div id="mobile-admin-nav" className="admin-only hidden md:hidden border-t border-slate-100 bg-slate-50 px-4 py-2 flex justify-around flex-wrap gap-2">
        <button onClick={() => switchTab('catalogo')} className="text-xs font-bold text-indigo-600 py-1 px-3 rounded-lg bg-white shadow-sm">Catálogo</button>
        <button onClick={() => switchTab('vendas')} className="text-xs font-semibold text-slate-600 py-1 px-3 rounded-lg">Vendas</button>
        <button data-management onClick={() => switchTab('estoque')} className="text-xs font-semibold text-slate-600 py-1 px-3 rounded-lg">Gerenciar</button>
        <button hidden onClick={() => switchTab('financeiro')} className="finance-tab text-xs font-semibold text-indigo-700">Financeiro</button>
        <button hidden onClick={() => switchTab('revendas')} className="dealer-tab text-xs font-semibold text-indigo-700">Revendas</button>
      </div>
    </header>
  </>);
}
