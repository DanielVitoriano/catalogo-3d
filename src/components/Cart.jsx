import { expandFloatingPDV, minimizeFloatingPDV } from "../features/navigation.js";
import { clearCart, updateCartTotals, finalizeSale } from "../features/cart.js";

export function Cart() {
  return (<>
    <button
      id="floating-cart-btn"
      onClick={() => expandFloatingPDV()}
      className="admin-only hidden fixed bottom-5 right-5 z-40 px-4 py-3.5 rounded-2xl bg-slate-900 hover:bg-indigo-600 text-white shadow-2xl border border-slate-700/80 flex items-center gap-3 transition active:scale-95"
      title="Abrir carrinho do PDV"
    >
      <div className="relative flex items-center justify-center">
        <i className="fa-solid fa-cart-shopping text-lg text-emerald-400"></i>
        <span
          id="floating-cart-badge"
          className="ml-1.5 min-w-5 h-5 px-1.5 rounded-full bg-emerald-500 text-slate-950 text-[11px] font-extrabold flex items-center justify-center shadow"
        >0</span>
      </div>
      <span className="text-xs font-bold tracking-wide">PDV</span>
    </button>

    <aside
      id="pdv-floating-panel"
      className="admin-only hidden fixed bottom-4 right-4 left-4 sm:left-auto sm:w-96 z-50 bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-y-auto flex flex-col max-h-[82vh]"
    >
      <div className="bg-slate-900 text-white px-4 py-3.5 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
            <i className="fa-solid fa-cash-register"></i>
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="font-bold text-sm leading-tight truncate">PDV Feirinha</h2>
              <span id="panel-cart-badge" className="px-2 py-0.5 rounded-full bg-emerald-500 text-slate-950 text-[10px] font-extrabold">0 itens</span>
            </div>
            <p className="text-[11px] text-slate-400 truncate">Carrinho flutuante • Planilha Google</p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button onClick={() => clearCart()} className="w-8 h-8 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 flex items-center justify-center transition" title="Limpar carrinho">
            <i className="fa-solid fa-trash-can text-xs"></i>
          </button>
          <button onClick={() => minimizeFloatingPDV()} className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center transition" title="Minimizar carrinho para adicionar mais itens">
            <i className="fa-solid fa-minus text-xs"></i>
          </button>
        </div>
      </div>

      <div id="cart-items-container" className="p-4 flex-1 overflow-y-auto divide-y divide-slate-100 min-h-[120px]">
        <p className="text-center text-xs text-slate-400 py-6">Clique em "+ Vender" nos produtos para montar o pedido.</p>
      </div>

      <div className="p-4 bg-slate-50 border-t border-slate-200 space-y-3 shrink-0">
        <div className="flex justify-between text-xs text-slate-600">
          <span>Subtotal:</span>
          <span id="cart-subtotal" className="font-semibold">R$ 0,00</span>
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <label htmlFor="cart-discount" className="text-xs text-slate-600">Desconto</label>
            <select id="discount-unit" aria-label="Unidade do desconto" onChange={updateCartTotals} className="border rounded-lg bg-white p-1 text-xs font-semibold">
              <option value="money">R$</option>
              <option value="percent">%</option>
            </select>
            <input type="text" inputMode="decimal" id="cart-discount" placeholder="0" onInput={() => updateCartTotals()} className="w-20 px-2.5 py-1 text-right text-xs font-semibold bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-500" />
          </div>
          <span id="cart-discount-value" className="text-xs font-bold text-rose-600">- R$ 0,00</span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">Pagamento</label>
            <select id="cart-payment" onChange={() => {
              document.getElementById('cash-received').value = '';
              updateCartTotals();
            }} className="w-full px-2.5 py-1.5 text-xs font-semibold bg-white border border-slate-300 rounded-lg">
              <option value="PIX">PIX</option>
              <option value="Dinheiro">Dinheiro</option>
              <option value="Cartão de Crédito">Crédito</option>
              <option value="Cartão de Débito">Débito</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">Obs. (Opcional)</label>
            <input type="text" id="cart-obs" placeholder="Ex: Cliente João" className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg" />
          </div>
        </div>

        <div className="pt-2 border-t border-slate-200 flex items-center justify-between">
          <span className="text-sm font-bold text-slate-800">Total a Receber:</span>
          <span id="cart-total" className="text-xl font-extrabold text-emerald-600">R$ 0,00</span>
        </div>

        <div id="cash-fields" hidden>
          <div className="grid grid-cols-2 gap-2 items-end">
            <label className="text-xs font-semibold text-slate-600">Recebido (R$)
              <input id="cash-received" inputMode="decimal" placeholder="Valor exato" onInput={updateCartTotals}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-base" />
            </label>
            <output id="cash-change" className="text-right font-bold text-sm pb-2" />
          </div>
        </div>
        <p id="cart-error" role="alert" hidden className="text-xs text-rose-700"></p>
        <button id="btn-finish-sale" onClick={() => finalizeSale()} className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-md shadow-emerald-200 flex items-center justify-center gap-2 transition">
          <i className="fa-solid fa-check-circle"></i> Registrar Venda
        </button>
      </div>
    </aside>
  </>);
}
