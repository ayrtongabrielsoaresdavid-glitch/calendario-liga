-- =====================================================================
-- Migration 1 — Esquema inicial: tipos, tabelas, funções e triggers
-- =====================================================================
-- Uma "migration" é um arquivo SQL que descreve UMA mudança no banco.
-- Elas rodam em ordem (pela data no nome do arquivo) e ficam no git,
-- então qualquer pessoa consegue recriar o banco do zero.
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. Tipo "papel_usuario"
-- ---------------------------------------------------------------------
-- Um enum é uma lista fechada de valores permitidos.
-- A ORDEM importa: pendente < membro < editor < admin.
-- Isso deixa as regras simples, ex.: papel >= 'editor' (editor ou admin).
create type public.papel_usuario as enum ('pendente', 'membro', 'editor', 'admin');


-- ---------------------------------------------------------------------
-- 2. Tabela "perfis" — um registro por pessoa que fez login
-- ---------------------------------------------------------------------
-- A tabela auth.users é do Supabase (login). Os dados da Liga ficam aqui.
create table public.perfis (
  id            uuid primary key references auth.users (id) on delete cascade,
  email         text not null,
  nome          text,
  avatar_url    text,
  papel         public.papel_usuario not null default 'pendente',
  aprovado_por  uuid references public.perfis (id) on delete set null,
  aprovado_em   timestamptz,
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

comment on table public.perfis is 'Usuários do calendário e seus papéis (pendente, membro, editor, admin).';


-- ---------------------------------------------------------------------
-- 3. Tabela "categorias" — tipo e cor dos eventos
-- ---------------------------------------------------------------------
create table public.categorias (
  id        uuid primary key default gen_random_uuid(),
  nome      text not null unique check (length(trim(nome)) > 0),
  cor       text not null check (cor ~ '^#[0-9a-fA-F]{6}$'),  -- ex.: #2563eb
  ativa     boolean not null default true,  -- "aposentar" sem apagar eventos antigos
  criado_em timestamptz not null default now()
);

comment on table public.categorias is 'Categorias de evento (definem a cor no calendário).';


-- ---------------------------------------------------------------------
-- 4. Tabela "eventos"
-- ---------------------------------------------------------------------
create table public.eventos (
  id             uuid primary key default gen_random_uuid(),
  titulo         text not null check (length(trim(titulo)) > 0),
  descricao      text,
  local          text,
  inicio         timestamptz not null,
  fim            timestamptz not null,
  dia_inteiro    boolean not null default false,
  -- "restrict": não deixa apagar uma categoria que ainda tem eventos
  categoria_id   uuid references public.categorias (id) on delete restrict,
  -- "set null": se a pessoa sair do sistema, o evento continua existindo
  criado_por     uuid references public.perfis (id) on delete set null,
  atualizado_por uuid references public.perfis (id) on delete set null,
  criado_em      timestamptz not null default now(),
  atualizado_em  timestamptz not null default now(),
  constraint eventos_fim_depois_do_inicio check (fim >= inicio)
);

comment on table public.eventos is 'Eventos do calendário da Liga.';

-- Índice = "sumário" que acelera buscas. O calendário sempre pergunta
-- "quais eventos caem entre a data X e a data Y?".
create index eventos_inicio_idx on public.eventos (inicio);
create index eventos_categoria_idx on public.eventos (categoria_id);


-- =====================================================================
-- Funções e triggers
-- =====================================================================
-- Um trigger é uma ação automática que o banco executa quando algo
-- acontece numa tabela (ex.: antes de salvar uma linha).
-- "security definer" = a função roda com permissão do dono (o sistema),
-- não de quem chamou. "set search_path = ''" é uma proteção de
-- segurança recomendada pelo Supabase para esse tipo de função.


-- ---------------------------------------------------------------------
-- papel_atual(): devolve o papel de quem está logado (ou null se anônimo)
-- ---------------------------------------------------------------------
-- Usada pelas regras de RLS. Precisa ser "security definer" para poder
-- ler a tabela perfis sem cair nas próprias regras de RLS (o que geraria
-- um loop infinito).
create function public.papel_atual()
returns public.papel_usuario
language sql
stable
security definer
set search_path = ''
as $$
  select papel from public.perfis where id = auth.uid();
$$;

comment on function public.papel_atual() is 'Papel do usuário logado; null para visitantes anônimos.';


-- ---------------------------------------------------------------------
-- Cria o perfil automaticamente quando alguém faz o primeiro login
-- ---------------------------------------------------------------------
create function public.criar_perfil_novo_usuario()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.perfis (id, email, nome, avatar_url)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    coalesce(new.raw_user_meta_data ->> 'avatar_url', new.raw_user_meta_data ->> 'picture')
  );
  return new;
end;
$$;

create trigger ao_criar_usuario
  after insert on auth.users
  for each row execute function public.criar_perfil_novo_usuario();

-- Quem já tinha feito login antes desta migration também ganha um perfil.
insert into public.perfis (id, email, nome, avatar_url)
select
  u.id,
  u.email,
  coalesce(u.raw_user_meta_data ->> 'full_name', u.raw_user_meta_data ->> 'name'),
  coalesce(u.raw_user_meta_data ->> 'avatar_url', u.raw_user_meta_data ->> 'picture')
from auth.users u
on conflict (id) do nothing;


-- ---------------------------------------------------------------------
-- Mantém "atualizado_em" sempre com a hora da última alteração
-- ---------------------------------------------------------------------
create function public.atualizar_timestamp()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.atualizado_em := now();
  return new;
end;
$$;

create trigger perfis_atualizado_em
  before update on public.perfis
  for each row execute function public.atualizar_timestamp();

create trigger eventos_atualizado_em
  before update on public.eventos
  for each row execute function public.atualizar_timestamp();


-- ---------------------------------------------------------------------
-- Registra QUEM aprovou quando o papel de alguém muda
-- ---------------------------------------------------------------------
-- O banco preenche sozinho; o site não precisa (nem consegue) mentir.
create function public.registrar_aprovacao()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.papel is distinct from old.papel then
    new.aprovado_por := auth.uid();
    new.aprovado_em  := now();
  end if;
  return new;
end;
$$;

create trigger perfis_registrar_aprovacao
  before update on public.perfis
  for each row execute function public.registrar_aprovacao();


-- ---------------------------------------------------------------------
-- Impede que o sistema fique sem nenhum admin
-- ---------------------------------------------------------------------
-- Se o último admin fosse rebaixado (ou apagado), ninguém mais
-- conseguiria aprovar usuários.
create function public.proteger_ultimo_admin()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.papel = 'admin'
     and (tg_op = 'DELETE' or new.papel <> 'admin')
     and not exists (
       select 1 from public.perfis
       where papel = 'admin' and id <> old.id
     )
  then
    raise exception 'Não é possível remover o último admin. Promova outra pessoa a admin antes.';
  end if;

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

create trigger perfis_proteger_ultimo_admin
  before update or delete on public.perfis
  for each row execute function public.proteger_ultimo_admin();


-- ---------------------------------------------------------------------
-- Preenche "criado_por" e "atualizado_por" dos eventos automaticamente
-- ---------------------------------------------------------------------
create function public.preencher_autoria_evento()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.criado_por := coalesce(auth.uid(), new.criado_por);
  else
    new.criado_por := old.criado_por;  -- o autor original nunca muda
  end if;
  new.atualizado_por := coalesce(auth.uid(), new.atualizado_por);
  return new;
end;
$$;

create trigger eventos_preencher_autoria
  before insert or update on public.eventos
  for each row execute function public.preencher_autoria_evento();
