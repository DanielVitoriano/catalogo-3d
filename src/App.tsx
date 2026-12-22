import { updateAdminUI } from "./features/navigation.js";
import { renderFilters, renderCatalog } from "./features/catalog.js";
import { renderCart } from "./features/cart.js";
import { syncFromGoogleSheet } from "./features/sync.js";
import { Login } from './components/Login';
import { leaveApiMode } from './features/navigation';
import { useEffect } from 'react';
import { handleAction } from './features/actions.js';
import { Partnership } from "./components/Partnership";
import { Dealers } from "./components/Dealers";
import { Header } from './components/Header.jsx';
import { Catalog } from './components/Catalog';
import { Sales } from './components/Sales';
import { Inventory } from './components/Inventory';
import { Cart } from './components/Cart';
import { Editors } from './components/Editors';

export function App() {
  useEffect(() => {
    updateAdminUI();
    renderFilters();
    renderCatalog();
    renderCart();
    syncFromGoogleSheet();
    window.addEventListener("catalogo-session-ended", leaveApiMode);
    return () => window.removeEventListener("catalogo-session-ended", leaveApiMode);
  }, []);
  return <div onClick={handleAction}>
    <Header />
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24">
      <Catalog /><Sales /><Inventory /><Dealers /><Partnership />
    </main>
    <Cart /><Editors /><Login />
  </div>;
}
