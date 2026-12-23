import { closeModal } from "./common.js";
import { selectFilterFromBtn, resetFilters, openDetailsModal } from "./catalog.js";
import { changePrice, addToCart, updateCartQty } from "./cart.js";
import { openProductFormModal, deleteProduct, removeCategoryItem } from "./inventory.js";
import { toggleSalesMonth, toggleSalesDay } from "./sales.js";
export function handleAction(event) {
  const button = event.target.closest('[data-action]');
  if (!button) return;
  const { action, arg0, arg1 } = button.dataset;
  switch (action) {
    case 'saleDetails': return window.dispatchEvent(new CustomEvent('sale-details',{detail:arg0}));
    case 'selectFilterFromBtn': return selectFilterFromBtn(button);
    case 'resetFilters': return resetFilters();
    case 'openDetailsModal': return openDetailsModal(arg0);
    case 'changePrice': return changePrice(arg0);
    case 'addToCart': return addToCart(arg0);
    case 'closeModal': return closeModal(arg0);
    case 'updateCartQty': return updateCartQty(arg0, Number(arg1));
    case 'openProductFormModal': return openProductFormModal(arg0);
    case 'deleteProduct': return deleteProduct(arg0, arg1);
    case 'removeCategoryItem': return removeCategoryItem(arg0, Number(arg1));
    case 'toggleSalesDay': return toggleSalesDay(arg0);
    case 'toggleSalesMonth': return toggleSalesMonth(arg0);
  }
}
