# App Freelaser (Expo / React Native)

App para clientes e para o admin da Freelaser. Usa **o mesmo banco e as mesmas contas do site**: o app conversa com a API em `/api/mobile/*` do site (pasta `src/app/api/mobile` do projeto principal).

## O que tem

**Cliente**
- Entrar e criar conta (a mesma conta do site, com 2FA quando ativado)
- Início: próxima sessão, aviso e banner definidos pelo admin, rotina pós-laser (7 dias depois de cada sessão concluída), sessões e cupons
- Agenda: avaliação grátis (uma por CPF) e sessões dos pacotes pagos, remarcar e cancelar (mesmas regras do site)
- Loja: mesmo catálogo e mesmo carrinho do site, checkout com cupom, frete e pagamento
- **Free Cash**: cashback que só é ganho e usado em compras pelo app (percentual, limite de uso e validade definidos pelo admin)
- **Jornada**: pontos por sessão concluída, indicação e compra pelo app; cada etapa alcançada vira Free Cash. Código de indicação para compartilhar
- Pacotes: créditos, cupons e pedidos da loja
- Perfil: meus dados (nome, celular, CPF, nascimento, gênero), endereços, senha, privacidade e sair — tudo sincronizado com a Área do Cliente do site

**Admin (aparece só para contas de administrador)**
- Resumo do dia
- Agenda da clínica por dia e unidade: confirmar, concluir, marcar falta ou cancelar (o crédito do pacote volta)
- Pedidos: mudar o status e informar o rastreio (o cliente recebe e-mail)
- Moderação de comentários do blog
- **Free Cash e Jornada**: percentual de cashback, limite de uso, validade, pontos por ação e etapas com prêmios
- **Conteúdo do app**: aviso no topo, banner da tela inicial, tarefas da rotina pós-laser e atalho da loja. A mudança vale na hora para todos os clientes.

Produtos, preços, unidades, mini game e textos do site continuam no painel completo do site (`/admin`).

## Rodar

1. No projeto principal, deixe o site rodando: `npm run db:start` e `npm run dev`.
2. Aqui em `mobile/`, copie `.env.example` para `.env` e coloque o IP do computador na rede (o celular precisa enxergar o site):

```bash
npm install
```

```bash
npx expo start
```

3. Abra o app **Expo Go** no celular e leia o QR Code. O celular precisa estar na mesma rede Wi-Fi.
   - No navegador (para testes rápidos): `npm run web`.

> Observação (npm 12): `npx expo install` e `npx expo lint` tentam instalar pacotes com uma opção que o npm 12 recusa. Instale pelo npm usando a versão indicada em `node_modules/expo/bundledNativeModules.json`.

## Checagens

```bash
npx tsc --noEmit
```

```bash
npx expo lint
```

## Publicar nas lojas

Use o EAS (build na nuvem, sem precisar de Xcode ou Android Studio):

```bash
npx eas-cli@latest build --platform all
```

Antes de publicar:
- defina `EXPO_PUBLIC_API_URL` com o endereço HTTPS do site em produção;
- troque o ícone e a splash em `assets/`;
- confira `ios.bundleIdentifier` e `android.package` no `app.json`.

## Segurança

- O token de acesso fica no armazenamento seguro do aparelho (Keychain/Keystore); na web, no `localStorage`.
- O app nunca decide permissão sozinho: toda rota `admin/*` é verificada no servidor (papel ADMIN), e toda ação do admin fica no histórico do painel.
- O botão "Sair" invalida o token no servidor.
