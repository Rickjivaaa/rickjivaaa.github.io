# Site Freelaser Clinic

Vite sem framework (HTML, CSS e JS) com Three.js, GSAP e Lenis.

- `npm install` e depois `npm run dev`: abre o site em modo de edição.
- `npm run build`: gera o site pronto na pasta `../freelaser/` (na raiz do repositório), publicada em `rickjivaaa.github.io/freelaser/`.

Onde trocar as coisas:
- Textos dos 4 destaques do túnel: `src/data/casos.js`
- Lista de áreas do índice: `src/data/areas.js`
- Unidades, WhatsApp, Instagram: `src/data/unidades.js`
- Cores e tamanhos: `src/styles/tokens.css`
- Fotos: `public/fotos/` (feminina, masculina, facial e unidades são os destaques; t01 a t21 vão nas paredes do túnel; as proporções delas ficam em `src/data/pecas.json`)
