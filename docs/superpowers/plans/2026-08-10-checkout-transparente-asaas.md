# Checkout transparente Asaas — plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Vender ingressos do Body&Fit Day Sunset direto em `/inscricao`, com PIX e cartão de crédito via Asaas, emitindo o ingresso automaticamente quando o pagamento é aprovado.

**Architecture:** Route Handlers do Next falam com a API do Asaas e persistem em `orders`/`leads` no Supabase. O webhook do Asaas é a fonte da verdade da confirmação; o polling do PIX é a rede de segurança. Dados de cartão trafegam pela rota e nunca são persistidos.

**Tech Stack:** Next.js 16 (App Router), React 19, TypeScript, Tailwind v4, Supabase (service role), API Asaas v3.

**Spec:** `docs/superpowers/specs/2026-08-10-checkout-transparente-asaas-design.md`

## Global Constraints

- Preço: PIX `R$ 449,00`; cartão `R$ 499,00` em até `3` parcelas. Definidos em `content/checkout.ts`, nunca hardcoded em componente ou rota.
- O valor enviado ao Asaas é **sempre** calculado no servidor. O cliente envia apenas método e nº de parcelas.
- `ASAAS_API_KEY` nunca com prefixo `NEXT_PUBLIC_`, nunca importada em componente `"use client"`.
- Dados de cartão nunca em banco, log ou resposta HTTP.
- Ingresso só é emitido em `CONFIRMED` ou `RECEIVED`. Nunca na criação da cobrança.
- Textos de UI em pt-BR, seguindo o tom editorial do projeto. Cores só via tokens existentes (`pink`, `pink-deep`, `cream`, `shell`, `ink`, `muted`, `brown`).
- Mensagens de commit em inglês, no imperativo, seguindo o histórico do repo.

---

## Mapa de arquivos

| Arquivo | Responsabilidade |
|---|---|
| `supabase/migrations/20260810000000_checkout_asaas.sql` | Tabelas `orders` e `asaas_webhook_events`, colunas e status novos em `leads` |
| `content/checkout.ts` | Preços, parcelas e textos editáveis pela equipe |
| `lib/pricing.ts` | Método + parcelas → valor. Única fonte de valor |
| `lib/asaas.ts` | Cliente HTTP do Asaas e operações de domínio |
| `lib/orders.ts` | Ciclo de vida do pedido e confirmação idempotente |
| `app/api/checkout/pix/route.ts` | Cria lead + cobrança PIX, devolve QR |
| `app/api/checkout/card/route.ts` | Cria lead + cobrança cartão, devolve resultado |
| `app/api/checkout/status/route.ts` | Polling do PIX |
| `app/api/asaas/webhook/route.ts` | Recebe e despacha eventos do Asaas |
| `components/checkout/CheckoutClient.tsx` | Estado dos passos e orquestração |
| `components/checkout/StepIdentity.tsx` | Passo 1 — dados, look e cor |
| `components/checkout/StepPayment.tsx` | Passo 2 — escolha de método |
| `components/checkout/CardForm.tsx` | Formulário de cartão |
| `components/checkout/PixPanel.tsx` | QR, copia-e-cola, contador, polling |
| `components/checkout/OrderSummary.tsx` | Resumo do pedido (sticky no desktop, colapsável no mobile) |
| `components/checkout/CheckoutField.tsx` | Input compartilhado dos passos |
| `scripts/smoke-checkout.mjs` | Verificação de `lib/pricing.ts` e das máscaras |

Removidos ao final: `components/RegistrationForm.tsx`, `components/InterestTicket.tsx`, `app/api/inscricao/route.ts`.

---

## Task 1: Fundação — migration, conteúdo e preços

**Files:**
- Create: `supabase/migrations/20260810000000_checkout_asaas.sql`
- Create: `content/checkout.ts`
- Create: `lib/pricing.ts`
- Create: `scripts/smoke-checkout.mjs`

**Interfaces produced:**

```ts
// content/checkout.ts
export const checkoutPricing: {
  pix: number;            // 449
  creditCard: number;     // 499
  maxInstallments: number;// 3
};
export const checkoutCopy: {
  steps: readonly [string, string, string];
  pixLabel: string; pixHint: string;
  cardLabel: string; cardHint: string;
  secureNote: string;
};

// lib/pricing.ts
export type BillingType = "PIX" | "CREDIT_CARD";
export function priceFor(billingType: BillingType): number;
export function installmentOptions(): Array<{ count: number; total: number; each: number; label: string }>;
export function resolveCharge(billingType: BillingType, installmentCount: number):
  { value: number; installmentCount: number; installmentValue: number | null };
export function formatBRL(value: number): string;
```

`resolveCharge` recusa `installmentCount` fora de `1..maxInstallments` e recusa parcelamento em PIX, jogando `Error`. `installmentValue` arredonda para 2 casas e a última parcela absorve o centavo residual.

- [ ] **Step 1:** Escrever a migration com `orders`, `asaas_webhook_events`, `leads.asaas_customer_id` e o novo check de status, seguindo o padrão de RLS das migrations existentes.
- [ ] **Step 2:** Escrever `content/checkout.ts` com preços e textos.
- [ ] **Step 3:** Escrever `lib/pricing.ts`.
- [ ] **Step 4:** Escrever `scripts/smoke-checkout.mjs` cobrindo: PIX = 449; cartão 1x = 499; cartão 3x soma exatamente 499; parcelas fora do range lançam erro; PIX parcelado lança erro; `formatBRL(449)` = `"R$ 449,00"`.
- [ ] **Step 5:** Rodar `node scripts/smoke-checkout.mjs` — esperado: todas as asserções passam.
- [ ] **Step 6:** Rodar a migration no Supabase e confirmar que as tabelas existem.
- [ ] **Step 7:** Commit.

---

## Task 2: Cliente Asaas

**Files:**
- Create: `lib/asaas.ts`

**Interfaces consumed:** `BillingType` de `lib/pricing.ts`.

**Interfaces produced:**

```ts
export class AsaasError extends Error {
  status: number;
  code: string | null;
  userMessage: string;   // pt-BR, seguro para exibir
}

export type AsaasPayment = {
  id: string; status: string; value: number;
  billingType: string; dueDate: string;
  invoiceUrl?: string; externalReference?: string;
};

export type AsaasPixQrCode = {
  encodedImage: string; payload: string; expirationDate: string;
};

export type CardInput = {
  holderName: string; number: string;
  expiryMonth: string; expiryYear: string; ccv: string;
};

export type CardHolderInput = {
  name: string; email: string; cpfCnpj: string;
  postalCode: string; addressNumber: string;
  addressComplement?: string; phone: string;
};

export function isAsaasConfigured(): boolean;
export async function hasPixKey(): Promise<boolean>;              // cache 5 min
export async function findOrCreateCustomer(input: {
  name: string; cpfCnpj: string; email: string; mobilePhone: string; externalReference: string;
}): Promise<string>;                                              // devolve customerId
export async function createPixPayment(input: {
  customerId: string; value: number; description: string; externalReference: string;
}): Promise<AsaasPayment>;
export async function getPixQrCode(paymentId: string): Promise<AsaasPixQrCode>;
export async function createCardPayment(input: {
  customerId: string; value: number; installmentCount: number;
  description: string; externalReference: string;
  card: CardInput; holder: CardHolderInput; remoteIp: string;
}): Promise<AsaasPayment>;
export async function getPayment(paymentId: string): Promise<AsaasPayment>;
export async function findPaymentByExternalReference(ref: string): Promise<AsaasPayment | null>;
export async function cancelPayment(paymentId: string): Promise<void>;
```

Requisitos: timeout de 20s via `AbortSignal.timeout`; header `access_token` + `User-Agent: BodyFitDaySunset/1.0`; GET sem body (o Asaas devolve 403 se houver); erros do Asaas convertidos em `AsaasError` com `userMessage` tratada e sem eco de dado sensível.

- [ ] **Step 1:** Escrever `lib/asaas.ts`.
- [ ] **Step 2:** Verificar com `npx tsc --noEmit` — esperado: sem erro.
- [ ] **Step 3:** Commit.

---

## Task 3: Pedidos e confirmação idempotente

**Files:**
- Create: `lib/orders.ts`

**Interfaces consumed:** tudo de `lib/asaas.ts`; `confirmLeadPurchase` e `revokeLeadTicket` de `lib/tickets.ts`; `createServiceClient` de `lib/supabase/server.ts`.

**Interfaces produced:**

```ts
export type CheckoutIdentity = {
  name: string; email: string; phone: string; cpf: string;
  birthdate?: string | null; instagram?: string | null;
  lookIntent: string; colorIntent: string;
};

export type OrderRow = { /* espelha a tabela orders */ };

export type LeadResolution =
  | { ok: true; leadId: string }
  | { ok: false; reason: "already_paid"; ticketCode: string };

export async function resolveLeadForCheckout(identity: CheckoutIdentity): Promise<LeadResolution>;
export async function createOrder(input: {
  leadId: string; billingType: BillingType; installmentCount: number;
  value: number; asaasCustomerId: string; asaasPaymentId: string;
  pixPayload?: string | null; pixExpiresAt?: string | null; status: string;
}): Promise<OrderRow>;
export async function confirmOrderPaid(paymentId: string): Promise<{ ticketCode: string } | null>;
export async function markOrderStatus(paymentId: string, status: string, failureReason?: string): Promise<void>;
export async function revokeOrder(paymentId: string, status: "REFUNDED" | "CHARGEBACK"): Promise<void>;
export async function getOrderStatus(orderId: string): Promise<{
  status: string; billingType: string; ticketCode: string | null; pixExpiresAt: string | null;
} | null>;
export async function tooManyAttempts(cpf: string, ip: string): Promise<boolean>;
export async function recordWebhookEvent(id: string, event: string, paymentId: string | null): Promise<boolean>;
```

`resolveLeadForCheckout` implementa a regra de CPF da spec §6. `confirmOrderPaid` é idempotente e devolve `null` se o pedido não existir. `recordWebhookEvent` devolve `false` quando o evento já foi processado. `tooManyAttempts` limita a 5 tentativas por CPF e 10 por IP em 15 minutos.

- [ ] **Step 1:** Escrever `lib/orders.ts`.
- [ ] **Step 2:** `npx tsc --noEmit` — esperado: sem erro.
- [ ] **Step 3:** Commit.

---

## Task 4: Rotas de API

**Files:**
- Create: `app/api/checkout/pix/route.ts`
- Create: `app/api/checkout/card/route.ts`
- Create: `app/api/checkout/status/route.ts`
- Create: `app/api/asaas/webhook/route.ts`
- Create: `lib/checkout-validation.ts`

**Interfaces produced:**

```ts
// lib/checkout-validation.ts
export function validateIdentity(body: unknown): { ok: true; value: CheckoutIdentity } | { ok: false; errors: string[] };
export function validateCard(body: unknown): { ok: true; value: { card: CardInput; postalCode: string; addressNumber: string; addressComplement: string | null } } | { ok: false; errors: string[] };
export function clientIp(request: Request): string;
```

Contratos HTTP:

- `POST /api/checkout/pix` → `200 { orderId, qrCode: { encodedImage, payload, expirationDate } }` · `409 { message, redirectTo }` se já pago · `503` se não houver chave PIX.
- `POST /api/checkout/card` → `200 { status: "APPROVED", ticketCode }` · `200 { status: "IN_ANALYSIS", orderId }` · `402 { message }` se recusado · `409` se já pago.
- `GET /api/checkout/status?orderId=` → `200 { status, ticketCode }`.
- `POST /api/asaas/webhook` → `200` sempre que o token for válido; `401` sem corpo se não for.

Regras: valor sempre por `resolveCharge`; `remoteIp` do comprador; se a cobrança for criada mas a gravação local falhar, chamar `cancelPayment` para não deixar cobrança órfã; comparação do token do webhook com `timingSafeEqual`.

- [ ] **Step 1:** Escrever `lib/checkout-validation.ts`, reaproveitando `isValidCpf`/`isValidEmail`/`isValidPhone` de `lib/utils.ts`.
- [ ] **Step 2:** Escrever as quatro rotas.
- [ ] **Step 3:** `npx tsc --noEmit` — esperado: sem erro.
- [ ] **Step 4:** Commit.

---

## Task 5: UI do checkout

**Files:**
- Create: `components/checkout/*` (7 arquivos do mapa)
- Modify: `app/inscricao/page.tsx`

**Interfaces consumed:** contratos HTTP da Task 4; `checkoutPricing`/`checkoutCopy`; `LookPicker`/`ColorPicker`; `EntryTicket`; `MagneticButton`.

Requisitos de UI: duas colunas no desktop com resumo sticky, resumo colapsável no mobile; indicador de passos; máscara e bandeira do cartão; CEP consultando ViaCEP para preencher endereço; PIX com QR, copiar, contador e polling de 3s que para em 15 min; estados de recusa, análise e expiração conforme spec §4; selo de pagamento seguro; foco movido para o topo do passo a cada transição; `aria-live` nos estados de resultado.

`app/inscricao/page.tsx` continua Server Component: resolve `hasPixKey()` e passa `pixAvailable` para o `CheckoutClient`.

- [ ] **Step 1:** `CheckoutField`, `OrderSummary`.
- [ ] **Step 2:** `StepIdentity`.
- [ ] **Step 3:** `CardForm`, `PixPanel`.
- [ ] **Step 4:** `StepPayment`, `CheckoutClient`.
- [ ] **Step 5:** Reescrever `app/inscricao/page.tsx`.
- [ ] **Step 6:** `npm run build` — esperado: sucesso.
- [ ] **Step 7:** Commit.

---

## Task 6: Painel admin

**Files:**
- Modify: `lib/admin-stats.ts`, `lib/tickets.ts`
- Modify: `components/admin/AdminLeadsPanel.tsx`, `components/admin/AdminDashboard.tsx`

Cada inscrição passa a mostrar método, status, valor, parcelas e data do pagamento. O dashboard ganha receita paga e pendente e contagem por método. `listLeadsForAdmin` faz join com a última order de cada lead.

- [ ] **Step 1:** Estender `listLeadsForAdmin` e `getAdminStats`.
- [ ] **Step 2:** Exibir no painel e no dashboard.
- [ ] **Step 3:** `npm run build` — esperado: sucesso.
- [ ] **Step 4:** Commit.

---

## Task 7: Remover o fluxo antigo e fechar

**Files:**
- Delete: `components/RegistrationForm.tsx`, `components/InterestTicket.tsx`, `app/api/inscricao/route.ts`
- Modify: `.env.example`, `README.md`

- [ ] **Step 1:** Confirmar com `grep` que nada mais importa os três arquivos e removê-los.
- [ ] **Step 2:** Documentar as variáveis do Asaas em `.env.example` (com o aviso do `\$`) e a configuração do webhook no `README.md`.
- [ ] **Step 3:** `npm run lint` e `npm run build` — esperado: ambos limpos.
- [ ] **Step 4:** `node scripts/smoke-checkout.mjs` — esperado: todas as asserções passam.
- [ ] **Step 5:** Commit.

---

## Verificação final (manual, com o cliente)

Roteiro da spec §11, a ser executado em produção antes do anúncio: compra real com cartão e estorno, cartão inválido, chegada do webhook com 200 nos Logs de Webhooks, QR válido no `/admin/checkin`, e o ciclo do PIX assim que a chave PIX existir.
