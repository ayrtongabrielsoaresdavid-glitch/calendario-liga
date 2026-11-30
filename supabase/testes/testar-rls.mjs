// =====================================================================
// Testes das regras de segurança do banco (RLS, triggers e permissões)
// =====================================================================
// Como rodar:   npm run test:banco
//
// O que faz: cria um Postgres TEMPORÁRIO, em memória (PGlite), imita o
// pedaço do Supabase que importa (usuários, papéis "anon" e
// "authenticated", função auth.uid()), aplica TODAS as migrations de
// supabase/migrations/ em ordem e simula cada papel tentando fazer cada
// coisa. Nada disso toca o banco de verdade: tudo some quando termina.
//
// Quando rodar: SEMPRE depois de criar ou alterar uma migration, antes
// de aplicá-la no Supabase. Se algum teste falhar, a migration nova
// abriu (ou fechou) uma porta que não devia.
//
// Para adicionar um teste: copie um bloco `ok(...)` parecido com o que
// você quer verificar. `comoUsuario` roda SQL como uma pessoa logada;
// `tentar` devolve o erro (se houver) em vez de parar o script.
// =====================================================================
import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const PASTA_MIGRATIONS = join(dirname(fileURLToPath(import.meta.url)), "..", "migrations");

// ---- Pessoas de teste (ids fixos para facilitar a leitura) ----------
const U = {
  admin: "00000000-0000-0000-0000-000000000001",
  editor: "00000000-0000-0000-0000-000000000002",
  membro: "00000000-0000-0000-0000-000000000003",
  pendente: "00000000-0000-0000-0000-000000000004",
  antigo: "00000000-0000-0000-0000-000000000009", // já existia antes das migrations
};

// ---- Placar ----------------------------------------------------------
let falhas = 0;
let total = 0;
function ok(condicao, descricao) {
  total++;
  console.log(condicao ? "  ✓" : "  ✗ FALHOU:", descricao);
  if (!condicao) falhas++;
}
function secao(nome) {
  console.log(`\n${nome}`);
}

// ---- Banco temporário imitando o Supabase -----------------------------
const db = new PGlite();
await db.exec(`
  create role anon nologin;
  create role authenticated nologin;
  create schema auth;
  create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb default '{}');
  -- No Supabase, auth.uid() devolve o id de quem está logado. Aqui ele
  -- lê uma configuração que o teste define antes de cada comando.
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema auth, public to anon, authenticated;
  grant execute on function auth.uid() to anon, authenticated;
`);
// Usuário que fez login ANTES das migrations (testa o preenchimento retroativo).
await db.query(`insert into auth.users values ($1, 'antigo@x.com', '{"name":"Antigo"}')`, [
  U.antigo,
]);

// ---- Aplica as migrations, em ordem ------------------------------------
const migrations = readdirSync(PASTA_MIGRATIONS)
  .filter((f) => f.endsWith(".sql"))
  .sort();
for (const arquivo of migrations) {
  await db.exec(readFileSync(join(PASTA_MIGRATIONS, arquivo), "utf8"));
  console.log("✓ migration aplicada:", arquivo);
}

// ---- Cria as pessoas de teste e define os papéis -----------------------
for (const nome of ["admin", "editor", "membro", "pendente"]) {
  await db.query(`insert into auth.users values ($1, $2, $3)`, [
    U[nome],
    `${nome}@x.com`,
    JSON.stringify({ full_name: nome, picture: "http://foto" }),
  ]);
}
// Como no SQL Editor do Supabase (acesso de dono, sem RLS):
for (const papel of ["admin", "editor", "membro"]) {
  await db.query(`update public.perfis set papel = $1 where id = $2`, [papel, U[papel]]);
}

// ---- Ajudantes ----------------------------------------------------------
/** Roda SQL como uma pessoa logada (ou "anon" = visitante sem login). */
async function comoUsuario(quem, sql, params = []) {
  return db.transaction(async (tx) => {
    if (quem === "anon") {
      await tx.exec(`set local role anon`);
      await tx.query(`select set_config('request.jwt.claim.sub', '', true)`);
    } else {
      await tx.exec(`set local role authenticated`);
      await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [U[quem]]);
    }
    return tx.query(sql, params);
  });
}

/** Como comoUsuario, mas devolve { erro, linhas } em vez de parar no erro. */
async function tentar(quem, sql, params = []) {
  try {
    const r = await comoUsuario(quem, sql, params);
    return { erro: null, linhas: r.affectedRows || r.rows.length };
  } catch (e) {
    return { erro: e.message, linhas: 0 };
  }
}

/** Foi bloqueado? (erro de permissão OU nenhuma linha afetada pelo RLS) */
const bloqueado = (r) => r.erro !== null || r.linhas === 0;

/** Roda como dono do banco (sem RLS), devolvendo a mensagem de erro, se houver. */
async function comoDono(sql, params = []) {
  try {
    await db.query(sql, params);
    return null;
  } catch (e) {
    return e.message;
  }
}

// =====================================================================
secao("Perfis: criação automática no login");
// =====================================================================
const perfis = (await db.query(`select * from public.perfis`)).rows;
const perfilDe = (email) => perfis.find((p) => p.email === email);
ok(perfis.length === 5, "trigger criou um perfil para cada usuário (inclui o antigo)");
ok(perfilDe("antigo@x.com")?.nome === "Antigo", "usuário antigo ganhou perfil com nome (campo 'name')");
ok(perfilDe("pendente@x.com")?.papel === "pendente", "quem entra novo começa como pendente");
ok(perfilDe("membro@x.com")?.nome === "membro", "nome vem do Google (campo 'full_name')");
ok(perfilDe("membro@x.com")?.avatar_url === "http://foto", "foto vem do Google (campo 'picture')");

// =====================================================================
secao("Perfis: quem vê o quê");
// =====================================================================
ok((await comoUsuario("pendente", `select * from public.perfis`)).rows.length === 1, "pendente vê só o próprio perfil");
ok((await comoUsuario("membro", `select * from public.perfis`)).rows.length === 1, "membro vê só o próprio perfil");
ok((await comoUsuario("editor", `select * from public.perfis`)).rows.length === 1, "editor vê só o próprio perfil");
ok((await comoUsuario("admin", `select * from public.perfis`)).rows.length === 5, "admin vê todos os perfis");
ok((await tentar("anon", `select * from public.perfis`)).erro !== null, "visitante sem login não lê perfis");

// =====================================================================
secao("Perfis: quem muda papéis (painel de admin)");
// =====================================================================
ok(bloqueado(await tentar("membro", `update public.perfis set papel = 'admin' where id = $1`, [U.membro])), "membro NÃO se promove a admin");
ok(bloqueado(await tentar("editor", `update public.perfis set papel = 'admin' where id = $1`, [U.editor])), "editor NÃO se promove a admin");
ok(bloqueado(await tentar("editor", `update public.perfis set papel = 'membro' where id = $1`, [U.pendente])), "editor NÃO aprova pendentes");
ok((await tentar("admin", `update public.perfis set email = 'outro@x.com' where id = $1`, [U.membro])).erro !== null, "nem admin muda o e-mail de alguém pelo site");
ok((await tentar("admin", `insert into public.perfis (id, email) values (gen_random_uuid(), 'falso@x.com')`)).erro !== null, "ninguém cria perfil 'na mão' (só o trigger de login)");
ok(bloqueado(await tentar("admin", `delete from public.perfis where id = $1`, [U.membro])), "perfis não são apagados pelo site");

await comoUsuario("admin", `update public.perfis set papel = 'membro' where id = $1`, [U.pendente]);
const aprovado = (await db.query(`select * from public.perfis where id = $1`, [U.pendente])).rows[0];
ok(aprovado.papel === "membro", "admin aprova pendente → membro");
ok(aprovado.aprovado_por === U.admin && aprovado.aprovado_em !== null, "banco registra quem aprovou e quando");
await comoDono(`update public.perfis set papel = 'pendente' where id = $1`, [U.pendente]); // volta ao estado original

// =====================================================================
secao("Proteção do último admin");
// =====================================================================
let r = await tentar("admin", `update public.perfis set papel = 'membro' where id = $1`, [U.admin]);
ok(r.erro?.includes("último admin") ?? false, "não deixa rebaixar o último admin");
ok((await comoDono(`delete from auth.users where id = $1`, [U.admin]))?.includes("último admin") ?? false, "não deixa apagar o último admin (nem pelo painel do Supabase)");
await comoDono(`update public.perfis set papel = 'admin' where id = $1`, [U.editor]);
r = await tentar("admin", `update public.perfis set papel = 'membro' where id = $1`, [U.admin]);
ok(r.erro === null && r.linhas === 1, "com 2 admins, um deles pode ser rebaixado");
// volta ao estado original
await comoDono(`update public.perfis set papel = 'admin' where id = $1`, [U.admin]);
await comoDono(`update public.perfis set papel = 'editor' where id = $1`, [U.editor]);

// =====================================================================
secao("Categorias");
// =====================================================================
ok((await db.query(`select * from public.categorias`)).rows.length === 6, "6 categorias padrão criadas");
ok((await comoUsuario("membro", `select * from public.categorias`)).rows.length === 6, "membro vê as categorias");
ok((await comoUsuario("pendente", `select * from public.categorias`)).rows.length === 0, "pendente NÃO vê categorias");
ok((await tentar("anon", `select * from public.categorias`)).erro !== null, "visitante NÃO vê categorias");
ok((await tentar("editor", `insert into public.categorias (nome, cor) values ('X', '#000000')`)).erro !== null, "editor NÃO cria categoria");
ok((await tentar("admin", `insert into public.categorias (nome, cor) values ('X', '#000000')`)).erro === null, "admin cria categoria");
ok((await tentar("admin", `insert into public.categorias (nome, cor) values ('Y', 'azul')`)).erro !== null, "cor fora do formato #RRGGBB é recusada");

// =====================================================================
secao("Eventos");
// =====================================================================
const idCategoria = (await db.query(`select id from public.categorias where nome = 'Diretoria'`)).rows[0].id;
// O teste tenta "mentir" o autor (criado_por = admin); o banco deve ignorar.
const novoEvento = `insert into public.eventos (titulo, inicio, fim, categoria_id, criado_por)
                    values ('Reunião', '2026-12-01 19:00-03', '2026-12-01 21:00-03', $1, $2) returning *`;
ok((await tentar("membro", novoEvento, [idCategoria, U.membro])).erro !== null, "membro NÃO cria evento");
ok((await tentar("pendente", novoEvento, [idCategoria, U.pendente])).erro !== null, "pendente NÃO cria evento");
ok((await tentar("anon", novoEvento, [idCategoria, U.admin])).erro !== null, "visitante NÃO cria evento");

const evento = (await comoUsuario("editor", novoEvento, [idCategoria, U.admin])).rows[0];
ok(evento?.criado_por === U.editor, "editor cria evento e o banco grava o autor REAL (não o informado)");
ok((await comoUsuario("membro", `select * from public.eventos`)).rows.length === 1, "membro vê eventos");
ok((await comoUsuario("pendente", `select * from public.eventos`)).rows.length === 0, "pendente NÃO vê eventos");
ok((await tentar("anon", `select * from public.eventos`)).erro !== null, "visitante NÃO vê eventos");
ok(bloqueado(await tentar("membro", `update public.eventos set titulo = 'hack' where id = $1`, [evento.id])), "membro NÃO edita evento");

await comoUsuario("admin", `update public.eventos set titulo = 'Reunião (editada)', criado_por = $2 where id = $1`, [evento.id, U.membro]);
const editado = (await db.query(`select * from public.eventos where id = $1`, [evento.id])).rows[0];
ok(editado.titulo === "Reunião (editada)", "admin edita evento");
ok(editado.atualizado_por === U.admin, "edição grava quem alterou");
ok(editado.criado_por === U.editor, "o autor original nunca muda (mesmo se alguém tentar trocar)");
ok(editado.atualizado_em > editado.criado_em, "atualizado_em é renovado na edição");

ok((await tentar("editor", `insert into public.eventos (titulo, inicio, fim) values ('Errado', '2026-12-02', '2026-12-01')`)).erro !== null, "fim antes do início é recusado");
ok((await tentar("editor", `insert into public.eventos (titulo, inicio, fim) values ('   ', '2026-12-01', '2026-12-01')`)).erro !== null, "título vazio é recusado");
ok((await tentar("admin", `delete from public.categorias where id = $1`, [idCategoria])).erro !== null, "não apaga categoria que ainda tem eventos");
ok(bloqueado(await tentar("membro", `delete from public.eventos where id = $1`, [evento.id])), "membro NÃO apaga evento");
r = await tentar("editor", `delete from public.eventos where id = $1`, [evento.id]);
ok(r.erro === null && r.linhas === 1, "editor apaga evento");

// =====================================================================
console.log(
  falhas
    ? `\n✗ ${falhas} de ${total} teste(s) falharam`
    : `\n✓ Todos os ${total} testes passaram`,
);
process.exit(falhas ? 1 : 0);
