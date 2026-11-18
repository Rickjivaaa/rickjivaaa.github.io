# Architecture Map

Next.js 15 (App Router) + Prisma/PostgreSQL. Um app mobile Expo em `mobile/` consome a API `/api/mobile`.

---

## Directory Structure

```
freelaser/
├── src/app/
│   ├── (site)/           # Páginas públicas: home, loja, carrinho, checkout, agendar, conta, blog, pedido
│   ├── admin/            # Painel administrativo (produtos, pedidos, agenda, clientes, páginas, segurança)
│   ├── actions/          # Server actions do site (auth, booking, shop, account, blog, game)
│   ├── admin/actions/    # Server actions do painel
│   └── api/              # Rotas: mercadopago webhook, cron, mobile, upload, export, ics
├── src/lib/              # Regras de negócio (checkout, payments, shipping, booking, auth, email)
├── src/components/       # Componentes compartilhados (site, admin, body-map, popup, auth)
├── src/middleware.ts     # Proteção de rotas e headers de segurança
├── prisma/schema.prisma  # Modelo do banco
├── prisma/seed.ts        # Dados de demonstração
├── scripts/              # db-local.mjs, create-admin.ts
├── tests/                # Testes Vitest
└── mobile/               # App Expo (React Native)
```

## Key File Locations

- **Configuração**: `.env` (use `.env.example` como base), `next.config.ts`, `vercel.json`
- **Modelo do banco**: `prisma/schema.prisma`
- **Pagamento (Mercado Pago)**: `src/lib/payments.ts`, webhook em `src/app/api/webhooks/mercadopago/route.ts`
- **Checkout e estoque**: `src/lib/checkout.ts`, `src/lib/shop.ts`, `src/lib/cart-math.ts`
- **Frete**: `src/lib/shipping.ts` (Melhor Envio + tabela fixa)
- **Agendamento**: `src/lib/booking.ts`, `booking-rules.ts`, `slots.ts`; tela em `src/app/(site)/agendar/`
- **Login e sessão**: `src/lib/auth.ts`, `totp.ts`, `crypto.ts`, `src/middleware.ts`
- **CPF**: `src/lib/cpf.ts`
- **E-mail (fila no banco)**: `src/lib/email.ts`, rota `src/app/api/cron/route.ts`
- **Jogo e sorteio**: `src/lib/game.ts`, `prize-draw.ts`
- **Painel admin**: `src/app/admin/`, ações em `src/app/admin/actions/`
- **API do app mobile**: `src/lib/mobile-api.ts`, `src/app/api/mobile/`
- **Testes**: `tests/`

---

**Last Updated**: 2026-11-04
