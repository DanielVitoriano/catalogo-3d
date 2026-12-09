# Catálogo Cascavel 3D Maker

O catálogo público consulta a view catalogo_publico da Neon Data API. O Modo Feira autentica operadores na API Python e usa essa sessão para consultar estoque e vendas e registrar pedidos.

## Desenvolvimento

Na raiz, execute npm ci, copie .env.example para .env.local e preencha VITE_NEON_DATA_API_URL com o endereço HTTPS da Data API terminado em /rest/v1. Execute npm run dev. Para usar o PDV local, o Vite encaminha /api ao backend em 127.0.0.1:8080. Para usar a API remota, configure VITE_PDV_API_URL com o endereço HTTPS terminado em /api/catalogo e permita a origem do frontend no backend.

## GitHub Pages

O workflow .github/workflows/deploy.yml publica dist a partir de main. Configure VITE_NEON_DATA_API_URL e VITE_PDV_API_URL como variáveis do repositório no GitHub Actions. Sem a segunda, o build publica somente a consulta pública. A API deve permitir a origem HTTPS do Pages. A conexão PostgreSQL com senha pertence ao ambiente do backend.

Para verificar o build local, execute npm run build e npm run preview. A base esperada é /catalogo-3d/.
