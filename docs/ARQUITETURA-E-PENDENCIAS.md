# Balca API — arquitetura, decisões e pendências

## Decisões

- **Projeto separado** (`balca-api`), sem monorepo/workspaces. Front (`balca-web`)
  consome o contrato HTTP `/api/v1` com cookies httpOnly.
- **Login único, sem tabs**: papel (`admin` L&E / `lojista`) identificado pelo
  e-mail. Lojista só vê/altera a própria loja e não troca; admin acessa/troca
  qualquer cliente. `plan`/`status`/`slug`/`email` só o admin altera — no
  `PATCH /stores/me` esses campos são ignorados (não quebram o front que
  reenvia o objeto inteiro).
- **Planos**: Presença = vitrine de consulta (sem carrinho/pedido);
  Catálogo e Loja online = pedido formatado no WhatsApp.
- **Loja pausada/fechada**: vitrine pública retorna normalmente com
  `ordersEnabled=false` (front mostra aviso); pedido retorna 403 com mensagem.
- **Excluir categoria** move os produtos para a categoria "Outros" (criada se
  preciso), em vez de bloquear ou apagar produtos.
- **Dinheiro em centavos** no banco/cálculos; API em reais (número, 2 casas).
  Pedido público recalcula tudo no servidor e persiste o pedido antes de
  devolver a mensagem/`wa.me` — preço vindo do cliente é ignorado.
- **Sessão**: access JWT curto + refresh opaco rotativo (só hash sha256 no
  banco, revogação no logout e da família em caso de reuso), cookies httpOnly.
  Erro de login genérico e idêntico (não revela se o e-mail existe).
- **Respostas em allowlist**: vitrine pública sem `email`/`ownerName`;
  nunca `passwordHash`/tokens em nenhuma resposta.
- **Repositórios abstratos** (interfaces + tokens DI) com implementação TypeORM
  e fakes in-memory para testes (`NODE_ENV=test` não conecta no banco).
- **Senha com bcryptjs** (JS puro) para o install não depender de toolchain
  nativa; a troca por argon2 fica isolada em auth/seed/admin.
- **Imagens** são caminho/URL string (`cover`, `image`) — sem upload nesta fase.
- Seed idempotente com 3 lojas modelo fictícias e credenciais de demonstração
  documentadas no README (trocar antes de cliente real).

## Pendências para cliente real

1. **Deploy**: onde a API e o PostgreSQL vão rodar, HTTPS, variáveis de
   produção (`JWT_SECRET` forte, `CORS_ORIGINS` do web, `COOKIE_SECURE=true`),
   processo/restart e logs.
2. **Domínio/subdomínio**: endereço da API e das lojas (ex.: slug na URL do web
   vs. subdomínio por loja) e o impacto em CORS/cookies (mesmo domínio facilita).
3. **Upload de imagens**: hoje é só URL/caminho; definir armazenamento
   (disco do servidor ou storage externo), limites e quem pode enviar.
4. **Recuperação/troca de senha**: fluxo por e-mail (precisa provedor de envio)
   e troca de senha pelo lojista/admin; hoje a senha é definida na criação.
5. **Backup**: rotina e restauração do PostgreSQL (e teste de restore).
6. **Cobrança**: assinatura dos planos ainda é manual (ex.: Pix) — processo de
   cobrança, vencimento e pausa automática/manual da loja inadimplente.
7. **LGPD/termos**: termos de uso, política de privacidade, dados do cliente
   final guardados no pedido (nome/telefone/endereço), retenção e exclusão.
8. **Operação**: tela/fluxo de pedidos recebidos (hoje o pedido é persistido e
   vai para o WhatsApp; não há painel de pedidos), notificações e suporte.
9. **Loja online (plano)**: pagamento online, cupons e controle de pedidos
   ainda não existem — hoje o plano se comporta como o Catálogo no pedido.

Sem preços, clientes ou métricas inventados neste documento: valores comerciais
são decisão do Lucas/L&E fora do código.
