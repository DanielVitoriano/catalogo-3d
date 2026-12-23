const decimal = new Intl.NumberFormat('pt-BR', {minimumFractionDigits:2,maximumFractionDigits:2});

export function displayMoney(value) {
  return value == null || value === '' ? '' : decimal.format(Number(value));
}

// Os campos exibem reais, mas a API recebe um decimal sem separador de milhar.
export function moneyValue(text) {
  return text ? text.replaceAll('.', '').replace(',', '.') : '';
}

export function maskMoney(input, deleting) {
  const before = input.value;
  const right = before.slice(input.selectionStart).replace(/\D/g,'').length;
  const digits = before.replace(/\D/g,'').replace(/^0+(?=\d)/,'');
  if (digits.length > 15) {
    input.setCustomValidity('Valor acima do limite.');
    return;
  }
  input.value = digits && !(deleting && digits==='0') ? displayMoney(Number(digits)/100) : '';
  let caret = input.value.length;
  for (let remaining=right; remaining && caret>0;) {
    if (/\d/.test(input.value[--caret])) remaining--;
  }
  input.setSelectionRange(caret,caret);
}
