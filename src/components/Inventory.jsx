import { renderAdminProductsTable, openProductFormModal, openCategoriesModal } from "../features/inventory.js";

export function Inventory() {
  return (<>
    <section id="view-estoque" className="hidden space-y-6">
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-bold text-lg text-slate-900">Gerenciamento do Catálogo</h2>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button onClick={() => openCategoriesModal()} className="px-4 py-2.5 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold flex items-center gap-2">
            <i className="fa-solid fa-tags"></i> Editar Tipos & Temas
          </button>
          <button onClick={() => openProductFormModal()} className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm flex items-center gap-2">
            <i className="fa-solid fa-plus"></i> Novo Produto
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="grid grid-cols-2 lg:grid-cols-6 gap-2 p-4 text-sm">
          <input id="inventory-search" type="search" aria-label="Buscar produto" placeholder="Código, descrição ou material" onInput={renderAdminProductsTable}
            className="col-span-2 rounded-lg border px-3 py-2" />
          <select id="inventory-tipo" aria-label="Tipo de peça" onChange={renderAdminProductsTable} className="min-w-0 rounded-lg border p-2" />
          <select id="inventory-tema" aria-label="Tema" onChange={renderAdminProductsTable} className="min-w-0 rounded-lg border p-2" />
          <select id="inventory-status" aria-label="Disponibilidade" onChange={renderAdminProductsTable} className="min-w-0 rounded-lg border p-2">
            <option value="">Todos os status</option>
            <option value="yes">Disponíveis</option>
            <option value="no">Indisponíveis</option>
          </select>
          <button className="text-indigo-600 font-semibold" onClick={() => {
            for (const key of ['search', 'tipo', 'tema', 'status']) document.getElementById('inventory-' + key).value = '';
            renderAdminProductsTable();
          }}>Limpar filtros</button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase">
                <th className="py-3 px-4">Código (nome) / Descrição</th>
                <th className="py-3 px-4">Tipo / Tema</th>
                <th className="py-3 px-4">Material</th>
                <th className="py-3 px-4">Preço</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Ações</th>
              </tr>
            </thead>
            <tbody id="admin-products-table" className="divide-y divide-slate-100"></tbody>
          </table>
        </div>
      </div>
    </section>
  </>);
}
