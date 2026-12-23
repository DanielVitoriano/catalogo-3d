import { displayMoney } from './money.js';
import { hasSession } from '../apiSession';
import { config } from '../config';

export function parseNumberBR(val) {
  if (typeof val === 'number') return isNaN(val) ? 0 : val;
  if (val === undefined || val === null || val === '') return 0;
  const cleaned = String(val)
    .replace(/R\$/gi, '')
    .replace(/\s+/g, '')
    .replace(/\.(?=\d{3}(?:,|$))/g, '')
    .replace(',', '.');
  const num = parseFloat(cleaned);
  return isNaN(num) ? 0 : num;
}

export function formatBRL(value) {
  return `R$ ${displayMoney(value || 0)}`;
}

export const state = {
  isAdmin: hasSession(),
  dealer: null, points: [], consign: false, ready: false,
  pdvExpanded: false,
  selectedTipo: 'Todos',
  selectedTema: 'Todos',
  tipos: ['Chaveiro', 'Action Figure', 'Decoração', 'Utilidade', 'Suporte'],
  temas: ['One Piece', 'Naruto', 'Marvel', 'Pokémon', 'Games', 'Minimalista', 'Geral'],
  catalogStatus: 'loading',
  produtos: [],
  vendas: [],
  partner: false, ledger: null, expenses: null,
  cart: []
};
export function escapeHtmlAttr(str) {
  return String(str ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/'/g, '&#39;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
export function closeModal(id) {
  document.getElementById(id).classList.add('hidden');
}

export const INSTAGRAM_DM_URL = 'https://ig.me/m/' + encodeURIComponent(config.instagramUser);
