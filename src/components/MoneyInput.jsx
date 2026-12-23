import { useEffect, useRef } from 'react';
import { displayMoney, moneyValue, maskMoney } from '../features/money';

export function MoneyInput({min=0,max=1e12,defaultValue,onValue,onInput,...props}) {
  const ref=useRef(null);
  useEffect(()=>{
    const el=ref.current;
    const reset=()=>el.setCustomValidity('');
    const form=el.form;
    form?.addEventListener('reset',reset);
    return ()=>form?.removeEventListener('reset',reset);
  },[]);
  function update(event) {
    const el=event.currentTarget;
    el.setCustomValidity('');
    maskMoney(el,event.nativeEvent.inputType?.startsWith('delete'));
    const value=moneyValue(el.value);
    if (value && (+value < min || +value > max)) {
      el.setCustomValidity(+value < min ? 'Valor mínimo de R$ '+displayMoney(min) : 'Valor máximo de R$ '+displayMoney(max));
    }
    onValue?.(value);
    onInput?.(event);
  }
  function paste(event) {
    const raw=event.clipboardData.getData('text').trim().replace(/^R\$\s*/,'');
    event.preventDefault();
    if (!/^(?:\d{1,3}(?:\.\d{3})+|\d+)(?:,\d{1,2})?$|^\d+\.\d{1,2}$/.test(raw)) {
      event.currentTarget.setCustomValidity('Cole um valor como 1.234,56.');
      event.currentTarget.reportValidity();
      return;
    }
    const amount=Number(raw.replace(/\.(?=\d{3}(?:[.,]|$))/g,'').replace(',','.'));
    const el=event.currentTarget;
    el.value=displayMoney(amount);
    el.dispatchEvent(new Event('input',{bubbles:true}));
  }
  return <input {...props} ref={ref} type="text" inputMode="numeric" autoComplete="off"
    defaultValue={displayMoney(defaultValue)} onInput={update} onPaste={paste}
    onFocus={event=>event.currentTarget.select()} />;
}
