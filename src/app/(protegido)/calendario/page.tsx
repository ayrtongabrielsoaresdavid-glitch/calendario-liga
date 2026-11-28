// Página do calendário. O servidor busca só as categorias (para a
// legenda); os eventos o próprio calendário busca no navegador, mês a mês.
import type { Metadata } from "next";
import { Suspense } from "react";
import { exigirPapel, temPapel } from "@/lib/auth/papeis";
import { criarClienteServidor } from "@/lib/supabase/server";
import { Calendario } from "@/components/calendario/Calendario";

export const metadata: Metadata = { title: "Calendário · Liga Empreendedora" };

export default function PaginaCalendario() {
  return (
    <section className="flex flex-col gap-4">
      <h1 className="text-xl font-semibold text-zinc-900 dark:text-zinc-50">Calendário</h1>
      {/* Depende de quem está logado: por isso o Suspense. */}
      <Suspense
        fallback={<div className="h-[600px] rounded-2xl border border-zinc-200 dark:border-zinc-800" />}
      >
        <CalendarioComCategorias />
      </Suspense>
    </section>
  );
}

async function CalendarioComCategorias() {
  const perfil = await exigirPapel("membro");
  const supabase = await criarClienteServidor();
  // O RLS só devolve as categorias para membro, editor ou admin.
  const { data: categorias } = await supabase
    .from("categorias")
    .select("id, nome, cor")
    .eq("ativa", true)
    .order("nome");

  return (
    <Calendario categorias={categorias ?? []} podeEditar={temPapel(perfil.papel, "editor")} />
  );
}
