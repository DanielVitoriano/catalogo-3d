# Catálogo Cascavel 3D Maker

O frontend consulta a rota GET /api/catalogo da API Python. Visitantes recebem produtos e categorias; o token do operador habilita o histórico e as operações do PDV. A API acessa o PostgreSQL do Neon usando DATABASE_URL no ambiente do servidor.

Em desenvolvimento, execute npm ci e npm run dev. O Vite encaminha /api para 127.0.0.1:8080. Para usar o backend hospedado, configure VITE_PDV_API_URL em .env.local com a URL HTTPS completa até /api/catalogo e permita a origem usada pelo navegador no backend.

No GitHub Pages, configure VITE_PDV_API_URL nas variáveis de Actions do repositório e execute o workflow de deploy. No Render, ALLOWED_ORIGIN corresponde à origem do Pages, sem caminho. O catálogo local de produção pode ser conferido com npm run build e npm run preview.
