import { useEffect, useState } from 'react';
import { formatBRL, state } from '../features/common';
import { postToSheet, syncFromGoogleSheet } from '../features/sync';

const brl = cents => formatBRL(cents / 100);
const field = 'mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2';
const button = 'rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white disabled:opacity-50';
const today = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Fortaleza' }).format(new Date());

export function Finance() {
  const [report, setReport] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const refresh = event => setReport(event.detail);
    window.addEventListener('finance',refresh);
    return () => window.removeEventListener('finance',refresh);
  },[]);
  if (!report) return null;
  const {sales, expenses, channel, from, to} = report;
  const revenue = sales.reduce((sum,v)=>sum+v.receita_centavos,0);
  const missing = sales.flatMap(v=>v.itens.filter(i=>i.custo_centavos==null).map(item=>({v,item})));
  const cost = sales.reduce((sum,v)=>sum+v.itens.reduce((s,i)=>s+(i.custo_centavos??0)*i.qtd,0),0);
  const spent = expenses.reduce((sum,e)=>sum+e.centavos,0);
  const profit = revenue-cost-spent;
  const complete = !missing.length;
  const points = [{login:'direct',nome:'Vendas diretas'}, ...state.points];
  async function save(payload, form) {
    if (busy) return;
    setBusy(true);
    try {
      if (await postToSheet(payload)) {
        if (form) {
          form.reset();
          form.closest("dialog").close();
          delete form.dataset.request;
        }
        await syncFromGoogleSheet();
        if (payload.action==='save_expense' && ((from && payload.dia<from) || (to && payload.dia>to) ||
            (channel && channel!==payload.canal))) alert('Despesa salva fora dos filtros atuais.');
      }
    } finally { setBusy(false); }
  }
  function submitExpense(event) {
    event.preventDefault();
    const form = event.currentTarget;
    form.dataset.request ||= crypto.randomUUID();
    save({action:'save_expense', id:form.dataset.request, ...Object.fromEntries(new FormData(form))},form);
  }
  return <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4 text-sm text-slate-700">
    <div className="flex items-center justify-between gap-2 flex-wrap">
      <h2 className="font-bold text-lg text-slate-900">Resultado do período</h2>
      {!state.partner && <button className={button} onClick={()=>document.getElementById('expense-form').showModal()}>+ Lançar despesa</button>}
    </div>
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
      {[['Sua receita',revenue],[complete?'Custo dos produtos':'Custo informado',cost],['Despesas',spent],
        [complete?(profit<0?'Prejuízo':'Lucro'):'Resultado pendente',complete?profit:null]].map(([title,value],idx)=>
        <div key={title} className={'rounded-xl p-3 '+(idx!==3?'bg-slate-50':!complete?'bg-amber-50 text-amber-900':profit<0?'bg-rose-50 text-rose-800':'bg-emerald-50 text-emerald-800')}>
          {title}<strong className="block text-lg break-words">{value===null?'—':brl(value)}</strong>
        </div>)}
    </div>
    <p className="text-xs text-slate-500">Sua receita soma as vendas diretas com desconto e os repasses devidos nas revendas. Os acertos não entram de novo. O resultado considera apenas os custos e as despesas lançados.</p>
    {!complete && state.partner && <p>O administrador precisa preencher custos pendentes.</p>}
    {!complete && !state.partner && <details className="bg-amber-50 p-3 rounded-xl">
      <summary className="cursor-pointer font-semibold text-amber-900">Faltam custos em {missing.length} {missing.length===1?'item':'itens'} · Preencher</summary>
      <p className="mt-2">Informe o custo por unidade na data da venda. Use zero somente se o item não teve custo.</p>
      {missing.map(({v,item})=><form key={v.id_venda+':'+item.linha} className="flex flex-wrap items-end gap-2 border-t mt-3 pt-3" onSubmit={event=>{
        event.preventDefault();
        const custo = event.currentTarget.elements.custo.value;
        if (confirm('Fixar custo unitário de '+formatBRL(custo)+' para '+item.descricao+' nesta venda?')) save({action:'fill_cost',venda:v.id_venda,linha:item.linha,custo});
      }}>
        <div className="flex-1 min-w-40">{item.qtd} × {item.descricao}<small className="block">{new Date(v.data_hora).toLocaleString('pt-BR')} · {v.operator} · #{v.id_venda.slice(0,8)}</small></div>
        <label className="w-32">Custo un. (R$)<input className={field} type="number" min="0" step="0.01" name="custo" required/></label>
        <button disabled={busy} className={button}>Salvar</button>
      </form>)}
    </details>}
    <details>
      <summary className="cursor-pointer text-indigo-700 font-semibold">Despesas do período ({expenses.length})</summary>
      {expenses.map(e=><div key={e.id} className="mt-3 border-t pt-3 flex flex-wrap items-center gap-3">
        <div className="flex-1 min-w-36 break-words">{e.descricao}<small className="block text-slate-500">{e.dia.split('-').reverse().join('/')} · {e.categoria} · {points.find(p=>p.login===e.canal)?.nome}</small></div>
        <strong>{brl(e.centavos)}</strong>
        {!state.partner && <button disabled={busy} className="text-rose-700" onClick={()=>{if(confirm('Cancelar a despesa '+e.descricao+' de '+brl(e.centavos)+'?')) save({action:'cancel_expense',id:e.id});}}>Cancelar</button>}
      </div>)}
      {!expenses.length && <p className="mt-2">Nenhuma despesa neste período e canal.</p>}
    </details>
    {!state.partner && <dialog id="expense-form" className="m-auto rounded-2xl w-[92vw] max-w-md p-5 backdrop:bg-slate-900/60" aria-labelledby="expense-title">
      <form key={channel+from+to} onSubmit={submitExpense} onInput={e=>{delete e.currentTarget.dataset.request}} className="grid gap-4">
        <h3 className="text-lg font-bold" id="expense-title">Lançar despesa</h3>
        <label>Descrição<input className={field} required name="descricao" maxLength={200} placeholder="Ex. Inscrição na Feira da Praça"/></label>
        <div className="grid grid-cols-2 gap-2">
          <label>Data<input className={field} type="date" required name="dia" defaultValue={from && from===to?from:today()}/></label>
          <label>Valor (R$)<input className={field} type="number" step="0.01" min="0.01" required name="valor" placeholder="0,00"/></label>
        </div>
        <label>Categoria<select name="categoria" className={field}>{['Taxa de feira','Transporte','Alimentação','Embalagens','Taxas de pagamento','Publicidade','Outros'].map(k=><option key={k}>{k}</option>)}</select></label>
        <label>Canal<select name="canal" className={field} defaultValue={channel||'direct'}>{points.map(p=><option key={p.login} value={p.login}>{p.nome}</option>)}</select></label>
        <p className="text-xs text-slate-500">Evite lançar aqui valores já incluídos no custo dos produtos.</p>
        <div className="flex justify-between"><button type="button" onClick={e=>e.target.closest('dialog').close()}>Voltar</button>
          <button className={button} disabled={busy}>Salvar despesa</button></div>
      </form>
    </dialog>}
  </div>;
}
