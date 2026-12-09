export const config = {
  dataApi: (import.meta.env.VITE_NEON_DATA_API_URL || '').replace(/\/+$/, ''),
  apiUrl: import.meta.env.VITE_PDV_API_URL || (import.meta.env.DEV ? '/api/catalogo' : ''),
  instagramUser: 'cascavel3dmaker',
}
