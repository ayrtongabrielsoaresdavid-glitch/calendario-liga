// Página provisória do calendário (fase 3).
// Na fase 4 entra o FullCalendar. Por enquanto ela só lê as categorias
// do banco, para provar que o login + RLS estão funcionando.
import type { Metadata } from "next";
import { Suspense } from "react";
import { exigirPapel } from "@/lib/auth/papeis";
import { criarClienteServidor } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Calendário · Liga Empreendedora" };

export default function PaginaCalendario() {
  return (
    <section className="rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-950">
      <h1 className="text-xl font-semibold text-zinc-900 dark:text-zinc-50">Calendário</h1>
      <p className="mt-2 text-zinc-600 dark:text-zinc-400">
        O calendário com os eventos chega na próxima fase.
      </p>
      <Suspense fallback={<p className="mt-6 text-sm text-zinc-500">Carregando…</p>}>
        <Categorias />
      </Suspense>
    </section>
  );
}

async function Categorias() {
  await exigirPapel("membro");
  const supabase = await criarClienteServidor();
  // O RLS só devolve as categorias se a pessoa for membro, editor ou admin.
  const { data: categorias } = await supabase
    .from("categorias")
    .select("id, nome, cor")
    .eq("ativa", true)
    .order("nome");

  return (
    <div className="mt-6">
      <h2 className="text-sm font-medium text-zinc-700 dark:text-zinc-300">Categorias de evento</h2>
      <ul className="mt-3 flex flex-wrap gap-2">
        {(categorias ?? []).map((c) => (
          <li
            key={c.id}
            className="flex items-center gap-2 rounded-full border border-zinc-200 px-3 py-1 text-sm dark:border-zinc-800"
          >
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: c.cor }} />
            {c.nome}
          </li>
        ))}
      </ul>
    </div>
  );
}
