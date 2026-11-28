"use client";
// Janela com os detalhes de um evento (somente leitura nesta fase).
// Usa o elemento <dialog> do próprio navegador: já fecha com Esc e
// mantém o foco do teclado dentro da janela (acessibilidade).
import { useEffect, useRef } from "react";
import { descreverHorario } from "@/lib/datas";

export type EventoDetalhado = {
  id: string;
  titulo: string;
  descricao: string | null;
  local: string | null;
  inicio: string;
  fim: string;
  diaInteiro: boolean;
  categoria: { nome: string; cor: string } | null;
};

export function DetalhesEvento({
  evento,
  aoFechar,
}: {
  evento: EventoDetalhado | null;
  aoFechar: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialogo = ref.current;
    if (!dialogo) return;
    if (evento && !dialogo.open) dialogo.showModal();
    if (!evento && dialogo.open) dialogo.close();
  }, [evento]);

  const ehLink = evento?.local?.startsWith("http");

  return (
    <dialog
      ref={ref}
      onClose={aoFechar}
      // Clicar no fundo escuro (fora do cartão) fecha a janela.
      onClick={(e) => e.target === e.currentTarget && aoFechar()}
      className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-2xl border border-zinc-200 bg-white p-0 text-zinc-700 shadow-xl backdrop:bg-black/50 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300"
    >
      {evento && (
        <div className="p-6">
          {evento.categoria && (
            <p className="flex items-center gap-2 text-sm text-zinc-500">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: evento.categoria.cor }}
              />
              {evento.categoria.nome}
            </p>
          )}
          <h2 className="mt-2 text-xl font-semibold text-zinc-900 dark:text-zinc-50">
            {evento.titulo}
          </h2>
          <p className="mt-3 text-sm first-letter:uppercase">
            {descreverHorario(new Date(evento.inicio), new Date(evento.fim), evento.diaInteiro)}
          </p>
          {evento.local && (
            <p className="mt-2 text-sm">
              <span className="text-zinc-500">Local: </span>
              {ehLink ? (
                <a
                  href={evento.local}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="break-all underline"
                >
                  {evento.local}
                </a>
              ) : (
                evento.local
              )}
            </p>
          )}
          {evento.descricao && (
            <p className="mt-4 whitespace-pre-line text-sm leading-relaxed">{evento.descricao}</p>
          )}
          <div className="mt-6 flex justify-end">
            <button
              type="button"
              onClick={aoFechar}
              autoFocus
              className="rounded-lg border border-zinc-300 px-4 py-2 text-sm transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
            >
              Fechar
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}
