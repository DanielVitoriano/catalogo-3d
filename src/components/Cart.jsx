import { useState } from "react";
import { MoneyInput } from "./MoneyInput";
import { expandFloatingPDV, minimizeFloatingPDV } from "../features/navigation.js";
import { saveCartPrice, openCustomItem, previewCustomItem, submitCustomItem, clearCart, updateCartTotals, finalizeSale } from "../features/cart.js";

async function copyPix() {
  const code = document.getElementById('pix-code');
  const status = document.getElementById('pix-status');
  try {
    await navigator.clipboard.writeText(code.value);
    status.textContent = 'Código copiado.';
  } catch {
    code.hidden = false;
    code.select();
    status.textContent = 'Copie o código selecionado.';
  }
}

export function Cart() {
  const [percent,setPercent]=useState(false);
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
              <h2 className="font-bold text-sm leading-tight truncate">Ponto de venda</h2>
              <span id="panel-cart-badge" className="px-2 py-0.5 rounded-full bg-emerald-500 text-slate-950 text-[10px] font-extrabold">0 itens</span>
            </div>
            <p className="text-[11px] text-slate-400 truncate">Cascavel 3D Maker</p>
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

      <button id="add-custom" hidden onClick={openCustomItem} className="shrink-0 py-3 text-sm font-bold text-indigo-700 bg-indigo-50">
        + Produto avulso
      </button>
      <div id="cart-items-container" className="p-4 flex-1 overflow-y-auto divide-y divide-slate-100 min-h-[120px]">
        <p className="text-center text-xs text-slate-400 py-6">Adicione itens ao pedido.</p>
      </div>

      <div className="p-4 bg-slate-50 border-t border-slate-200 space-y-3 shrink-0">
        <div className="flex justify-between text-xs text-slate-600">
          <span>Subtotal:</span>
          <span id="cart-subtotal" className="font-semibold">R$ 0,00</span>
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <label htmlFor="cart-discount" className="text-xs text-slate-600">Desconto</label>
            <select id="discount-unit" aria-label="Unidade do desconto" onChange={e=>{
              document.getElementById('cart-discount').value='';
              setPercent(e.target.value==='percent');
              updateCartTotals();
            }} className="border rounded-lg bg-white p-1 text-xs font-semibold">
              <option value="money">R$</option>
              <option value="percent">%</option>
            </select>
            {percent ? <input type="text" inputMode="decimal" id="cart-discount" placeholder="0" onInput={updateCartTotals} className="w-20 p-1 text-right text-xs border rounded-lg"/> : <MoneyInput id="cart-discount" placeholder="0,00" onInput={() => updateCartTotals()} className="w-20 px-2.5 py-1 text-right text-xs font-semibold bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-500" />}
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
              <MoneyInput id="cash-received" placeholder="Valor exato" onInput={updateCartTotals}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-base" />
            </label>
            <output id="cash-change" className="text-right font-bold text-sm pb-2" />
          </div>
        </div>
        <p hidden id="cart-resale" className="text-xs font-semibold"></p>
        <p id="cart-error" role="alert" hidden className="text-xs text-rose-700"></p>
        <button id="btn-finish-sale" onClick={() => finalizeSale()} className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-md shadow-emerald-200 flex items-center justify-center gap-2 transition">
          <i className="fa-solid fa-check-circle"></i> Registrar Venda
        </button>
      </div>
    </aside>
    <dialog id="price-dialog" className="m-auto w-[90vw] max-w-sm rounded-2xl p-5 backdrop:bg-slate-900/60">
      <form className="grid gap-4" onSubmit={saveCartPrice}>
        <label className="font-semibold">Preço por unidade (R$)
          <MoneyInput id="cart-price" min={0.01} required className="mt-2 w-full border rounded-lg p-3"/>
        </label>
        <div className="flex justify-between">
          <button type="button" onClick={e=>e.currentTarget.closest('dialog').close()}>Cancelar</button>
          <button className="rounded-lg bg-indigo-600 text-white p-3">Aplicar preço</button>
        </div>
      </form>
    </dialog>
    <dialog id="custom-dialog" aria-labelledby="custom-title" className="m-auto w-[92vw] max-w-sm rounded-2xl p-5 backdrop:bg-slate-900/60">
      <form onInput={previewCustomItem} onSubmit={submitCustomItem} className="space-y-4 text-sm text-slate-700">
        <h2 id="custom-title" className="font-bold text-lg">Produto avulso</h2>
        <label className="block">Descrição
          <input id="custom-description" required maxLength={200} placeholder="Ex. Chaveiro personalizado" className="block w-full mt-1 border rounded-lg p-2 text-base" />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label>Quantidade
            <input id="custom-qty" type="number" required min="1" max="10000" defaultValue="1" className="block w-full mt-1 border rounded-lg p-2 text-base" />
          </label>
          <label>Preço unitário (R$)
            <MoneyInput id="custom-price" required placeholder="0,00" className="block w-full mt-1 border rounded-lg p-2 text-base" />
          </label>
        </div>
        <label hidden className="text-xs font-bold text-slate-700">Custo unitário (R$)
          <MoneyInput id="custom-cost" min="0" placeholder="Não informado" className="block w-full my-2 border rounded-lg p-2 text-base" />
        </label>
        <div className="flex justify-between font-bold">Total do item <output id="custom-total" /></div>
        <div className="flex justify-between items-center gap-2">
          <button type="button" onClick={() => document.getElementById('custom-dialog').close()}>Cancelar</button>
          <button id="custom-submit" className="bg-indigo-600 disabled:opacity-50 rounded-lg p-3 text-white font-bold">Adicionar ao carrinho</button>
        </div>
      </form>
    </dialog>
    <dialog id="pix-dialog" aria-labelledby="pix-title" className="m-auto w-[92vw] max-w-sm rounded-2xl p-5 text-center backdrop:bg-slate-900/60">
      <h2 id="pix-title" className="font-bold text-slate-700">Pagamento via Pix</h2>
      <p id="pix-recipient" className="text-sm text-indigo-700"></p>
      <p id="pix-total" className="text-3xl font-bold text-emerald-700 mt-1"></p>
      <img id="pix-image" alt="QR Code Pix da venda" className="mx-auto w-full max-h-[45dvh] object-contain [image-rendering:pixelated]" />
      <button onClick={copyPix} className="text-sm font-semibold text-indigo-700 py-2">Copiar código Pix</button>
      <textarea id="pix-code" aria-label="Pix Copia e Cola" readOnly hidden className="w-full text-xs border rounded p-2" />
      <p id="pix-status" role="status" className="text-xs text-indigo-700"></p>
      <p className="my-3 text-sm text-slate-600">Confira o crédito na conta do recebedor antes de registrar a venda.</p>
      <button onClick={() => finalizeSale(true)} className="w-full py-3 rounded-xl bg-emerald-600 text-white font-bold text-sm">Recebi o Pix · Registrar venda</button>
      <button onClick={() => document.getElementById('pix-dialog').close()} className="mt-2 py-2 text-sm text-slate-600">Voltar ao carrinho</button>
    </dialog>
  </>);
}
