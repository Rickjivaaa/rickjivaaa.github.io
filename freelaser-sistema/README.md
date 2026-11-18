# Freelaser Clinic — site, loja e agendamento

Site institucional + e-commerce + agendamento + área do cliente + painel admin da **Freelaser Clinic®** ("Escolha ser Free.").

## Stack (e por quê)

| Parte | Escolha | Motivo |
|---|---|---|
| App | **Next.js 15 (App Router) + TypeScript** | Páginas renderizadas no servidor (SEO e velocidade), server actions com proteção de origem embutida, deploy direto na Vercel |
| Estilo | **Tailwind CSS v4** com tokens em CSS (`--brand`, `--accent`…) | Cores e fontes vêm do banco e são trocadas pelo painel sem rebuild |
| Animações | **GSAP + ScrollTrigger + Lenis** | Rolagem suave, revelações, parallax, câmera do mapa do corpo. Tudo respeita `prefers-reduced-motion` |
| Banco | **PostgreSQL + Prisma** | Transações, índices `UNIQUE` (CPF/jogada), *advisory locks* contra duplo agendamento |
| Login | **Sessões próprias** (cookie `httpOnly`/`secure`/`sameSite=lax`, token com hash SHA-256 no banco, bcrypt custo 12) | Equivale ao Auth.js, mas permite criar a conta **dentro do pop-up** sem redirecionar. 2FA (TOTP) opcional para admins |
| Pagamento | **Mercado Pago (Checkout Pro)** | Pix, cartão parcelado em até 12x e boleto numa só integração, com sandbox oficial e webhooks. É o mais usado pelo público brasileiro |
| Frete | **Melhor Envio** + tabela fixa + retirada grátis na unidade | Melhor Envio cota Correios, Jadlog etc. Sem token, o site usa o frete fixo do painel |
| E-mail | **Resend** (fila no banco) | Sem chave, os e-mails ficam registrados na tabela `EmailOutbox` e no console |
| Uploads | **Vercel Blob** em produção, `public/uploads` em desenvolvimento | |

## Rodar localmente

Pré-requisito: **Node 20+** (testado no 24). Não é preciso Docker: o projeto sobe um PostgreSQL embutido.

```bash
npm install
```

```bash
npm run db:start
```

Deixe esse terminal aberto (o Postgres fica em `localhost:5433` e os dados em `~/.freelaser-pgdata`). Em outro terminal:

```bash
npm run db:push
```

```bash
npm run db:seed
```

```bash
npm run dev
```

Abra http://localhost:3000. Se usar outra porta, ajuste `APP_URL` no `.env`.

> No Windows, se o `prisma generate` der erro `EPERM`, pare o `npm run dev` antes (ele trava a DLL do Prisma).

### Contas de demonstração (criadas pelo seed)

| Papel | E-mail | Senha |
|---|---|---|
| Admin | `admin@freelaser.local` | `TroqueEstaSenha!2026` |
| Cliente | `cliente@freelaser.local` | `ClienteTeste!2026` |

**Troque ou apague essas contas antes de publicar o site.** Também é possível definir outras senhas com `SEED_ADMIN_PASSWORD` e `SEED_CUSTOMER_PASSWORD`.

### Criar o primeiro admin de verdade

```bash
npm run create-admin -- voce@freelaser.com.br "Seu Nome"
```

A senha é pedida no terminal. Depois, ative o 2FA em **Painel → Segurança (2FA)**.

## Variáveis de ambiente (`.env`)

Copie `.env.example` para `.env`. Para gerar segredos, rode `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.

| Variável | Obrigatória | Para quê |
|---|---|---|
| `DATABASE_URL` | sim | Postgres (Neon, Supabase, RDS…). Local: `postgresql://freelaser:freelaser@localhost:5433/freelaser` |
| `APP_URL` | sim | URL pública (links de e-mail, webhooks, sitemap) |
| `AUTH_SECRET` | sim | Segredo da aplicação (≥ 32 caracteres) |
| `CPF_SECRET` | sim | Chave do hash e da criptografia do CPF. **Nunca troque depois de entrar no ar**: os CPFs já gravados ficariam ilegíveis e a regra "uma jogada por CPF" quebraria |
| `MP_ACCESS_TOKEN` | produção | Mercado Pago. Vazio = **pagamento simulado** (botões de teste) |
| `MP_WEBHOOK_SECRET` | recomendado | Valida a assinatura `x-signature` dos webhooks |
| `MELHORENVIO_TOKEN` | opcional | Cotação de frete. `MELHORENVIO_SANDBOX=false` em produção |
| `SHIP_FROM_CEP` | com Melhor Envio | CEP de origem dos envios. **[PREENCHER]** com o CEP real |
| `RESEND_API_KEY` / `EMAIL_FROM` | produção | E-mails transacionais (domínio verificado no Resend) |
| `BLOB_READ_WRITE_TOKEN` | produção na Vercel | Uploads do painel (a Vercel não grava em disco) |
| `CRON_SECRET` | produção | Protege `/api/cron` (lembretes e fila de e-mails) |

## Configurar os serviços

**Mercado Pago**
1. Em https://www.mercadopago.com.br/developers, crie uma aplicação do tipo "Checkout Pro".
2. Copie o *Access Token de teste* (começa com `TEST-`) para `MP_ACCESS_TOKEN` e teste com os cartões de teste do Mercado Pago.
3. Em "Webhooks", cadastre `https://SEU-DOMINIO/api/webhooks/mercadopago`, com o evento **Pagamentos**. Copie a assinatura secreta para `MP_WEBHOOK_SECRET`.
4. Para cobrar de verdade, troque pelo *Access Token de produção*.

O webhook nunca confia no corpo da notificação: ele consulta o pagamento na API, confere o valor e é idempotente (tabela `PaymentEvent`). O estoque só baixa na confirmação e nunca fica negativo. Se faltar estoque, o pedido é cancelado e o reembolso é solicitado.

**Melhor Envio:** crie um token em *Configurações → Tokens* (escopo `shipping-calculate`). Use primeiro o sandbox.

**Resend:** verifique o domínio `freelaser.com.br` e defina `EMAIL_FROM`.

**Lembretes:** a rota `/api/cron` envia os lembretes 24h antes e os e-mails da fila. Na Vercel, o `vercel.json` já agenda a execução a cada hora. Fora da Vercel, chame a rota com o header `Authorization: Bearer CRON_SECRET`.

## Deploy (Vercel + Neon)

1. Crie um banco no Neon (ou Supabase) e copie a URL para `DATABASE_URL`.
2. Importe o repositório na Vercel e cadastre todas as variáveis acima. Crie um *Blob Store* para gerar o `BLOB_READ_WRITE_TOKEN`.
3. Com a `DATABASE_URL` de produção, rode localmente `npx prisma db push` e depois `npm run db:seed`.
4. Rode `npm run create-admin` apontando para o banco de produção e apague as contas de demonstração.
5. Configure o domínio, ajuste `APP_URL` e cadastre o webhook do Mercado Pago.

## Testes

```bash
npm test
```

Executa **26 testes** unitários e de integração (precisa do banco local rodando):

- validação de CPF;
- sorteio ponderado com estoque de prêmios;
- **uma jogada por CPF**, inclusive com 6 jogadas simultâneas e com a conta excluída e recriada;
- **conflito de agendamento** com 5 reservas simultâneas no mesmo horário;
- estoque e idempotência do webhook;
- cálculo de carrinho e cupom;
- 2FA (vetores da RFC 6238).

```bash
npm run test:e2e
```

Executa os testes E2E com Playwright. Na primeira vez, rode `npx playwright install chromium`. Os fluxos cobertos:

- home;
- mapa do corpo;
- WhatsApp;
- login obrigatório na loja;
- SEO;
- agendamento como visitante;
- compra completa (pagamento simulado);
- painel admin;
- mobile.

O teste `popup-game.spec.ts` (cadastro dentro do pop-up → raspadinha → bloqueio do mesmo CPF) usa um CPF sintético gerado pelo próprio teste.

## O que ficou como `[PREENCHER]` (tudo editável no painel)

| Item | Onde editar |
|---|---|
| Preço e média de sessões de cada uma das 22 áreas | Painel → Mapa do corpo / Áreas |
| Produtos da loja: os 4 do seed são **exemplos** a R$ 1,00, com nome `[EXEMPLO]` | Painel → Loja |
| Valor do frete fixo e do frete grátis | Painel → Configurações gerais |
| CNPJ e e-mail de contato | Painel → Configurações gerais |
| Textos complementares dos serviços (feminina, masculina, facial, corporal) | Painel → Mapa do corpo / Áreas → Serviços |
| Condições de pagamento em "Somos 100% você → Preços acessíveis" | Painel → Páginas e textos |
| Regras dos prêmios "Sessão grátis" e "Brinde surpresa" | Painel → Mini game |
| Regulamento da promoção | Painel → Mini game |
| Política de privacidade, termos, trocas e regulamento (modelos que **precisam de revisão jurídica**) | Painel → Configurações → Textos legais |
| `SHIP_FROM_CEP` | `.env` |
| Depoimentos: nenhum foi inventado | Painel → Páginas e textos. A seção só aparece quando houver depoimentos reais |

### Padrões para o dono confirmar

- **Seios, aréolas e intermamas** estão como "só mulheres". As demais áreas valem para ambos os gêneros. O painel exibe um aviso até a confirmação.
- **"Meio braço"** foi desenhado como a parte de cima do braço (ombro → cotovelo), porque "antebraço" já existe como área separada. Ajuste no desenho se for diferente.
- **"Frente"** foi mapeada como peito + abdômen.
- Cada unidade começou com **capacidade de 2 atendimentos simultâneos**, grade de 30 minutos e antecedência mínima de 2h. Ajuste em Painel → Unidades.
- O cancelamento ou remarcação pelo cliente exige **24h de antecedência** (Painel → Configurações).

## Estrutura

```
prisma/            schema.prisma (modelo de dados) e seed.ts (conteúdo inicial)
scripts/           db-local.mjs (Postgres embutido) e create-admin.ts
src/app/(site)/    páginas públicas, loja, checkout, área do cliente
src/app/admin/     painel (cada seção) e actions/ (ações do painel)
src/app/actions/   ações do site (auth, agendamento, loja, blog, jogo)
src/app/api/       webhook Mercado Pago, cron, upload, exportações, .ics
src/lib/           regras de negócio (booking, slots, payments, game, cart-math, cpf, crypto, totp…)
src/components/    UI, mapa do corpo (SVG próprio), pop-up/raspadinha, painel
tests/             unitários, integração e E2E
```

## Segurança e LGPD (resumo)

- **Autorização no servidor:** toda página e ação verifica a sessão e o papel. O middleware é só uma barreira rápida. O admin tem 2FA opcional e um log de ações com "desfazer" para exclusões.
- **CPF:** guardado como HMAC (índice `UNIQUE`) mais AES-256-GCM (para exibir mascarado). Nunca aparece em logs ou planilhas.
- **Proteções:**
  - rate limiting em login, cadastro, recuperação de senha, agendamento, jogo e comentários;
  - honeypot nos formulários públicos;
  - validação com Zod;
  - Prisma (sem SQL concatenado);
  - React escapa o HTML automaticamente;
  - CSV protegido contra injeção de fórmulas;
  - uploads restritos a imagens e vídeos (sem SVG).
- **LGPD:**
  - consentimento explícito no cadastro;
  - marketing opcional;
  - exportar dados (JSON) e excluir a conta na Área do Cliente. Pedidos ficam anonimizados por exigência fiscal, e a jogada mantém apenas o hash do CPF.
- **Acessibilidade:**
  - foco visível;
  - `aria-live` no mapa do corpo;
  - navegação por teclado (setas na lista de áreas, Tab preso e Esc no pop-up, botão "Revelar sem raspar");
  - textos alternativos;
  - contraste da marca: violeta sobre branco 7,5:1, e texto escuro sobre o laranja.

## Limitações conhecidas

- O Lighthouse não foi medido neste ambiente. Rode-o no deploy de produção, já que em `next dev` os números não são representativos.
- O Mercado Pago real e o Melhor Envio ainda **não foram testados com credenciais**. O fluxo foi validado no modo simulado e com testes de integração do webhook.
- Não há Content-Security-Policy configurada. Os outros cabeçalhos de segurança estão ativos, e HSTS é aplicado em produção.
- As coordenadas das unidades não foram cadastradas. O mapa usa busca por endereço para não exibir pontos errados.
