-- Migration: leads_look_intent
-- Rode no SQL Editor do Supabase (ou via CLI).
-- Adiciona a intenção de look e de cor coletadas no formulário.

alter table public.leads
  add column if not exists look_intent text,
  add column if not exists color_intent text;

comment on column public.leads.look_intent is
  'Intenção de look do participante (Calça Flare, Calça Reta, Macacão Flare).';
comment on column public.leads.color_intent is
  'Intenção de cor do look (Marshmallow, Amêndoa).';
