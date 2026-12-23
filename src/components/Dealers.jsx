import { moneyValue } from "../features/money";
import { MoneyInput } from "./MoneyInput";
import { useEffect, useState } from 'react';
import { state, formatBRL } from '../features/common';
import { postToSheet, syncFromGoogleSheet } from '../features/sync';

const input = 'block w-full rounded-lg border border-slate-300 bg-white p-2 mt-1 text-sm';
const button = 'rounded-lg bg-indigo-600 text-white px-4 py-2 font-semibold disabled:opacity-50';
const card = 'p-4 rounded-2xl border bg-white space-y-3';

function Account({ point, submit, busy }) {
  return <details className={card}>
    <summary className="font-bold cursor-pointer text-indigo-700">{point ? 'Editar conta e Pix' : '+ Novo revendedor'}</summary>
    <form className="grid gap-3 sm:grid-cols-2" onSubmit={submit}>
      <input type="hidden" name="action" value={point ? 'edit_dealer' : 'create_dealer'} />
      <label>Login (ex. rev.central)
        <input className={input} name="login" defaultValue={point?.login ?? 'rev.'} readOnly={!!point} required pattern="rev\.[a-z0-9_\-]{2,56}" />
      </label>
      <label>Nome do ponto<input className={input} name="nome" defaultValue={point?.nome} required maxLength={200}/></label>
      <label>Chave Pix do vendedor<input className={input} name="chave" defaultValue={point?.chave} required maxLength={77} placeholder="Chave aleatória, e-mail, CPF/CNPJ ou +55…"/></label>
      <label>Titular do Pix<input className={input} name="titular" defaultValue={point?.titular} required maxLength={25}/></label>
      <label>Cidade<input className={input} name="cidade" defaultValue={point?.cidade} required maxLength={15}/></label>
      <label>{point ? 'Nova senha (opcional)' : 'Senha (mínimo 12 caracteres)'}
        <input className={input} name="senha" type="password" autoComplete="new-password" minLength={12} maxLength={256} required={!point}/>
      </label>
      {point && <label><input type="checkbox" name="ativo" defaultChecked={!!point.ativo}/> Conta ativa · salvar encerra as sessões</label>}
      <button className={button} disabled={busy}>Salvar conta</button>
    </form>
  </details>;
}

function Statement({ point, submit, busy }) {
  const [kind, setKind] = useState('Entrega');
  const history = point.historico;
  const payments = -history.filter(m => m.tipo === 'Acerto').reduce((s,m) => s+m.centavos,0);
  const sales = state.vendas.filter(s => s.operator === point.login);
  const revenue = sales.reduce((s,v) => s+Math.round(v.total_final*100),0);
  const due = payments + point.saldo;
  const products = state.produtos.filter(p => kind === 'Entrega' ? p.revenda : point.estoque[p.id]>0);
  const stock = new Map();
  for (const m of history) {
    if (!m.produto) continue;
    if (!stock.has(m.produto)) stock.set(m.produto,{name:m.descricao, Entrega:0, Venda:0, Devolução:0});
    stock.get(m.produto)[m.tipo] += Math.abs(m.qtd);
  }
  return <>
    <div className="grid grid-cols-2 lg:grid-cols-5 gap-2">
      {Object.entries({'A repassar':point.saldo,'Já pago':payments,'Repasse total':due,'Vendas':revenue,'Margem bruta':revenue-due}).map(([k,v]) =>
        <div key={k} className="bg-white border p-3 rounded-xl">{k}<strong className="block text-lg text-indigo-800">{formatBRL(v/100)}</strong></div>)}
    </div>
    {state.dealer ? <p>Pix de {point.titular} · {point.chave}</p> : <>
      <Account point={point} submit={submit} busy={busy}/>
      <form onSubmit={submit} className={card}>
        <h3 className="font-bold">Registrar movimentação</h3>
        <input type="hidden" name="action" value="movement"/>
        <input type="hidden" name="login" value={point.login}/>
        <div className="grid gap-3 sm:grid-cols-3">
          <label>Operação<select className={input} name="tipo" value={kind} onChange={e=>setKind(e.target.value)}>
            <option>Entrega</option><option>Devolução</option><option>Acerto</option>
          </select></label>
          {kind === 'Acerto' ? <label>Valor recebido (R$)<MoneyInput className={input} name="valor" min="0.01" max={point.saldo/100} required/></label> :
            <><label>Produto<select key={kind} className={input} name="produto" required>
              <option value="">Selecione</option>
              {products.map(p=><option key={p.id} value={p.id}>{p.descricao} · {formatBRL(p.revenda)} · saldo {point.estoque[p.id]||0}</option>)}
            </select></label>
            <label>Quantidade<input className={input} name="qtd" type="number" min="1" max="10000" required/></label></>}
        </div>
        {kind==='Entrega' && <p>Para incluir um produto, preencha o preço de revenda em Produtos e Categorias.</p>}
        <button className={button} disabled={busy}>Registrar {kind.toLowerCase()}</button>
      </form>
    </>}
    <div className={card+' overflow-x-auto'}>
      <h3 className="font-bold">Estoque consignado</h3>
      <table className="w-full text-right whitespace-nowrap"><thead><tr>{['Produto','Entregues','Vendidos','Devolvidos','Saldo'].map(h=><th className="p-2" key={h}>{h}</th>)}</tr></thead>
        <tbody>{Array.from(stock,([id,s])=><tr className="border-t" key={id}><td className="py-2">{s.name}</td><td>{s.Entrega}</td><td>{s.Venda}</td><td>{s.Devolução}</td><td>{point.estoque[id]}</td></tr>)}</tbody>
      </table>
      {!history.length && <p>Sem movimentações.</p>}
    </div>
    <div className={card}>
      <h3 className="font-bold">Extrato de estoque e repasses</h3>
      {history.map(m=><div className="border-t pt-2 flex justify-between gap-2" key={m.id}>
        <div>{m.tipo} {m.produto && `· ${Math.abs(m.qtd)} × ${m.descricao}`}
          <small className="block text-slate-500 break-all">{new Date(m.momento).toLocaleString('pt-BR')} {m.venda}</small></div>
        {!!m.centavos && <strong className="shrink-0">{formatBRL(m.centavos/100)}</strong>}
      </div>)}
    </div>
  </>;
}

export function Dealers() {
  const [points,setPoints] = useState([]);
  const [login,setLogin] = useState('');
  const [busy,setBusy] = useState(false);
  useEffect(()=>{
    const refresh = () => setPoints(state.points);
    window.addEventListener('points',refresh);
    return ()=>window.removeEventListener('points',refresh);
  },[]);
  const point = points.find(p=>p.login===login) || points[0];
  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const form=event.currentTarget;
    const data=Object.fromEntries(new FormData(form));
    if(data.valor) data.valor=moneyValue(data.valor);
    data.ativo=!!data.ativo;
    if (data.qtd) data.qtd=Number(data.qtd);
    if (data.action==='movement') {
      const detail=data.valor ? formatBRL(data.valor) : data.qtd+' × '+form.elements.produto.selectedOptions[0].text;
      if (!confirm(`${point.nome} · ${data.tipo}\n${detail}\nConfirmar registro?`)) return;
      data.request_id=crypto.randomUUID();
    }
    setBusy(true);
    try {
      if (await postToSheet(data)) {
        setLogin(data.login);
        form.reset();
        if (form.closest('details')) form.closest('details').open=false;
        await syncFromGoogleSheet();
      }
    } finally { setBusy(false); }
  }
  return <section id="view-revendas" className="hidden space-y-4 text-sm text-slate-700">
    <div className="flex justify-between items-center">
      <h2 className="text-xl font-bold">{state.dealer ? point?.nome : 'Revendedores'}</h2>
      <button onClick={syncFromGoogleSheet} className="text-indigo-700 font-semibold">Atualizar</button>
    </div>
    {!state.dealer && <><Account submit={submit} busy={busy}/>
      {!!points.length && <label className="block">Ponto de revenda<select className={input} value={point.login} onChange={e=>setLogin(e.target.value)}>
        {points.map(p=><option key={p.login} value={p.login}>{p.nome} · {p.login} · {formatBRL(p.saldo/100)} {p.ativo?'':'(inativo)'}</option>)}
      </select></label>}</>}
    {point && <Statement key={JSON.stringify([point.login,point.nome,point.ativo,point.chave,point.titular,point.cidade])} point={point} submit={submit} busy={busy}/>}
  </section>;
}
