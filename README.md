# Balca API

API de produção do **Balca** (L&E Solutions): SaaS de página/catálogo com pedido
formatado no WhatsApp para lojas e restaurantes. Projeto independente
(sem monorepo/workspaces) — o front é o `balca-web`, em repositório/pasta separada.

- Stack: NestJS + TypeScript + TypeORM + PostgreSQL, SOLID/clean code por módulo
  (`domain` com repositórios abstratos, `application` com use cases,
  `infrastructure` TypeORM + fakes in-memory, `presentation` com controllers/DTOs).
- Prefixo `/api/v1`, porta `3333` (env `PORT`), sessão em cookies httpOnly.
- Dinheiro: banco e cálculos em **centavos** (inteiros); a API expõe **reais**
  (número com 2 casas, ex.: `49.9`).

## Como rodar (local)

Pré-requisitos: Node >= 20 e Docker (só para o PostgreSQL) — ou um PostgreSQL seu.

```bash
cd balca-api
npm install
cp .env.example .env        # ajuste DATABASE_URL/JWT_SECRET/CORS_ORIGINS se precisar
docker compose up -d        # sobe só o PostgreSQL (balca/balca/balca, porta 5432)
npm run migration:run       # cria o schema (synchronize=false sempre)
npm run seed                # 3 lojas modelo + admin + lojistas (idempotente)
npm run start:dev           # API em http://localhost:3333/api/v1
```

Produção:

```bash
npm run build
npm run migration:run       # com o .env de produção
npm start                   # node dist/main.js
```

> O `.env` é lido via `dotenv` em `src/main.ts` e `src/database/data-source.ts`
> (app, migrations e seed). Nunca commite o `.env`.

### Credenciais do seed (fictícias, só ambiente local)

Senha única de demonstração para todos: **`BalcaDemo123!`**

| Papel | E-mail | Loja / plano |
|---|---|---|
| Admin L&E | `admin@balca.app.br` | — (acessa/troca qualquer cliente) |
| Lojista | `loja@pizzaria-modelo.balca.app.br` | Pizzaria Modelo — Catálogo |
| Lojista | `loja@hortifruti-modelo.balca.app.br` | Hortifruti Modelo — Catálogo |
| Lojista | `loja@pet-modelo.balca.app.br` | Pet Modelo — Presença (sem pedido) |

Troque/remova essas contas antes de qualquer cliente real. O seed é idempotente
(por slug/e-mail/nome): rodar de novo não duplica nem sobrescreve edições.

## Testes e verificação

```bash
npm run typecheck
npm run lint
npm test            # unitários (use cases, fakes in-memory)
npm run test:e2e    # HTTP com supertest, sem banco (NODE_ENV=test)
npm run build
npm run verify:embedded   # PostgreSQL real embutido (sem Docker) + migration + seed + smoke HTTP
```

`verify:embedded` usa `embedded-postgres` (devDependency, fora do caminho de
produção): sobe um Postgres temporário, roda migration e seed (2×), sobe a API
compilada e confere login admin/lojista, isolamento 403, vitrines dos 3 slugs,
pedido Presença 403 e pedido Catálogo 201 com total recalculado.
Rode como usuário normal (não root — o Postgres recusa rodar como root).

## Contrato HTTP (resumo)

Autenticação — **login único, sem tabs**: o papel (`admin` | `lojista`) vem do
e-mail. Cookies httpOnly `access_token` (15 min, path `/`) e `refresh_token`
(7 dias, path `/api/v1/auth`, opaco, só o hash sha256 é persistido, rotativo:
cada uso revoga o anterior; reuso revoga a família inteira; logout revoga).

| Rota | Quem | Descrição |
|---|---|---|
| `POST /auth/login` `{email,password}` | público | 200 `{user:{id,email,name,role,storeId,storeSlug}}` + cookies. Erro genérico idêntico (401) p/ e-mail inexistente ou senha errada. Rate limit 10/min. |
| `GET /auth/me` | sessão | `{user:{...}}` ou 401 |
| `POST /auth/refresh` | cookie refresh | renova (rotativo) |
| `POST /auth/logout` | cookie refresh | revoga e limpa cookies |
| `GET /admin/stores` | admin | lista de lojas (com `productCount`) |
| `POST /admin/stores` | admin | cria loja + lojista (hash) + categorias-template do segmento; slug do nome se ausente; e-mail duplicado = 409 |
| `GET/PATCH /admin/stores/:id` | admin | PATCH aceita todos os campos, incl. `plan`/`status`/`slug`/`email` |
| `GET/PATCH /stores/me` | lojista | própria loja; `plan`/`status`/`slug`/`email` enviados são **ignorados**. Admin aqui = 403 |
| `GET/POST /stores/:storeId/categories` | admin qualquer; lojista só a dele (senão 403) | categoria `{id,name,position}` |
| `PATCH/DELETE /stores/:storeId/categories/:id` | idem | excluir move os produtos para **"Outros"** (criada se preciso) |
| `GET/POST /stores/:storeId/products` | idem | produto `{id,name,description,price,oldPrice,categoryId,categoryName,image,tag,active,addons:[{id,name,price}]}` |
| `PATCH/DELETE /stores/:storeId/products/:id` | idem | `addons` enviado substitui o conjunto |
| `GET /public/stores/:slug` | público | vitrine: loja + `ordersEnabled` + categorias + produtos `active=true`. Sem `email`/`ownerName` |
| `POST /public/stores/:slug/orders` | público | pedido recalculado no servidor (ver abaixo) |

Planos: **Presença** = vitrine de consulta, sem carrinho/pedido
(`ordersEnabled=false`, pedido = 403). **Catálogo** e **Loja online** aceitam
pedido. Loja `pausada` ou fechada (`open=false`): a vitrine pública ainda
retorna (com `status`/`open` e `ordersEnabled=false`, para o front mostrar o
aviso) e o pedido retorna 403.

Pedido público:

```jsonc
POST /public/stores/:slug/orders
{ "customerName": "Maria", "customerPhone": "5516999999999",
  "fulfillment": "entrega",            // ou "retirada"
  "address": "Rua A, 1",               // obrigatório na entrega
  "payment": "Pix",                    // "Pix" | "Cartão na entrega" | "Dinheiro"
  "changeFor": 100,                    // opcional (Dinheiro)
  "items": [{ "productId": "…", "quantity": 1, "addonIds": ["…"], "note": "sem cebola" }] }
→ 201 { "orderId": "…", "subtotal": 58.9, "deliveryFee": 6, "total": 64.9,
        "whatsappMessage": "*Novo pedido — …*", "whatsappUrl": "https://wa.me/…?text=…" }
```

O servidor **recalcula tudo a partir do banco** (preço do cliente nem faz parte
do DTO), valida pedido mínimo (422), taxa de entrega e entrega grátis acima de
`freeDeliveryAbove`, persiste o pedido e monta a mensagem. Produto
pausado/inexistente/de outra loja ou adicional inválido = 422.

Segurança: helmet, CORS com `credentials` só para `CORS_ORIGINS`,
`ValidationPipe` (whitelist + forbidNonWhitelisted + transform), throttler
global + limites em login/pedido público, env validada na subida (falha rápido),
respostas em allowlist (nunca `passwordHash`/tokens), senha com bcryptjs
(JS puro, para não quebrar o install sem toolchain nativa).

## Estrutura

```
src/
  main.ts / app.setup.ts / app.module.ts
  config/env.validation.ts
  common/            guards (JWT, roles, acesso à loja), decorators, money
  database/          data-source, entities, migrations/, seed (+ seed-data)
  modules/
    users/           domínio + repositórios do usuário
    auth/            login único, refresh rotativo, logout, /me
    stores/          domínio da loja, planos, templates de segmento, /stores/me
    catalog/         categorias, produtos e vitrine pública
    admin/           /admin/stores (só admin) + wiring do /stores/me
    orders/          pedido público com recálculo e mensagem de WhatsApp
test/app.e2e-spec.ts
scripts/verify-embedded.ts
docs/ARQUITETURA-E-PENDENCIAS.md
```

Decisões e pendências para cliente real: ver
[`docs/ARQUITETURA-E-PENDENCIAS.md`](docs/ARQUITETURA-E-PENDENCIAS.md).
