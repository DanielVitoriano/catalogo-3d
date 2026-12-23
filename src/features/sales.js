import { parseNumberBR, formatBRL, state, escapeHtmlAttr } from "./common.js";

const salesAccordionState = {
  months: {},
  days: {},
  initialized: false
};

export function extractSaleDateParts(venda) {
  const raw = String(venda.data_hora || venda.data || '').trim();
  let year = '0000';
  let month = '00';
  let day = '00';
  let timePart = venda.hora ? String(venda.hora).trim() : '';

  const brMatch = raw.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}:\d{2}(?::\d{2})?))?/);
  const isoMatch = raw.match(/(\d{4})-(\d{1,2})-(\d{1,2})(?:[T\s]+(\d{1,2}:\d{2}(?::\d{2})?))?/);

  if (brMatch) {
    day = brMatch[1].padStart(2, '0');
    month = brMatch[2].padStart(2, '0');
    year = brMatch[3];
    if (brMatch[4]) timePart = brMatch[4];
  } else if (isoMatch) {
    year = isoMatch[1];
    month = isoMatch[2].padStart(2, '0');
    day = isoMatch[3].padStart(2, '0');
    if (isoMatch[4]) timePart = isoMatch[4];
  } else {
    const parsed = new Date(raw);
    if (!Number.isNaN(parsed.getTime())) {
      year = String(parsed.getFullYear());
      month = String(parsed.getMonth() + 1).padStart(2, '0');
      day = String(parsed.getDate()).padStart(2, '0');
      timePart = parsed.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    }
  }

  const monthKey = `${year}-${month}`;
  const dayKey = `${year}-${month}-${day}`;
  const monthNames = {
    '01': 'Janeiro', '02': 'Fevereiro', '03': 'Março', '04': 'Abril',
    '05': 'Maio', '06': 'Junho', '07': 'Julho', '08': 'Agosto',
    '09': 'Setembro', '10': 'Outubro', '11': 'Novembro', '12': 'Dezembro'
  };

  const monthLabel = monthNames[month] ? `${monthNames[month]} / ${year}` : (raw || 'Sem data');
  const dayLabel = (day !== '00' && month !== '00' && year !== '0000') ? `${day}/${month}/${year}` : (raw || 'Data não informada');

  return {
    monthKey,
    monthLabel,
    dayKey,
    dayLabel,
    displayDateTime: timePart ? `${dayLabel} ${timePart}` : (raw || '-')
  };
}

export function extractSaleItemsCount(venda) {
  if (Array.isArray(venda.itens)) {
    const sumArr = venda.itens.reduce((acc, it) => acc + (parseInt(it.qtd, 10) || 1), 0);
    if (sumArr > 0) return sumArr;
  }

  const resumo = String(venda.itens_resumo || '').trim();
  if (!resumo) return 0;

  const qtyMatches = [...resumo.matchAll(/(?:^|[,;|])\s*(\d+)\s*[xX]\s+/g)];
  if (qtyMatches.length > 0) {
    return qtyMatches.reduce((acc, m) => acc + (parseInt(m[1], 10) || 0), 0);
  }

  const parenMatches = [...resumo.matchAll(/\((\d+)\s*(?:un|und|pc|pcs|itens?)?\)/gi)];
  if (parenMatches.length > 0) {
    return parenMatches.reduce((acc, m) => acc + (parseInt(m[1], 10) || 0), 0);
  }

  return resumo.split(',').filter(part => part.trim().length > 0).length;
}

export function toggleSalesMonth(monthKey) {
  salesAccordionState.months[monthKey] = !salesAccordionState.months[monthKey];
  renderSalesTable();
}

export function toggleSalesDay(dayKey) {
  salesAccordionState.days[dayKey] = !salesAccordionState.days[dayKey];
  renderSalesTable();
}

export function setAllSalesGroupsExpanded(expanded) {
  state.vendas.forEach(v => {
    const parts = extractSaleDateParts(v);
    salesAccordionState.months[parts.monthKey] = expanded;
    salesAccordionState.days[parts.dayKey] = expanded;
  });
  salesAccordionState.initialized = true;
  renderSalesTable();
}

function filteredSales() {
  const select = document.getElementById('sales-operator');
  const previous = select.value;
  document.getElementById('operator-label').hidden = (!state.consign && !state.partner) || !!state.dealer;
  select.replaceChildren(new Option('Todos',''),new Option('Vendas diretas','direct'),
    ...state.points.map(p=>new Option(p.nome+' · '+p.login,p.login)));
  select.value = previous;
  const from = document.getElementById('sales-from').value;
  const to = document.getElementById('sales-to').value;
  return state.vendas.filter(v=>{
    const day = String(v.data_hora || "").slice(0,10);
    const channel = state.points.some(p=>p.login===v.operator) ? v.operator : 'direct';
    return (state.dealer || !select.value || select.value===channel) && (!from || day>=from) && (!to || day<=to);
  });
}

export function renderSalesTable() {
  const container = document.getElementById('sales-history-tree');
  const vendasList = filteredSales();
  const channel = document.getElementById('sales-operator').value;
  const from = document.getElementById('sales-from').value;
  const to = document.getElementById('sales-to').value;
  const expenses = state.expenses?.filter(e => (!channel || channel===e.canal) &&
    (!from || e.dia>=from) && (!to || e.dia<=to));
  window.dispatchEvent(new CustomEvent('finance', {
    detail: expenses ? { sales:vendasList, expenses, channel, from, to } : null
  }));

  if (vendasList.length === 0) {
    container.innerHTML = `
      <div class="py-10 px-4 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl">
        Nenhuma venda encontrada na aba "vendas".
      </div>
    `;
    document.getElementById('stat-total-revenue').textContent = 'R$ 0,00';
    document.getElementById('stat-total-sales').textContent = '0';
    document.getElementById('stat-avg-ticket').textContent = 'R$ 0,00';
    return;
  }

  let totalRev = 0;
  const monthsMap = new Map();

  vendasList.forEach(v => {
    const val = parseNumberBR(v.total_final);
    const desc = parseNumberBR(v.desconto);
    const itemsCount = extractSaleItemsCount(v);
    const parts = extractSaleDateParts(v);
    totalRev += val;

    if (!salesAccordionState.initialized) {
      salesAccordionState.months[parts.monthKey] = true;
      salesAccordionState.days[parts.dayKey] = true;
    } else {
      if (salesAccordionState.months[parts.monthKey] === undefined) salesAccordionState.months[parts.monthKey] = true;
      if (salesAccordionState.days[parts.dayKey] === undefined) salesAccordionState.days[parts.dayKey] = true;
    }

    if (!monthsMap.has(parts.monthKey)) {
      monthsMap.set(parts.monthKey, {
        monthKey: parts.monthKey,
        monthLabel: parts.monthLabel,
        salesCount: 0,
        itemsCount: 0,
        totalAmount: 0,
        daysMap: new Map()
      });
    }

    const monthObj = monthsMap.get(parts.monthKey);
    monthObj.salesCount += 1;
    monthObj.itemsCount += itemsCount;
    monthObj.totalAmount += val;

    if (!monthObj.daysMap.has(parts.dayKey)) {
      monthObj.daysMap.set(parts.dayKey, {
        dayKey: parts.dayKey,
        dayLabel: parts.dayLabel,
        salesCount: 0,
        itemsCount: 0,
        totalAmount: 0,
        sales: []
      });
    }

    const dayObj = monthObj.daysMap.get(parts.dayKey);
    dayObj.salesCount += 1;
    dayObj.itemsCount += itemsCount;
    dayObj.totalAmount += val;
    dayObj.sales.push({
      raw: v,
      val,
      desc,
      itemsCount,
      displayDateTime: parts.displayDateTime
    });
  });

  salesAccordionState.initialized = true;

  const sortedMonths = Array.from(monthsMap.values()).sort((a, b) => b.monthKey.localeCompare(a.monthKey));

  container.innerHTML = sortedMonths.map(m => {
    const isMonthOpen = Boolean(salesAccordionState.months[m.monthKey]);
    const sortedDays = Array.from(m.daysMap.values()).sort((a, b) => b.dayKey.localeCompare(a.dayKey));

    const daysHtml = sortedDays.map(d => {
      const isDayOpen = Boolean(salesAccordionState.days[d.dayKey]);

      const rowsHtml = d.sales.map(({ raw, val, desc, itemsCount, displayDateTime }) => `
        <tr data-action="saleDetails" data-arg0="${escapeHtmlAttr(raw.id_venda)}" class="cursor-pointer hover:bg-indigo-50 focus-within:bg-indigo-50">
          <td class="py-3 px-4">
            <button type="button" class="font-semibold text-indigo-700 underline underline-offset-2">Ver detalhes</button>
            <span class="font-bold text-slate-800 block">${escapeHtmlAttr(raw.operator)} · ${escapeHtmlAttr(raw.id_venda || '-')}</span>
            <span class="text-[11px] text-slate-400">${escapeHtmlAttr(displayDateTime)}</span>
          </td>
          <td class="py-3 px-4 text-slate-700">${escapeHtmlAttr(raw.itens_resumo || '-')}</td>
          <td class="py-3 px-4 text-center font-bold text-slate-800">${itemsCount}</td>
          <td class="py-3 px-4"><span class="px-2 py-0.5 rounded bg-slate-100 font-semibold">${escapeHtmlAttr(raw.forma_pagamento || '-')}</span></td>
          <td class="py-3 px-4 text-slate-500">${formatBRL(desc)}</td>
          <td class="py-3 px-4 text-right font-extrabold text-emerald-600">${formatBRL(val)}
            ${state.expenses ? '<small class="block text-slate-500">'+(raw.custo_centavos==null ? 'Custo pendente' : 'Lucro bruto '+formatBRL((raw.receita_centavos-raw.custo_centavos)/100))+'</small>' : ''}
          </td>
        </tr>
      `).join('');

      return `
        <div class="border border-slate-200 rounded-xl bg-white overflow-hidden">
          <button
            type="button"
            data-action="toggleSalesDay" data-arg0="${escapeHtmlAttr(d.dayKey)}"
            class="w-full px-4 py-3 bg-slate-50 hover:bg-slate-100/80 flex flex-wrap items-center justify-between gap-2 text-left transition"
          >
            <div class="flex items-center gap-2.5">
              <i class="fa-solid ${isDayOpen ? 'fa-chevron-down' : 'fa-chevron-right'} text-xs text-slate-500 w-3"></i>
              <span class="font-bold text-xs sm:text-sm text-slate-800">Dia ${escapeHtmlAttr(d.dayLabel)}</span>
            </div>
            <div class="flex flex-wrap items-center gap-2 text-xs">
              <span class="px-2.5 py-0.5 rounded-full bg-slate-200/80 text-slate-700 font-semibold">
                ${d.salesCount} ${d.salesCount === 1 ? 'venda' : 'vendas'}
              </span>
              <span class="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-bold">
                ${d.itemsCount} ${d.itemsCount === 1 ? 'item' : 'itens'}
              </span>
              <span class="font-extrabold text-emerald-600">
                ${formatBRL(d.totalAmount)}
              </span>
            </div>
          </button>

          ${isDayOpen ? `
            <div class="overflow-x-auto border-t border-slate-200">
              <table class="w-full text-left border-collapse text-xs">
                <thead>
                  <tr class="bg-white border-b border-slate-100 text-slate-400 uppercase text-[11px]">
                    <th class="py-2.5 px-4">ID / Horário</th>
                    <th class="py-2.5 px-4">Itens Vendidos</th>
                    <th class="py-2.5 px-4 text-center">Qtd. Itens</th>
                    <th class="py-2.5 px-4">Pagamento</th>
                    <th class="py-2.5 px-4">Desconto</th>
                    <th class="py-2.5 px-4 text-right">Valor da Venda</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                  ${rowsHtml}
                </tbody>
              </table>
            </div>
          ` : ''}
        </div>
      `;
    }).join('');

    return `
      <div class="border border-slate-200 rounded-2xl bg-slate-50/40 overflow-hidden">
        <button
          type="button"
          data-action="toggleSalesMonth" data-arg0="${escapeHtmlAttr(m.monthKey)}"
          class="w-full px-4 sm:px-5 py-3.5 bg-slate-900 hover:bg-slate-800 text-white flex flex-wrap items-center justify-between gap-3 text-left transition"
        >
          <div class="flex items-center gap-2.5">
            <i class="fa-solid ${isMonthOpen ? 'fa-chevron-down' : 'fa-chevron-right'} text-xs text-indigo-400 w-3"></i>
            <span class="font-extrabold text-sm tracking-tight">${escapeHtmlAttr(m.monthLabel)}</span>
          </div>
          <div class="flex flex-wrap items-center gap-2 text-xs">
            <span class="px-2.5 py-1 rounded-full bg-white/10 text-slate-100 font-semibold">
              ${m.salesCount} ${m.salesCount === 1 ? 'venda' : 'vendas'}
            </span>
            <span class="px-2.5 py-1 rounded-full bg-indigo-500/20 text-indigo-200 font-bold">
              ${m.itemsCount} ${m.itemsCount === 1 ? 'item' : 'itens'}
            </span>
            <span class="px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 font-extrabold">
              ${formatBRL(m.totalAmount)}
            </span>
          </div>
        </button>

        ${isMonthOpen ? `
          <div class="p-3 sm:p-4 space-y-3">
            ${daysHtml}
          </div>
        ` : ''}
      </div>
    `;
  }).join('');

  document.getElementById('stat-total-revenue').textContent = formatBRL(totalRev);
  document.getElementById('stat-total-sales').textContent = vendasList.length;
  document.getElementById('stat-avg-ticket').textContent = formatBRL(totalRev / vendasList.length);
}

export function exportSalesCSV() {
  const filtered = filteredSales();
  if (!filtered.length) return alert('Nenhuma venda para exportar.');
  const headers = ['Operador', 'ID Venda', 'Data e Hora', 'Itens', 'Subtotal', 'Desconto', 'Total', 'Pagamento', 'Observacoes'];
  const rows = filtered.map(v => [v.operator || "", v.id_venda, v.data_hora, v.itens_resumo, v.subtotal,
    v.desconto, v.total_final, v.forma_pagamento, v.observacoes]);
  if (state.expenses) {
    headers.push('Receita própria', 'Custo dos produtos', 'Lucro bruto');
    filtered.forEach((v,i) => rows[i].push(v.receita_centavos/100, v.custo_centavos==null?'':v.custo_centavos/100,
      v.custo_centavos==null?'':(v.receita_centavos-v.custo_centavos)/100));
  }
  function quoteCell(value) {
    let text = String(value ?? '');
    if (typeof value === 'string' && /^(?:\s*[=+@＝＋＠\-－]|[\t\r\n])/.test(text)) {
      text = "'" + text;
    }
    return '"' + text.replace(/"/g, '""') + '"';
  }
  const csv = [headers, ...rows].map(row => row.map(quoteCell).join(';')).join('\r\n');
  const blob = new Blob(["﻿" + csv], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = 'vendas_catalogo_3d.csv';
  link.click();
}
