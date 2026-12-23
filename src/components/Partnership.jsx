import { Finance } from "./Finance";
import { moneyValue } from "../features/money";
import { MoneyInput } from "./MoneyInput";
import { useEffect, useState } from 'react';
import { state, formatBRL } from '../features/common';
import { postToSheet, syncFromGoogleSheet } from '../features/sync';

const names = {daniel:'Daniel', socia:'Sócia', reserva:'Reinvestimento'};
const targets = Object.keys(names);
const money = cents => formatBRL(cents/100);
const date = day => day.split('-').reverse().join('/');
const panel = 'rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 space-y-4';
const input = 'block mt-1 border rounded-lg px-3 py-2 w-full min-w-0 text-base';
const button = 'rounded-xl bg-indigo-600 px-4 py-3 text-white font-semibold disabled:opacity-50';
const heading = 'font-bold text-lg text-slate-900';

function allocate(value, weights) {
  const parts=weights.map(w=>Math.floor(value*w/100));
  const rest=value-parts.reduce((sum,n)=>sum+n,0);
  const order=[0,1,2].sort((a,b)=>(value*weights[b])%100-(value*weights[a])%100);
  for (const i of order.slice(0,rest)) parts[i]++;
  return parts;
}

function exportLedger({fechamentos,lancamentos,hoje}) {
  const decimal = n => (n/100).toFixed(2).replace('.',',');
  const rows = [['Tipo','Início','Fim','Receita','Custo','Despesas','Resultado','Daniel %','Sócia %','Reserva %','Daniel R$','Sócia R$','Reserva R$']];
  for (const f of fechamentos) {
    rows.push(['Fechamento',date(f.inicio),date(f.fim),decimal(f.receita),decimal(f.custo),decimal(f.despesas),
      decimal(f.receita-f.custo-f.despesas),f.percentual_daniel,f.percentual_socia,100-f.percentual_daniel-f.percentual_socia,
      decimal(f.daniel),decimal(f.socia),decimal(f.reserva)]);
  }
  for (const l of lancamentos) {
    rows.push([l.centavos>0?'Saldo inicial':l.destino==='reserva'?'Uso da reserva':'Pagamento',date(l.dia),
      '','','','','','','','',...targets.map(k=>l.destino===k?decimal(l.centavos):'')]);
  }
  const csv=rows.map(row=>row.join(';')).join('\r\n');
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}));
  link.download='financeiro-'+hoje+'.csv';
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),30000);
}

function Ledger({data}) {
  const {conta,fechamentos,lancamentos,saldos,hoje}=data;
  const admin=!state.partner;
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');
  const [page,setPage]=useState('summary');
  const [filter,setFilter]=useState('');
  const channel=page==='summary'?filter:'';
  const tabs=[['summary','Resumo e despesas'],['split','Divisão e fechamento'],['payments','Saldos e pagamentos']];
  if (admin) tabs.push(['account','Acesso da sócia']);
  const [start,setStart]=useState(hoje.slice(0,8)+'01');
  const [end,setEnd]=useState(hoje);
  const [a,setA]=useState(45);
  const [b,setB]=useState(35);
  const [target,setTarget]=useState('socia');
  const weights=[Number(a),Number(b),100-a-b];
  const valid=a!=='' && b!=='' && weights.every(n=>Number.isInteger(n)&&n>=0&&n<=100);
  const inRange=day=>(!start || day>=start) && (!end || day<=end);
  const sales=state.vendas.filter(s=>{
    const source=s.operator?.startsWith('rev.')?s.operator:'direct';
    return inRange(s.data_hora.slice(0,10)) && (!channel || source===channel);
  });
  const revenue=sales.reduce((sum,s)=>sum+s.receita_centavos,0);
  const cost=sales.reduce((sum,s)=>sum+(s.custo_centavos??0),0);
  const entries=state.expenses.filter(e=>inRange(e.dia) && (!channel || channel===e.canal));
  const expenses=entries.reduce((sum,e)=>sum+e.centavos,0);
  const profit=revenue-cost-expenses;
  const missing=sales.filter(s=>s.custo_centavos==null).length;
  const shares=allocate(Math.max(0,profit),valid?weights:[45,35,20]);
  const overlap=fechamentos.some(f=>f.inicio<=end && f.fim>=start);
  const opening=lancamentos.some(l=>l.id==='saldo-inicial');
  const warning=!start||!end||end<start?'Confira o período.':
    missing?'Há vendas sem custo. Preencha em Resumo e despesas.':
    !valid?'Confira os percentuais.':overlap?'O intervalo inclui dias já fechados. Consulte o histórico.':
    end>=hoje?'Prévia em andamento. Para fechar, escolha uma data final até ontem.':
    !revenue&&!cost&&!expenses?'Sem movimentações neste período.':'';

  async function save(payload, question, form) {
    if (busy || !confirm(question)) return;
    setBusy(true);
    setMessage('');
    try {
      if (await postToSheet(payload)) {
        if (form) {
          form.reset();
          delete form.dataset.request;
        }
        await syncFromGoogleSheet();
        if (payload.action==='opening_balance') setTarget('socia');
        setMessage('Registro salvo.');
      }
    } finally {setBusy(false);}
  }
  function record(event) {
    event.preventDefault();
    const form=event.currentTarget;
    const fields=Object.fromEntries(new FormData(form));
    fields.valor=moneyValue(fields.valor);
    form.dataset.request ||= crypto.randomUUID();
    const initial=target==='anterior';
    const label=initial?'Saldo anterior da sócia':target==='reserva'?'Uso da reserva':'Pagamento a '+names[target];
    save({...fields,id:form.dataset.request,destino:initial?'socia':target,
      action:initial?'opening_balance':'distribution'},label+' de '+formatBRL(fields.valor)+' em '+date(fields.dia)+'? O registro não transfere dinheiro.',form);
  }

  return <div className="space-y-5 text-sm text-slate-700">
    <div className="flex justify-between items-center gap-2 flex-wrap">
      <h2 className="text-2xl font-bold text-slate-900">Financeiro</h2>
      <span role="status" className="text-emerald-700">{busy?'Salvando…':message}</span>
      <button onClick={()=>exportLedger(data)} className="text-indigo-700 font-semibold">Exportar fechamentos e pagamentos</button>
      <button disabled={busy} className="text-indigo-700 font-semibold" onClick={()=>syncFromGoogleSheet()}>Atualizar</button>
    </div>
    <nav className="flex flex-wrap gap-1 rounded-xl bg-slate-200 p-1" aria-label="Seções do financeiro">
      {tabs.map(([key,title])=><button key={key} aria-pressed={page===key}
        onClick={()=>{setPage(key);setMessage('')}}
        className={'flex-auto rounded-lg px-3 py-2.5 font-semibold '+(page===key?'bg-white shadow-sm text-indigo-700':'text-slate-600 hover:bg-slate-50')}>
        {title}
      </button>)}
    </nav>
    {(page==='summary'||page==='split') && <div className="flex flex-wrap items-end gap-3">
      <div className="grid grid-cols-2 gap-3 w-full sm:w-auto">
        <label>De<input className={input} type="date" value={start} onChange={e=>setStart(e.target.value)}/></label>
        <label>Até<input className={input} type="date" value={end} onChange={e=>setEnd(e.target.value)}/></label>
      </div>
      {page==='summary' && <label className="min-w-0">Canal
        <select className={input} value={filter} onChange={e=>setFilter(e.target.value)}>
          <option value="">Todos os canais</option><option value="direct">Vendas diretas</option>
          {state.points.map(p=><option key={p.login} value={p.login}>{p.nome} · {p.login}</option>)}
        </select>
      </label>}
      <button className="py-2 text-indigo-700 font-semibold" onClick={()=>{setStart(hoje);setEnd(hoje)}}>Hoje</button>
      <button className="py-2 text-indigo-700 font-semibold" onClick={()=>{setStart(hoje.slice(0,8)+'01');setEnd(hoje)}}>Este mês</button>
      {page==='summary' && <button className="py-2 text-indigo-700 font-semibold" onClick={()=>{setStart('');setEnd('');setFilter('')}}>Todo o histórico</button>}
    </div>}
    {page==='summary' && (start && end && start>end ? <p role="alert">Confira as datas do período.</p> :
      <Finance report={{sales,expenses:entries,channel,from:start,to:end,revenue,cost,spent:expenses,profit}}/>)}
    {page==='split' && <>
    <div className={panel}>
      <h3 className={heading}>Divisão do lucro · Todos os canais</h3>
      <div className="grid gap-2 grid-cols-2 md:grid-cols-4">
        {[['Receita própria',revenue],['Produtos',missing?null:cost],['Despesas',expenses],['Resultado',missing?null:profit]].map(([k,v])=>
          <div key={k} className="bg-slate-50 rounded-xl p-3">{k}<strong className="block text-lg">{v==null?'Pendente':money(v)}</strong></div>)}
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {targets.map((key,i)=><label key={key}>{names[key]} (%)
          <input className={input} type="number" min="0" max="100" readOnly={!admin||i===2}
            value={i===0?a:i===1?b:weights[2]} onChange={e=>i===0?setA(e.target.value):setB(e.target.value)}/>
          <strong className="block mt-2 text-base">{valid&&!missing?money(shares[i]):'—'}</strong>
        </label>)}
      </div>
      <p>A prévia usa 45%, 35% e 20% por padrão. Os percentuais confirmados ficam em Fechamentos. A divisão considera apenas lucro positivo. Prejuízos ficam no histórico do período e não são compensados automaticamente no próximo.</p>
      {warning && <p className="text-amber-800">{warning}</p>}
      {admin && <button className={button} disabled={busy||!!warning} onClick={()=>save({
        action:'close_period',inicio:start,fim:end,daniel:+a,socia:+b,totais:[revenue,cost,expenses]},
        'Fechar de '+date(start)+' a '+date(end)+'? Daniel '+money(shares[0])+', sócia '+money(shares[1])+', reserva '+money(shares[2])+'. O fechamento é definitivo e bloqueia alterações de despesas nesse período.')}>Fechar período</button>}
    </div>
    <div className={panel}>
      <h3 className={heading}>Fechamentos</h3>
      {!fechamentos.length && <p>Nenhum período fechado.</p>}
      {fechamentos.map(f=><details key={f.inicio} className="border-t pt-3">
        <summary className="cursor-pointer font-semibold">{date(f.inicio)} a {date(f.fim)} · Resultado {money(f.receita-f.custo-f.despesas)}</summary>
        <p>Receita {money(f.receita)} · Produtos {money(f.custo)} · Despesas {money(f.despesas)}</p>
        <p>Daniel ({f.percentual_daniel}%) {money(f.daniel)} · Sócia ({f.percentual_socia}%) {money(f.socia)} · Reserva ({100-f.percentual_daniel-f.percentual_socia}%) {money(f.reserva)}</p>
      </details>)}
    </div>
    </>}
    {page==='payments' && <>
      <h3 className={heading}>Saldos acumulados</h3>
    <div className="grid gap-3 sm:grid-cols-3">
      {targets.map(key=>{
        const paid=-lancamentos.filter(l=>l.destino===key&&l.centavos<0).reduce((sum,l)=>sum+l.centavos,0);
        return <div key={key} className={panel}>
          <strong>{names[key]} · {key==='reserva'?'reservado':'a pagar'}</strong>
          <div className="text-2xl font-bold text-indigo-700">{money(saldos[key])}</div>
          <p>{key==='reserva'?'Utilizado':'Pago'} {money(paid)} · Total {money(paid+saldos[key])}</p>
        </div>;
      })}
    </div>
    <p>Os saldos incluem os períodos fechados e o saldo anterior informado. Repasses de revendedores podem ainda estar a receber. Confira o caixa antes de pagar.</p>
    {admin && <details className={panel}>
      <summary className="font-semibold cursor-pointer text-indigo-700">Registrar pagamento, uso da reserva ou saldo anterior</summary>
      <label className="block">Tipo de lançamento
        <select className={input} value={target} onChange={e=>setTarget(e.target.value)}>
          <option value="socia">Pagamento à sócia</option><option value="daniel">Retirada de Daniel</option>
          <option value="reserva">Uso da reserva</option>
          {!opening && <option value="anterior">Saldo anterior da sócia</option>}
        </select>
      </label>
      {target==='anterior' && <p>Informe uma única vez o que ainda deve pelo acordo de 25%. Exclua essas vendas dos novos fechamentos. Confira o valor antes de confirmar.</p>}
      <form key={target} onSubmit={record} onInput={e=>{delete e.currentTarget.dataset.request}} className="grid sm:grid-cols-2 gap-3">
        <label>Valor (R$)<MoneyInput className={input} name="valor" min="0.01" max={target==='anterior'?undefined:saldos[target]/100} required/></label>
        <label>Data<input className={input} name="dia" type="date" required max={hoje} defaultValue={hoje}/></label>
        <label>Observação<input className={input} name="nota" maxLength={200}/></label>
        <button className={button+' self-end'} disabled={busy || (target!=='anterior'&&!saldos[target])}>Registrar</button>
      </form>
      <p>Pagamentos parciais reduzem o saldo pendente. Nenhum lançamento aqui reduz o lucro novamente.</p>
    </details>}
    <div className={panel}>
      <h3 className={heading}>Extrato de pagamentos e reserva</h3>
      {!lancamentos.length && <p>Nenhum lançamento.</p>}
      {lancamentos.map(l=><div key={l.id} className="flex justify-between border-t pt-3 gap-2">
        <div>{date(l.dia)} · {l.id==='saldo-inicial'?'Saldo anterior da sócia':names[l.destino]}<small className="block">{l.nota}</small></div>
        <strong>{money(l.centavos)}</strong>
      </div>)}
    </div>
    </>}
    {admin && page==='account' && <details open className={panel}>
      <summary className="font-semibold cursor-pointer text-indigo-700">Acesso da sócia · {conta ? conta.ativo?'Ativo':'Inativo':'Criar conta'}</summary>
      <p>Usuário <strong>socio.comercial</strong>. Pode vender no PDV e consultar vendas, despesas e divisão do lucro. Apenas o administrador altera os fechamentos e registra pagamentos.</p>
      <form key={String(conta?.ativo)} className="grid gap-3" onSubmit={e=>{
        e.preventDefault();
        const form=e.currentTarget;
        save({action:'partner_account',senha:form.elements.senha.value,ativo:form.elements.ativo.checked},
          'Salvar a conta socio.comercial e encerrar as sessões anteriores da sócia?',form);
      }}>
        <label>{conta?'Nova senha (deixe vazia para manter)':'Senha inicial'}<input className={input} name="senha" type="password" autoComplete="new-password" minLength={12} maxLength={256} required={!conta} placeholder="Mínimo de 12 caracteres"/></label>
        <label><input name="ativo" type="checkbox" defaultChecked={!conta||!!conta.ativo}/> Conta ativa</label>
        <button disabled={busy} className={button}>Salvar acesso</button>
      </form>
    </details>}
  </div>;
}

export function Partnership() {
  const [data,setData]=useState(null);
  useEffect(()=>{
    const refresh=()=>setData(state.ledger);
    window.addEventListener('points',refresh);
    return ()=>window.removeEventListener('points',refresh);
  },[]);
  return <section className="hidden" id="view-financeiro">{data && <Ledger data={data}/>}</section>;
}
