-- Migration: create_leads
-- Rode no SQL Editor do Supabase (ou via CLI).
-- Tabela de interesses capturados pelo formulário da landing.

create extension if not exists "pgcrypto";

create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null,
  email text not null,
  phone text not null,
  cpf text not null,
  birthdate date,
  instagram text,
  event text not null default 'Body&Fit Day Sunset',
  source text not null default 'landing-page',
  status text not null default 'new'
    check (status in ('new', 'contacted', 'confirmed', 'cancelled'))
);

create index if not exists leads_created_at_idx on public.leads (created_at desc);
create index if not exists leads_email_idx on public.leads (email);
create index if not exists leads_status_idx on public.leads (status);
create unique index if not exists leads_cpf_unique_idx on public.leads (cpf);

comment on table public.leads is
  'Interesses / leads do Body&Fit Day Sunset capturados pela landing page.';

-- RLS: sem policies para anon/authenticated.
-- Inserts vêm só da API Next.js com service_role (bypassa RLS).
alter table public.leads enable row level security;

-- Garante que roles públicas não leem/escrevem direto na API Data.
revoke all on table public.leads from anon, authenticated;
grant select, insert, update, delete on table public.leads to service_role;
