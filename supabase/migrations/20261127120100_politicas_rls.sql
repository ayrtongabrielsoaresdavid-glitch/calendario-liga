-- =====================================================================
-- Migration 2 — Permissões e RLS (o "cadeado" do banco)
-- =====================================================================
-- RLS (Row Level Security) = regras dentro do banco que decidem, linha
-- por linha, quem pode ler ou alterar cada dado. Mesmo que alguém
-- burle o site, o banco recusa.
--
-- No Supabase existem dois "papéis de banco" que vêm do site:
--   anon          = visitante sem login
--   authenticated = qualquer pessoa logada (inclusive "pendente")
-- O papel da Liga (membro/editor/admin) é verificado por papel_atual().
--
-- Lembrete da ordem do enum: pendente < membro < editor < admin
--   papel_atual() >= 'membro'  → membro, editor ou admin
--   papel_atual() >= 'editor'  → editor ou admin
-- Para visitantes, papel_atual() é null e toda comparação dá "falso".
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. Liga o RLS em todas as tabelas
-- ---------------------------------------------------------------------
-- Com RLS ligado e sem nenhuma regra, NINGUÉM acessa nada.
-- Depois liberamos só o necessário.
alter table public.perfis     enable row level security;
alter table public.categorias enable row level security;
alter table public.eventos    enable row level security;


-- ---------------------------------------------------------------------
-- 2. Permissões básicas (GRANT)
-- ---------------------------------------------------------------------
-- GRANT diz quais operações cada papel de banco pode TENTAR.
-- O RLS decide depois em quais linhas. Começamos tirando tudo e
-- devolvendo só o que faz sentido.
revoke all on public.perfis, public.categorias, public.eventos from anon, authenticated;

-- Visitantes sem login: nenhum acesso às tabelas.

-- Logados: podem ler as três tabelas (o RLS filtra as linhas).
grant select on public.perfis, public.categorias, public.eventos to authenticated;

-- Perfis: só estas colunas podem ser alteradas pelo site (e só por admin,
-- pela regra abaixo). Email e id nunca mudam pelo site.
grant update (papel, nome) on public.perfis to authenticated;

-- Categorias e eventos: escrita liberada para tentar; o RLS filtra.
grant insert, update, delete on public.categorias, public.eventos to authenticated;

-- Funções: visitantes não precisam chamar nenhuma.
revoke execute on function public.papel_atual() from public, anon;
grant execute on function public.papel_atual() to authenticated;


-- ---------------------------------------------------------------------
-- 3. Regras da tabela "perfis"
-- ---------------------------------------------------------------------
-- Cada um vê o próprio perfil (para saber se está "pendente").
-- Admin vê todos (para aprovar).
-- "(select ...)" em volta da função é uma otimização recomendada pelo
-- Supabase: a função roda uma vez por consulta, não uma vez por linha.
create policy "perfis: ver o próprio ou admin vê todos"
  on public.perfis for select
  to authenticated
  using (
    id = (select auth.uid())
    or (select public.papel_atual()) = 'admin'
  );

-- Só admin altera perfis (na prática: muda o papel).
create policy "perfis: admin altera"
  on public.perfis for update
  to authenticated
  using ((select public.papel_atual()) = 'admin')
  with check ((select public.papel_atual()) = 'admin');

-- Não há regra de INSERT nem DELETE: perfis só são criados pelo trigger
-- de login e só somem se o usuário for apagado no painel do Supabase.


-- ---------------------------------------------------------------------
-- 4. Regras da tabela "categorias"
-- ---------------------------------------------------------------------
create policy "categorias: membros veem"
  on public.categorias for select
  to authenticated
  using ((select public.papel_atual()) >= 'membro');

create policy "categorias: admin cria"
  on public.categorias for insert
  to authenticated
  with check ((select public.papel_atual()) = 'admin');

create policy "categorias: admin altera"
  on public.categorias for update
  to authenticated
  using ((select public.papel_atual()) = 'admin')
  with check ((select public.papel_atual()) = 'admin');

create policy "categorias: admin apaga"
  on public.categorias for delete
  to authenticated
  using ((select public.papel_atual()) = 'admin');


-- ---------------------------------------------------------------------
-- 5. Regras da tabela "eventos"
-- ---------------------------------------------------------------------
create policy "eventos: membros veem"
  on public.eventos for select
  to authenticated
  using ((select public.papel_atual()) >= 'membro');

create policy "eventos: editores criam"
  on public.eventos for insert
  to authenticated
  with check ((select public.papel_atual()) >= 'editor');

create policy "eventos: editores alteram"
  on public.eventos for update
  to authenticated
  using ((select public.papel_atual()) >= 'editor')
  with check ((select public.papel_atual()) >= 'editor');

create policy "eventos: editores apagam"
  on public.eventos for delete
  to authenticated
  using ((select public.papel_atual()) >= 'editor');
