-- Migration: checkout_asaas
-- Rode no SQL Editor do Supabase (ou via CLI).
-- Pedidos do checkout transparente (Asaas) + trava anti-duplicata de webhook.

-- ---------------------------------------------------------------------------
-- leads: vínculo com o cliente no Asaas e novos estados do funil
-- ---------------------------------------------------------------------------
alter table public.leads
  add column if not exists asaas_customer_id text;

comment on column public.leads.asaas_customer_id is
  'ID do cliente correspondente no Asaas (cus_...). Reaproveitado entre tentativas.';

-- 'awaiting_payment': checkout iniciado, pagamento ainda não confirmado.
-- 'refunded': pagamento estornado ou com chargeback; ingresso revogado.
do $$
begin
  alter table public.leads drop constraint if exists leads_status_check;
  alter table public.leads
    add constraint leads_status_check
    check (status in (
      'new', 'contacted', 'awaiting_payment',
      'confirmed', 'cancelled', 'refunded'
    ));
end $$;

-- ---------------------------------------------------------------------------
-- orders: uma linha por TENTATIVA de pagamento
-- ---------------------------------------------------------------------------
-- Separada de `leads` de propósito: uma pessoa pode ter PIX expirado, cartão
-- recusado e só então um cartão aprovado. Guardar cada tentativa preserva o
-- histórico e mantém `leads` com uma responsabilidade só.
create table if not exists public.orders (
  id                uuid primary key default gen_random_uuid(),
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),

  lead_id           uuid references public.leads (id) on delete set null,

  asaas_customer_id text,
  -- Único: é o que torna a confirmação idempotente. O webhook do Asaas
  -- reenvia eventos, e o mesmo pagamento nunca pode virar dois ingressos.
  asaas_payment_id  text unique,

  billing_type      text not null check (billing_type in ('PIX', 'CREDIT_CARD')),
  installment_count int  not null default 1 check (installment_count between 1 and 12),
  value             numeric(10, 2) not null check (value > 0),

  status            text not null default 'PENDING'
    check (status in (
      'PENDING', 'AWAITING_RISK_ANALYSIS', 'CONFIRMED', 'RECEIVED',
      'OVERDUE', 'REFUNDED', 'CHARGEBACK', 'FAILED'
    )),

  -- Copia-e-cola do PIX. Não é dado sensível: é público por natureza.
  pix_payload       text,
  pix_expires_at    timestamptz,

  paid_at           timestamptz,
  failure_reason    text
);

-- Fora do CREATE de propósito: assim a migration também corrige uma base
-- em que a tabela já foi criada sem esta coluna.
-- Guardado para limitar tentativas de pagamento e travar teste de cartões.
alter table public.orders
  add column if not exists client_ip text;

create index if not exists orders_lead_id_idx on public.orders (lead_id);
create index if not exists orders_created_at_idx on public.orders (created_at desc);
create index if not exists orders_status_idx on public.orders (status);
create index if not exists orders_client_ip_idx on public.orders (client_ip, created_at desc);

comment on table public.orders is
  'Tentativas de pagamento do checkout transparente (Asaas). Uma linha por cobrança criada.';
comment on column public.orders.asaas_payment_id is
  'ID da cobrança no Asaas (pay_...). Único — base da idempotência da confirmação.';
comment on column public.orders.status is
  'Espelha o status da cobrança no Asaas. Só CONFIRMED/RECEIVED emitem ingresso.';

-- ---------------------------------------------------------------------------
-- asaas_webhook_events: trava de reprocessamento
-- ---------------------------------------------------------------------------
-- O Asaas reenvia eventos em caso de falha e pode entregar o mesmo evento mais
-- de uma vez. O insert com PK no id do evento é a trava: conflito significa
-- "já processei", e a rota responde 200 sem fazer nada.
create table if not exists public.asaas_webhook_events (
  id          text primary key,
  event       text not null,
  payment_id  text,
  received_at timestamptz not null default now()
);

create index if not exists asaas_webhook_events_payment_id_idx
  on public.asaas_webhook_events (payment_id);

comment on table public.asaas_webhook_events is
  'Eventos de webhook já processados. Existe para impedir reprocessamento.';

-- ---------------------------------------------------------------------------
-- RLS — mesma política das tabelas existentes:
-- nada para anon/authenticated; acesso só pela API Next com service_role.
-- ---------------------------------------------------------------------------
alter table public.orders enable row level security;
alter table public.asaas_webhook_events enable row level security;

revoke all on table public.orders from anon, authenticated;
revoke all on table public.asaas_webhook_events from anon, authenticated;

grant select, insert, update, delete on table public.orders to service_role;
grant select, insert, update, delete on table public.asaas_webhook_events to service_role;
