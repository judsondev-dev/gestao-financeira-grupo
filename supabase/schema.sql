-- =====================================================================
-- Gestão Financeira do Grupo — estrutura do banco no Supabase
-- Rode este arquivo inteiro uma vez em: Supabase > SQL Editor > New query > Run
-- =====================================================================

-- Quem pode acessar os dados (só usuários listados aqui).
create table if not exists public.membros (
  user_id   uuid primary key references auth.users (id) on delete cascade,
  nome      text,
  criado_em timestamptz not null default now()
);

-- Cada empresa, categoria, lançamento, funcionário, conta fixa e caixa vira uma linha.
create table if not exists public.registros (
  colecao       text not null,          -- empresas | categorias | lancamentos | funcionarios | fixas | caixas | config
  id            text not null,
  dados         jsonb not null,
  atualizado_em timestamptz not null default now(),
  atualizado_por uuid default auth.uid(),
  primary key (colecao, id)
);

create index if not exists registros_lanc_data
  on public.registros ((dados ->> 'data'))
  where colecao = 'lancamentos';

-- Atualiza data/autor da última alteração
create or replace function public.registros_touch()
returns trigger language plpgsql as $$
begin
  new.atualizado_em := now();
  new.atualizado_por := auth.uid();
  return new;
end $$;

drop trigger if exists registros_touch on public.registros;
create trigger registros_touch before insert or update on public.registros
  for each row execute function public.registros_touch();

-- Verifica se o usuário logado é membro
create or replace function public.eh_membro()
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (select 1 from public.membros where user_id = auth.uid());
$$;

-- ===================== Segurança (RLS) =====================
-- Sem estas regras, qualquer pessoa com a chave pública leria tudo.
alter table public.membros   enable row level security;
alter table public.registros enable row level security;

drop policy if exists "membro ve o proprio cadastro" on public.membros;
create policy "membro ve o proprio cadastro" on public.membros
  for select to authenticated using (user_id = auth.uid());

drop policy if exists "membros leem"    on public.registros;
drop policy if exists "membros inserem" on public.registros;
drop policy if exists "membros alteram" on public.registros;
drop policy if exists "membros excluem" on public.registros;

create policy "membros leem"    on public.registros for select to authenticated using (public.eh_membro());
create policy "membros inserem" on public.registros for insert to authenticated with check (public.eh_membro());
create policy "membros alteram" on public.registros for update to authenticated using (public.eh_membro()) with check (public.eh_membro());
create policy "membros excluem" on public.registros for delete to authenticated using (public.eh_membro());

-- Ninguém anônimo acessa nada
revoke all on public.registros from anon;
revoke all on public.membros   from anon;

-- =====================================================================
-- DEPOIS de criar o usuário em Authentication > Users > Add user,
-- libere o acesso dele trocando o e-mail abaixo e rodando:
--
--   insert into public.membros (user_id, nome)
--   select id, 'Dono' from auth.users where email = 'seu-email@exemplo.com';
-- =====================================================================
