-- Migration: checkout_coupons
-- Rode no SQL Editor do Supabase (ou via CLI).
-- Cupons de desconto do checkout.

-- ---------------------------------------------------------------------------
-- coupons
-- ---------------------------------------------------------------------------
-- Cupons vivem NO BANCO, nunca no código do site. Um código de desconto que
-- chega ao navegador pode ser lido no DevTools por qualquer visitante — e um
-- cupom de 95% vazado é prejuízo direto. Aqui só o servidor enxerga.
create table if not exists public.coupons (
  code             text primary key,
  discount_percent int not null check (discount_percent between 1 and 100),

  active           boolean not null default true,
  /** null = ilimitado. */
  max_uses         int check (max_uses is null or max_uses > 0),
  used_count       int not null default 0 check (used_count >= 0),
  expires_at       timestamptz,

  note             text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

comment on table public.coupons is
  'Cupons de desconto. Validados exclusivamente no servidor — nunca expostos ao navegador.';
comment on column public.coupons.code is
  'Código em MAIÚSCULAS. A API normaliza a entrada antes de comparar.';
comment on column public.coupons.used_count is
  'Incrementado só quando o pagamento é confirmado, nunca na tentativa.';

-- ---------------------------------------------------------------------------
-- orders: qual cupom foi usado e quanto ele descontou
-- ---------------------------------------------------------------------------
alter table public.orders
  add column if not exists coupon_code text,
  add column if not exists discount_value numeric(10, 2) not null default 0;

create index if not exists orders_coupon_code_idx
  on public.orders (coupon_code)
  where coupon_code is not null;

comment on column public.orders.coupon_code is
  'Cupom aplicado nesta tentativa de pagamento.';
comment on column public.orders.discount_value is
  'Quanto o cupom abateu, em reais. `value` já é o valor final cobrado.';

-- ---------------------------------------------------------------------------
-- Incremento atômico do uso
-- ---------------------------------------------------------------------------
-- Duas compras simultâneas com o mesmo cupom de uso único não podem passar as
-- duas. O update condicional resolve na própria linha: quem chegar depois não
-- encontra linha para atualizar e não consome o cupom.
create or replace function public.consume_coupon(coupon_code text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  updated int;
begin
  update public.coupons
     set used_count = used_count + 1,
         updated_at = now()
   where code = upper(coupon_code)
     and active
     and (expires_at is null or expires_at > now())
     and (max_uses is null or used_count < max_uses);

  get diagnostics updated = row_count;
  return updated > 0;
end;
$$;

comment on function public.consume_coupon(text) is
  'Consome um uso do cupom de forma atômica. Devolve false se esgotado/expirado/inativo.';

-- ---------------------------------------------------------------------------
-- Cupom DANIELXP — 95% de desconto, uso único
-- ---------------------------------------------------------------------------
insert into public.coupons (code, discount_percent, max_uses, note)
values ('DANIELXP', 95, 1, 'Cortesia — uso único')
on conflict (code) do update
  set discount_percent = excluded.discount_percent,
      max_uses         = excluded.max_uses,
      note             = excluded.note,
      active           = true,
      updated_at       = now();

-- ---------------------------------------------------------------------------
-- RLS — mesma política das demais tabelas: só service_role.
-- ---------------------------------------------------------------------------
alter table public.coupons enable row level security;

revoke all on table public.coupons from anon, authenticated;
revoke all on function public.consume_coupon(text) from anon, authenticated;

grant select, insert, update, delete on table public.coupons to service_role;
grant execute on function public.consume_coupon(text) to service_role;
