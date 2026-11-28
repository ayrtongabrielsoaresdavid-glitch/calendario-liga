"use client";
// Janela com os detalhes de um evento. Para editores e admins, mostra
// também os botões "Editar" e "Apagar" (com confirmação).
// Usa o elemento <dialog> do próprio navegador: já fecha com Esc e
// mantém o foco do teclado dentro da janela (acessibilidade).
import { useEffect, useRef, useState, useTransition } from "react";
import { descreverHorario } from "@/lib/datas";
import { apagarEvento } from "@/app/(protegido)/calendario/actions";

export type EventoDetalhado = {
  id: string;
  titulo: string;
  descricao: string | null;
  local: string | null;
  inicio: string;
  fim: string;
  diaInteiro: boolean;
  categoriaId: string | null;
  categoria: { nome: string; cor: string } | null;
};

export function DetalhesEvento({
  evento,
  podeEditar,
  aoFechar,
  aoEditar,
  aoApagar,
}: {
  evento: EventoDetalhado | null;
  podeEditar: boolean;
  aoFechar: () => void;
  aoEditar: (evento: EventoDetalhado) => void;
  aoApagar: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialogo = ref.current;
    if (!dialogo) return;
    if (evento && !dialogo.open) dialogo.showModal();
    if (!evento && dialogo.open) dialogo.close();
  }, [evento]);

  return (
    <dialog
      ref={ref}
      onClose={aoFechar}
      // Clicar no fundo escuro (fora do cartão) fecha a janela.
      onClick={(e) => e.target === e.currentTarget && aoFechar()}
      className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-2xl border border-zinc-200 bg-white p-0 text-zinc-700 shadow-xl backdrop:bg-black/50 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300"
    >
      {evento && (
        // key: ao abrir outro evento, a confirmação de "apagar" recomeça.
        <Conteudo
          key={evento.id}
          evento={evento}
          podeEditar={podeEditar}
          aoFechar={aoFechar}
          aoEditar={aoEditar}
          aoApagar={aoApagar}
        />
      )}
    </dialog>
  );
}

function Conteudo({
  evento,
  podeEditar,
  aoFechar,
  aoEditar,
  aoApagar,
}: {
  evento: EventoDetalhado;
  podeEditar: boolean;
  aoFechar: () => void;
  aoEditar: (evento: EventoDetalhado) => void;
  aoApagar: () => void;
}) {
  const [confirmando, setConfirmando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [apagando, iniciar] = useTransition();
  const ehLink = evento.local?.startsWith("http");

  function apagar() {
    iniciar(async () => {
      const resultado = await apagarEvento(evento.id);
      if (resultado.erro) setErro(resultado.erro);
      else aoApagar();
    });
  }

  const botao =
    "rounded-lg border border-zinc-300 px-4 py-2 text-sm transition-colors hover:bg-zinc-100 disabled:opacity-60 dark:border-zinc-700 dark:hover:bg-zinc-900";

  return (
    <div className="p-6">
      {evento.categoria && (
        <p className="flex items-center gap-2 text-sm text-zinc-500">
          <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: evento.categoria.cor }} />
          {evento.categoria.nome}
        </p>
      )}
      <h2 className="mt-2 text-xl font-semibold text-zinc-900 dark:text-zinc-50">{evento.titulo}</h2>
      <p className="mt-3 text-sm first-letter:uppercase">
        {descreverHorario(new Date(evento.inicio), new Date(evento.fim), evento.diaInteiro)}
      </p>
      {evento.local && (
        <p className="mt-2 text-sm">
          <span className="text-zinc-500">Local: </span>
          {ehLink ? (
            <a href={evento.local} target="_blank" rel="noopener noreferrer" className="break-all underline">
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

      {erro && (
        <p role="alert" className="mt-4 text-sm text-red-600 dark:text-red-400">
          {erro}
        </p>
      )}

      {confirmando ? (
        <div className="mt-6 rounded-lg border border-red-200 bg-red-50 p-4 dark:border-red-900 dark:bg-red-950/40">
          <p className="text-sm text-red-800 dark:text-red-200">
            Apagar este evento? Isso não pode ser desfeito.
          </p>
          <div className="mt-3 flex justify-end gap-2">
            <button type="button" onClick={() => setConfirmando(false)} disabled={apagando} className={botao}>
              Cancelar
            </button>
            <button
              type="button"
              onClick={apagar}
              disabled={apagando}
              className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-red-700 disabled:opacity-60"
            >
              {apagando ? "Apagando…" : "Sim, apagar"}
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-6 flex flex-wrap justify-end gap-2">
          {podeEditar && (
            <>
              <button type="button" onClick={() => setConfirmando(true)} className={`${botao} text-red-600 dark:text-red-400`}>
                Apagar
              </button>
              <button type="button" onClick={() => aoEditar(evento)} className={botao}>
                Editar
              </button>
            </>
          )}
          <button type="button" onClick={aoFechar} autoFocus className={botao}>
            Fechar
          </button>
        </div>
      )}
    </div>
  );
}
