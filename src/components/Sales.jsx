import { SaleDetails } from "./SaleDetails";
import { Finance } from "./Finance";
import { renderSalesTable, setAllSalesGroupsExpanded, exportSalesCSV } from "../features/sales.js";

export function Sales() {
  return (<>
    <section id="view-vendas" className="hidden space-y-6">
      <div className="flex flex-wrap gap-3 text-sm">
        <label hidden id="operator-label">Canal <select className="border p-2 rounded-lg" id="sales-operator" onChange={renderSalesTable}/></label>
        <label>De <input className="border p-2 rounded-lg" type="date" id="sales-from" onChange={renderSalesTable}/></label>
        <label>Até <input className="border p-2 rounded-lg" type="date" id="sales-to" onChange={renderSalesTable}/></label>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <p className="text-xs font-semibold text-slate-400 uppercase">Total pago pelos clientes</p>
          <p id="stat-total-revenue" className="text-2xl font-extrabold text-emerald-600 mt-1">R$ 0,00</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <p className="text-xs font-semibold text-slate-400 uppercase">Vendas Realizadas</p>
          <p id="stat-total-sales" className="text-2xl font-extrabold text-slate-900 mt-1">0</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <p className="text-xs font-semibold text-slate-400 uppercase">Ticket Médio</p>
          <p id="stat-avg-ticket" className="text-2xl font-extrabold text-indigo-600 mt-1">R$ 0,00</p>
        </div>
      </div>

      <Finance />
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-bold text-base text-slate-900">Histórico por Mês e Dia</h2>
            <p className="text-xs text-slate-500">Expanda ou feche cada mês e dia para conferir itens, quantidades e valores</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button onClick={() => setAllSalesGroupsExpanded(true)} className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold flex items-center gap-1.5">
              <i className="fa-solid fa-angles-down"></i> Expandir tudo
            </button>
            <button onClick={() => setAllSalesGroupsExpanded(false)} className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold flex items-center gap-1.5">
              <i className="fa-solid fa-angles-up"></i> Fechar tudo
            </button>
            <button onClick={() => exportSalesCSV()} className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-2">
              <i className="fa-solid fa-file-csv"></i> Exportar vendas em CSV
            </button>
          </div>
        </div>

        <div id="sales-history-tree" className="p-4 sm:p-6 space-y-4"></div>
      </div>
    </section>
    <SaleDetails />
  </>);
}
