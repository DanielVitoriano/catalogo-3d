import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// ⚠️ Mude 'catalogo-3d' para o nome exato do seu repositório no GitHub
export default defineConfig({
  server: { proxy: { '/api': 'http://127.0.0.1:8080' } },
  plugins: [react()],
  base: '/catalogo-3d/',
})
