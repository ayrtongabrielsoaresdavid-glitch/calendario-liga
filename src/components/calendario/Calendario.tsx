"use client";
// O calendário em si (FullCalendar 7). Roda no navegador porque é
// interativo: trocar de mês, de visão, clicar em eventos.
//
// Os eventos são buscados direto do Supabase, só do período que está na
// tela. Quem decide o que a pessoa pode ver é o RLS no banco: este código
// não precisa (nem deve) filtrar permissões.
import { useCallback, useRef, useState, useSyncExternalStore } from "react";
import FullCalendar from "@fullcalendar/react";
import type { EventClickInfo, EventInput, EventSourceFuncInfo } from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/react/daygrid";
import timeGridPlugin from "@fullcalendar/react/timegrid";
import listPlugin from "@fullcalendar/react/list";
import formaTheme from "@fullcalendar/react/themes/forma";
import ptBr from "@fullcalendar/react/locales/pt-br";
import "@fullcalendar/react/skeleton.css";
import "@fullcalendar/react/themes/forma/theme.css";
import "@fullcalendar/react/themes/forma/palettes/blue.css";

import { criarClienteNavegador } from "@/lib/supabase/client";
import { FUSO, diaNoFuso, somarDias } from "@/lib/datas";
import { DetalhesEvento, type EventoDetalhado } from "./DetalhesEvento";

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

export function Calendario({ categorias }: { categorias: Categoria[] }) {
  const noNavegador = useNoNavegador();
  const escuro = useTemaEscuro();
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [selecionado, setSelecionado] = useState<EventoDetalhado | null>(null);
  const supabase = useRef(criarClienteNavegador());

  // Chamada pelo FullCalendar sempre que o período na tela muda.
  const buscarEventos = useCallback(async (info: EventSourceFuncInfo): Promise<EventInput[]> => {
    // Eventos que cruzam o período visível: começam antes do fim dele
    // e terminam depois do início dele.
    const { data, error } = await supabase.current
      .from("eventos")
      .select("id, titulo, descricao, local, inicio, fim, dia_inteiro, categoria:categorias(nome, cor)")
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
      <Legenda categorias={categorias} />

      <div className="relative rounded-2xl border border-zinc-200 bg-white p-2 sm:p-4 dark:border-zinc-800 dark:bg-zinc-950">
        {noNavegador ? (
          <FullCalendar
            plugins={[dayGridPlugin, timeGridPlugin, listPlugin, formaTheme]}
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

      <DetalhesEvento evento={selecionado} aoFechar={() => setSelecionado(null)} />
    </div>
  );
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
