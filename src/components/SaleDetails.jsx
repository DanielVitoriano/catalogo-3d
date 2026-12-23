import { MoneyInput } from "./MoneyInput";
import { useEffect, useRef, useState } from 'react';
import { state, formatBRL } from '../features/common';
import { extractSaleDateParts } from '../features/sales';
import { postToSheet, syncFromGoogleSheet } from '../features/sync';

const money = value => formatBRL(value / 100);
const cents = value => /^\d+([.,]\d{1,2})?$/.test(value)
  ? Math.round(Number(String(value).replace(',','.'))*100) : NaN;
const input = 'mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-base';
const btn = 'px-3 py-2.5 rounded-xl font-semibold disabled:opacity-50';
const primary = btn+' bg-indigo-600 text-white';

function Sale({sale,close}) {
  const [mode,setMode]=useState('view');
  const [busy,setBusy]=useState(false);
  const [draft,setDraft]=useState(sale);
  const editing=mode==='edit';
  const admin=state.ready && !state.partner && !state.dealer && !!state.expenses;
  const day=sale.data_hora.slice(0,10);
  const closed=state.ledger?.fechamentos.some(f=>day>=f.inicio && day<=f.fim);
  const dealer=sale.operator?.startsWith('rev.');
  const items=draft.itens;
  const subtotal=items.reduce((sum,i)=>sum+(+i.qtd ? cents(i.preco)*i.qtd : 0),0);
  const discount=cents(draft.desconto);
  const total=subtotal-discount;
  const valid=items.some(i=>+i.qtd>0) && items.every(i=>String(i.qtd)!=='' && Number.isInteger(+i.qtd) &&
    +i.qtd>=0 && +i.qtd<=10000 && (!+i.qtd || Number.isSafeInteger(cents(i.preco)))) &&
    Number.isSafeInteger(total) && total>=0 && subtotal<=1e14;
  const patch=fields=>setDraft(previous=>({...previous,...fields}));
  function update(index,fields) {
    setDraft(previous=>({...previous,itens:previous.itens.map((i,n)=>n===index?{...i,...fields}:i)}));
  }
  async function save(cancel) {
    if (busy || !admin || closed || (!cancel && !valid)) return;
    setBusy(true);
    const payload={id_venda:sale.id_venda,versao:sale.versao,action:cancel?'cancel_sale':'edit_sale'};
    if (!cancel) Object.assign(payload,{
      pagamento:draft.forma_pagamento,observacoes:draft.observacoes,desconto:discount/100,
      itens:items.map(i=>({linha:i.linha,qtd:+i.qtd,preco:+i.qtd?cents(i.preco)/100:0}))
    });
    try {
      if (await postToSheet(payload)) {
        close();
        await syncFromGoogleSheet();
      }
    } finally {setBusy(false);}
  }
  return <form className="flex flex-col max-h-[88dvh] text-sm text-slate-700" onSubmit={e=>{
    e.preventDefault();
    if(editing) save(false);
  }}>
    <header className="flex justify-between gap-2 items-start p-4 border-b">
      <div className="min-w-0">
        <h2 id="sale-title" className="font-bold text-lg text-slate-900">{editing?'Editar venda':mode==='delete'?'Excluir venda?':'Detalhes da venda'}</h2>
        <p className="break-all text-xs text-slate-500">#{sale.id_venda}</p>
      </div>
      <button type="button" aria-label="Fechar detalhes" disabled={busy} className="text-2xl px-3 rounded-lg bg-slate-100" onClick={close}>×</button>
    </header>
    <fieldset disabled={busy} className="min-w-0 overflow-y-auto p-4 space-y-4">
      <div className="flex justify-between flex-wrap gap-2">
        <strong>{extractSaleDateParts(sale).displayDateTime}</strong>
        <span>{dealer?'Revenda':'Venda direta'} · {sale.operator}</span>
      </div>
      {mode==='delete' && <p role="alert" className="bg-rose-50 text-rose-800 rounded-xl p-3">Esta venda sairá do histórico e dos resultados. {dealer && 'Os itens voltarão ao estoque do ponto e o repasse será descontado. '}O registro ficará arquivado. A exclusão não devolve dinheiro ao cliente.</p>}
      <div className="divide-y border-y">
        {items.map((item,index)=><div className="py-3" key={item.linha??index}>
          <div className="flex gap-2 justify-between">
            <strong className={+item.qtd===0?'line-through':''}>{item.descricao}</strong>
            <strong className="whitespace-nowrap">{+item.qtd && Number.isFinite(cents(item.preco))?money(cents(item.preco)*item.qtd):'—'}</strong>
          </div>
          {item.origem==='avulso' && <small>Produto avulso</small>}
          {editing ? <div className="grid grid-cols-2 gap-3 mt-2">
            <label>Quantidade<input className={input} type="number" min="0" max="10000" required value={item.qtd} onChange={e=>update(index,{qtd:e.target.value})}/></label>
            <label>Preço unitário (R$)<MoneyInput className={input} disabled={!+item.qtd} required defaultValue={item.preco} onValue={value=>update(index,{preco:value})}/></label>
          </div> : <p>{item.qtd} × {formatBRL(item.preco)}</p>}
          {state.expenses && <small className="text-slate-500">Custo unitário {item.custo_centavos==null?'pendente':money(item.custo_centavos)}</small>}
        </div>)}
      </div>
      {editing && <p>Use quantidade zero para remover um item. Os preços alterados valem apenas para esta venda. {dealer && 'O repasse por unidade será mantido.'}</p>}
      <div className="rounded-xl bg-slate-50 p-3 space-y-2">
        <p className="flex justify-between">Subtotal <span>{Number.isFinite(subtotal)?money(subtotal):'—'}</span></p>
        {editing ? <label className="block">Desconto (R$)<MoneyInput className={input} required defaultValue={draft.desconto} onValue={value=>patch({desconto:value})}/></label> :
        <p className="flex justify-between">Desconto <span>− {money(discount)}</span></p>}
        <p className="flex justify-between font-bold text-lg text-emerald-800">Total <span>{valid?money(total):'—'}</span></p>
        {!editing && state.expenses && <>
          {dealer && <p>Repasse devido {money(sale.receita_centavos)}</p>}
          {sale.custo_centavos==null?<p>Custo pendente</p>:<p>Custo {money(sale.custo_centavos)} · Lucro bruto {money(sale.receita_centavos-sale.custo_centavos)}</p>}
        </>}
      </div>
      {editing ? <>
        <label className="block">Pagamento<select className={input} value={draft.forma_pagamento} onChange={e=>patch({forma_pagamento:e.target.value})}>
          {['PIX','Dinheiro','Cartão de Crédito','Cartão de Débito'].map(p=><option key={p}>{p}</option>)}
        </select></label>
        <label className="block">Observações<textarea className={input} maxLength={2000} value={draft.observacoes??''} onChange={e=>patch({observacoes:e.target.value})}/></label>
        <p>As alterações corrigem o registro e não movimentam dinheiro.</p>
      </> : <><p>Pagamento · <strong>{sale.forma_pagamento}</strong></p><p className="whitespace-pre-wrap break-words">Observações · {sale.observacoes||'Nenhuma'}</p></>}
      {closed && <p>Período financeiro fechado. Venda disponível apenas para consulta.</p>}
      {admin && sale.versao==null && <p>Atualize a API para editar ou excluir vendas.</p>}
    </fieldset>
    <footer className="flex flex-wrap gap-2 justify-end border-t p-3">
      {editing && !valid && <p role="alert" className="w-full text-rose-700">Confira os valores e o desconto. Mantenha pelo menos um item.</p>}
      {mode==='view' ? <>
        {admin && !closed && sale.versao!=null && <>
          <button type="button" className={btn+' text-rose-700 mr-auto'} onClick={()=>setMode('delete')}>Excluir venda</button>
          <button type="button" className={primary} onClick={()=>setMode('edit')}>Editar</button>
        </>}
        <button type="button" className={btn+' bg-slate-100'} onClick={close}>Fechar</button>
      </> : <>
        <button type="button" disabled={busy} className={btn+' bg-slate-100'} onClick={()=>{setDraft(sale);setMode('view')}}>Cancelar</button>
        {editing?<button key="save" disabled={!valid||busy} type="submit" className={primary}>{busy?'Salvando…':'Salvar alterações'}</button>:
          <button key="delete" disabled={busy} type="button" className={btn+' bg-rose-700 text-white'} onClick={()=>save(true)}>{busy?'Excluindo…':'Confirmar exclusão'}</button>}
      </>}
    </footer>
  </form>;
}

export function SaleDetails() {
  const ref=useRef(null);
  const [sale,setSale]=useState(null);
  useEffect(()=>{
    const open=event=>{
      const selected=state.vendas.find(v=>v.id_venda===event.detail);
      if (selected && state.ready) setSale(selected);
    };
    const clear=()=>{if(!state.ready){ref.current.close();setSale(null)}};
    window.addEventListener('sale-details',open);
    window.addEventListener('points',clear);
    return ()=>{
      window.removeEventListener('sale-details',open);
      window.removeEventListener('points',clear);
    };
  },[]);
  useEffect(()=>{if(sale) ref.current.showModal()},[sale]);
  return <dialog ref={ref} aria-labelledby="sale-title" className="m-auto w-[94vw] max-w-lg rounded-2xl shadow-xl backdrop:bg-slate-900/60"
    onCancel={e=>{if(ref.current.querySelector('fieldset:disabled')) e.preventDefault()}} onClose={()=>setSale(null)}>
    {sale && <Sale sale={sale} close={()=>ref.current.close()}/>}
  </dialog>;
}
