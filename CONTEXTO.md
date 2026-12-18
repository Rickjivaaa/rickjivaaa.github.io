# Contexto do projeto Freelaser (sessão Claude Code na nuvem)

Resumo do que foi feito nesta sessão, para continuar o trabalho no seu computador.
O Claude Code local lê este arquivo se você pedir ("leia CONTEXTO.md").

## O que existe neste repositório

| Pasta | O que é |
|---|---|
| `freelaser-sistema/` | **O site principal.** Sistema Next.js 15 + Prisma/PostgreSQL (loja, agendamento, área do cliente, painel admin, app mobile em `mobile/`). Foi enviado por você e recebeu o túnel 3D na página inicial. |
| `freelaser-site/` | Primeira versão: site estático (Vite + Three.js) só com o túnel. Ficou de referência. |
| `freelaser/` | Build pronto do `freelaser-site/`. |
| `index.html`, `valentine-*` | Página antiga do repositório, não foi mexida. |

Branch com todo o trabalho: `claude/margem-studio-tunnel-8zx3e2`.

## O que foi feito no `freelaser-sistema/`

1. **Abertura virou um túnel 3D de fotos** (`src/components/home/tunnel/`): `scene.ts` (Three.js) e `tunnel-hero.tsx` (GSAP ScrollTrigger, presa por 11 telas de rolagem). Os 4 destaques são os 4 primeiros serviços (menos a avaliação grátis).
2. **Seções novas da home** (`src/components/home/editorial.tsx` + `editorial.css`): manifesto com notas na margem, "Como funciona" (tira de fotos presa) e "Todas as áreas" (índice com foto que segue o cursor). Ligadas em `src/app/(site)/page.tsx` pelas chaves `hero`, `manifesto`, `metodo`, `indice`.
3. **Paleta**: violeta `#990099` e laranja `#FF9011` (já eram os tokens do sistema).
4. **Cabeçalho** some ao descer e volta ao subir (`src/components/site-header.tsx`).
5. **Correção**: o túnel tem uma `div.tn-wrap` própria; sem ela o pin do GSAP quebrava a troca de página (erro `removeChild`, menu "não abria").
6. **Tudo editável no painel**:
   - Admin › Páginas e textos › Abertura: frases, rótulos, botões e a **galeria de fotos das paredes do túnel** (campo `gallery`).
   - Admin › Serviços: as 4 fotos grandes dos destaques, nome e resumo.
   - Admin › Áreas: campo novo **Foto** (`BodyArea.image` no `schema.prisma`).
   - Manifesto e Como funciona: textos e imagens pelas seções correspondentes.
   - **Outras páginas** (Admin › Páginas e textos › Outras páginas): selo, título, frase e imagem de fundo opcional do topo de Serviços, Unidades, Loja, Blog, Fale conosco e Agendamento; títulos internos da página Serviços; carrinho e checkout; selos das seções da home; nomes do menu; títulos e links do rodapé; textos das telas de login/cadastro. Ficam na configuração `pages` (lista e padrões em `src/lib/page-texts.ts`). Texto apagado volta ao padrão.
   - O logo das telas de login agora usa o "logo do rodapé" de Aparência do site.
7. Fotos padrão do túnel em `public/tunel/` (tiradas do freelaser.com.br).

## Rodar no seu computador

```bash
git clone https://github.com/Rickjivaaa/rickjivaaa.github.io.git
cd rickjivaaa.github.io
git checkout claude/margem-studio-tunnel-8zx3e2
cd freelaser-sistema
npm install
copy .env.example .env      # no Windows (no Mac/Linux: cp). Preencha AUTH_SECRET e CPF_SECRET com textos longos aleatórios
npm run db:start            # deixe este terminal aberto
```

Em outro terminal, dentro de `freelaser-sistema`:

```bash
npx prisma db push          # cria as tabelas (inclui o campo novo de foto das áreas)
npm run db:seed             # dados de exemplo
npm run dev                 # http://localhost:3000
```

Admin de exemplo: `admin@freelaser.local` / `TroqueEstaSenha!2026` (o painel pede verificação em duas etapas no primeiro acesso). Troque antes de publicar.

Se você já tinha um banco com dados: o `db:seed` cria as seções novas (Como funciona, Índice), mas não sobrescreve textos que já existem.

## Pendências

- Fotos em alta resolução dos 4 serviços (Masculina e Facial atuais têm ~530 px).
- Revisar textos escritos pelo Claude: etapas do "Como funciona" e manifesto.
- Itens `[PREENCHER]` do sistema (CNPJ, e-mail, condições de pagamento).
- Os testes (`npm test`) passam: 31 de 31. O lint não está configurado no projeto.
