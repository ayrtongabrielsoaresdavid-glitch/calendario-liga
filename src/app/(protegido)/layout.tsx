// Moldura de todas as páginas que exigem login + aprovação.
// Os parênteses em "(protegido)" agrupam as páginas sem mudar a URL:
// /calendario continua sendo /calendario.
import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { BotaoSair } from "@/components/ui/BotaoSair";
import { exigirPapel, NOME_DO_PAPEL } from "@/lib/auth/papeis";
import { criarClienteServidor } from "@/lib/supabase/server";

export default function LayoutProtegido({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-full flex-1 flex-col bg-zinc-50 dark:bg-black">
      <header className="border-b border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <Link href="/calendario" className="font-semibold text-zinc-900 dark:text-zinc-50">
            Calendário Liga
          </Link>
          {/* Quem está logado só se sabe na hora do pedido: por isso o Suspense. */}
          <Suspense fallback={<div className="h-8 w-40" />}>
            <MenuUsuario />
          </Suspense>
        </div>
      </header>
      <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">{children}</div>
    </div>
  );
}

async function MenuUsuario() {
  // Segunda camada de proteção (a primeira é o proxy): sem papel de
  // membro ou superior, a pessoa é redirecionada.
  const perfil = await exigirPapel("membro");

  // Para admins: quantas pessoas aguardam aprovação (aparece no link).
  // "head: true" pede só a contagem, sem trazer os dados.
  let pendentes = 0;
  if (perfil.papel === "admin") {
    const supabase = await criarClienteServidor();
    const { count } = await supabase
      .from("perfis")
      .select("id", { count: "exact", head: true })
      .eq("papel", "pendente");
    pendentes = count ?? 0;
  }

  return (
    <div className="flex items-center gap-3">
      {perfil.papel === "admin" && (
        <Link
          href="/admin/usuarios"
          className="flex items-center gap-1.5 text-sm text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
        >
          Usuários
          {pendentes > 0 && (
            <span
              className="rounded-full bg-amber-500 px-1.5 py-0.5 text-xs font-semibold text-white"
              title={`${pendentes} aguardando aprovação`}
            >
              {pendentes}
            </span>
          )}
        </Link>
      )}
      <span className="hidden text-sm text-zinc-600 sm:inline dark:text-zinc-400">
        {perfil.nome ?? perfil.email}
        <span className="ml-2 rounded-full bg-zinc-100 px-2 py-0.5 text-xs text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
          {NOME_DO_PAPEL[perfil.papel]}
        </span>
      </span>
      <BotaoSair />
    </div>
  );
}
