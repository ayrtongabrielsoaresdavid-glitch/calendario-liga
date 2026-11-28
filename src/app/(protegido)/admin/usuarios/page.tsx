// Painel de admin: lista todas as pessoas que já fizeram login e permite
// mudar o papel de cada uma. Pendentes aparecem primeiro, em destaque.
// Só admins chegam aqui: o proxy barra os outros, esta página confere de
// novo e o RLS só entrega a lista completa de perfis para admins.
import type { Metadata } from "next";
import { Suspense } from "react";
import Image from "next/image";
import { exigirPapel, NOME_DO_PAPEL, type Papel } from "@/lib/auth/papeis";
import { criarClienteServidor } from "@/lib/supabase/server";
import { FUSO } from "@/lib/datas";
import { SeletorPapel } from "./SeletorPapel";

export const metadata: Metadata = { title: "Usuários · Liga Empreendedora" };

export default function PaginaUsuarios() {
  return (
    <section className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold text-zinc-900 dark:text-zinc-50">Usuários</h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          Aprove quem pediu acesso e defina o que cada pessoa pode fazer.
        </p>
      </div>
      <LegendaPapeis />
      <Suspense fallback={<p className="text-sm text-zinc-500">Carregando usuários…</p>}>
        <ListaUsuarios />
      </Suspense>
    </section>
  );
}

const DESCRICAO: Record<Papel, string> = {
  pendente: "não vê nada; aguardando aprovação",
  membro: "vê o calendário",
  editor: "vê e cria, edita ou apaga eventos",
  admin: "tudo, e também aprova usuários e muda papéis",
};

function LegendaPapeis() {
  return (
    <ul className="grid gap-1 text-sm text-zinc-600 sm:grid-cols-2 dark:text-zinc-400">
      {(Object.keys(DESCRICAO) as Papel[]).map((p) => (
        <li key={p}>
          <strong className="text-zinc-800 dark:text-zinc-200">{NOME_DO_PAPEL[p]}:</strong>{" "}
          {DESCRICAO[p]}
        </li>
      ))}
    </ul>
  );
}

async function ListaUsuarios() {
  const eu = await exigirPapel("admin");
  const supabase = await criarClienteServidor();
  const { data: perfis, error } = await supabase
    .from("perfis")
    .select("id, email, nome, avatar_url, papel, criado_em, aprovado_em")
    .order("criado_em", { ascending: false });

  if (error) {
    return (
      <p role="alert" className="text-sm text-red-600">
        Não foi possível carregar a lista de usuários.
      </p>
    );
  }

  const pendentes = (perfis ?? []).filter((p) => p.papel === "pendente");
  const aprovados = (perfis ?? []).filter((p) => p.papel !== "pendente");
  const totalAdmins = aprovados.filter((p) => p.papel === "admin").length;

  return (
    <div className="flex flex-col gap-8">
      {totalAdmins < 2 && (
        <p className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
          Há só {totalAdmins} admin. Recomendamos ter pelo menos 2, para que a Liga não perca o
          acesso se alguém sair.
        </p>
      )}

      <Grupo
        titulo={`Aguardando aprovação (${pendentes.length})`}
        vazio="Ninguém aguardando aprovação."
        perfis={pendentes}
        meuId={eu.id}
        destaque
      />
      <Grupo
        titulo={`Com acesso (${aprovados.length})`}
        vazio="Nenhum usuário aprovado."
        perfis={aprovados}
        meuId={eu.id}
      />
    </div>
  );
}

type LinhaPerfil = {
  id: string;
  email: string;
  nome: string | null;
  avatar_url: string | null;
  papel: Papel;
  criado_em: string;
  aprovado_em: string | null;
};

function Grupo({
  titulo,
  vazio,
  perfis,
  meuId,
  destaque = false,
}: {
  titulo: string;
  vazio: string;
  perfis: LinhaPerfil[];
  meuId: string;
  destaque?: boolean;
}) {
  return (
    <div>
      <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">{titulo}</h2>
      {perfis.length === 0 ? (
        <p className="mt-3 text-sm text-zinc-500">{vazio}</p>
      ) : (
        <ul
          className={`mt-3 divide-y overflow-hidden rounded-2xl border bg-white dark:bg-zinc-950 ${
            destaque
              ? "divide-amber-200 border-amber-300 dark:divide-amber-900 dark:border-amber-800"
              : "divide-zinc-200 border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800"
          }`}
        >
          {perfis.map((p) => (
            <li
              key={p.id}
              className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex min-w-0 items-center gap-3">
                <Avatar url={p.avatar_url} nome={p.nome ?? p.email} />
                <div className="min-w-0">
                  <p className="truncate font-medium text-zinc-900 dark:text-zinc-100">
                    {p.nome ?? "Sem nome"}
                    {p.id === meuId && <span className="ml-2 text-xs text-zinc-500">(você)</span>}
                  </p>
                  <p className="truncate text-sm text-zinc-500">{p.email}</p>
                  <p className="text-xs text-zinc-500">
                    Entrou em {formatarData(p.criado_em)}
                    {p.aprovado_em && ` · papel alterado em ${formatarData(p.aprovado_em)}`}
                  </p>
                </div>
              </div>
              <SeletorPapel id={p.id} papelAtual={p.papel} ehVoce={p.id === meuId} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Avatar({ url, nome }: { url: string | null; nome: string }) {
  if (url) {
    return (
      <Image
        src={url}
        alt=""
        width={40}
        height={40}
        className="h-10 w-10 shrink-0 rounded-full"
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-zinc-200 text-sm font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
    >
      {nome.charAt(0).toUpperCase()}
    </span>
  );
}

function formatarData(iso: string) {
  return new Intl.DateTimeFormat("pt-BR", { timeZone: FUSO, dateStyle: "short" }).format(
    new Date(iso),
  );
}
