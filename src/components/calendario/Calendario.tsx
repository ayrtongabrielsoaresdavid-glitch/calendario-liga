"use client";
// O calendário em si (FullCalendar 7). Roda no navegador porque é
// interativo: trocar de mês, de visão, clicar em eventos e, para
// editores, criar/editar/apagar.
//
// Os eventos são buscados direto do Supabase, só do período que está na
// tela. Quem decide o que a pessoa pode ver é o RLS no banco: este código
// não precisa (nem deve) filtrar permissões.
import { useCallback, useRef, useState, useSyncExternalStore } from "react";
import FullCalendar from "@fullcalendar/react";
import type {
  CalendarRef,
  DateSelectInfo,
  EventClickInfo,
  EventInput,
  EventSourceFuncInfo,
} from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/react/daygrid";
import timeGridPlugin from "@fullcalendar/react/timegrid";
import listPlugin from "@fullcalendar/react/list";
import interactionPlugin from "@fullcalendar/react/interaction";
import formaTheme from "@fullcalendar/react/themes/forma";
import ptBr from "@fullcalendar/react/locales/pt-br";
import "@fullcalendar/react/skeleton.css";
import "@fullcalendar/react/themes/forma/theme.css";
import "@fullcalendar/react/themes/forma/palettes/blue.css";

import { criarClienteNavegador } from "@/lib/supabase/client";
import { FUSO, diaNoFuso, paraEntradaDataHora, somarDias } from "@/lib/datas";
import { DetalhesEvento, type EventoDetalhado } from "./DetalhesEvento";
import { FormularioEvento, type DadosFormulario } from "./FormularioEvento";

export type Categoria = { id: string; nome: string; cor: string };

// ---- "Ganchos" do navegador -------------------------------------------
// useSyncExternalStore lê algo do navegador de forma segura: no servidor
// usa o valor padrão, no navegador o valor real.
const nada = () => () => {};
function useNoNavegador() {
  return useSyncExternalStore(nada, () => true, () => false);
}
function useTemaEscuro() {
  return useSyncExternalStore(
    (avisar) => {
      const mq = window.matchMedia("(prefers-color-scheme: dark)");
      mq.addEventListener("change", avisar);
      return () => mq.removeEventListener("change", avisar);
    },
    () => window.matchMedia("(prefers-color-scheme: dark)").matches,
    () => false,
  );
}

export function Calendario({
  categorias,
  podeEditar,
}: {
  categorias: Categoria[];
  /** true para editor e admin. Só controla o que aparece na tela: quem
   *  realmente bloqueia quem não pode editar são a Server Action e o RLS. */
  podeEditar: boolean;
}) {
  const noNavegador = useNoNavegador();
  const escuro = useTemaEscuro();
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [selecionado, setSelecionado] = useState<EventoDetalhado | null>(null);
  const [formulario, setFormulario] = useState<{ dados: DadosFormulario; chave: number } | null>(
    null,
  );
  const supabase = useRef(criarClienteNavegador());
  const calendario = useRef<CalendarRef>(null);

  const abrirFormulario = useCallback((dados: DadosFormulario) => {
    setSelecionado(null);
    setFormulario({ dados, chave: Date.now() });
  }, []);

  // Botão "Novo evento": sugere hoje, das 19h às 21h.
  const novoEvento = useCallback(() => {
    const hoje = diaNoFuso(new Date());
    abrirFormulario(dadosVazios(`${hoje}T19:00`, `${hoje}T21:00`, hoje, hoje, false));
  }, [abrirFormulario]);

  // Arrastar sobre dias/horários no calendário já abre o formulário preenchido.
  const aoSelecionar = useCallback(
    (info: DateSelectInfo) => {
      calendario.current?.getApi().unselect();
      if (info.allDay) {
        const primeiro = info.startStr.slice(0, 10);
        const ultimo = somarDias(info.endStr.slice(0, 10), -1); // fim do FullCalendar é exclusivo
        abrirFormulario(dadosVazios(`${primeiro}T19:00`, `${ultimo}T21:00`, primeiro, ultimo, true));
      } else {
        const inicio = paraEntradaDataHora(info.start.toISOString());
        const fim = paraEntradaDataHora(info.end.toISOString());
        abrirFormulario(dadosVazios(inicio, fim, inicio.slice(0, 10), fim.slice(0, 10), false));
      }
    },
    [abrirFormulario],
  );

  const editar = useCallback(
    (e: EventoDetalhado) => {
      abrirFormulario({
        id: e.id,
        titulo: e.titulo,
        local: e.local ?? "",
        descricao: e.descricao ?? "",
        categoriaId: e.categoriaId ?? "",
        diaInteiro: e.diaInteiro,
        inicio: paraEntradaDataHora(e.inicio),
        fim: paraEntradaDataHora(e.fim),
        inicioDia: diaNoFuso(e.inicio),
        fimDia: diaNoFuso(e.fim),
      });
    },
    [abrirFormulario],
  );

  // Depois de salvar ou apagar: fecha as janelas e busca os eventos de novo.
  const recarregar = useCallback(() => {
    setFormulario(null);
    setSelecionado(null);
    calendario.current?.getApi().refetchEvents();
  }, []);
  const fecharFormulario = useCallback(() => setFormulario(null), []);

  // Chamada pelo FullCalendar sempre que o período na tela muda.
  const buscarEventos = useCallback(async (info: EventSourceFuncInfo): Promise<EventInput[]> => {
    // Eventos que cruzam o período visível: começam antes do fim dele
    // e terminam depois do início dele.
    const { data, error } = await supabase.current
      .from("eventos")
      .select(
        "id, titulo, descricao, local, inicio, fim, dia_inteiro, categoria_id, categoria:categorias(nome, cor)",
      )
      .lt("inicio", info.end.toISOString())
      .gte("fim", info.start.toISOString())
      .order("inicio");

    if (error) throw error;

    return (data ?? []).map((e) => {
      const detalhes: EventoDetalhado = {
        id: e.id,
        titulo: e.titulo,
        descricao: e.descricao,
        local: e.local,
        inicio: e.inicio,
        fim: e.fim,
        diaInteiro: e.dia_inteiro,
        categoriaId: e.categoria_id,
        categoria: e.categoria,
      };
      return {
        id: e.id,
        title: e.titulo,
        // Dia inteiro: o FullCalendar quer só a data, e o "fim" é o dia
        // SEGUINTE ao último dia (fim exclusivo). No banco, `fim` guarda o
        // último dia do evento, por isso somamos 1.
        ...(e.dia_inteiro
          ? { allDay: true, start: diaNoFuso(e.inicio), end: somarDias(diaNoFuso(e.fim), 1) }
          : { start: e.inicio, end: e.fim }),
        color: e.categoria?.cor ?? "#64748b",
        contrastColor: "#ffffff",
        extendedProps: detalhes,
      };
    });
  }, []);

  // O FullCalendar avisa quando começa/termina de buscar eventos, às vezes
  // no meio do próprio desenho. O React não aceita mudar o estado nessa
  // hora, então adiamos para logo depois (queueMicrotask).
  const aoCarregar = useCallback((buscando: boolean) => {
    queueMicrotask(() => {
      setCarregando(buscando);
      if (buscando) setErro(null);
    });
  }, []);

  const aoFalhar = useCallback(() => {
    queueMicrotask(() =>
      setErro("Não foi possível carregar os eventos. Recarregue a página."),
    );
  }, []);

  const aoClicar = useCallback((info: EventClickInfo) => {
    info.jsEvent.preventDefault();
    setSelecionado(info.event.extendedProps as EventoDetalhado);
  }, []);

  // Celular começa na lista (mais legível); computador, no mês.
  const visaoInicial = noNavegador && window.innerWidth < 640 ? "listMonth" : "dayGridMonth";

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Legenda categorias={categorias} />
        {podeEditar && (
          <button
            type="button"
            onClick={novoEvento}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700"
          >
            + Novo evento
          </button>
        )}
      </div>

      <div className="relative rounded-2xl border border-zinc-200 bg-white p-2 sm:p-4 dark:border-zinc-800 dark:bg-zinc-950">
        {noNavegador ? (
          <FullCalendar
            ref={calendario}
            plugins={[dayGridPlugin, timeGridPlugin, listPlugin, interactionPlugin, formaTheme]}
            // Editores podem clicar/arrastar sobre dias ou horários para criar.
            selectable={podeEditar}
            selectMirror
            select={aoSelecionar}
            locale={ptBr}
            timeZone={FUSO}
            colorScheme={escuro ? "dark" : "light"}
            initialView={visaoInicial}
            headerToolbar={{
              start: "prev,next today",
              center: "title",
              end: "dayGridMonth,timeGridWeek,listMonth",
            }}
            height="auto"
            scrollTime="08:00:00"
            nowIndicator
            dayMaxEvents
            events={buscarEventos}
            eventClick={aoClicar}
            loading={aoCarregar}
            eventSourceFailure={aoFalhar}
          />
        ) : (
          <div className="h-[600px]" aria-hidden="true" />
        )}

        {carregando && (
          <p className="absolute right-4 bottom-3 text-xs text-zinc-500" role="status">
            Carregando eventos…
          </p>
        )}
      </div>

      {erro && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {erro}
        </p>
      )}

      <DetalhesEvento
        evento={selecionado}
        podeEditar={podeEditar}
        aoFechar={() => setSelecionado(null)}
        aoEditar={editar}
        aoApagar={recarregar}
      />

      {podeEditar && (
        <FormularioEvento
          dados={formulario?.dados ?? null}
          chave={formulario?.chave ?? 0}
          categorias={categorias}
          aoFechar={fecharFormulario}
          aoSalvar={recarregar}
        />
      )}
    </div>
  );
}

function dadosVazios(
  inicio: string,
  fim: string,
  inicioDia: string,
  fimDia: string,
  diaInteiro: boolean,
): DadosFormulario {
  return { titulo: "", local: "", descricao: "", categoriaId: "", diaInteiro, inicio, fim, inicioDia, fimDia };
}

function Legenda({ categorias }: { categorias: Categoria[] }) {
  if (categorias.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-2" aria-label="Categorias de evento">
      {categorias.map((c) => (
        <li
          key={c.id}
          className="flex items-center gap-2 rounded-full border border-zinc-200 bg-white px-3 py-1 text-sm text-zinc-700 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300"
        >
          <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: c.cor }} />
          {c.nome}
        </li>
      ))}
    </ul>
  );
}
