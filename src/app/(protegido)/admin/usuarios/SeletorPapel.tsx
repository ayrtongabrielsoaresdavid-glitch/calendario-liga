"use client";
// Linha de controle do papel de um usuário: um menu (pendente, membro,
// editor, admin) e o botão "Salvar". Roda no navegador para mostrar
// "Salvando…" e mensagens de erro sem recarregar a página toda.
import { useActionState, useState } from "react";
import { alterarPapel, type EstadoPapel } from "./actions";
import { NOME_DO_PAPEL, type Papel } from "@/lib/auth/papeis-comum";

const OPCOES: Papel[] = ["pendente", "membro", "editor", "admin"];

export function SeletorPapel({
  id,
  papelAtual,
  ehVoce,
}: {
  id: string;
  papelAtual: Papel;
  ehVoce: boolean;
}) {
  const [estado, enviar, salvando] = useActionState<EstadoPapel, FormData>(alterarPapel, {});
  const [escolhido, setEscolhido] = useState<Papel>(papelAtual);
  const mudou = escolhido !== papelAtual;

  return (
    <form action={enviar} className="flex flex-col items-start gap-1 sm:items-end">
      <input type="hidden" name="id" value={id} />
      <div className="flex items-center gap-2">
        <select
          name="papel"
          value={escolhido}
          onChange={(e) => setEscolhido(e.target.value as Papel)}
          aria-label="Papel"
          className="rounded-lg border border-zinc-300 bg-white px-2 py-1.5 text-sm text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:[color-scheme:dark]"
        >
          {OPCOES.map((p) => (
            <option key={p} value={p}>
              {NOME_DO_PAPEL[p]}
            </option>
          ))}
        </select>
        <button
          type="submit"
          disabled={!mudou || salvando}
          className="rounded-lg bg-blue-600 px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {salvando ? "Salvando…" : "Salvar"}
        </button>
      </div>
      {ehVoce && mudou && escolhido !== "admin" && (
        <p className="text-xs text-amber-600 dark:text-amber-400">
          Atenção: você vai perder o acesso de admin.
        </p>
      )}
      {estado.erro && (
        <p role="alert" className="text-xs text-red-600 dark:text-red-400">
          {estado.erro}
        </p>
      )}
    </form>
  );
}
