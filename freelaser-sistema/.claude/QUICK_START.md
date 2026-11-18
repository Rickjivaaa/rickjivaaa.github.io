# Quick Start Commands

Site + loja + agendamento (Next.js 15) na raiz. App mobile (Expo) em `mobile/`.
Pré-requisito: Node 20+. Não precisa de Docker: o Postgres local é embutido.

---

## Setup (primeira vez)

```bash
npm install
npm run db:start      # deixe este terminal aberto (Postgres em localhost:5433)
```

Em outro terminal:

```bash
npm run db:push       # cria/atualiza tabelas
npm run db:seed       # dados de demonstração
```

## Development

```bash
npm run dev           # site em http://localhost:3000 (Turbopack)
npm --prefix mobile run web -- --port 8081   # app mobile no navegador
```

No Windows, se `prisma generate` der `EPERM`, pare o `npm run dev` antes.

## Tests

```bash
npm test              # Vitest (precisa do db:start rodando)
npm run test:e2e      # Playwright
npm run lint
```

## Banco e admin

```bash
npm run db:reset                 # APAGA e recria o banco local + seed
npm run create-admin -- email "Nome"   # cria admin (senha pedida no terminal)
```

## Build e deploy

```bash
npm run build && npm start       # teste de produção local
```

Deploy na Vercel com Neon. Passos completos no README, seção "Deploy".

---

**Last Updated**: 2026-11-04
