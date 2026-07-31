-- Migration: create_app_config
-- Controle global da landing (abrir/fechar formulário).

create table if not exists public.app_config (
  id int primary key default 1 check (id = 1),
  registration_open boolean not null default true,
  updated_at timestamptz not null default now()
);

insert into public.app_config (id, registration_open)
values (1, true)
on conflict (id) do nothing;

comment on table public.app_config is
  'Configuração global da LP Body&Fit Day Sunset (singleton).';

alter table public.app_config enable row level security;

revoke all on table public.app_config from anon, authenticated;
grant select, insert, update, delete on table public.app_config to service_role;
