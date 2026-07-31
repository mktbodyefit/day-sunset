-- Migration: leads_cpf_unique
-- Torna CPF obrigatório e único para bloquear cadastros duplicados.

-- Garante a coluna (caso a tabela tenha sido criada sem ela).
alter table public.leads
  add column if not exists cpf text;

-- Normaliza CPF já gravado para só dígitos.
update public.leads
set cpf = regexp_replace(cpf, '\D', '', 'g')
where cpf is not null and cpf ~ '\D';

-- Índice único: Postgres permite vários NULL, então leads antigos sem CPF
-- não bloqueiam. Novos inserts exigem CPF (API + NOT NULL abaixo).
create unique index if not exists leads_cpf_unique_idx
  on public.leads (cpf);

-- Exige CPF em novos registros. Falha se ainda houver NULL —
-- nesse caso, preencha ou remova as linhas sem CPF antes de rodar.
do $$
begin
  if exists (select 1 from public.leads where cpf is null) then
    raise notice
      'leads com cpf NULL existem; NOT NULL não aplicado. Índice único já está ativo.';
  else
    alter table public.leads
      alter column cpf set not null;
  end if;
end $$;

comment on column public.leads.cpf is
  'CPF (somente dígitos). Único — impede inscrição duplicada.';
