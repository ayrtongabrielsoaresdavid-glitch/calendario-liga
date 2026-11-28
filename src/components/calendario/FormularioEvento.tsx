"use client";
// Formulário para criar ou editar um evento (só aparece para editores e
// admins). Ao enviar, chama a Server Action `salvarEvento`, que roda no
// servidor, confere a permissão e grava no banco.
import { useActionState, useEffect, useRef, useState } from "react";
import { salvarEvento, type EstadoFormulario } from "@/app/(protegido)/calendario/actions";
import type { Categoria } from "./Calendario";

/** Valores iniciais do formulário, já no formato dos campos de data. */
export type DadosFormulario = {
  id?: string;
  titulo: string;
  local: string;
  descricao: string;
  categoriaId: string;
  diaInteiro: boolean;
  inicio: string; // "AAAA-MM-DDTHH:mm" (horário de Brasília)
  fim: string;
  inicioDia: string; // "AAAA-MM-DD"
  fimDia: string;
};

export function FormularioEvento({
  dados,
  chave,
  categorias,
  aoFechar,
  aoSalvar,
}: {
  dados: DadosFormulario | null;
  /** Muda a cada abertura, para o formulário começar sempre limpo. */
  chave: number;
  categorias: Categoria[];
  aoFechar: () => void;
  aoSalvar: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialogo = ref.current;
    if (!dialogo) return;
    if (dados && !dialogo.open) dialogo.showModal();
    if (!dados && dialogo.open) dialogo.close();
  }, [dados]);

  return (
    <dialog
      ref={ref}
      onClose={aoFechar}
      aria-labelledby="titulo-formulario"
      className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-2xl border border-zinc-200 bg-white p-0 text-zinc-700 shadow-xl backdrop:bg-black/50 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300"
    >
      {dados && (
        <Conteudo
          key={chave}
          dados={dados}
          categorias={categorias}
          aoFechar={aoFechar}
          aoSalvar={aoSalvar}
        />
      )}
    </dialog>
  );
}

const classeCampo =
  "mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:[color-scheme:dark]";
const classeRotulo = "block text-sm font-medium text-zinc-700 dark:text-zinc-300";

function Conteudo({
  dados,
  categorias,
  aoFechar,
  aoSalvar,
}: {
  dados: DadosFormulario;
  categorias: Categoria[];
  aoFechar: () => void;
  aoSalvar: () => void;
}) {
  const [estado, enviar, salvando] = useActionState<EstadoFormulario, FormData>(salvarEvento, {});
  const [diaInteiro, setDiaInteiro] = useState(dados.diaInteiro);
  const [inicioDia, setInicioDia] = useState(dados.inicioDia);
  const [inicio, setInicio] = useState(dados.inicio);

  // Salvou com sucesso? Avisa o calendário (que fecha a janela e recarrega).
  useEffect(() => {
    if (estado.salvoEm) aoSalvar();
  }, [estado.salvoEm, aoSalvar]);

  const editando = Boolean(dados.id);

  return (
    <form action={enviar} className="flex flex-col gap-4 p-6">
      <h2 id="titulo-formulario" className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
        {editando ? "Editar evento" : "Novo evento"}
      </h2>

      {dados.id && <input type="hidden" name="id" value={dados.id} />}

      <label className={classeRotulo}>
        Título
        <input
          name="titulo"
          required
          maxLength={200}
          defaultValue={dados.titulo}
          autoFocus
          className={classeCampo}
        />
      </label>

      <label className={classeRotulo}>
        Categoria
        <select name="categoria_id" defaultValue={dados.categoriaId} className={classeCampo}>
          <option value="">Sem categoria</option>
          {categorias.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nome}
            </option>
          ))}
        </select>
      </label>

      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          name="dia_inteiro"
          checked={diaInteiro}
          onChange={(e) => setDiaInteiro(e.target.checked)}
          className="h-4 w-4"
        />
        Dia inteiro
      </label>

      {/* Dia inteiro: só datas. Com horário: data + hora (horário de Brasília). */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {diaInteiro ? (
          <>
            <label className={classeRotulo}>
              Primeiro dia
              <input
                type="date"
                name="inicio_dia"
                required
                value={inicioDia}
                onChange={(e) => setInicioDia(e.target.value)}
                className={classeCampo}
              />
            </label>
            <label className={classeRotulo}>
              Último dia
              <input
                type="date"
                name="fim_dia"
                required
                min={inicioDia}
                defaultValue={dados.fimDia}
                className={classeCampo}
              />
            </label>
          </>
        ) : (
          <>
            <label className={classeRotulo}>
              Início
              <input
                type="datetime-local"
                name="inicio"
                required
                value={inicio}
                onChange={(e) => setInicio(e.target.value)}
                className={classeCampo}
              />
            </label>
            <label className={classeRotulo}>
              Fim
              <input
                type="datetime-local"
                name="fim"
                required
                min={inicio}
                defaultValue={dados.fim}
                className={classeCampo}
              />
            </label>
          </>
        )}
      </div>

      <label className={classeRotulo}>
        Local <span className="font-normal text-zinc-500">(sala ou link da reunião)</span>
        <input name="local" maxLength={300} defaultValue={dados.local} className={classeCampo} />
      </label>

      <label className={classeRotulo}>
        Descrição
        <textarea
          name="descricao"
          rows={3}
          maxLength={5000}
          defaultValue={dados.descricao}
          className={classeCampo}
        />
      </label>

      {estado.erro && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {estado.erro}
        </p>
      )}

      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={aoFechar}
          className="rounded-lg border border-zinc-300 px-4 py-2 text-sm transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={salvando}
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:opacity-60"
        >
          {salvando ? "Salvando…" : "Salvar"}
        </button>
      </div>
    </form>
  );
}
