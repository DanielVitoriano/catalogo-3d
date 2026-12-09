export const config = {
  dataApi: (import.meta.env.VITE_NEON_DATA_API_URL || '').replace(/\/+$/, ''),
  apiUrl: import.meta.env.VITE_PDV_API_URL || (import.meta.env.DEV ? '/api/catalogo' : ''),
  // 2️⃣  Seu @ do Instagram (só o nome, sem o @)
  //     Exemplo: 'cascavel3dmaker'
  instagramUser: 'cascavel3dmaker',

  // 3️⃣  Nome exibido no site
  nomeNegocio: 'Cascavel 3D Maker',

  // 4️⃣  Tagline / slogan do seu catálogo
  tagline: 'Impressão 3D sob medida',

  // 5️⃣  Breve descrição exibida no hero do site
  descricao: 'Modelos impressos em PLA e PETG. Navegue pelo catálogo, escolha seu modelo e mande mensagem para pedir orçamento.',
}
