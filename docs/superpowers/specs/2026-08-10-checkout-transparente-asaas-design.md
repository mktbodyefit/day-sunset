# Checkout transparente Asaas — PIX e cartão de crédito

**Data:** 2026-08-10
**Projeto:** LP Body&Fit Day Sunset
**Status:** aprovado para implementação

---

## 1. Problema

Hoje `/inscricao` captura uma lead no Supabase e para por aí. A concierge liga,
combina o pagamento por fora e confirma manualmente no `/admin`, o que só então
emite `ticket_code` e QR de check-in.

Isso custa uma etapa humana por venda, perde quem decidiu comprar às 23h e não
tem registro de quanto entrou.

O evento passa a vender direto na página, sem sair do site e sem redirect para
plataforma externa: checkout transparente com PIX e cartão de crédito via Asaas.

## 2. Escopo

**Dentro:**

- Checkout de 3 passos em `/inscricao`, substituindo o formulário de lead.
- PIX com QR Code, copia-e-cola e confirmação automática.
- Cartão de crédito à vista ou em até 3x, com aprovação imediata.
- Emissão automática do ingresso (`ticket_code` + QR) quando o pagamento é aprovado.
- Webhook do Asaas como fonte da verdade, idempotente.
- Visão de pagamento e receita no painel admin.

**Fora (proposital):**

- E-mail transacional de confirmação. O projeto não tem serviço de e-mail
  configurado e o Asaas já dispara o comprovante ao pagador. Vira um segundo
  passo se a equipe quiser um e-mail com a identidade do evento.
- Boleto. O evento é de conversão rápida e boleto compensa em D+3, o que não
  combina com vaga limitada.
- Assinatura/recorrência. É um ingresso único.
- Split de pagamento. Confirmado com o cliente que a carteira informada é a
  própria conta do evento — o valor cai inteiro nela.

## 3. Pré-requisitos externos (bloqueio conhecido)

Verificado na conta de produção em 2026-08-10 via `GET /v3/myAccount/status` e
`GET /v3/pix/addressKeys`:

| Item | Estado | Consequência |
|---|---|---|
| `commercialInfo` | `APPROVED` | ok |
| `documentation` | `APPROVED` | ok |
| `bankAccountInfo` | **`PENDING`** | trava a criação de chave PIX |
| Chaves PIX | **nenhuma** | cobranças PIX não geram QR Code |

**O cartão de crédito funciona hoje. O PIX não.** A cobrança PIX chega a ser
criada, mas `GET /v3/payments/{id}/pixQrCode` volta sem `encodedImage`.

Ação do cliente, fora do código: aprovar a conta bancária no painel do Asaas e
cadastrar uma chave PIX. Nada no código muda quando isso for resolvido.

Enquanto não houver chave PIX, o checkout **esconde a opção PIX** em vez de
oferecer um caminho que falha — a decisão é tomada no servidor, consultando a
conta, com o resultado em cache. Ver §7.4.

## 4. Fluxo do usuário

`/inscricao` vira um checkout de 3 passos. Desktop em duas colunas: passos à
esquerda, resumo do pedido fixo à direita. Mobile com resumo colapsável no topo
mostrando o valor — o padrão que Shopify consolidou.

### Passo 1 — Seus dados

Os campos que já existem hoje: nome, e-mail, telefone, CPF, nascimento
(opcional), Instagram (opcional), look, cor e aceite dos termos. Mesma validação
do formulário atual, incluindo dígito verificador de CPF.

Avançar não cria cobrança — só valida e guarda em memória no cliente.

### Passo 2 — Pagamento

Escolha entre dois métodos, com o resumo refletindo o valor na hora:

- **PIX — R$ 449,00.** Gera a cobrança, mostra QR Code e botão de copiar. Um
  contador mostra o tempo restante. A tela consulta o status a cada 3 segundos e
  vira ingresso sozinha quando o pagamento cai.
- **Cartão — R$ 499,00 em até 3x.** Número com máscara e bandeira detectada,
  nome impresso, validade, CVV. O Asaas exige do titular **CEP e número do
  endereço**; esses dois campos aparecem apenas quando cartão é escolhido, com o
  CEP preenchendo o endereço automaticamente. Resposta imediata: aprovado ou
  recusado na mesma requisição.

### Passo 3 — Ingresso

Aprovado, a tela mostra o ingresso com o QR de check-in, o código e os dados do
evento, reaproveitando o `EntryTicket` que já existe. O ingresso segue
resgatável por CPF na seção `/#resgate` da home.

### Caminhos que não são o feliz

| Situação | O que a pessoa vê |
|---|---|
| Cartão recusado | Motivo tratado em linguagem clara, dados preservados, botão de tentar de novo e opção de trocar para PIX |
| Cartão em análise antifraude | "Estamos confirmando seu pagamento" com o pedido salvo; o webhook resolve e o ingresso aparece em `/#resgate` |
| PIX expirou | Aviso e botão para gerar uma nova cobrança |
| CPF já pago | "Você já tem ingresso" com link direto para `/#resgate` |
| CPF cadastrado mas não pago | Segue normalmente, reaproveitando o cadastro |

## 5. Arquitetura

```
Browser (HTTPS)  ──►  Route Handler (Next)  ──►  Asaas API
                             │
                             ▼
                      Supabase (leads + orders)
                             ▲
                             │
     POST /api/asaas/webhook ◄──  Asaas (eventos de cobrança)
```

**Dados de cartão nunca são persistidos.** Trafegam do browser para o Route
Handler sobre HTTPS, de lá para o Asaas, e são descartados ao fim da requisição.
Nunca vão para banco, log ou resposta.

### Módulos

Cada arquivo tem um propósito só e pode ser lido isoladamente.

| Arquivo | Responsabilidade | Depende de |
|---|---|---|
| `lib/asaas.ts` | Falar HTTP com o Asaas: autenticação, timeout, erros tipados, `findOrCreateCustomer`, `createPixPayment`, `getPixQrCode`, `createCardPayment`, `getPayment`, `hasPixKey` | `fetch`, env |
| `lib/pricing.ts` | Traduzir método + parcelas em valor. **Única** fonte de valor do sistema | `content/checkout.ts` |
| `lib/orders.ts` | Ciclo de vida do pedido no Supabase e confirmação idempotente que emite o ingresso | `lib/supabase/server`, `lib/tickets` |
| `content/checkout.ts` | Preços, parcelas e textos que a equipe edita | — |
| `app/api/checkout/pix/route.ts` | Criar lead + cobrança PIX, devolver QR | orders, asaas, pricing |
| `app/api/checkout/card/route.ts` | Criar lead + cobrança cartão, devolver resultado | orders, asaas, pricing |
| `app/api/checkout/status/route.ts` | Polling do PIX | orders, asaas |
| `app/api/asaas/webhook/route.ts` | Receber eventos, validar token, despachar | orders |
| `components/checkout/*` | UI: `CheckoutClient`, `StepIdentity`, `StepPayment`, `PixPanel`, `CardForm`, `OrderSummary` | — |

`components/RegistrationForm.tsx` deixa de ser usado por `/inscricao`. Os campos
de identificação migram para `StepIdentity` reaproveitando o componente `Field` e
os `LookPicker`/`ColorPicker` existentes. O arquivo antigo é removido junto com
`InterestTicket`, que descrevia o fluxo de "interesse em análise" que deixa de
existir. `POST /api/inscricao` também é removido: nada mais o chama.

### Preço: sempre no servidor

O cliente informa **método e número de parcelas**, nunca o valor. O Route
Handler calcula por `lib/pricing.ts` e é esse número que vai para o Asaas.
Impede que alguém edite o payload e compre por R$ 1,00.

```ts
// content/checkout.ts — editável pela equipe
export const checkoutPricing = {
  pix: 449.0,
  creditCard: 499.0,
  maxInstallments: 3,
};
```

## 6. Banco de dados

Migration `20260810000000_checkout_asaas.sql`.

### Tabela `orders` (nova)

Separada de `leads` porque uma pessoa pode ter várias tentativas — PIX que
expirou, cartão recusado, depois cartão aprovado. Uma linha por tentativa
preserva o histórico e mantém `leads` com uma responsabilidade só.

```sql
create table public.orders (
  id                uuid primary key default gen_random_uuid(),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  lead_id           uuid references public.leads(id) on delete set null,
  asaas_customer_id text,
  asaas_payment_id  text unique,
  billing_type      text not null check (billing_type in ('PIX','CREDIT_CARD')),
  installment_count int  not null default 1,
  value             numeric(10,2) not null,
  status            text not null default 'PENDING',
  pix_payload       text,
  pix_expires_at    timestamptz,
  paid_at           timestamptz,
  failure_reason    text
);
```

`asaas_payment_id` é único: é o que torna a confirmação idempotente.

Status possíveis: `PENDING`, `CONFIRMED`, `RECEIVED`, `OVERDUE`, `REFUNDED`,
`CHARGEBACK`, `FAILED`, `AWAITING_RISK_ANALYSIS`.

### Tabela `asaas_webhook_events` (nova)

```sql
create table public.asaas_webhook_events (
  id           text primary key,
  event        text not null,
  payment_id   text,
  received_at  timestamptz not null default now()
);
```

O Asaas reenvia eventos e pode entregar o mesmo evento duas vezes. O `insert`
com chave primária no `id` do evento é a trava: conflito significa que já foi
processado, responde 200 e não faz nada.

### Alterações em `leads`

```sql
alter table public.leads add column if not exists asaas_customer_id text;
-- check de status passa a aceitar 'awaiting_payment' e 'refunded'
```

Segue a mesma política de RLS das tabelas existentes: RLS ligado, sem policies
para `anon`/`authenticated`, acesso só via `service_role`.

### Mudança de comportamento: CPF duplicado

Hoje `POST /api/inscricao` rejeita CPF repetido com 409. No checkout isso
prenderia quem teve o PIX expirado.

Nova regra, no `lib/orders.ts`:

- CPF **inexistente** → cria a lead com status `awaiting_payment`.
- CPF **existente e não pago** → reaproveita a lead, atualiza os dados e deixa pagar.
- CPF **existente e pago** (`confirmed` com `ticket_code`) → responde 409 com uma
  mensagem que aponta para o resgate por CPF.

## 7. Confirmação do pagamento

### 7.1 Duas fontes, um caminho

Webhook e polling chegam à mesma função `confirmOrderPaid(paymentId)`, que é
idempotente: rodar duas vezes não emite dois ingressos. A garantia vem de duas
camadas — o `unique` em `asaas_payment_id` e o `confirmLeadPurchase` existente,
que já devolve o ingresso atual se a lead estiver `confirmed`.

1. **Webhook — fonte da verdade.** `PAYMENT_CONFIRMED` e `PAYMENT_RECEIVED`
   marcam a order como paga, promovem a lead para `confirmed` e emitem
   `ticket_code` + QR.
2. **Polling — rede de segurança.** A tela do PIX consulta
   `/api/checkout/status` a cada 3s. A rota lê a order no banco; se ainda estiver
   pendente, consulta o Asaas direto. Se o webhook atrasar ou falhar, a
   confirmação acontece do mesmo jeito.

O polling para sozinho quando confirma, quando expira ou após 15 minutos, para
não deixar aba esquecida batendo na API indefinidamente.

### 7.2 Eventos tratados

| Evento | Efeito |
|---|---|
| `PAYMENT_CONFIRMED` | Order paga, lead `confirmed`, ingresso emitido |
| `PAYMENT_RECEIVED` | Idem (o dinheiro liquidou); idempotente com o anterior |
| `PAYMENT_OVERDUE` | Order `OVERDUE`; a tela oferece nova tentativa |
| `PAYMENT_REFUNDED` | Order `REFUNDED`, ingresso revogado, lead volta para `refunded` |
| `PAYMENT_CHARGEBACK_REQUESTED` | Order `CHARGEBACK`, ingresso revogado, destaque no admin |
| `PAYMENT_DELETED` | Order `FAILED` |

Eventos não reconhecidos são registrados e respondidos com 200 — devolver erro
faria o Asaas pausar a fila inteira.

### 7.3 Cartão em análise antifraude

Se a resposta vier `AWAITING_RISK_ANALYSIS`, a order fica nesse status e a tela
mostra "estamos confirmando seu pagamento". Não emite ingresso. O desfecho chega
por webhook e o ingresso aparece no resgate por CPF em `/#resgate`.

### 7.4 PIX indisponível

`lib/asaas.ts` expõe `hasPixKey()`, que consulta `GET /v3/pix/addressKeys` e
guarda o resultado em cache por 5 minutos. A página `/inscricao` é renderizada no
servidor e passa esse booleano para o checkout. Sem chave, a opção PIX não é
exibida e o cartão fica selecionado.

A rota `POST /api/checkout/pix` valida de novo no servidor e responde 503 com
mensagem clara caso alguém chegue lá por outro caminho — validação de UI não é
validação.

## 8. Segurança

| Risco | Mitigação |
|---|---|
| Vazamento da chave da API | `ASAAS_API_KEY` sem `NEXT_PUBLIC_`, só em Route Handler. **A chave começa com `$` e precisa ser escapada como `\$` no `.env`** — o Next.js expande `$VAR` e a chave chegaria vazia |
| Webhook forjado | Header `asaas-access-token` comparado com `ASAAS_WEBHOOK_TOKEN` em tempo constante (`timingSafeEqual`); sem match, 401 |
| Webhook duplicado | Chave primária em `asaas_webhook_events.id` |
| Adulteração de valor | Valor calculado no servidor; o cliente só escolhe método e parcelas |
| Teste de cartões roubados | Limite de tentativas de pagamento por CPF e por IP em janela de tempo, contado na tabela `orders` |
| Dados de cartão em repouso | Nunca persistidos, nunca logados, nunca devolvidos |
| Recusa por IP errado | `remoteIp` extraído de `x-forwarded-for` (primeiro IP). O Asaas recusa se receber o IP do servidor |
| Erro do gateway virando ingresso | Ingresso só é emitido em `CONFIRMED`/`RECEIVED`. Nunca na criação da cobrança |

## 9. Painel admin

`AdminLeadsPanel` ganha, por inscrição: método, status do pagamento, valor,
parcelas e data. O dashboard ganha receita **paga** e **pendente**, e contagem
por método.

Confirmar e revogar manualmente continuam existindo como escape para venda
presencial ou transferência fora do gateway.

## 10. Tratamento de erros

| Falha | Resposta ao usuário | Registro |
|---|---|---|
| Asaas fora do ar / timeout | "Não conseguimos falar com o meio de pagamento. Tente em instantes." + link do WhatsApp | `console.error` com o status |
| Cartão recusado | Mensagem tratada por tipo, dados preservados | Motivo salvo em `failure_reason` |
| Supabase indisponível | Bloqueia antes de cobrar. Nunca cobra sem conseguir registrar | `console.error` |
| Cobrança criada mas gravação falhou | A cobrança é cancelada no Asaas para não deixar dinheiro órfão | `console.error` com o `payment_id` |
| Webhook com token inválido | 401 sem corpo | `console.warn` com o IP |

Timeout de 20s nas chamadas ao Asaas. Em timeout na criação de cobrança, o
sistema **consulta antes de recriar**, usando `externalReference` — evita cobrar
duas vezes a mesma pessoa.

## 11. Verificação

Sem framework de teste no projeto hoje. Introduzir um está fora do escopo desta
entrega, então a verificação é explícita:

**Automatizável agora:**

- `npm run build` e `npm run lint` limpos.
- Script de fumaça em `scripts/` que exercita `lib/pricing.ts` (valores e
  parcelas), `parseTicketQrPayload` e a validação de payload das rotas.

**Manual, em produção, antes de anunciar** — o Asaas de produção não simula
cartão, então o teste é uma compra real de valor cheio, estornada em seguida:

1. Cartão real aprovado → ingresso na hora → QR válido no scanner do `/admin/checkin`.
2. Cartão inválido → mensagem clara, sem lead órfã com status pago.
3. Estorno pelo painel do Asaas → webhook chega → ingresso revogado.
4. Repetir com PIX assim que a chave PIX existir.
5. Conferir em Logs de Webhooks do Asaas que os eventos saíram com 200.

## 12. Variáveis de ambiente

```bash
ASAAS_API_URL=https://api.asaas.com/v3
ASAAS_API_KEY=\$aact_prod_...      # a barra invertida é obrigatória
ASAAS_WEBHOOK_TOKEN=...            # o mesmo colado no painel do Asaas
ASAAS_WALLET_ID=...                # guardado; sem uso enquanto não houver split
```

Configuração do webhook no painel do Asaas:

- URL: `https://bodyfitdaysunset.com.br/api/asaas/webhook`
- Versão: v3 · Tipo de envio: **Sequencial** · Fila ativada
- Token: o valor de `ASAAS_WEBHOOK_TOKEN`
- Eventos: `PAYMENT_CONFIRMED`, `PAYMENT_RECEIVED`, `PAYMENT_OVERDUE`,
  `PAYMENT_REFUNDED`, `PAYMENT_CHARGEBACK_REQUESTED`, `PAYMENT_DELETED`

Só salvar depois que a rota estiver em produção: o Asaas testa a URL ao salvar e
desativa a fila se receber erro.

## 13. Ordem de implementação

1. Migration + `content/checkout.ts` + `lib/pricing.ts`
2. `lib/asaas.ts`
3. `lib/orders.ts`
4. Rotas de API (`pix`, `card`, `status`, `webhook`)
5. UI do checkout
6. Painel admin
7. Remoção do fluxo antigo (`RegistrationForm`, `InterestTicket`, `/api/inscricao`)
8. Build, lint e roteiro de verificação manual
