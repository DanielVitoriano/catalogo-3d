import { closeModal } from "../features/common.js";
import { quickAddInlineCategory, saveProductForm, addCategoryItem, saveCategoriesToSheet } from "../features/inventory.js";

export function Editors() {
  return (<>
    <div id="modal-product-form" className="fixed inset-0 z-50 hidden bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-xl w-full shadow-2xl overflow-hidden">
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <h3 id="modal-product-title" className="font-bold text-base">Novo Produto 3D</h3>
          <button onClick={() => closeModal('modal-product-form')} className="text-slate-400 hover:text-white"><i className="fa-solid fa-xmark text-lg"></i></button>
        </div>
        <form id="product-form" onSubmit={event => saveProductForm(event)} className="p-6 space-y-4 max-h-[82vh] overflow-y-auto">
          <input type="hidden" id="prod-id" />

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Nome do Produto * <span className="font-normal text-slate-400">(salvo na coluna descricao)</span></label>
            <input type="text" id="prod-nome" required placeholder="Ex: Chaveiro Chapéu de Palha Luffy" className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700">Tipo *</label>
              <select id="prod-tipo" required className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm bg-white"></select>
              <div className="flex gap-1.5 pt-1">
                <input type="text" id="inline-new-tipo" placeholder="Novo tipo..." className="flex-1 px-2.5 py-1.5 border border-slate-200 bg-slate-50 rounded-lg text-xs" />
                <button type="button" onClick={() => quickAddInlineCategory('tipo')} className="px-2.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg text-xs font-bold">
                  + Tipo
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700">Tema / Universo *</label>
              <select id="prod-tema" required className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm bg-white"></select>
              <div className="flex gap-1.5 pt-1">
                <input type="text" id="inline-new-tema" placeholder="Novo tema/universo..." className="flex-1 px-2.5 py-1.5 border border-slate-200 bg-slate-50 rounded-lg text-xs" />
                <button type="button" onClick={() => quickAddInlineCategory('tema')} className="px-2.5 py-1.5 bg-violet-50 hover:bg-violet-100 text-violet-700 rounded-lg text-xs font-bold">
                  + Tema
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Material</label>
              <input type="text" id="prod-material" placeholder="Ex: PLA Silk / PETG" defaultValue="PLA" className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm" />
            </div>
            <div>
        <label hidden className="text-xs font-bold text-slate-700">Custo unitário (R$)
          <input id="prod-cost" type="number" min="0" step="0.01" placeholder="Não informado" className="block w-full my-2 border rounded-lg p-2 text-base" />
        </label>
              <label hidden className="text-xs font-bold text-slate-700">Repasse por unidade (R$) · opcional
                <input type="number" id="prod-revenda" step="0.01" min="0.01" placeholder="Sem revenda" className="w-full px-3.5 py-2 border rounded-xl text-sm mb-2" />
              </label>
              <label className="block text-xs font-bold text-slate-700 mb-1">Preço de venda sugerido (R$) *</label>
              <input type="number" id="prod-preco" step="0.01" min="0" required placeholder="15.00" className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Disponível</label>
              <select id="prod-disponivel" className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm bg-white">
                <option value="true">Sim (Visível)</option>
                <option value="false">Não (Indisponível)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">URL da Imagem (Foto do Produto)</label>
            <input type="url" id="prod-imagem" placeholder="https://..." className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm" />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Link do Modelo 3D (STL / MakerWorld / Printables)</label>
            <input type="url" id="prod-link-modelo" placeholder="https://..." className="w-full px-3.5 py-2 border border-slate-300 rounded-xl text-sm" />
          </div>

          <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
            <button type="button" onClick={() => closeModal('modal-product-form')} className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-600">Cancelar</button>
            <button type="submit" id="btn-save-product" className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm">
              Salvar
            </button>
          </div>
        </form>
      </div>
    </div>

    <div id="modal-categories" className="fixed inset-0 z-50 hidden bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl overflow-hidden">
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <h3 className="font-bold text-base">Editar Listas de Tipos e Temas / Universos</h3>
          <button onClick={() => closeModal('modal-categories')} className="text-slate-400 hover:text-white"><i className="fa-solid fa-xmark text-lg"></i></button>
        </div>
        <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-3">
            <h4 className="font-bold text-sm text-indigo-600"><i className="fa-solid fa-shapes mr-1"></i> Lista de Tipos</h4>
            <div className="flex gap-2">
              <input type="text" id="new-tipo-input" placeholder="Novo tipo (ex: Luminária)" className="flex-1 px-3 py-1.5 border border-slate-300 rounded-lg text-xs" />
              <button onClick={() => addCategoryItem('tipo')} className="px-3 py-1.5 bg-indigo-600 text-white rounded-lg text-xs font-bold">Adicionar</button>
            </div>
            <ul id="edit-tipos-list" className="space-y-1.5 max-h-56 overflow-y-auto border border-slate-200 rounded-xl p-2 bg-slate-50"></ul>
          </div>

          <div className="space-y-3">
            <h4 className="font-bold text-sm text-violet-600"><i className="fa-solid fa-sparkles mr-1"></i> Lista de Temas / Universos</h4>
            <div className="flex gap-2">
              <input type="text" id="new-tema-input" placeholder="Novo tema (ex: Dragon Ball)" className="flex-1 px-3 py-1.5 border border-slate-300 rounded-lg text-xs" />
              <button onClick={() => addCategoryItem('tema')} className="px-3 py-1.5 bg-violet-600 text-white rounded-lg text-xs font-bold">Adicionar</button>
            </div>
            <ul id="edit-temas-list" className="space-y-1.5 max-h-56 overflow-y-auto border border-slate-200 rounded-xl p-2 bg-slate-50"></ul>
          </div>
        </div>
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex justify-between items-center">
          <button onClick={() => saveCategoriesToSheet()} className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold">
            Salvar Listas
          </button>
        </div>
      </div>
    </div>

    <div id="modal-details" className="fixed inset-0 z-50 hidden bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden" id="modal-details-content"></div>
    </div>
  </>);
}
