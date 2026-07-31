-- Migration: ticket_fields
-- Campos do ingresso (QR) e check-in na entrada.

alter table public.leads
  add column if not exists ticket_code text,
  add column if not exists ticket_issued_at timestamptz,
  add column if not exists checked_in_at timestamptz;

create unique index if not exists leads_ticket_code_unique_idx
  on public.leads (ticket_code)
  where ticket_code is not null;

create index if not exists leads_checked_in_at_idx
  on public.leads (checked_in_at)
  where checked_in_at is not null;

comment on column public.leads.ticket_code is
  'Código do ingresso gerado quando o operador confirma a compra.';
comment on column public.leads.ticket_issued_at is
  'Momento em que o ingresso/QR foi emitido.';
comment on column public.leads.checked_in_at is
  'Momento do check-in na porta do evento.';
